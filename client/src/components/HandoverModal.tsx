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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-slate-900 border border-slate-700 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-900/90">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
              <KeyRound className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Resident Pickup & Handover</h3>
              <p className="text-xs text-slate-400">Validate 4-digit PIN or QR code pass</p>
            </div>
          </div>
          <button
            onClick={handleCloseAll}
            className="p-2 text-slate-400 hover:text-white rounded-full hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Area */}
        <div className="p-6 overflow-y-auto space-y-6">
          {/* STATE 1: Completed Confirmation */}
          {completedHandover ? (
            <div className="text-center py-6 space-y-4 animate-in zoom-in-95">
              <div className="w-20 h-20 rounded-full bg-emerald-500/20 text-emerald-400 mx-auto flex items-center justify-center border border-emerald-500/30">
                <CheckCircle2 className="w-12 h-12 animate-bounce" />
              </div>
              <div>
                <h3 className="text-2xl font-black text-white">Handover Completed!</h3>
                <p className="text-xs text-emerald-300 mt-1">Storage slot has been released back into inventory.</p>
              </div>

              <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800 text-left text-xs space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-400">Parcel Tracking:</span>
                  <span className="font-mono font-bold text-white">{completedHandover.tracking_number}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Resident:</span>
                  <span className="font-semibold text-slate-200">{completedHandover.resident_name}</span>
                </div>
                {completedHandover.collected_by_name && (
                  <div className="flex justify-between">
                    <span className="text-slate-400">Collected By:</span>
                    <span className="font-semibold text-indigo-300">{completedHandover.collected_by_name}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-slate-400">Status:</span>
                  <span className="font-bold text-emerald-400">Collected & Handed Over</span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleCloseAll}
                className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-2xl shadow-lg transition"
              >
                Done & Next Customer
              </button>
            </div>
          ) : verifiedParcel ? (
            /* STATE 2: Parcel Found -> Confirmation & Slot Retrieval */
            <div className="space-y-5 animate-in fade-in">
              {/* Giant Shelf Location Banner */}
              <div className="p-6 bg-gradient-to-br from-amber-500/20 via-slate-900 to-indigo-950/40 border border-amber-500/40 rounded-3xl text-center space-y-1 shadow-lg">
                <span className="text-xs uppercase font-bold tracking-widest text-amber-400 flex items-center justify-center gap-1.5">
                  <MapPin className="w-4 h-4" /> Physical Locker / Shelf Location
                </span>
                <div className="text-4xl font-mono font-black text-amber-300 tracking-wider">
                  {verifiedParcel.slot_code || 'UNASSIGNED'}
                </div>
                <p className="text-xs text-slate-400">
                  {verifiedParcel.slot_zone || 'Zone A'} • {verifiedParcel.slot_type || 'Shelf'}
                </p>
              </div>

              {/* Parcel & Resident Summary Card */}
              <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-indigo-600/30 text-indigo-300 font-bold flex items-center justify-center">
                      {verifiedParcel.resident_name?.charAt(0)}
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-white">{verifiedParcel.resident_name}</h4>
                      <p className="text-xs text-slate-400">Room {verifiedParcel.room_number}</p>
                    </div>
                  </div>
                  <span className={`px-2.5 py-1 text-xs font-bold rounded-xl border ${
                    verifiedParcel.status === 'collected'
                      ? 'bg-emerald-950/60 text-emerald-400 border-emerald-500/30'
                      : verifiedParcel.isOverdue
                      ? 'bg-rose-950/60 text-rose-400 border-rose-500/30 animate-pulse'
                      : 'bg-indigo-950/60 text-indigo-300 border-indigo-500/30'
                  }`}>
                    {verifiedParcel.status === 'collected' ? 'Already Collected' : verifiedParcel.isOverdue ? 'Overdue Pickup' : 'Ready For Handover'}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-slate-500 block">Courier</span>
                    <span className="font-semibold text-slate-200">{verifiedParcel.courier_name}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Tracking #</span>
                    <span className="font-mono text-slate-200">{verifiedParcel.tracking_number}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Waiting Time</span>
                    <span className="text-slate-300">{verifiedParcel.timeElapsedFormatted || 'Recent'}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Pickup PIN</span>
                    <span className="font-mono font-bold text-indigo-300">{verifiedParcel.pickup_pin}</span>
                  </div>
                </div>
              </div>

              {/* Proxy Collector Name Input (for roommate pickups) */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-300 flex items-center justify-between">
                  <span>Proxy Collector Name / Student ID (Optional)</span>
                  <span className="text-[10px] text-slate-500">If picked up by a roommate</span>
                </label>
                <input
                  type="text"
                  value={proxyName}
                  onChange={(e) => setProxyName(e.target.value)}
                  placeholder="e.g. Jason Lim (Roommate) or Student ID"
                  className="w-full px-4 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />

                {/* Quick Proxy Chips */}
                <div className="flex gap-2 text-[11px]">
                  {['Self (Resident)', 'Roommate', 'Course Mate'].map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setProxyName(tag === 'Self (Resident)' ? verifiedParcel.resident_name || '' : `${tag}`)}
                      className="px-2 py-0.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg transition"
                    >
                      + {tag}
                    </button>
                  ))}
                </div>
              </div>

              {/* Handover Action Buttons */}
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setVerifiedParcel(null);
                    setPinInput('');
                  }}
                  className="px-4 py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold rounded-2xl text-sm transition"
                >
                  Back
                </button>

                <button
                  type="button"
                  disabled={isCompleting || verifiedParcel.status === 'collected'}
                  onClick={handleConfirmHandover}
                  className={`flex-1 py-3.5 px-6 font-bold rounded-2xl text-sm flex items-center justify-center gap-2 shadow-xl transition active:scale-98 ${
                    verifiedParcel.status === 'collected'
                      ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      : 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white shadow-emerald-900/30'
                  }`}
                >
                  {isCompleting ? (
                    'Confirming...'
                  ) : verifiedParcel.status === 'collected' ? (
                    'Parcel Already Collected'
                  ) : (
                    <>
                      <UserCheck className="w-5 h-5" />
                      <span>Confirm Handover & Release Slot</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          ) : (
            /* STATE 3: PIN Input & Fast Numeric Keypad */
            <div className="space-y-6">
              {/* PIN Screen Indicator */}
              <div className="flex flex-col items-center space-y-3">
                <span className="text-xs uppercase font-bold tracking-wider text-slate-400">
                  Enter 4-Digit Pickup PIN
                </span>

                <div className="flex items-center gap-3">
                  {[0, 1, 2, 3].map((idx) => {
                    const digit = pinInput[idx];
                    return (
                      <div
                        key={idx}
                        className={`w-14 h-16 rounded-2xl border-2 flex items-center justify-center text-3xl font-mono font-black transition-all ${
                          digit
                            ? 'border-indigo-500 bg-indigo-950/40 text-white shadow-[0_0_15px_rgba(99,102,241,0.25)]'
                            : 'border-slate-800 bg-slate-950 text-slate-600'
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
                <div className="p-3 bg-rose-950/50 border border-rose-500/30 rounded-xl text-xs text-rose-300 text-center flex items-center justify-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {/* Fast Numeric Keypad (for touchscreens / counter staff) */}
              <div className="grid grid-cols-3 gap-2.5 max-w-xs mx-auto">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', 'BACK'].map((btn) => (
                  <button
                    key={btn}
                    type="button"
                    onClick={() => handleKeypadPress(btn)}
                    className={`h-14 rounded-2xl text-xl font-bold transition duration-150 active:scale-95 flex items-center justify-center ${
                      btn === 'C'
                        ? 'bg-rose-950/40 text-rose-300 hover:bg-rose-900/60 border border-rose-800/40 text-base'
                        : btn === 'BACK'
                        ? 'bg-slate-800 text-slate-300 hover:bg-slate-700 text-base'
                        : 'bg-slate-800/80 hover:bg-indigo-600/80 text-white border border-slate-700/60 shadow-md'
                    }`}
                  >
                    {btn === 'BACK' ? '⌫' : btn}
                  </button>
                ))}
              </div>

              {/* Divider & QR Scanner Option */}
              <div className="pt-2 border-t border-slate-800 flex items-center justify-center">
                <button
                  type="button"
                  onClick={() => setIsQrScannerOpen(true)}
                  className="flex items-center gap-2 px-6 py-3 bg-slate-800 hover:bg-slate-700 text-indigo-300 font-semibold rounded-2xl text-sm border border-slate-700/80 transition"
                >
                  <QrCode className="w-4 h-4 text-indigo-400" />
                  <span>Scan Resident Mobile QR Code</span>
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
