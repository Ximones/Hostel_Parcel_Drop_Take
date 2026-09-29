import { testPinGenerationAndCollision } from './pin.test.js';
import { testBarcodeScannerWedge } from './barcode.test.js';
import { testSlotReservationAndConcurrency } from './slotConcurrency.test.js';

console.log('====================================================');
console.log('🚀 RUNNING HOSTEL PARCEL SYSTEM COMPREHENSIVE TESTS');
console.log('====================================================');

try {
  testPinGenerationAndCollision();
  testBarcodeScannerWedge();
  testSlotReservationAndConcurrency();

  console.log('\n====================================================');
  console.log('🎉 ALL TESTS PASSED SUCCESSFULLY! (3/3 SUITES PASSED)');
  console.log('====================================================\n');
} catch (error) {
  console.error('\n❌ TEST FAILURE:', error);
  process.exit(1);
}
