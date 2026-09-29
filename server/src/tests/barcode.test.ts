import assert from 'node:assert';

/**
 * BarcodeScannerWedgeHandler
 * Handles rapid consecutive keyboard-wedge scanner events from physical USB barcode guns.
 * Typical hardware scanners output characters at 5-25ms intervals ending with 'Enter'.
 */
export class BarcodeScannerWedgeHandler {
  private buffer: string = '';
  private lastKeyTimestamp: number = 0;
  private readonly maxIntervalMs: number;
  private readonly minBarcodeLength: number;
  private readonly onScan: (barcode: string) => void;

  constructor(options: {
    maxIntervalMs?: number;
    minBarcodeLength?: number;
    onScan: (barcode: string) => void;
  }) {
    this.maxIntervalMs = options.maxIntervalMs || 50; // Max time between wedge keys
    this.minBarcodeLength = options.minBarcodeLength || 4;
    this.onScan = options.onScan;
  }

  /**
   * Feed a simulated key event with timestamp
   */
  public handleKeyEvent(key: string, timestamp: number): boolean {
    const elapsed = this.lastKeyTimestamp > 0 ? timestamp - this.lastKeyTimestamp : 0;
    this.lastKeyTimestamp = timestamp;

    // Enter indicates end of barcode transmission
    if (key === 'Enter') {
      if (this.buffer.length >= this.minBarcodeLength) {
        const scannedCode = this.buffer.trim();
        this.buffer = '';
        this.lastKeyTimestamp = 0;
        this.onScan(scannedCode);
        return true;
      }
      this.buffer = '';
      return false;
    }

    // If typing was too slow (e.g. human paused > maxIntervalMs), reset buffer
    if (elapsed > this.maxIntervalMs && this.buffer.length > 0) {
      this.buffer = '';
    }

    // Only accept printable characters
    if (key.length === 1) {
      this.buffer += key;
    }

    return false;
  }

  public getBuffer(): string {
    return this.buffer;
  }

  public reset(): void {
    this.buffer = '';
    this.lastKeyTimestamp = 0;
  }
}

export function testBarcodeScannerWedge() {
  console.log('\n--- 🧪 TEST 2: Barcode Scanner Keyboard-Wedge Handling ---');

  const scannedResults: string[] = [];
  const handler = new BarcodeScannerWedgeHandler({
    maxIntervalMs: 40,
    minBarcodeLength: 6,
    onScan: (code) => {
      scannedResults.push(code);
    }
  });

  // Scenario A: Rapid Hardware USB Scanner (e.g., SPXMY0394827101 scanned in 150ms total, ~10ms per char)
  const barcodeToScan = 'SPXMY0394827101';
  let currentTime = 1000;

  for (const char of barcodeToScan) {
    currentTime += 10; // 10ms interval - very rapid hardware scanner
    handler.handleKeyEvent(char, currentTime);
  }
  // Hardware scanner sends Enter key at end
  currentTime += 10;
  const recognized = handler.handleKeyEvent('Enter', currentTime);

  assert.strictEqual(recognized, true, 'Handler should recognize barcode on Enter');
  assert.strictEqual(scannedResults.length, 1, 'Should have received exactly 1 scanned barcode');
  assert.strictEqual(scannedResults[0], barcodeToScan, `Scanned code "${scannedResults[0]}" must match "${barcodeToScan}"`);
  console.log(`  ✅ Rapid consecutive wedge scan recognized: "${barcodeToScan}" (10ms inter-key cadence)`);

  // Scenario B: Slow human typing (e.g., 200ms per character) -> should time out and reset buffer
  handler.reset();
  const humanInput = 'HUMANTYPING';
  for (const char of humanInput) {
    currentTime += 250; // 250ms interval - slow human typing
    handler.handleKeyEvent(char, currentTime);
  }
  currentTime += 250;
  const humanRecognized = handler.handleKeyEvent('Enter', currentTime);
  // Because each key exceeded maxIntervalMs (40ms), the buffer kept resetting
  assert.strictEqual(humanRecognized, false, 'Slow human typing should not trigger high-speed wedge event');
  console.log('  ✅ Cadence filtering verified: slow manual typing correctly distinguished from hardware wedge');

  // Scenario C: Rapid second scan immediately following first
  const secondBarcode = 'JNTMY8839201948';
  for (const char of secondBarcode) {
    currentTime += 12;
    handler.handleKeyEvent(char, currentTime);
  }
  currentTime += 12;
  handler.handleKeyEvent('Enter', currentTime);

  assert.strictEqual(scannedResults.length, 2, 'Should have captured second barcode');
  assert.strictEqual(scannedResults[1], secondBarcode, 'Second scanned barcode must match');
  console.log(`  ✅ Consecutive scan immediately recognized: "${secondBarcode}"`);
  console.log('  ✅ Barcode keyboard-wedge tests passed successfully!');
}
