import crypto from 'node:crypto';
import { dbHelper, initializeDatabase } from './database.js';
import { PinService } from '../services/pinService.js';

export function runSeed() {
  initializeDatabase();

  console.log('🌱 Starting database seeding...');

  // 1. Seed Parcel Slots
  const existingSlots = dbHelper.all(`SELECT count(*) as count FROM parcel_slots`);
  if (existingSlots[0].count === 0) {
    console.log('📦 Seeding Parcel Slots (Shelves, Bins, Oversized Racks)...');

    // Zone A - Shelves
    for (let i = 1; i <= 12; i++) {
      const code = `SHELF-A${i.toString().padStart(2, '0')}`;
      dbHelper.run(
        `INSERT INTO parcel_slots (id, slot_code, zone, location_type, is_occupied) VALUES (?, ?, ?, ?, ?)`,
        [crypto.randomUUID(), code, 'Zone A', 'Shelf', 0]
      );
    }

    // Zone B - Shelves
    for (let i = 1; i <= 12; i++) {
      const code = `SHELF-B${i.toString().padStart(2, '0')}`;
      dbHelper.run(
        `INSERT INTO parcel_slots (id, slot_code, zone, location_type, is_occupied) VALUES (?, ?, ?, ?, ?)`,
        [crypto.randomUUID(), code, 'Zone B', 'Shelf', 0]
      );
    }

    // Zone C - Small Envelopes & Bins
    for (let i = 1; i <= 8; i++) {
      const code = `BIN-C${i.toString().padStart(2, '0')}`;
      dbHelper.run(
        `INSERT INTO parcel_slots (id, slot_code, zone, location_type, is_occupied) VALUES (?, ?, ?, ?, ?)`,
        [crypto.randomUUID(), code, 'Zone C', 'Bin', 0]
      );
    }

    // Zone D - Oversized Items
    for (let i = 1; i <= 4; i++) {
      const code = `RACK-D${i.toString().padStart(2, '0')}`;
      dbHelper.run(
        `INSERT INTO parcel_slots (id, slot_code, zone, location_type, is_occupied) VALUES (?, ?, ?, ?, ?)`,
        [crypto.randomUUID(), code, 'Zone D', 'Oversized Rack', 0]
      );
    }
  }

  // 2. Seed Residents
  const existingResidents = dbHelper.all(`SELECT count(*) as count FROM residents`);
  if (existingResidents[0].count === 0) {
    console.log('👥 Seeding Residents...');
    const residents = [
      { name: 'Sarah Jenkins', room: 'B-04-12', phone: '+60123456789', email: 'sarah.j@student.edu', tg: '@sarah_j' },
      { name: 'Muhammad Daniel', room: 'A-02-04', phone: '+60198765432', email: 'daniel.m@student.edu', tg: '@mdaniel99' },
      { name: 'Chen Wei Ting', room: 'C-01-08', phone: '+60172345678', email: 'chen.wt@student.edu', tg: '@chen_wt' },
      { name: 'Aisha Al-Mansoor', room: 'B-03-02', phone: '+60112345678', email: 'aisha.m@student.edu', tg: '@aisha_alm' },
      { name: 'David Lee', room: 'A-04-20', phone: '+60133456789', email: 'david.lee@student.edu', tg: '@david_lee' },
      { name: 'Priya Nair', room: 'C-03-15', phone: '+60144567890', email: 'priya.n@student.edu', tg: '@priya_nair' },
      { name: 'Marcus Wong', room: 'D-02-11', phone: '+60166789012', email: 'marcus.w@student.edu', tg: '@marcus_w' },
      { name: 'Fatimah Zahra', room: 'B-01-05', phone: '+60188901234', email: 'fatimah.z@student.edu', tg: '@fatimah_z' },
      { name: 'Lucas Rossi', room: 'A-01-18', phone: '+60155678901', email: 'lucas.r@student.edu', tg: '@lucas_rossi' },
      { name: 'Nurul Huda', room: 'D-04-03', phone: '+60139871234', email: 'nurul.h@student.edu', tg: '@nurul_h' }
    ];

    for (const r of residents) {
      dbHelper.run(
        `INSERT INTO residents (id, full_name, room_number, phone_number, email, telegram_chat_id, status)
         VALUES (?, ?, ?, ?, ?, ?, 'active')`,
        [crypto.randomUUID(), r.name, r.room, r.phone, r.email, r.tg]
      );
    }
  }

  // 3. Seed Sample Parcels
  const existingParcels = dbHelper.all(`SELECT count(*) as count FROM parcels`);
  if (existingParcels[0].count === 0) {
    console.log('📦 Seeding Initial Parcels (Pending, Overdue, and Collected)...');
    const allResidents = dbHelper.all(`SELECT * FROM residents`);
    const allSlots = dbHelper.all(`SELECT * FROM parcel_slots ORDER BY slot_code ASC`);

    const couriers = ['Shopee Express', 'J&T Express', 'Lazada', 'Pos Laju', 'Ninja Van', 'DHL'];

    // Parcel 1: Arrived 4 days ago -> OVERDUE showcase (> 3 days)
    if (allResidents[0] && allSlots[0]) {
      const pin1 = '4821';
      const token1 = 'PKP-demo-overdue-01';
      const slot1 = allSlots[0];
      const received4DaysAgo = new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString();
      const parcelId1 = crypto.randomUUID();

      dbHelper.run(
        `INSERT INTO parcels (id, tracking_number, courier_name, resident_id, slot_id, pickup_pin, pickup_qr_token, status, received_at, staff_intake_user_id, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'pending_pickup', ?, 'counter_staff_amy', 'Fragile electronic item')`,
        [parcelId1, 'SPXMY0394827101', 'Shopee Express', allResidents[0].id, slot1.id, pin1, token1, received4DaysAgo]
      );
      dbHelper.run(`UPDATE parcel_slots SET is_occupied = 1 WHERE id = ?`, [slot1.id]);
    }

    // Parcel 2: Arrived yesterday -> Pending
    if (allResidents[1] && allSlots[1]) {
      const pin2 = '2910';
      const token2 = 'PKP-demo-pending-02';
      const slot2 = allSlots[1];
      const receivedYesterday = new Date(Date.now() - 1.2 * 24 * 60 * 60 * 1000).toISOString();
      const parcelId2 = crypto.randomUUID();

      dbHelper.run(
        `INSERT INTO parcels (id, tracking_number, courier_name, resident_id, slot_id, pickup_pin, pickup_qr_token, status, received_at, staff_intake_user_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'pending_pickup', ?, 'counter_staff_amy')`,
        [parcelId2, 'JNTMY8839201948', 'J&T Express', allResidents[1].id, slot2.id, pin2, token2, receivedYesterday]
      );
      dbHelper.run(`UPDATE parcel_slots SET is_occupied = 1 WHERE id = ?`, [slot2.id]);
    }

    // Parcel 3: Arrived 3 hours ago -> Fresh intake
    if (allResidents[2] && allSlots[2]) {
      const pin3 = '7742';
      const token3 = 'PKP-demo-pending-03';
      const slot3 = allSlots[2];
      const received3hAgo = new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString();
      const parcelId3 = crypto.randomUUID();

      dbHelper.run(
        `INSERT INTO parcels (id, tracking_number, courier_name, resident_id, slot_id, pickup_pin, pickup_qr_token, status, received_at, staff_intake_user_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'pending_pickup', ?, 'counter_staff_bob')`,
        [parcelId3, 'LZDMY5583920112', 'Lazada', allResidents[2].id, slot3.id, pin3, token3, received3hAgo]
      );
      dbHelper.run(`UPDATE parcel_slots SET is_occupied = 1 WHERE id = ?`, [slot3.id]);
    }

    // Parcel 4: Bin item (small envelope)
    if (allResidents[3] && allSlots[24]) { // BIN-C01
      const pin4 = '1359';
      const token4 = 'PKP-demo-pending-04';
      const slot4 = allSlots[24];
      const received6hAgo = new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString();
      const parcelId4 = crypto.randomUUID();

      dbHelper.run(
        `INSERT INTO parcels (id, tracking_number, courier_name, resident_id, slot_id, pickup_pin, pickup_qr_token, status, received_at, staff_intake_user_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'pending_pickup', ?, 'counter_staff_bob')`,
        [parcelId4, 'POSLMY992384710', 'Pos Laju', allResidents[3].id, slot4.id, pin4, token4, received6hAgo]
      );
      dbHelper.run(`UPDATE parcel_slots SET is_occupied = 1 WHERE id = ?`, [slot4.id]);
    }

    // Parcel 5: Collected yesterday with proxy collector
    if (allResidents[4]) {
      const pin5 = '6620';
      const token5 = 'PKP-demo-collected-05';
      const received2DaysAgo = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();
      const collectedYesterday = new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString();
      const parcelId5 = crypto.randomUUID();

      dbHelper.run(
        `INSERT INTO parcels (id, tracking_number, courier_name, resident_id, slot_id, pickup_pin, pickup_qr_token, status, received_at, collected_at, collected_by_name, staff_intake_user_id, staff_handover_user_id)
         VALUES (?, ?, ?, ?, NULL, ?, ?, 'collected', ?, ?, 'Alex Tan (Roommate)', 'counter_staff_amy', 'counter_staff_amy')`,
        [parcelId5, 'DHLMY1029384756', 'DHL', allResidents[4].id, pin5, token5, received2DaysAgo, collectedYesterday]
      );
    }
  }

  console.log('✅ Database successfully initialized and seeded!');
}

// Auto-run if executed directly
if (process.argv[1]?.endsWith('seed.ts') || process.argv[1]?.endsWith('seed.js')) {
  runSeed();
}
