-- Hostel Parcel Management System Schema
-- SQLite3 compliant with Foreign Keys and Indexes

PRAGMA foreign_keys = ON;

-- 1. Residents Table
CREATE TABLE IF NOT EXISTS residents (
  id TEXT PRIMARY KEY,
  full_name TEXT NOT NULL,
  room_number TEXT NOT NULL,
  phone_number TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  telegram_chat_id TEXT,
  status TEXT NOT NULL CHECK(status IN ('active', 'inactive')) DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_residents_room ON residents(room_number);
CREATE INDEX IF NOT EXISTS idx_residents_name ON residents(full_name);
CREATE INDEX IF NOT EXISTS idx_residents_email ON residents(email);

-- 2. Parcel Slots Table (Physical Shelf / Bin locations)
CREATE TABLE IF NOT EXISTS parcel_slots (
  id TEXT PRIMARY KEY,
  slot_code TEXT NOT NULL UNIQUE,
  zone TEXT NOT NULL DEFAULT 'Zone A',
  location_type TEXT NOT NULL DEFAULT 'Shelf',
  is_occupied INTEGER NOT NULL CHECK(is_occupied IN (0, 1)) DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_slots_occupied ON parcel_slots(is_occupied);
CREATE INDEX IF NOT EXISTS idx_slots_code ON parcel_slots(slot_code);

-- 3. Parcels Table
CREATE TABLE IF NOT EXISTS parcels (
  id TEXT PRIMARY KEY,
  tracking_number TEXT NOT NULL,
  courier_name TEXT NOT NULL,
  resident_id TEXT NOT NULL REFERENCES residents(id) ON DELETE RESTRICT,
  slot_id TEXT REFERENCES parcel_slots(id) ON DELETE SET NULL,
  pickup_pin TEXT NOT NULL,
  pickup_qr_token TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL CHECK(status IN ('pending_pickup', 'collected', 'overdue', 'returned')) DEFAULT 'pending_pickup',
  received_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  collected_at TIMESTAMP,
  collected_by_name TEXT,
  staff_intake_user_id TEXT NOT NULL DEFAULT 'desk_staff_01',
  staff_handover_user_id TEXT,
  notes TEXT
);

CREATE INDEX IF NOT EXISTS idx_parcels_tracking ON parcels(tracking_number);
CREATE INDEX IF NOT EXISTS idx_parcels_status ON parcels(status);
CREATE INDEX IF NOT EXISTS idx_parcels_resident ON parcels(resident_id);
CREATE INDEX IF NOT EXISTS idx_parcels_slot ON parcels(slot_id);
CREATE INDEX IF NOT EXISTS idx_parcels_pin ON parcels(pickup_pin);
CREATE INDEX IF NOT EXISTS idx_parcels_token ON parcels(pickup_qr_token);
CREATE INDEX IF NOT EXISTS idx_parcels_received ON parcels(received_at);

-- 4. Notification Logs Table
CREATE TABLE IF NOT EXISTS notification_logs (
  id TEXT PRIMARY KEY,
  parcel_id TEXT REFERENCES parcels(id) ON DELETE CASCADE,
  resident_id TEXT REFERENCES residents(id) ON DELETE CASCADE,
  channel TEXT NOT NULL CHECK(channel IN ('telegram', 'email', 'sms')),
  recipient TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('queued', 'sent', 'failed', 'delivered')) DEFAULT 'sent',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_notif_parcel ON notification_logs(parcel_id);
CREATE INDEX IF NOT EXISTS idx_notif_created ON notification_logs(created_at);
