import { dbHelper } from '../db/database.js';

export interface ParcelSlot {
  id: string;
  slot_code: string;
  zone: string;
  location_type: string;
  is_occupied: number; // 0 or 1
  created_at: string;
}

export class SlotService {
  /**
   * Find next available unoccupied slot.
   * Prioritizes shelves, then bins, ordered alphabetically by slot_code.
   */
  static getNextAvailableSlot(): ParcelSlot | undefined {
    return dbHelper.get<ParcelSlot>(
      `SELECT * FROM parcel_slots 
       WHERE is_occupied = 0 
       ORDER BY 
         CASE WHEN location_type = 'Shelf' THEN 1 
              WHEN location_type = 'Bin' THEN 2 
              ELSE 3 END,
         slot_code ASC 
       LIMIT 1`
    );
  }

  /**
   * Atomically reserve a slot for a parcel.
   * Throws an error if the slot is already occupied.
   */
  static reserveSlot(slotId: string): boolean {
    return dbHelper.transaction(() => {
      const slot = dbHelper.get<ParcelSlot>(
        `SELECT * FROM parcel_slots WHERE id = ?`,
        [slotId]
      );
      if (!slot) {
        throw new Error(`Slot with ID "${slotId}" does not exist.`);
      }
      if (slot.is_occupied === 1) {
        throw new Error(`Slot "${slot.slot_code}" is already occupied.`);
      }

      dbHelper.run(
        `UPDATE parcel_slots SET is_occupied = 1 WHERE id = ?`,
        [slotId]
      );
      return true;
    });
  }

  /**
   * Release a slot when parcel is collected or returned.
   */
  static releaseSlot(slotId: string): boolean {
    return dbHelper.transaction(() => {
      dbHelper.run(
        `UPDATE parcel_slots SET is_occupied = 0 WHERE id = ?`,
        [slotId]
      );
      return true;
    });
  }

  /**
   * Get all slots with occupancy status.
   */
  static getAllSlots(): ParcelSlot[] {
    return dbHelper.all<ParcelSlot>(
      `SELECT s.*, 
              p.id as parcel_id, 
              p.tracking_number, 
              p.courier_name,
              p.received_at,
              r.full_name as resident_name, 
              r.room_number
       FROM parcel_slots s
       LEFT JOIN parcels p ON s.id = p.slot_id AND p.status = 'pending_pickup'
       LEFT JOIN residents r ON p.resident_id = r.id
       ORDER BY s.zone ASC, s.slot_code ASC`
    );
  }

  /**
   * Summary stats of slots (total, occupied, available, occupancy percentage).
   */
  static getSlotStats() {
    const total = dbHelper.get<{ count: number }>(`SELECT COUNT(*) as count FROM parcel_slots`)?.count || 0;
    const occupied = dbHelper.get<{ count: number }>(`SELECT COUNT(*) as count FROM parcel_slots WHERE is_occupied = 1`)?.count || 0;
    const available = total - occupied;
    const occupancyRate = total > 0 ? Math.round((occupied / total) * 100) : 0;

    return {
      total,
      occupied,
      available,
      occupancyRate
    };
  }
}
