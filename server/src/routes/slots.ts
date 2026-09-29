import { Router, Request, Response } from 'express';
import crypto from 'node:crypto';
import { dbHelper } from '../db/database.js';
import { SlotService } from '../services/slotService.js';

export const slotsRouter = Router();

/**
 * GET /api/slots
 * List all slots with current parcel occupant and stats
 */
slotsRouter.get('/', (req: Request, res: Response) => {
  try {
    const { zone, occupied } = req.query;
    let slots = SlotService.getAllSlots();

    if (zone && typeof zone === 'string' && zone !== 'ALL') {
      slots = slots.filter((s) => s.zone === zone);
    }

    if (occupied !== undefined && occupied !== 'ALL') {
      const isOcc = occupied === 'true' || occupied === '1' ? 1 : 0;
      slots = slots.filter((s) => s.is_occupied === isOcc);
    }

    const stats = SlotService.getSlotStats();

    res.json({
      success: true,
      stats,
      count: slots.length,
      slots
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/slots/next-available
 * Suggest next slot for auto-allocation
 */
slotsRouter.get('/next-available', (req: Request, res: Response) => {
  try {
    const nextSlot = SlotService.getNextAvailableSlot();
    if (!nextSlot) {
      return res.status(404).json({ success: false, error: 'No available slots remaining.' });
    }
    res.json({ success: true, slot: nextSlot });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/slots
 * Add a new shelf or bin location
 */
slotsRouter.post('/', (req: Request, res: Response) => {
  try {
    const { slot_code, zone = 'Zone A', location_type = 'Shelf' } = req.body;

    if (!slot_code) {
      return res.status(400).json({ success: false, error: 'slot_code is required.' });
    }

    const cleanCode = slot_code.trim().toUpperCase();
    const existing = dbHelper.get(`SELECT id FROM parcel_slots WHERE slot_code = ?`, [cleanCode]);
    if (existing) {
      return res.status(400).json({ success: false, error: `Slot code "${cleanCode}" already exists.` });
    }

    const id = crypto.randomUUID();
    dbHelper.run(
      `INSERT INTO parcel_slots (id, slot_code, zone, location_type, is_occupied)
       VALUES (?, ?, ?, ?, 0)`,
      [id, cleanCode, zone.trim(), location_type.trim()]
    );

    const newSlot = dbHelper.get(`SELECT * FROM parcel_slots WHERE id = ?`, [id]);
    res.status(201).json({ success: true, message: 'Slot created successfully.', slot: newSlot });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});
