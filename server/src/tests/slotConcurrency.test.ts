import assert from 'node:assert';
import crypto from 'node:crypto';
import { SlotService } from '../services/slotService.js';
import { dbHelper } from '../db/database.js';

export function testSlotReservationAndConcurrency() {
  console.log('\n--- 🧪 TEST 3: Slot Reservation & Release Concurrency ---');

  // Create an isolated test slot
  const testSlotCode = 'TEST-SLOT-' + crypto.randomInt(1000, 9999);
  const testSlotId = 'slot-test-' + crypto.randomUUID();

  dbHelper.run(
    `INSERT INTO parcel_slots (id, slot_code, zone, location_type, is_occupied)
     VALUES (?, ?, 'Test Zone', 'Shelf', 0)`,
    [testSlotId, testSlotCode]
  );

  // 1. Initial State Check
  const slotBefore = dbHelper.get<{ is_occupied: number }>(
    `SELECT is_occupied FROM parcel_slots WHERE id = ?`,
    [testSlotId]
  );
  assert.strictEqual(slotBefore?.is_occupied, 0, 'Slot should initially be unoccupied');
  console.log(`  ✅ Slot ${testSlotCode} initialized as unoccupied (is_occupied = 0)`);

  // 2. Reserve Slot
  const reserved = SlotService.reserveSlot(testSlotId);
  assert.strictEqual(reserved, true, 'Reservation should succeed');

  const slotAfter = dbHelper.get<{ is_occupied: number }>(
    `SELECT is_occupied FROM parcel_slots WHERE id = ?`,
    [testSlotId]
  );
  assert.strictEqual(slotAfter?.is_occupied, 1, 'Slot must be marked occupied (is_occupied = 1)');
  console.log(`  ✅ Slot successfully reserved (is_occupied = 1)`);

  // 3. Collision / Concurrency check: Second reservation on same slot must fail
  assert.throws(
    () => {
      SlotService.reserveSlot(testSlotId);
    },
    (err: any) => {
      return err.message.includes('already occupied');
    },
    'Should throw error when attempting to reserve already occupied slot'
  );
  console.log(`  ✅ Concurrency guard verified: Double-reservation prevented with error`);

  // 4. Release Slot
  const released = SlotService.releaseSlot(testSlotId);
  assert.strictEqual(released, true, 'Release should succeed');

  const slotReleased = dbHelper.get<{ is_occupied: number }>(
    `SELECT is_occupied FROM parcel_slots WHERE id = ?`,
    [testSlotId]
  );
  assert.strictEqual(slotReleased?.is_occupied, 0, 'Slot should be unoccupied after release');
  console.log(`  ✅ Slot successfully released (is_occupied = 0)`);

  // 5. Subsequent reservation after release should succeed
  const reReserved = SlotService.reserveSlot(testSlotId);
  assert.strictEqual(reReserved, true, 'Slot can be reserved again after release');
  console.log(`  ✅ Slot can be re-reserved after release`);

  // Clean up
  dbHelper.run(`DELETE FROM parcel_slots WHERE id = ?`, [testSlotId]);
  console.log('  ✅ Slot reservation and release tests passed successfully!');
}
