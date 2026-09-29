import React, { useEffect, useRef, useState } from 'react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import { Camera, RefreshCw, X, AlertCircle, CheckCircle, Volume2, Sparkles } from 'lucide-react';
import { sounds } from '../utils/soundEffects';

interface BarcodeScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onScan: (barcode: string) => void;
  title?: string;
  expectedType?: 'barcode' | 'qr' | 'both';
}

export const BarcodeScannerModal: React.FC<BarcodeScannerModalProps> = ({
  isOpen,
  onClose,
  onScan,
  title = 'Scan Parcel Barcode / QR Code',
  expectedType = 'both'
}) => {
  const [cameras, setCameras] = useState<Array<{ id: string; label: string }>>([]);
  const [selectedCameraId, setSelectedCameraId] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [lastScanned, setLastScanned] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');

  const scannerRef = useRef<Html5Qrcode | null>(null);
  const containerId = 'interactive-barcode-reader';

  // Quick Demo Barcode triggers for counter testing without physical labels
  const sampleBarcodes = [
    { label: 'Shopee Express', code: 'SPXMY0394827101' },
    { label: 'J&T Express', code: 'JNTMY8839201948' },
    { label: 'Lazada Logistics', code: 'LZDMY5583920112' },
    { label: 'Pos Laju', code: 'POSLMY992384710' },
    { label: 'Resident Pass QR', code: 'PKP-demo-overdue-01' }
  ];

  useEffect(() => {
    if (!isOpen) {
      stopScanner();
      setLastScanned(null);
      setErrorMsg(null);
      return;
    }

    // Initialize camera listing
    Html5Qrcode.getCameras()
      .then((devices) => {
        if (devices && devices.length > 0) {
          setCameras(devices);
          // Prefer environment/back camera if available
          const backCam = devices.find(
            (d) => d.label.toLowerCase().includes('back') || d.label.toLowerCase().includes('rear') || d.label.toLowerCase().includes('environment')
          );
          setSelectedCameraId(backCam ? backCam.id : devices[0].id);
        } else {
          setErrorMsg('No optical camera devices detected. You can use the quick simulation buttons below or enter manually.');
        }
      })
      .catch((err) => {
        setErrorMsg('Camera access error: ' + (err.message || 'Permission denied'));
      });

    return () => {
      stopScanner();
    };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && selectedCameraId) {
      startScanner(selectedCameraId);
    }
  }, [selectedCameraId, isOpen]);

  const startScanner = async (cameraId: string) => {
    try {
      await stopScanner();

      const formatsToSupport = [
        Html5QrcodeSupportedFormats.CODE_128,
        Html5QrcodeSupportedFormats.CODE_39,
        Html5QrcodeSupportedFormats.EAN_13,
        Html5QrcodeSupportedFormats.EAN_8,
        Html5QrcodeSupportedFormats.QR_CODE,
        Html5QrcodeSupportedFormats.UPC_A,
        Html5QrcodeSupportedFormats.UPC_E
      ];

      const html5QrCode = new Html5Qrcode(containerId, {
        formatsToSupport,
        verbose: false
      });
      scannerRef.current = html5QrCode;

      await html5QrCode.start(
        cameraId,
        {
          fps: 15,
          qrbox: { width: 280, height: 180 },
          aspectRatio: 1.333334
        },
        (decodedText) => {
          handleSuccessfulScan(decodedText);
        },
        () => {
          // Frame decode pass (silent)
        }
      );
      setIsScanning(true);
      setErrorMsg(null);
    } catch (err: any) {
      console.warn('Camera start error:', err);
      setIsScanning(false);
      setErrorMsg(err?.message || 'Failed to start camera. Please check camera permissions in your browser.');
    }
  };

  const stopScanner = async () => {
    if (scannerRef.current && isScanning) {
      try {
        await scannerRef.current.stop();
        scannerRef.current.clear();
      } catch (err) {
        // Ignored
      }
      scannerRef.current = null;
      setIsScanning(false);
    }
  };

  const handleSuccessfulScan = (code: string) => {
    sounds.playScanSuccess();
    setLastScanned(code);
    setTimeout(() => {
      onScan(code);
      onClose();
    }, 600);
  };

  const switchCamera = () => {
    if (cameras.length > 1) {
      const currentIndex = cameras.findIndex((c) => c.id === selectedCameraId);
      const nextIndex = (currentIndex + 1) % cameras.length;
      setSelectedCameraId(cameras[nextIndex].id);
    } else {
      // Toggle facing mode
      const nextFacing = facingMode === 'environment' ? 'user' : 'environment';
      setFacingMode(nextFacing);
      startScanner({ facingMode: nextFacing } as any);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-slate-900 border border-slate-700 rounded-3xl shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-900/90">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center">
              <Camera className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-white">{title}</h3>
              <p className="text-xs text-slate-400">Aim your camera at the barcode or QR code</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-full hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Viewfinder Area */}
        <div className="relative bg-black flex flex-col items-center justify-center min-h-[300px]">
          <div id={containerId} className="w-full h-full min-h-[300px] overflow-hidden" />

          {/* Animated Laser Scanning Reticle */}
          {isScanning && !lastScanned && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="relative w-64 h-44 border-2 border-indigo-500/60 rounded-xl overflow-hidden shadow-[0_0_20px_rgba(99,102,241,0.3)]">
                {/* Corner Accents */}
                <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-indigo-400" />
                <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-indigo-400" />
                <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-indigo-400" />
                <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-indigo-400" />

                {/* Sweeping laser line */}
                <div className="absolute inset-x-0 h-0.5 bg-gradient-to-r from-transparent via-red-500 to-transparent shadow-[0_0_8px_#ef4444] animate-[bounce_2s_infinite]" />
              </div>
            </div>
          )}

          {/* Success Overlay */}
          {lastScanned && (
            <div className="absolute inset-0 bg-emerald-950/80 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center animate-in zoom-in-95">
              <div className="w-16 h-16 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center mb-3">
                <CheckCircle className="w-10 h-10 animate-bounce" />
              </div>
              <h4 className="text-xl font-bold text-white mb-1">Code Captured!</h4>
              <p className="font-mono text-emerald-300 text-sm bg-emerald-900/60 px-3 py-1 rounded-lg border border-emerald-500/30">
                {lastScanned}
              </p>
            </div>
          )}

          {/* Camera Error or No Camera Fallback */}
          {errorMsg && (
            <div className="absolute inset-0 bg-slate-900/90 flex flex-col items-center justify-center p-6 text-center">
              <AlertCircle className="w-12 h-12 text-amber-400 mb-2" />
              <p className="text-sm font-medium text-slate-200 mb-1">Camera Stream Inactive</p>
              <p className="text-xs text-slate-400 max-w-sm mb-4">{errorMsg}</p>
            </div>
          )}
        </div>

        {/* Camera Controls Bar */}
        <div className="p-4 bg-slate-950 border-t border-slate-800 space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="flex items-center gap-1.5">
              <span className={`w-2 h-2 rounded-full ${isScanning ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
              {isScanning ? 'Live Camera Feed' : 'Standby'}
            </span>

            {cameras.length > 1 && (
              <button
                onClick={switchCamera}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium transition"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Switch Camera ({cameras.length})
              </button>
            )}
          </div>

          {/* Quick Simulation Barcodes for Testing */}
          <div className="pt-2 border-t border-slate-800/80">
            <div className="flex items-center gap-1.5 mb-2">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span className="text-xs font-semibold text-slate-300">Quick Test Samples:</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {sampleBarcodes.map((item) => (
                <button
                  key={item.code}
                  onClick={() => handleSuccessfulScan(item.code)}
                  className="px-2.5 py-1 text-xs font-mono bg-slate-800/90 hover:bg-indigo-600/80 text-slate-200 hover:text-white rounded-lg border border-slate-700/60 transition"
                  title={`Simulate scan: ${item.code}`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
