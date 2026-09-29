import crypto from 'node:crypto';
import { dbHelper } from '../db/database.js';

export class PinService {
  /**
   * Generates a 4-digit numeric PIN (1000 to 9999).
   */
  static generateRandom4DigitPin(): string {
    // Generate secure random number between 1000 and 9999
    const min = 1000;
    const max = 9999;
    const val = crypto.randomInt(min, max + 1);
    return val.toString();
  }

  /**
   * Generates a unique 4-digit PIN that is not currently assigned to any active (pending_pickup) parcel.
   * Handles collision resolution through iterative generation with safety limits.
   */
  static generateUniqueActivePin(maxAttempts = 50): string {
    for (let i = 0; i < maxAttempts; i++) {
      const pin = this.generateRandom4DigitPin();
      const existing = dbHelper.get<{ id: string }>(
        `SELECT id FROM parcels WHERE pickup_pin = ? AND status = 'pending_pickup' LIMIT 1`,
        [pin]
      );
      if (!existing) {
        return pin;
      }
    }
    // Fallback: 6-digit random PIN if high collision saturation (e.g. >8000 parcels pending)
    const fallbackPin = crypto.randomInt(100000, 999999).toString();
    return fallbackPin;
  }

  /**
   * Generates a secure unique QR token payload.
   */
  static generateQrToken(): string {
    return 'PKP-' + crypto.randomUUID();
  }
}
