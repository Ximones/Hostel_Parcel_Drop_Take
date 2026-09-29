import { Router, Request, Response } from 'express';
import crypto from 'node:crypto';
import { dbHelper } from '../db/database.js';
import { PinService } from '../services/pinService.js';
import { SlotService } from '../services/slotService.js';
import { NotificationService } from '../services/notificationService.js';

export const parcelsRouter = Router();

function calculateElapsedTime(receivedAtStr: string) {
  const receivedAt = new Date(receivedAtStr);
  const now = new Date();
  const diffMs = Math.max(0, now.getTime() - receivedAt.getTime());
  const diffMins = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  let timeElapsedFormatted = '';
  if (diffDays > 0) {
    timeElapsedFormatted = `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
  } else if (diffHours > 0) {
    timeElapsedFormatted = `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
  } else {
    timeElapsedFormatted = `${Math.max(1, diffMins)} min${diffMins > 1 ? 's' : ''} ago`;
  }

  // An item is overdue if it has been waiting more than 3 days (72 hours)
  const isOverdue = diffDays >= 3;

  return {
    diffMins,
    diffHours,
    diffDays,
    timeElapsedFormatted,
    isOverdue
  };
}

/**
 * GET /api/parcels/active
 * Searchable, filterable list of pending parcels with time elapsed
 */
