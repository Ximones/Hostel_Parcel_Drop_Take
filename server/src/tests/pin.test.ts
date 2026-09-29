import assert from 'node:assert';
import crypto from 'node:crypto';
import { PinService } from '../services/pinService.js';
import { dbHelper } from '../db/database.js';

export function testPinGenerationAndCollision() {
  console.log('\n--- 🧪 TEST 1: PIN Generation & Collision Handling ---');

  // Test 1: Validate 4-digit numeric format
  for (let i = 0; i < 50; i++) {
    const pin = PinService.generateRandom4DigitPin();
    assert.strictEqual(pin.length, 4, `PIN "${pin}" should be exactly 4 characters`);
    assert.match(pin, /^\d{4}$/, `PIN "${pin}" should be strictly 4 numeric digits`);
    const num = parseInt(pin, 10);
    assert.ok(num >= 1000 && num <= 9999, `PIN ${num} should be between 1000 and 9999`);
  }
  console.log('  ✅ 50 random PINs verified for 4-digit numeric range (1000-9999)');

  // Test 2: Active PIN collision avoidance
  // Pick an arbitrary test PIN and mock a pending parcel holding this PIN
  const mockPin = '5555';
  const testParcelId = 'test-parcel-pin-collision-' + crypto.randomUUID();
  const testResidentId = dbHelper.get<{ id: string }>('SELECT id FROM residents LIMIT 1')?.id;

  assert.ok(testResidentId, 'Need at least one resident in database for testing');

  // Insert temporary test parcel with mockPin
  dbHelper.run(
    `INSERT INTO parcels (id, tracking_number, courier_name, resident_id, pickup_pin, pickup_qr_token, status)
     VALUES (?, 'TEST-TRACK-1', 'TestCourier', ?, ?, ?, 'pending_pickup')`,
    [testParcelId, testResidentId, mockPin, 'PKP-test-token-' + crypto.randomUUID()]
  );

  // Generate 100 unique active PINs and ensure none ever match the occupied mockPin
  for (let i = 0; i < 100; i++) {
    const uniquePin = PinService.generateUniqueActivePin();
    assert.notStrictEqual(uniquePin, mockPin, `Generated PIN "${uniquePin}" should NOT collide with occupied active PIN "${mockPin}"`);
  }
  console.log('  ✅ Collision handling verified: 100 generations safely avoided active occupied PIN');

  // Clean up test parcel
  dbHelper.run(`DELETE FROM parcels WHERE id = ?`, [testParcelId]);
  console.log('  ✅ PIN Generation and Collision tests passed successfully!');
}
