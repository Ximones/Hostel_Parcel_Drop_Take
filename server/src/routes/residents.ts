import { Router, Request, Response } from 'express';
import crypto from 'node:crypto';
import { dbHelper } from '../db/database.js';

export const residentsRouter = Router();

/**
 * GET /api/residents
 * Search residents by room, name, or phone (for autocomplete during intake & directory management)
 */
residentsRouter.get('/', (req: Request, res: Response) => {
  try {
    const { search, status, limit = '100' } = req.query;

    let query = `
      SELECT r.*,
             (SELECT COUNT(*) FROM parcels p WHERE p.resident_id = r.id AND p.status IN ('pending_pickup', 'overdue')) as active_parcels_count
      FROM residents r
      WHERE 1=1
    `;
    const params: any[] = [];

    if (status && typeof status === 'string' && status !== 'ALL') {
      query += ` AND r.status = ?`;
      params.push(status);
    }

    if (search && typeof search === 'string' && search.trim() !== '') {
      const q = `%${search.trim()}%`;
      query += ` AND (r.full_name LIKE ? OR r.room_number LIKE ? OR r.phone_number LIKE ? OR r.email LIKE ? OR r.telegram_chat_id LIKE ?)`;
      params.push(q, q, q, q, q);
    }

    query += ` ORDER BY r.room_number ASC LIMIT ?`;
    params.push(parseInt(limit as string, 10) || 100);

    const residents = dbHelper.all(query, params);
    res.json({ success: true, count: residents.length, residents });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/residents
 * Create a new resident
 */
residentsRouter.post('/', (req: Request, res: Response) => {
  try {
    const { full_name, room_number, phone_number, email, telegram_chat_id, status = 'active' } = req.body;

    if (!full_name || !room_number || !phone_number || !email) {
      return res.status(400).json({
        success: false,
        error: 'full_name, room_number, phone_number, and email are required.'
      });
    }

    // Check email uniqueness
    const existing = dbHelper.get(`SELECT id FROM residents WHERE email = ?`, [email.trim().toLowerCase()]);
    if (existing) {
      return res.status(400).json({
        success: false,
        error: `A resident with email "${email}" already exists.`
      });
    }

    const id = crypto.randomUUID();
    dbHelper.run(
      `INSERT INTO residents (id, full_name, room_number, phone_number, email, telegram_chat_id, status)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        full_name.trim(),
        room_number.trim().toUpperCase(),
        phone_number.trim(),
        email.trim().toLowerCase(),
        telegram_chat_id ? telegram_chat_id.trim() : null,
        status
      ]
    );

    const resident = dbHelper.get(`SELECT * FROM residents WHERE id = ?`, [id]);
    res.status(201).json({ success: true, message: 'Resident registered successfully.', resident });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * PUT /api/residents/:id
 * Quick edit resident details
 */
residentsRouter.put('/:id', (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { full_name, room_number, phone_number, email, telegram_chat_id, status } = req.body;

    const existing = dbHelper.get(`SELECT * FROM residents WHERE id = ?`, [id]);
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Resident not found.' });
    }

    if (email && email.trim().toLowerCase() !== existing.email) {
      const emailCollision = dbHelper.get(`SELECT id FROM residents WHERE email = ? AND id != ?`, [email.trim().toLowerCase(), id]);
      if (emailCollision) {
        return res.status(400).json({ success: false, error: 'Email is already used by another resident.' });
      }
    }

    dbHelper.run(
      `UPDATE residents 
       SET full_name = COALESCE(?, full_name),
           room_number = COALESCE(?, room_number),
           phone_number = COALESCE(?, phone_number),
           email = COALESCE(?, email),
           telegram_chat_id = ?,
           status = COALESCE(?, status)
       WHERE id = ?`,
      [
        full_name ? full_name.trim() : null,
        room_number ? room_number.trim().toUpperCase() : null,
        phone_number ? phone_number.trim() : null,
        email ? email.trim().toLowerCase() : null,
        telegram_chat_id !== undefined ? (telegram_chat_id ? telegram_chat_id.trim() : null) : existing.telegram_chat_id,
        status ? status : null,
        id
      ]
    );

    const updated = dbHelper.get(`SELECT * FROM residents WHERE id = ?`, [id]);
    res.json({ success: true, message: 'Resident updated successfully.', resident: updated });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/residents/bulk-import
 * CSV bulk upload parser (name, room, phone, email, [telegram])
 */
residentsRouter.post('/bulk-import', (req: Request, res: Response) => {
  try {
    const { csvData } = req.body;

    if (!csvData || typeof csvData !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'csvData string must be provided in request body.'
      });
    }

    const lines = csvData
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0);

    if (lines.length === 0) {
      return res.status(400).json({ success: false, error: 'CSV data is empty.' });
    }

    // Determine if first row is header
    let startIndex = 0;
    const firstLineLower = lines[0].toLowerCase();
    if (firstLineLower.includes('name') || firstLineLower.includes('room') || firstLineLower.includes('email')) {
      startIndex = 1;
    }

    let inserted = 0;
    let updated = 0;
    const errors: string[] = [];

    dbHelper.transaction(() => {
      for (let i = startIndex; i < lines.length; i++) {
        const line = lines[i];
        // Split by comma or semicolon
        const cols = line.split(/[,;\t]/).map((c) => c.trim().replace(/^["']|["']$/g, ''));
        if (cols.length < 4) {
          errors.push(`Row ${i + 1}: Insufficient columns (expected at least name, room, phone, email). Found: "${line}"`);
          continue;
        }

        const [fullName, roomNumber, phoneNumber, email, telegramChatId] = cols;

        if (!fullName || !roomNumber || !phoneNumber || !email) {
          errors.push(`Row ${i + 1}: Missing required fields for "${fullName || 'Unknown'}"`);
          continue;
        }

        const cleanEmail = email.toLowerCase();
        const existing = dbHelper.get<{ id: string }>(`SELECT id FROM residents WHERE email = ?`, [cleanEmail]);

        if (existing) {
          dbHelper.run(
            `UPDATE residents 
             SET full_name = ?, room_number = ?, phone_number = ?, telegram_chat_id = COALESCE(?, telegram_chat_id)
             WHERE id = ?`,
            [fullName, roomNumber.toUpperCase(), phoneNumber, telegramChatId || null, existing.id]
          );
          updated++;
        } else {
          dbHelper.run(
            `INSERT INTO residents (id, full_name, room_number, phone_number, email, telegram_chat_id, status)
             VALUES (?, ?, ?, ?, ?, ?, 'active')`,
            [crypto.randomUUID(), fullName, roomNumber.toUpperCase(), phoneNumber, cleanEmail, telegramChatId || null]
          );
          inserted++;
        }
      }
    });

    res.json({
      success: true,
      message: `Bulk import completed: ${inserted} added, ${updated} updated.`,
      inserted,
      updated,
      errorCount: errors.length,
      errors
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});
