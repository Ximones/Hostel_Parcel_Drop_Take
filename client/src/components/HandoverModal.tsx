import React, { useState } from 'react';
import confetti from 'canvas-confetti';
import { 
  KeyRound, QrCode, CheckCircle2, UserCheck, MapPin, 
  Clock, Package, X, AlertTriangle, ArrowRight, ShieldCheck, Sparkles 
} from 'lucide-react';
import { Parcel } from '../types';
import { api } from '../services/api';
import { sounds } from '../utils/soundEffects';
import { BarcodeScannerModal } from './BarcodeScannerModal';

interface HandoverModalProps {
  isOpen: boolean;
  onClose: () => void;
  onHandoverComplete?: (collectedParcel: Parcel) => void;
  initialParcel?: Parcel | null;
}

export const HandoverModal: React.FC<HandoverModalProps> = ({
  isOpen,
  onClose,
  onHandoverComplete,
  initialParcel = null
}) => {
  const [pinInput, setPinInput] = useState('');
  const [proxyName, setProxyName] = useState('');
  const [verifiedParcel, setVerifiedParcel] = useState<Parcel | null>(initialParcel);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isCompleting, setIsCompleting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isQrScannerOpen, setIsQrScannerOpen] = useState(false);
  const [completedHandover, setCompletedHandover] = useState<Parcel | null>(null);

  if (!isOpen) return null;

  const handleKeypadPress = (val: string) => {
    if (val === 'C') {
      setPinInput('');
      setErrorMessage(null);
    } else if (val === 'BACK') {
      setPinInput((prev) => prev.slice(0, -1));
      setErrorMessage(null);
    } else if (pinInput.length < 6) {
      const nextPin = pinInput + val;
      setPinInput(nextPin);
      setErrorMessage(null);
      // Auto verify when 4 digits reached
      if (nextPin.length === 4) {
        verifyCredentials({ pin: nextPin });
      }
    }
  };

  const verifyCredentials = async (creds: { pin?: string; qr_token?: string; tracking_number?: string }) => {
    setIsVerifying(true);
    setErrorMessage(null);
    try {
      const result = await api.verifyParcel(creds);
      if (result.success && result.parcel) {
        sounds.playScanSuccess();
        setVerifiedParcel(result.parcel);
      } else {
        sounds.playError();
        setErrorMessage('Parcel not found or invalid PIN/QR token.');
      }
    } catch (err: any) {
      sounds.playError();
      setErrorMessage(err.message || 'Verification failed.');
    } finally {
      setIsVerifying(false);
    }
  };

  const handleQrScanned = (scannedToken: string) => {
    setIsQrScannerOpen(false);
    verifyCredentials({ qr_token: scannedToken });
  };

  const handleConfirmHandover = async () => {
    if (!verifiedParcel) return;

    setIsCompleting(true);
    try {
      const result = await api.handoverParcel({
        parcel_id: verifiedParcel.id,
        collected_by_name: proxyName.trim() || undefined,
        staff_handover_user_id: 'counter_desk_staff'
      });

      // Confetti & Audio
      sounds.playHandoverSuccess();
      confetti({
        particleCount: 120,
        spread: 80,
        origin: { y: 0.6 }
      });

      setCompletedHandover(result.parcel);
      if (onHandoverComplete) {
        onHandoverComplete(result.parcel);
      }
    } catch (err: any) {
      sounds.playError();
      setErrorMessage(err.message || 'Failed to complete handover.');
    } finally {
      setIsCompleting(false);
    }
  };

  const handleCloseAll = () => {
    setPinInput('');
    setProxyName('');
    setVerifiedParcel(null);
    setErrorMessage(null);
    setCompletedHandover(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/20 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-white">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center">
              <KeyRound className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Resident Pickup & Handover</h3>
              <p className="text-xs text-slate-400">Validate 4-digit PIN or QR pickup pass</p>
            </div>
          </div>
          <button
            onClick={handleCloseAll}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Area */}
        <div className="p-6 overflow-y-auto space-y-5">
          {/* STATE 1: Completed Confirmation */}
          {completedHandover ? (
            <div className="text-center py-4 space-y-4">
              <div className="w-14 h-14 rounded-full bg-emerald-50 text-emerald-600 mx-auto flex items-center justify-center border border-emerald-100">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-slate-900">Handover Completed</h3>
                <p className="text-xs text-slate-500 mt-0.5">Physical storage slot has been freed back into inventory.</p>
              </div>

              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-left text-xs space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-500">Parcel Tracking:</span>
                  <span className="font-mono font-semibold text-slate-900">{completedHandover.tracking_number}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Resident:</span>
                  <span className="font-medium text-slate-800">{completedHandover.resident_name}</span>
                </div>
                {completedHandover.collected_by_name && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">Collected By:</span>
                    <span className="font-medium text-slate-800">{completedHandover.collected_by_name}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-slate-500">Status:</span>
                  <span className="font-semibold text-emerald-600">Collected & Handed Over</span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleCloseAll}
                className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-medium rounded-xl text-xs shadow-sm transition"
              >
                Done & Next Customer
              </button>
            </div>
          ) : verifiedParcel ? (
            /* STATE 2: Parcel Found -> Confirmation & Slot Retrieval */
            <div className="space-y-5">
              {/* Giant Shelf Location Banner */}
              <div className="p-6 bg-emerald-50/60 border-2 border-emerald-400/80 rounded-2xl text-center space-y-1.5 shadow-sm">
                <span className="text-xs uppercase font-bold tracking-widest text-emerald-800 flex items-center justify-center gap-1.5">
                  <MapPin className="w-4 h-4 text-emerald-600" /> Physical Shelf / Bin Location
                </span>
                <div className="text-4xl sm:text-5xl font-mono font-black text-slate-900 tracking-wider">
                  {verifiedParcel.slot_code || 'UNASSIGNED'}
                </div>
                <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/90 border border-emerald-200 rounded-full text-xs font-semibold text-emerald-900">
                  <span>Zone {verifiedParcel.slot_zone || 'A'}</span>
                  <span>•</span>
                  <span>{verifiedParcel.slot_type || 'Standard Shelf'}</span>
                </div>
              </div>

              {/* Parcel & Resident Summary Card */}
              <div className="p-4 bg-white rounded-xl border border-slate-200 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-slate-900 text-white font-bold flex items-center justify-center text-xs">
                      {verifiedParcel.resident_name?.charAt(0)}
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">{verifiedParcel.resident_name}</h4>
                      <p className="text-xs text-slate-500 font-medium">Room {verifiedParcel.room_number}</p>
                    </div>
                  </div>
                  <span className={`px-2.5 py-1 text-xs font-semibold rounded-lg border ${
                    verifiedParcel.status === 'collected'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : verifiedParcel.isOverdue
                      ? 'bg-rose-50 text-rose-700 border-rose-200'
                      : 'bg-slate-100 text-slate-700 border-slate-200'
                  }`}>
                    {verifiedParcel.status === 'collected' ? 'Already Collected' : verifiedParcel.isOverdue ? 'Overdue Pickup' : 'Ready For Handover'}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-slate-400 text-[11px] block">Courier</span>
                    <span className="font-semibold text-slate-800 text-sm">{verifiedParcel.courier_name}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[11px] block">Tracking #</span>
                    <span className="font-mono font-medium text-slate-800 text-xs">{verifiedParcel.tracking_number}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[11px] block">Waiting Time</span>
                    <span className="text-slate-600 font-medium">{verifiedParcel.timeElapsedFormatted || 'Recent'}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[11px] block">Pickup PIN</span>
                    <span className="font-mono font-bold text-slate-900 text-sm">{verifiedParcel.pickup_pin}</span>
                  </div>
                </div>
              </div>

              {/* Proxy Collector Name Input (for roommate pickups) */}
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-600 flex items-center justify-between">
                  <span>Proxy Collector Name (Optional)</span>
                  <span className="text-[11px] text-slate-400">If collected by roommate</span>
                </label>
                <input
                  type="text"
                  value={proxyName}
                  onChange={(e) => setProxyName(e.target.value)}
                  placeholder="e.g. Jason Lim (Roommate)"
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400"
                />

                {/* Quick Proxy Chips */}
                <div className="flex gap-1.5 text-xs">
                  {['Self (Resident)', 'Roommate', 'Course Mate'].map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setProxyName(tag === 'Self (Resident)' ? verifiedParcel.resident_name || '' : `${tag}`)}
                      className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-medium transition"
                    >
                      + {tag}
                    </button>
                  ))}
                </div>
              </div>

              {/* Handover Action Buttons */}
              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setVerifiedParcel(null);
                    setPinInput('');
                  }}
                  className="px-5 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl text-xs transition"
                >
                  Back
                </button>

                <button
                  type="button"
                  disabled={isCompleting || verifiedParcel.status === 'collected'}
                  onClick={handleConfirmHandover}
                  className={`flex-1 py-3 px-6 font-bold rounded-xl text-sm flex items-center justify-center gap-2 shadow-md transition active:scale-[0.99] ${
                    verifiedParcel.status === 'collected'
                      ? 'bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200'
                      : 'bg-slate-900 hover:bg-slate-800 text-white'
                  }`}
                >
                  {isCompleting ? (
                    'Confirming...'
                  ) : verifiedParcel.status === 'collected' ? (
                    'Parcel Already Collected'
                  ) : (
                    <>
                      <UserCheck className="w-5 h-5 text-emerald-400" />
                      <span>Confirm Handover & Free Slot</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          ) : (
            /* STATE 3: PIN Input & Generous Tactile Numeric Keypad */
            <div className="space-y-6">
              {/* PIN Screen Indicator */}
              <div className="flex flex-col items-center space-y-3">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Enter 4-Digit Pickup PIN
                </span>

                <div className="flex items-center gap-3">
                  {[0, 1, 2, 3].map((idx) => {
                    const digit = pinInput[idx];
                    return (
                      <div
                        key={idx}
                        className={`w-14 h-16 sm:w-16 sm:h-20 rounded-2xl border-2 flex items-center justify-center text-3xl font-mono font-black transition-all ${
                          digit
                            ? 'border-slate-900 bg-slate-900 text-white shadow-md scale-105'
                            : 'border-slate-200 bg-slate-50 text-slate-300'
                        }`}
                      >
                        {digit || '•'}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Error Message */}
              {errorMessage && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 text-center flex items-center justify-center gap-2 font-medium">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {/* Generous Touch-Friendly Numeric Keypad */}
              <div className="grid grid-cols-3 gap-2.5 max-w-sm mx-auto">
                {[
                  { key: '1', sub: '' },
                  { key: '2', sub: 'ABC' },
                  { key: '3', sub: 'DEF' },
                  { key: '4', sub: 'GHI' },
                  { key: '5', sub: 'JKL' },
                  { key: '6', sub: 'MNO' },
                  { key: '7', sub: 'PQRS' },
                  { key: '8', sub: 'TUV' },
                  { key: '9', sub: 'WXYZ' },
                  { key: 'C', sub: 'CLEAR' },
                  { key: '0', sub: '+' },
                  { key: 'BACK', sub: 'DELETE' }
                ].map(({ key, sub }) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleKeypadPress(key)}
                    className={`h-15 sm:h-16 rounded-2xl font-bold transition duration-150 active:scale-95 flex flex-col items-center justify-center shadow-xs ${
                      key === 'C'
                        ? 'bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200'
                        : key === 'BACK'
                        ? 'bg-slate-100 text-slate-800 hover:bg-slate-200 border border-slate-200'
                        : 'bg-white hover:bg-slate-50 text-slate-900 border border-slate-200/90 hover:border-slate-400'
                    }`}
                  >
                    <span className="text-xl sm:text-2xl leading-none">
                      {key === 'BACK' ? '⌫' : key}
                    </span>
                    {sub && (
                      <span className="text-[9px] font-medium tracking-widest text-slate-400 uppercase mt-0.5">
                        {sub}
                      </span>
                    )}
                  </button>
                ))}
              </div>

              {/* Divider & QR Scanner Option */}
              <div className="pt-2 border-t border-slate-100 flex items-center justify-center">
                <button
                  type="button"
                  onClick={() => setIsQrScannerOpen(true)}
                  className="flex items-center gap-2 px-5 py-2.5 bg-slate-50 hover:bg-slate-100 text-slate-800 font-semibold rounded-xl text-xs border border-slate-200 shadow-xs transition"
                >
                  <QrCode className="w-4 h-4 text-slate-700" />
                  <span>Scan Resident QR Pass</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* QR Scanner Modal for Resident Pickup Pass */}
      <BarcodeScannerModal
        isOpen={isQrScannerOpen}
        onClose={() => setIsQrScannerOpen(false)}
        onScan={handleQrScanned}
        title="Scan Resident Pickup QR Pass"
        expectedType="qr"
      />
    </div>
  );
};