parcelsRouter.get('/active', (req: Request, res: Response) => {
  try {
    const { courier, room, search } = req.query;

    let query = `
      SELECT p.*, 
             r.full_name as resident_name, 
             r.room_number, 
             r.phone_number as resident_phone, 
             r.email as resident_email, 
             r.telegram_chat_id,
             s.slot_code,
             s.zone as slot_zone,
             s.location_type as slot_type
      FROM parcels p
      JOIN residents r ON p.resident_id = r.id
      LEFT JOIN parcel_slots s ON p.slot_id = s.id
      WHERE p.status IN ('pending_pickup', 'overdue')
    `;

    const params: string[] = [];

    if (courier && typeof courier === 'string' && courier !== 'ALL') {
      query += ` AND p.courier_name = ?`;
      params.push(courier);
    }

    if (room && typeof room === 'string' && room.trim() !== '') {
      query += ` AND r.room_number LIKE ?`;
      params.push(`%${room.trim()}%`);
    }

    if (search && typeof search === 'string' && search.trim() !== '') {
      const q = `%${search.trim()}%`;
      query += ` AND (p.tracking_number LIKE ? OR r.full_name LIKE ? OR r.room_number LIKE ? OR s.slot_code LIKE ?)`;
      params.push(q, q, q, q);
    }

    query += ` ORDER BY p.received_at ASC`;

    const rows = dbHelper.all(query, params);

    const parcelsWithElapsed = rows.map((p: any) => {
      const elapsed = calculateElapsedTime(p.received_at);
      const computedStatus = (elapsed.isOverdue && p.status === 'pending_pickup') ? 'overdue' : p.status;
      return {
        ...p,
        status: computedStatus,
        ...elapsed
      };
    });

    res.json({ success: true, count: parcelsWithElapsed.length, parcels: parcelsWithElapsed });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/parcels
 * List all parcels (including collected/history) with filters
 */
parcelsRouter.get('/', (req: Request, res: Response) => {
  try {
    const { status, courier, search, limit = '100' } = req.query;

    let query = `
      SELECT p.*, 
             r.full_name as resident_name, 
             r.room_number, 
             r.phone_number as resident_phone, 
             r.email as resident_email, 
             r.telegram_chat_id,
             s.slot_code,
             s.zone as slot_zone
      FROM parcels p
      JOIN residents r ON p.resident_id = r.id
      LEFT JOIN parcel_slots s ON p.slot_id = s.id
      WHERE 1=1
    `;

    const params: any[] = [];

    if (status && typeof status === 'string' && status !== 'ALL') {
      query += ` AND p.status = ?`;
      params.push(status);
    }

    if (courier && typeof courier === 'string' && courier !== 'ALL') {
      query += ` AND p.courier_name = ?`;
      params.push(courier);
    }

    if (search && typeof search === 'string' && search.trim() !== '') {
      const q = `%${search.trim()}%`;
      query += ` AND (p.tracking_number LIKE ? OR r.full_name LIKE ? OR r.room_number LIKE ? OR s.slot_code LIKE ? OR p.pickup_pin LIKE ?)`;
      params.push(q, q, q, q, q);
    }

    query += ` ORDER BY p.received_at DESC LIMIT ?`;
    params.push(parseInt(limit as string, 10) || 100);

    const rows = dbHelper.all(query, params);
    const parcelsWithElapsed = rows.map((p: any) => {
      const elapsed = calculateElapsedTime(p.received_at);
      return {
        ...p,
        ...elapsed
      };
    });

    res.json({ success: true, count: parcelsWithElapsed.length, parcels: parcelsWithElapsed });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/parcels/intake
 * Module A: Intake (Counter Staff Check-In)
 */
parcelsRouter.post('/intake', async (req: Request, res: Response) => {
  try {
    const {
      tracking_number,
      courier_name,
      resident_id,
      slot_id,
      notes,
      staff_intake_user_id = 'counter_staff_01'
    } = req.body;

    if (!tracking_number || !courier_name || !resident_id) {
      return res.status(400).json({
        success: false,
        error: 'tracking_number, courier_name, and resident_id are required fields.'
      });
    }

    // Verify resident exists
    const resident = dbHelper.get<{ id: string; full_name: string; email: string; telegram_chat_id?: string; room_number: string }>(
      `SELECT * FROM residents WHERE id = ?`,
      [resident_id]
    );

    if (!resident) {
      return res.status(404).json({ success: false, error: 'Resident not found.' });
    }

    // Determine slot
    let targetSlotId = slot_id;
    let assignedSlot: any = null;

    if (!targetSlotId) {
      // Auto-suggest next available slot
      const nextSlot = SlotService.getNextAvailableSlot();
      if (!nextSlot) {
        return res.status(400).json({
          success: false,
          error: 'No available storage slots remaining in inventory. Please free up or add a new slot.'
        });
      }
      targetSlotId = nextSlot.id;
      assignedSlot = nextSlot;
    } else {
      assignedSlot = dbHelper.get(`SELECT * FROM parcel_slots WHERE id = ?`, [targetSlotId]);
      if (!assignedSlot) {
        return res.status(404).json({ success: false, error: 'Selected slot does not exist.' });
      }
      if (assignedSlot.is_occupied === 1) {
        return res.status(400).json({ success: false, error: `Slot ${assignedSlot.slot_code} is already occupied.` });
      }
    }

    // Generate unique 4-digit PIN with active collision handling
    const pickupPin = PinService.generateUniqueActivePin();
    const pickupQrToken = PinService.generateQrToken();
    const parcelId = crypto.randomUUID();

    // Database transaction: Reserve slot and create parcel record
    dbHelper.transaction(() => {
      // 1. Mark slot as occupied
      dbHelper.run(`UPDATE parcel_slots SET is_occupied = 1 WHERE id = ?`, [targetSlotId]);

      // 2. Insert parcel
      dbHelper.run(
        `INSERT INTO parcels (
          id, tracking_number, courier_name, resident_id, slot_id, 
          pickup_pin, pickup_qr_token, status, staff_intake_user_id, notes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 'pending_pickup', ?, ?)`,
        [
          parcelId,
          tracking_number.trim(),
          courier_name.trim(),
          resident_id,
          targetSlotId,
          pickupPin,
          pickupQrToken,
          staff_intake_user_id,
          notes ? notes.trim() : null
        ]
      );
    });

    // Dispatch notifications asynchronously
    const notificationResults = await NotificationService.dispatchNotification({
      parcelId,
      residentId: resident.id,
      residentName: resident.full_name,
      residentEmail: resident.email,
      telegramChatId: resident.telegram_chat_id,
      courierName: courier_name,
      trackingNumber: tracking_number,
      slotCode: assignedSlot.slot_code,
      pickupPin,
      pickupQrToken
    });

    const newParcel = dbHelper.get(
      `SELECT p.*, r.full_name as resident_name, r.room_number, r.phone_number as resident_phone, r.email as resident_email,
              s.slot_code, s.zone as slot_zone
       FROM parcels p
       JOIN residents r ON p.resident_id = r.id
       LEFT JOIN parcel_slots s ON p.slot_id = s.id
       WHERE p.id = ?`,
      [parcelId]
    );

    res.status(201).json({
      success: true,
      message: 'Parcel checked in successfully and notification dispatched.',
      parcel: newParcel,
      notifications: notificationResults
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/parcels/verify
 * Module B: Verify PIN or QR code at counter
 */
parcelsRouter.post('/verify', (req: Request, res: Response) => {
  try {
    const { pin, qr_token, tracking_number } = req.body;

    if (!pin && !qr_token && !tracking_number) {
      return res.status(400).json({
        success: false,
        error: 'Please provide a 4-digit PIN, QR Token, or Tracking Number to verify.'
      });
    }

    let query = `
      SELECT p.*, 
             r.full_name as resident_name, 
             r.room_number, 
             r.phone_number as resident_phone, 
             r.email as resident_email,
             s.slot_code,
             s.zone as slot_zone,
             s.location_type as slot_type
      FROM parcels p
      JOIN residents r ON p.resident_id = r.id
      LEFT JOIN parcel_slots s ON p.slot_id = s.id
      WHERE 1=1
    `;

    const params: string[] = [];

    if (pin) {
      query += ` AND p.pickup_pin = ?`;
      params.push(pin.toString().trim());
    } else if (qr_token) {
      query += ` AND p.pickup_qr_token = ?`;
      params.push(qr_token.toString().trim());
    } else if (tracking_number) {
      query += ` AND p.tracking_number = ?`;
      params.push(tracking_number.toString().trim());
    }

    query += ` ORDER BY p.received_at DESC LIMIT 1`;

    const parcel = dbHelper.get(query, params);

    if (!parcel) {
      return res.status(404).json({
        success: false,
        error: 'No matching parcel found with the provided credentials.'
      });
    }

    const elapsed = calculateElapsedTime(parcel.received_at);

    res.json({
      success: true,
      match: true,
      parcel: {
        ...parcel,
        ...elapsed
      }
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/parcels/handover
 * Module B: Complete Handover & Free Slot
 */
parcelsRouter.post('/handover', (req: Request, res: Response) => {
  try {
    const { parcel_id, collected_by_name, staff_handover_user_id = 'counter_staff_01' } = req.body;

    if (!parcel_id) {
      return res.status(400).json({ success: false, error: 'parcel_id is required.' });
    }

    const parcel = dbHelper.get<{ id: string; slot_id: string | null; status: string; tracking_number: string }>(
      `SELECT * FROM parcels WHERE id = ?`,
      [parcel_id]
    );

    if (!parcel) {
      return res.status(404).json({ success: false, error: 'Parcel not found.' });
    }

    if (parcel.status === 'collected') {
      return res.status(400).json({
        success: false,
        error: 'This parcel has already been collected.'
      });
    }

    // Atomic handover: Update parcel status and release slot
    dbHelper.transaction(() => {
      const nowIso = new Date().toISOString();
      dbHelper.run(
        `UPDATE parcels 
         SET status = 'collected', 
             collected_at = ?, 
             collected_by_name = ?, 
             staff_handover_user_id = ?
         WHERE id = ?`,
        [nowIso, collected_by_name ? collected_by_name.trim() : null, staff_handover_user_id, parcel_id]
      );

      // Release physical slot if assigned
      if (parcel.slot_id) {
        dbHelper.run(`UPDATE parcel_slots SET is_occupied = 0 WHERE id = ?`, [parcel.slot_id]);
      }
    });

    const updatedParcel = dbHelper.get(
      `SELECT p.*, r.full_name as resident_name, r.room_number, s.slot_code
       FROM parcels p
       JOIN residents r ON p.resident_id = r.id
       LEFT JOIN parcel_slots s ON p.slot_id = s.id
       WHERE p.id = ?`,
      [parcel_id]
    );

    res.json({
      success: true,
      message: 'Parcel handover successfully confirmed. Storage slot released.',
      parcel: updatedParcel
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/parcels/:token/pass
 * Public digital pickup pass for resident phone view
 */
parcelsRouter.get('/:token/pass', (req: Request, res: Response) => {
  try {
    const { token } = req.params;
    const parcel = dbHelper.get(
      `SELECT p.id, p.tracking_number, p.courier_name, p.pickup_pin, p.pickup_qr_token, 
              p.status, p.received_at, p.collected_at, p.collected_by_name,
              r.full_name as resident_name, r.room_number,
              s.slot_code, s.zone as slot_zone
       FROM parcels p
       JOIN residents r ON p.resident_id = r.id
       LEFT JOIN parcel_slots s ON p.slot_id = s.id
       WHERE p.pickup_qr_token = ?`,
      [token]
    );

    if (!parcel) {
      return res.status(404).json({ success: false, error: 'Pickup pass not found or invalid token.' });
    }

    const elapsed = calculateElapsedTime(parcel.received_at);

    res.json({
      success: true,
      pass: {
        ...parcel,
        ...elapsed
      }
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/parcels/:id/remind
 * Send reminder for an individual parcel
 */
parcelsRouter.post('/:id/remind', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const parcel = dbHelper.get<any>(
      `SELECT p.*, r.full_name as resident_name, r.email as resident_email, r.telegram_chat_id,
              s.slot_code
       FROM parcels p
       JOIN residents r ON p.resident_id = r.id
       LEFT JOIN parcel_slots s ON p.slot_id = s.id
       WHERE p.id = ?`,
      [id]
    );

    if (!parcel) {
      return res.status(404).json({ success: false, error: 'Parcel not found.' });
    }

    if (parcel.status === 'collected') {
      return res.status(400).json({ success: false, error: 'Cannot send reminder for already collected parcel.' });
    }

    const results = await NotificationService.dispatchNotification({
      parcelId: parcel.id,
      residentId: parcel.resident_id,
      residentName: parcel.resident_name,
      residentEmail: parcel.resident_email,
      telegramChatId: parcel.telegram_chat_id,
      courierName: parcel.courier_name,
      trackingNumber: parcel.tracking_number,
      slotCode: parcel.slot_code || 'Counter Hold',
      pickupPin: parcel.pickup_pin,
      pickupQrToken: parcel.pickup_qr_token,
      isReminder: true
    });

    res.json({
      success: true,
      message: `Reminder successfully sent to ${parcel.resident_name}.`,
      results
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/parcels/bulk-remind
 * Trigger reminders for all overdue parcels (> 3 days)
 */
parcelsRouter.post('/bulk-remind', async (req: Request, res: Response) => {
  try {
    const overdueThreshold = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString();
    const overdueParcels = dbHelper.all<any>(
      `SELECT p.*, r.full_name as resident_name, r.email as resident_email, r.telegram_chat_id,
              s.slot_code
       FROM parcels p
       JOIN residents r ON p.resident_id = r.id
       LEFT JOIN parcel_slots s ON p.slot_id = s.id
       WHERE p.status IN ('pending_pickup', 'overdue') AND p.received_at <= ?`,
      [overdueThreshold]
    );

    const sentResults = [];
    for (const p of overdueParcels) {
      const results = await NotificationService.dispatchNotification({
        parcelId: p.id,
        residentId: p.resident_id,
        residentName: p.resident_name,
        residentEmail: p.resident_email,
        telegramChatId: p.telegram_chat_id,
        courierName: p.courier_name,
        trackingNumber: p.tracking_number,
        slotCode: p.slot_code || 'Counter Hold',
        pickupPin: p.pickup_pin,
        pickupQrToken: p.pickup_qr_token,
        isReminder: true
      });
      sentResults.push({ parcelId: p.id, resident: p.resident_name, results });
    }

    res.json({
      success: true,
      message: `Dispatched automated reminders for ${overdueParcels.length} overdue parcels.`,
      dispatchedCount: overdueParcels.length,
      details: sentResults
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});
