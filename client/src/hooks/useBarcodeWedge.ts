import { useEffect, useRef } from 'react';
import { sounds } from '../utils/soundEffects';

interface UseBarcodeWedgeOptions {
  onScan: (barcode: string) => void;
  enabled?: boolean;
  maxIntervalMs?: number;
  minBarcodeLength?: number;
}

export function useBarcodeWedge({
  onScan,
  enabled = true,
  maxIntervalMs = 50,
  minBarcodeLength = 5
}: UseBarcodeWedgeOptions) {
  const bufferRef = useRef<string>('');
  const lastKeyTimeRef = useRef<number>(0);

  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't intercept if user is typing in regular textarea or input, EXCEPT if it's explicitly barcode input
      const target = e.target as HTMLElement;
      const isInput = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA';
      const isBarcodeInput = target.getAttribute('data-barcode-input') === 'true';

      if (isInput && !isBarcodeInput) {
        return;
      }

      const now = performance.now();
      const elapsed = lastKeyTimeRef.current > 0 ? now - lastKeyTimeRef.current : 0;
      lastKeyTimeRef.current = now;

      if (e.key === 'Enter') {
        if (bufferRef.current.length >= minBarcodeLength) {
          e.preventDefault();
          const scannedCode = bufferRef.current.trim();
          bufferRef.current = '';
          lastKeyTimeRef.current = 0;
          sounds.playScanSuccess();
          onScan(scannedCode);
        } else {
          bufferRef.current = '';
        }
        return;
      }

      // If key gap exceeded wedge threshold, reset buffer
      if (elapsed > maxIntervalMs && bufferRef.current.length > 0) {
        bufferRef.current = '';
      }

      if (e.key.length === 1) {
        bufferRef.current += e.key;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [enabled, onScan, maxIntervalMs, minBarcodeLength]);
}
