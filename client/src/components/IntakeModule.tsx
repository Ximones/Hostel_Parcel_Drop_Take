import React, { useState, useEffect, useRef } from 'react';
import { 
  Barcode, Camera, User, MapPin, Package, Check, Sparkles, AlertCircle, 
  Send, QrCode, Copy, CheckCheck, RefreshCw, PlusCircle, ArrowRight
} from 'lucide-react';
import { Resident, ParcelSlot, Parcel } from '../types';
import { api } from '../services/api';
import { sounds } from '../utils/soundEffects';
import { BarcodeScannerModal } from './BarcodeScannerModal';
import { QRCodeDisplay } from './QRCodeDisplay';

interface IntakeModuleProps {
  onSuccessIntake?: (newParcel: Parcel) => void;
  onOpenPassPreview?: (token: string) => void;
}

export const IntakeModule: React.FC<IntakeModuleProps> = ({
  onSuccessIntake,
  onOpenPassPreview
}) => {
  // Form State
  const [trackingNumber, setTrackingNumber] = useState('');
  const [courierName, setCourierName] = useState('Shopee Express');
  const [selectedResident, setSelectedResident] = useState<Resident | null>(null);
  const [residentSearchQuery, setResidentSearchQuery] = useState('');
  const [residentSuggestions, setResidentSuggestions] = useState<Resident[]>([]);
  const [isSearchingResidents, setIsSearchingResidents] = useState(false);
  const [showResidentDropdown, setShowResidentDropdown] = useState(false);
  
  const [selectedSlotId, setSelectedSlotId] = useState<string>('');
  const [suggestedSlot, setSuggestedSlot] = useState<ParcelSlot | null>(null);
  const [availableSlots, setAvailableSlots] = useState<ParcelSlot[]>([]);
  const [notes, setNotes] = useState('');

  // UI / Action State
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [intakeSuccessResult, setIntakeSuccessResult] = useState<{
    parcel: Parcel;
    notifications: any[];
    message: string;
  } | null>(null);
  const [copiedPin, setCopiedPin] = useState(false);

  // New resident quick modal
  const [isQuickResidentModalOpen, setIsQuickResidentModalOpen] = useState(false);
  const [newResidentForm, setNewResidentForm] = useState({
    full_name: '',
    room_number: '',
    phone_number: '',
    email: '',
    telegram_chat_id: ''
  });

  const residentSearchRef = useRef<HTMLDivElement>(null);
  const barcodeInputRef = useRef<HTMLInputElement>(null);

  const couriers = [
    { name: 'Shopee Express', color: 'from-orange-500 to-amber-500' },
    { name: 'J&T Express', color: 'from-red-600 to-rose-500' },
    { name: 'Lazada', color: 'from-blue-600 to-indigo-600' },
    { name: 'Pos Laju', color: 'from-blue-500 to-red-500' },
    { name: 'Ninja Van', color: 'from-red-700 to-neutral-800' },
    { name: 'DHL', color: 'from-yellow-400 to-amber-500' }
  ];

  // Load next available slot on mount
  useEffect(() => {
    fetchSlotSuggestions();
  }, []);

  const fetchSlotSuggestions = async () => {
    try {
      const next = await api.getNextAvailableSlot();
      setSuggestedSlot(next);
      if (next && !selectedSlotId) {
        setSelectedSlotId(next.id);
      }
      const allSlotsData = await api.getSlots({ occupied: '0' });
      setAvailableSlots(allSlotsData.slots || []);
    } catch (err) {
      console.warn('Could not fetch slot suggestions:', err);
    }
  };

  // Search residents debounce
  useEffect(() => {
    if (!residentSearchQuery.trim()) {
      setResidentSuggestions([]);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearchingResidents(true);
      try {
        const results = await api.getResidents({ search: residentSearchQuery.trim() });
        setResidentSuggestions(results);
        setShowResidentDropdown(true);
      } catch (err) {
        console.warn('Resident search failed:', err);
      } finally {
        setIsSearchingResidents(false);
      }
    }, 200);

    return () => clearTimeout(timer);
  }, [residentSearchQuery]);

  // Handle outside click for resident dropdown
  useEffect(() => {
    const handleDocClick = (e: MouseEvent) => {
      if (residentSearchRef.current && !residentSearchRef.current.contains(e.target as Node)) {
        setShowResidentDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleDocClick);
    return () => document.removeEventListener('mousedown', handleDocClick);
  }, []);

  const handleBarcodeCaptured = (scannedCode: string) => {
    sounds.playScanSuccess();
    setTrackingNumber(scannedCode);
    setIsScannerOpen(false);

    // Auto-detect courier from prefix
    const upper = scannedCode.toUpperCase();
    if (upper.startsWith('SPX')) setCourierName('Shopee Express');
    else if (upper.startsWith('JNT') || upper.startsWith('JT')) setCourierName('J&T Express');
    else if (upper.startsWith('LZD') || upper.startsWith('MY')) setCourierName('Lazada');
    else if (upper.startsWith('POS') || upper.startsWith('EM')) setCourierName('Pos Laju');
    else if (upper.startsWith('DHL') || upper.startsWith('JD')) setCourierName('DHL');
  };

  const handleSelectResident = (resident: Resident) => {
    setSelectedResident(resident);
    setResidentSearchQuery('');
    setShowResidentDropdown(false);
  };

  const handleCreateResident = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newResidentForm.full_name || !newResidentForm.room_number || !newResidentForm.email) {
      alert('Please fill out Name, Room Number, and Email');
      return;
    }

    try {
      const created = await api.createResident(newResidentForm);
      setSelectedResident(created);
      setIsQuickResidentModalOpen(false);
      setNewResidentForm({
        full_name: '',
        room_number: '',
        phone_number: '',
        email: '',
        telegram_chat_id: ''
      });
      sounds.playScanSuccess();
    } catch (err: any) {
      alert(err.message || 'Failed to create resident');
    }
  };

  const handleSubmitIntake = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!trackingNumber.trim()) {
      sounds.playError();
      alert('Please scan or enter a tracking number.');
      barcodeInputRef.current?.focus();
      return;
    }

    if (!selectedResident) {
      sounds.playError();
      alert('Please select a resident to match with this parcel.');
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await api.intakeParcel({
        tracking_number: trackingNumber.trim(),
        courier_name: courierName,
        resident_id: selectedResident.id,
        slot_id: selectedSlotId || undefined,
        notes: notes.trim() || undefined,
        staff_intake_user_id: 'counter_desk_staff'
      });

      sounds.playHandoverSuccess();
      setIntakeSuccessResult(result);
      if (onSuccessIntake) {
        onSuccessIntake(result.parcel);
      }

      // Reset form
      setTrackingNumber('');
      setSelectedResident(null);
      setNotes('');
      fetchSlotSuggestions();
    } catch (err: any) {
      sounds.playError();
      alert(err.message || 'Intake failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const copyPinToClipboard = (pin: string) => {
    navigator.clipboard.writeText(pin);
    setCopiedPin(true);
    setTimeout(() => setCopiedPin(false), 2000);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in duration-300">
      {/* Module Title Banner */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 p-6 bg-gradient-to-r from-indigo-900/60 via-slate-900 to-slate-900/90 rounded-3xl border border-indigo-500/20 shadow-xl backdrop-blur-md">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider bg-indigo-500/20 text-indigo-300 rounded-full border border-indigo-500/30">
              Module A
            </span>
            <span className="flex items-center gap-1.5 text-xs text-emerald-400 font-medium">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              Counter Check-In Ready
            </span>
          </div>
          <h2 className="text-2xl font-bold text-white tracking-tight">Parcel Intake & Dispatch</h2>
          <p className="text-sm text-slate-300">
            Scan barcode, assign a physical locker slot, and automatically notify the resident.
          </p>
        </div>

        {/* USB Scanner Wedge Status Badge */}
        <div className="flex items-center gap-2 px-3 py-2 bg-slate-800/80 rounded-2xl border border-slate-700 text-xs text-slate-300 shadow-inner">
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-[0_0_8px_#10b981]" />
          <div>
            <span className="font-semibold text-white block">USB Barcode Gun</span>
            <span className="text-[10px] text-slate-400">Keyboard wedge listener active</span>
          </div>
        </div>
      </div>

      {/* Main Intake Card */}
      <form onSubmit={handleSubmitIntake} className="p-6 md:p-8 bg-slate-900/90 rounded-3xl border border-slate-800 shadow-2xl backdrop-blur-md space-y-8">
        {/* Step 1: Barcode Capture */}
        <div className="space-y-3">
          <label className="flex items-center justify-between text-sm font-semibold text-slate-200">
            <span className="flex items-center gap-2">
              <Barcode className="w-4 h-4 text-indigo-400" />
              1. Parcel Tracking Number
            </span>
            <span className="text-xs text-slate-400">Scan label or enter manually</span>
          </label>

          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <input
                ref={barcodeInputRef}
                type="text"
                data-barcode-input="true"
                value={trackingNumber}
                onChange={(e) => setTrackingNumber(e.target.value.toUpperCase())}
                placeholder="e.g. SPXMY0394827101, JNTMY8839201948..."
                className="w-full pl-4 pr-10 py-3.5 bg-slate-950/70 border border-slate-700 rounded-2xl text-white font-mono text-base tracking-wide focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition shadow-inner"
              />
              {trackingNumber && (
                <button
                  type="button"
                  onClick={() => setTrackingNumber('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                >
                  ✕
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setIsScannerOpen(true)}
              className="flex items-center justify-center gap-2 px-6 py-3.5 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white font-semibold rounded-2xl shadow-lg shadow-indigo-600/25 transition active:scale-95"
            >
              <Camera className="w-5 h-5" />
              <span>Scan Camera</span>
            </button>
          </div>

          {/* Quick test barcodes */}
          <div className="flex items-center gap-2 pt-1 text-xs text-slate-400 flex-wrap">
            <span className="font-medium text-slate-500">Quick Test Samples:</span>
            {[
              'SPXMY9923847',
              'JNTMY1029384',
              'LZDMY8834710',
              'POSLMY441029'
            ].map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => handleBarcodeCaptured(code)}
                className="px-2.5 py-0.5 bg-slate-800 hover:bg-slate-700 text-indigo-300 font-mono rounded-lg border border-slate-700/60 transition"
              >
                + {code}
              </button>
            ))}
          </div>
        </div>

        {/* Step 2: Courier Selector */}
        <div className="space-y-3">
          <label className="flex items-center gap-2 text-sm font-semibold text-slate-200">
            <Package className="w-4 h-4 text-indigo-400" />
            2. Courier / Delivery Provider
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5">
            {couriers.map((c) => (
              <button
                key={c.name}
                type="button"
                onClick={() => setCourierName(c.name)}
                className={`flex flex-col items-center justify-center p-3 rounded-2xl border text-xs font-semibold transition duration-150 ${
                  courierName === c.name
                    ? 'bg-indigo-600/20 border-indigo-500 text-white shadow-md shadow-indigo-500/10'
                    : 'bg-slate-950/40 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                }`}
              >
                <div className={`w-3 h-3 rounded-full bg-gradient-to-tr ${c.color} mb-1.5`} />
                <span className="text-center truncate w-full">{c.name}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Step 3: Resident Matching (Autocomplete) */}
        <div className="space-y-3" ref={residentSearchRef}>
          <label className="flex items-center justify-between text-sm font-semibold text-slate-200">
            <span className="flex items-center gap-2">
              <User className="w-4 h-4 text-indigo-400" />
              3. Match Hostel Resident
            </span>
            <button
              type="button"
              onClick={() => setIsQuickResidentModalOpen(true)}
              className="flex items-center gap-1 text-xs text-indigo-400 hover:text-indigo-300 font-medium transition"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              Register New Resident
            </button>
          </label>

          {selectedResident ? (
            <div className="flex items-center justify-between p-4 bg-indigo-950/40 border border-indigo-500/40 rounded-2xl">
              <div className="flex items-center space-x-3">
                <div className="w-12 h-12 rounded-xl bg-indigo-600/30 border border-indigo-500/40 text-indigo-300 flex items-center justify-center text-lg font-bold">
                  {selectedResident.full_name.charAt(0)}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="text-base font-bold text-white">{selectedResident.full_name}</h4>
                    <span className="px-2 py-0.5 text-xs font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded-lg">
                      Room {selectedResident.room_number}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-slate-400 mt-0.5">
                    <span>{selectedResident.phone_number}</span>
                    <span>•</span>
                    <span>{selectedResident.email}</span>
                    {selectedResident.telegram_chat_id && (
                      <>
                        <span>•</span>
                        <span className="text-sky-400">{selectedResident.telegram_chat_id}</span>
                      </>
                    )}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedResident(null)}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl text-xs font-semibold transition"
              >
                Change
              </button>
            </div>
          ) : (
            <div className="relative">
              <input
                type="text"
                value={residentSearchQuery}
                onChange={(e) => setResidentSearchQuery(e.target.value)}
                onFocus={() => setShowResidentDropdown(true)}
                placeholder="Search resident by Room Number (e.g. B-04-12), Name, or Phone..."
                className="w-full pl-4 pr-10 py-3.5 bg-slate-950/70 border border-slate-700 rounded-2xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition shadow-inner"
              />
              <div className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 text-xs">
                {isSearchingResidents ? 'Searching...' : '🔍'}
              </div>

              {/* Autocomplete Dropdown */}
              {showResidentDropdown && residentSuggestions.length > 0 && (
                <div className="absolute top-full left-0 right-0 mt-2 bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden z-30 max-h-60 overflow-y-auto">
                  {residentSuggestions.map((r) => (
                    <div
                      key={r.id}
                      onClick={() => handleSelectResident(r)}
                      className="flex items-center justify-between p-3.5 hover:bg-indigo-950/60 cursor-pointer border-b border-slate-800 last:border-0 transition"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-indigo-500/20 text-indigo-300 font-bold flex items-center justify-center text-xs">
                          {r.full_name.charAt(0)}
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-white">{r.full_name}</p>
                          <p className="text-xs text-slate-400">
                            {r.phone_number} • {r.email}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="px-2 py-0.5 text-xs font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded-md">
                          {r.room_number}
                        </span>
                        {r.telegram_chat_id && (
                          <p className="text-[10px] text-sky-400 mt-0.5">{r.telegram_chat_id}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Step 4: Storage Slot Allocation */}
        <div className="space-y-3">
          <label className="flex items-center justify-between text-sm font-semibold text-slate-200">
            <span className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-indigo-400" />
              4. Physical Shelf / Bin Slot
            </span>
            <button
              type="button"
              onClick={fetchSlotSuggestions}
              className="flex items-center gap-1 text-xs text-slate-400 hover:text-slate-200"
            >
              <RefreshCw className="w-3 h-3" /> Refresh Slots
            </button>
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Suggested Slot Pill */}
            <div className="p-4 bg-slate-950/60 border border-slate-800 rounded-2xl flex items-center justify-between">
              <div>
                <span className="text-xs text-slate-400 block">System Suggested Slot:</span>
                <span className="text-lg font-mono font-bold text-emerald-400">
                  {suggestedSlot ? suggestedSlot.slot_code : 'Calculating...'}
                </span>
                <span className="text-xs text-slate-400 block mt-0.5">
                  {suggestedSlot ? `${suggestedSlot.zone} • ${suggestedSlot.location_type}` : 'No slot free'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => suggestedSlot && setSelectedSlotId(suggestedSlot.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                  selectedSlotId === suggestedSlot?.id
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {selectedSlotId === suggestedSlot?.id ? 'Selected' : 'Use Suggested'}
              </button>
            </div>

            {/* Manual Slot Override Select */}
            <div>
              <select
                value={selectedSlotId}
                onChange={(e) => setSelectedSlotId(e.target.value)}
                className="w-full h-full p-4 bg-slate-950/60 border border-slate-700 rounded-2xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="">-- Choose Any Available Slot --</option>
                {availableSlots.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.slot_code} ({s.zone} - {s.location_type})
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Step 5: Optional Staff Notes */}
        <div className="space-y-2">
          <label className="text-xs font-medium text-slate-400">
            Internal Staff Notes (Optional - e.g. Fragile, Heavy, Frozen, Oversized)
          </label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g. Fragile glass, large box placed on bottom shelf"
            className="w-full px-4 py-2.5 bg-slate-950/50 border border-slate-800 rounded-xl text-xs text-slate-300 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>

        {/* Action Button */}
        <div className="pt-2">
          <button
            type="submit"
            disabled={isSubmitting || !trackingNumber || !selectedResident}
            className={`w-full py-4 px-6 rounded-2xl font-bold text-base flex items-center justify-center gap-2 shadow-xl transition active:scale-98 ${
              isSubmitting || !trackingNumber || !selectedResident
                ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
                : 'bg-gradient-to-r from-emerald-600 via-teal-600 to-indigo-600 hover:from-emerald-500 hover:to-indigo-500 text-white shadow-emerald-900/30'
            }`}
          >
            {isSubmitting ? (
              <>
                <RefreshCw className="w-5 h-5 animate-spin" />
                <span>Processing Intake & Dispatches...</span>
              </>
            ) : (
              <>
                <Send className="w-5 h-5" />
                <span>Complete Intake & Dispatch Resident Notification</span>
              </>
            )}
          </button>
        </div>
      </form>

      {/* Barcode Camera Scanner Modal */}
      <BarcodeScannerModal
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        onScan={handleBarcodeCaptured}
        title="Intake Barcode Scanner"
      />

      {/* Quick Resident Creation Modal */}
      {isQuickResidentModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
          <div className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-3xl p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-white mb-1">Register New Resident</h3>
            <p className="text-xs text-slate-400 mb-4">Quick add student to university directory</p>

            <form onSubmit={handleCreateResident} className="space-y-3">
              <div>
                <label className="text-xs text-slate-300 font-medium">Student Full Name *</label>
                <input
                  type="text"
                  required
                  value={newResidentForm.full_name}
                  onChange={(e) => setNewResidentForm({ ...newResidentForm, full_name: e.target.value })}
                  placeholder="e.g. Jason Lim"
                  className="w-full mt-1 px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-slate-300 font-medium">Room Number *</label>
                  <input
                    type="text"
                    required
                    value={newResidentForm.room_number}
                    onChange={(e) => setNewResidentForm({ ...newResidentForm, room_number: e.target.value })}
                    placeholder="e.g. B-04-12"
                    className="w-full mt-1 px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-300 font-medium">Phone Number *</label>
                  <input
                    type="text"
                    required
                    value={newResidentForm.phone_number}
                    onChange={(e) => setNewResidentForm({ ...newResidentForm, phone_number: e.target.value })}
                    placeholder="e.g. +60123456789"
                    className="w-full mt-1 px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs text-slate-300 font-medium">Email Address *</label>
                <input
                  type="email"
                  required
                  value={newResidentForm.email}
                  onChange={(e) => setNewResidentForm({ ...newResidentForm, email: e.target.value })}
                  placeholder="e.g. student@university.edu"
                  className="w-full mt-1 px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white text-sm"
                />
              </div>

              <div>
                <label className="text-xs text-slate-300 font-medium">Telegram Username (Optional)</label>
                <input
                  type="text"
                  value={newResidentForm.telegram_chat_id}
                  onChange={(e) => setNewResidentForm({ ...newResidentForm, telegram_chat_id: e.target.value })}
                  placeholder="e.g. @jason_lim"
                  className="w-full mt-1 px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white text-sm"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsQuickResidentModalOpen(false)}
                  className="flex-1 py-2.5 bg-slate-800 text-slate-300 font-medium rounded-xl text-sm hover:bg-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl text-sm"
                >
                  Save Resident
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Intake Success Modal with Tokenized PIN & QR Code */}
      {intakeSuccessResult && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-in fade-in duration-200">
          <div className="relative w-full max-w-lg bg-slate-900 border border-emerald-500/40 rounded-3xl shadow-2xl overflow-hidden p-6 md:p-8 space-y-6">
            {/* Header */}
            <div className="text-center space-y-2">
              <div className="w-16 h-16 rounded-full bg-emerald-500/20 text-emerald-400 mx-auto flex items-center justify-center border border-emerald-500/30">
                <Check className="w-8 h-8" />
              </div>
              <h3 className="text-2xl font-bold text-white">Intake Logged & Dispatched!</h3>
              <p className="text-xs text-emerald-300">
                Notification dispatched to {intakeSuccessResult.parcel.resident_name}
              </p>
            </div>

            {/* Tokenized Pickup Details Card */}
            <div className="p-6 bg-slate-950 border border-slate-800 rounded-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <span className="text-xs text-slate-400">Assigned Physical Slot</span>
                <span className="text-xl font-mono font-bold text-amber-400 bg-amber-950/50 px-3 py-1 rounded-xl border border-amber-500/30">
                  {intakeSuccessResult.parcel.slot_code || 'Shelf A-01'}
                </span>
              </div>

              {/* 4-digit PIN Highlight */}
              <div className="text-center py-2 bg-indigo-950/30 rounded-xl border border-indigo-500/30">
                <span className="text-xs font-semibold uppercase tracking-wider text-indigo-300 block mb-1">
                  Resident Pickup PIN
                </span>
                <div className="flex items-center justify-center gap-3">
                  <span className="text-4xl font-mono font-black tracking-widest text-white">
                    {intakeSuccessResult.parcel.pickup_pin}
                  </span>
                  <button
                    type="button"
                    onClick={() => copyPinToClipboard(intakeSuccessResult.parcel.pickup_pin)}
                    className="p-2 text-indigo-400 hover:text-white rounded-lg hover:bg-indigo-900/50 transition"
                    title="Copy PIN"
                  >
                    {copiedPin ? <CheckCheck className="w-5 h-5 text-emerald-400" /> : <Copy className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              {/* QR Code */}
              <div className="flex justify-center pt-2">
                <QRCodeDisplay value={intakeSuccessResult.parcel.pickup_qr_token} size={150} />
              </div>

              {/* Summary meta */}
              <div className="grid grid-cols-2 gap-2 text-xs text-slate-400 pt-2 border-t border-slate-800">
                <div>
                  <span className="block text-slate-500">Resident</span>
                  <span className="font-semibold text-slate-200">
                    {intakeSuccessResult.parcel.resident_name} (Rm {intakeSuccessResult.parcel.room_number})
                  </span>
                </div>
                <div>
                  <span className="block text-slate-500">Tracking</span>
                  <span className="font-mono text-slate-200">{intakeSuccessResult.parcel.tracking_number}</span>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={() => {
                  if (onOpenPassPreview) {
                    onOpenPassPreview(intakeSuccessResult.parcel.pickup_qr_token);
                  }
                }}
                className="flex-1 py-3 px-4 bg-indigo-600/30 hover:bg-indigo-600/50 border border-indigo-500/40 text-indigo-200 font-semibold rounded-xl text-sm flex items-center justify-center gap-2 transition"
              >
                <QrCode className="w-4 h-4" />
                <span>View Resident Mobile Pass</span>
              </button>

              <button
                type="button"
                onClick={() => setIntakeSuccessResult(null)}
                className="flex-1 py-3 px-4 bg-slate-800 hover:bg-slate-700 text-white font-semibold rounded-xl text-sm transition"
              >
                Close & Next Parcel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
