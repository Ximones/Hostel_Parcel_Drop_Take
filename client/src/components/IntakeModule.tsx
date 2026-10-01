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
  const [scanFlash, setScanFlash] = useState(false);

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
    { name: 'Shopee Express', code: 'SPX', color: 'bg-amber-500', border: 'border-amber-200' },
    { name: 'J&T Express', code: 'J&T', color: 'bg-red-500', border: 'border-red-200' },
    { name: 'Lazada', code: 'LZD', color: 'bg-blue-600', border: 'border-blue-200' },
    { name: 'Pos Laju', code: 'POS', color: 'bg-rose-500', border: 'border-rose-200' },
    { name: 'Ninja Van', code: 'NV', color: 'bg-neutral-800', border: 'border-neutral-200' },
    { name: 'DHL', code: 'DHL', color: 'bg-yellow-500', border: 'border-yellow-200' },
    { name: 'Other Courier', code: 'BOX', color: 'bg-slate-700', border: 'border-slate-200' }
  ];

  // Load next available slot and auto-focus barcode input on mount
  useEffect(() => {
    fetchSlotSuggestions();
    barcodeInputRef.current?.focus();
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
    setScanFlash(true);
    setTimeout(() => setScanFlash(false), 1200);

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
      setTimeout(() => barcodeInputRef.current?.focus(), 150);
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
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Module Title Banner */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 p-6 bg-white rounded-2xl border border-slate-200/80 shadow-sm">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider bg-slate-100 text-slate-700 rounded-md">
              Intake Counter
            </span>
            <span className="flex items-center gap-1.5 text-xs text-emerald-600 font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              Scanner Ready
            </span>
          </div>
          <h2 className="text-xl font-semibold text-slate-900 tracking-tight">Parcel Intake & Dispatch</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Scan barcode, allocate a physical shelf slot, and trigger multi-channel student notification.
          </p>
        </div>

        {/* USB Scanner Wedge Status Badge */}
        <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-600">
          <div className="w-2 h-2 rounded-full bg-emerald-500" />
          <div>
            <span className="font-medium text-slate-800 block text-xs">USB Barcode Gun</span>
            <span className="text-[10px] text-slate-400">Keyboard wedge listener active</span>
          </div>
        </div>
      </div>

      {/* Main Intake Card */}
      <form onSubmit={handleSubmitIntake} className="p-6 md:p-8 bg-white rounded-2xl border border-slate-200/80 shadow-sm space-y-7">
        {/* Step 1: Barcode Capture */}
        <div className="space-y-2.5">
          <label className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-700">
            <span className="flex items-center gap-2">
              <Barcode className="w-4 h-4 text-slate-700" />
              <span>1. Parcel Tracking Number</span>
              <span className="px-1.5 py-0.2 text-[10px] font-mono bg-slate-100 text-slate-600 rounded border border-slate-200">
                F1
              </span>
            </span>
            <span className="text-[11px] font-normal text-slate-400">Scan label or enter manually</span>
          </label>

          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <input
                ref={barcodeInputRef}
                type="text"
                data-barcode-input="true"
                value={trackingNumber}
                onChange={(e) => setTrackingNumber(e.target.value.toUpperCase())}
                placeholder="Scan or enter barcode (e.g. SPXMY0394827101, JNTMY8839201948...)"
                className={`w-full pl-4 pr-10 py-3.5 bg-white border rounded-xl text-slate-900 font-mono text-base font-bold tracking-wider transition-all duration-300 ${
                  scanFlash
                    ? 'ring-4 ring-emerald-500/40 border-emerald-500 bg-emerald-50/30'
                    : 'border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400'
                }`}
              />
              {trackingNumber && (
                <button
                  type="button"
                  onClick={() => {
                    setTrackingNumber('');
                    barcodeInputRef.current?.focus();
                  }}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-sm p-1"
                >
                  ✕
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setIsScannerOpen(true)}
              className="flex items-center justify-center gap-2 px-5 py-3.5 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm rounded-xl shadow-sm transition active:scale-95 shrink-0"
            >
              <Camera className="w-4 h-4" />
              <span>Scan Camera</span>
            </button>
          </div>

          {/* Quick test barcodes */}
          <div className="flex items-center gap-1.5 pt-1 text-xs text-slate-500 flex-wrap">
            <span className="text-[11px] font-medium text-slate-400">Quick Test Samples:</span>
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
                className="px-2.5 py-1 bg-slate-50 hover:bg-slate-100 text-slate-700 font-mono text-xs rounded-lg border border-slate-200 transition"
              >
                + {code}
              </button>
            ))}
          </div>
        </div>

        {/* Step 2: Visual Courier Brand Tiles */}
        <div className="space-y-2.5">
          <label className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-700">
            <Package className="w-4 h-4 text-slate-700" />
            <span>2. Courier / Logistics Provider</span>
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
            {couriers.map((c) => {
              const isSelected = courierName === c.name;
              return (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => setCourierName(c.name)}
                  className={`p-3 rounded-2xl border-2 flex flex-col items-center justify-center gap-1.5 transition duration-150 active:scale-95 text-center ${
                    isSelected
                      ? 'border-slate-900 bg-slate-900 text-white shadow-md'
                      : 'border-slate-200/90 bg-white hover:border-slate-300 text-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <span className={`w-2.5 h-2.5 rounded-full ${c.color}`} />
                    <span className="font-mono text-xs font-bold">{c.code}</span>
                  </div>
                  <span className="text-[11px] font-medium truncate max-w-full leading-tight">
                    {c.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 3: Resident Matching (Autocomplete) */}
        <div className="space-y-2.5" ref={residentSearchRef}>
          <label className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-700">
            <span className="flex items-center gap-2">
              <User className="w-4 h-4 text-slate-700" />
              <span>3. Match Hostel Resident</span>
            </span>
            <button
              type="button"
              onClick={() => setIsQuickResidentModalOpen(true)}
              className="flex items-center gap-1.5 text-xs text-slate-700 hover:text-slate-900 font-semibold transition"
            >
              <PlusCircle className="w-4 h-4" />
              Register New Resident
            </button>
          </label>

          {selectedResident ? (
            <div className="flex items-center justify-between p-4 bg-slate-50 border-2 border-slate-200/90 rounded-2xl">
              <div className="flex items-center space-x-3.5">
                <div className="w-11 h-11 rounded-xl bg-slate-900 text-white flex items-center justify-center text-sm font-bold shadow-xs">
                  {selectedResident.full_name.charAt(0)}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-bold text-slate-900">{selectedResident.full_name}</h4>
                    <span className="px-2.5 py-0.5 text-xs font-bold bg-white text-slate-800 border border-slate-200 rounded-lg">
                      Room {selectedResident.room_number}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-500 mt-0.5">
                    <span>{selectedResident.phone_number}</span>
                    <span>•</span>
                    <span>{selectedResident.email}</span>
                    {selectedResident.telegram_chat_id && (
                      <>
                        <span>•</span>
                        <span className="text-slate-700 font-medium">{selectedResident.telegram_chat_id}</span>
                      </>
                    )}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedResident(null)}
                className="px-3.5 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-xl text-xs font-semibold transition shadow-xs"
              >
                Change Resident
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
                className="w-full pl-4 pr-10 py-3 bg-white border border-slate-200 rounded-xl text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 transition"
              />
              <div className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm">
                {isSearchingResidents ? <RefreshCw className="w-4 h-4 animate-spin text-slate-500" /> : '🔍'}
              </div>

              {/* Autocomplete Dropdown */}
              {showResidentDropdown && residentSuggestions.length > 0 && (
                <div className="absolute top-full left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden z-30 max-h-64 overflow-y-auto">
                  {residentSuggestions.map((r) => (
                    <div
                      key={r.id}
                      onClick={() => handleSelectResident(r)}
                      className="flex items-center justify-between p-3.5 hover:bg-slate-50 cursor-pointer border-b border-slate-100 last:border-0 transition"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-700 font-bold flex items-center justify-center text-xs">
                          {r.full_name.charAt(0)}
                        </div>
                        <div>
                          <p className="text-xs font-bold text-slate-900">{r.full_name}</p>
                          <p className="text-[11px] text-slate-500">
                            {r.phone_number} • {r.email}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="px-2 py-0.5 text-xs font-bold bg-slate-100 text-slate-800 rounded-md border border-slate-200">
                          {r.room_number}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Step 4: Storage Slot Allocation (Giant Shelf Ticket) */}
        <div className="space-y-2.5">
          <label className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-700">
            <span className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-slate-700" />
              <span>4. Physical Storage Shelf Allocation</span>
            </span>
            <button
              type="button"
              onClick={fetchSlotSuggestions}
              className="flex items-center gap-1.5 text-xs text-slate-600 hover:text-slate-900 font-medium"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Refresh Available Slots
            </button>
          </label>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Giant Shelf Allocation Ticket */}
            <div className="md:col-span-2 p-5 bg-emerald-50/50 border-2 border-emerald-400/80 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="space-y-1 text-center sm:text-left">
                <span className="text-[11px] font-bold uppercase tracking-widest text-emerald-800 flex items-center justify-center sm:justify-start gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-emerald-600" /> Recommended Shelf Bin
                </span>
                <div className="text-4xl sm:text-5xl font-mono font-black text-slate-900 tracking-wider">
                  {suggestedSlot ? suggestedSlot.slot_code : 'Finding Slot...'}
                </div>
                <p className="text-xs text-slate-600 font-medium">
                  {suggestedSlot ? `Zone ${suggestedSlot.zone} • ${suggestedSlot.location_type} Bin` : 'No slot free'}
                </p>
                {/* Visual Zone Mini-Grid */}
                <div className="flex items-center justify-center sm:justify-start gap-1.5 pt-1">
                  {['A', 'B', 'C', 'D'].map((z) => (
                    <span
                      key={z}
                      className={`px-2 py-0.5 text-[10px] font-bold rounded-md transition ${
                        suggestedSlot?.zone === z
                          ? 'bg-slate-900 text-white shadow-xs'
                          : 'bg-white/80 border border-slate-200 text-slate-400'
                      }`}
                    >
                      Zone {z}
                    </span>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => suggestedSlot && setSelectedSlotId(suggestedSlot.id)}
                className={`px-5 py-3 rounded-xl text-xs font-bold transition shadow-xs shrink-0 ${
                  selectedSlotId === suggestedSlot?.id
                    ? 'bg-slate-900 text-white'
                    : 'bg-white border border-slate-200 text-slate-800 hover:bg-slate-50'
                }`}
              >
                {selectedSlotId === suggestedSlot?.id ? '✓ Slot Locked' : 'Assign This Slot'}
              </button>
            </div>

            {/* Manual Override Select Card */}
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl flex flex-col justify-center space-y-2">
              <label className="text-[11px] font-semibold text-slate-600">Manual Slot Override:</label>
              <select
                value={selectedSlotId}
                onChange={(e) => setSelectedSlotId(e.target.value)}
                className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-slate-900 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400"
              >
                <option value="">-- Choose Different Slot --</option>
                {availableSlots.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.slot_code} ({s.zone} - {s.location_type})
                  </option>
                ))}
              </select>
              <p className="text-[10px] text-slate-400">
                {availableSlots.length} vacant shelf slot{availableSlots.length !== 1 ? 's' : ''} available
              </p>
            </div>
          </div>
        </div>

        {/* Step 5: Optional Staff Notes */}
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-slate-600">
            Internal Staff Notes (Optional - e.g. Fragile, Heavy Box, Bulky)
          </label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g. Fragile glass, large box placed on bottom shelf"
            className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400"
          />
        </div>

        {/* Primary Action Button */}
        <div className="pt-2">
          <button
            type="submit"
            disabled={isSubmitting || !trackingNumber || !selectedResident}
            className={`w-full py-4 px-6 rounded-2xl font-bold text-base flex items-center justify-center gap-2.5 shadow-md transition active:scale-[0.99] ${
              isSubmitting || !trackingNumber || !selectedResident
                ? 'bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200'
                : 'bg-slate-900 hover:bg-slate-800 text-white'
            }`}
          >
            {isSubmitting ? (
              <>
                <RefreshCw className="w-5 h-5 animate-spin" />
                <span>Processing Intake...</span>
              </>
            ) : (
              <>
                <Send className="w-5 h-5" />
                <span>Complete Intake & Dispatch Notification</span>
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/20 backdrop-blur-sm">
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 shadow-xl space-y-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">Register New Resident</h3>
              <p className="text-xs text-slate-500">Quick add student to university directory</p>
            </div>

            <form onSubmit={handleCreateResident} className="space-y-3">
              <div>
                <label className="text-xs text-slate-700 font-medium">Student Full Name *</label>
                <input
                  type="text"
                  required
                  value={newResidentForm.full_name}
                  onChange={(e) => setNewResidentForm({ ...newResidentForm, full_name: e.target.value })}
                  placeholder="e.g. Jason Lim"
                  className="w-full mt-1 px-3 py-2 bg-white border border-slate-200 rounded-xl text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-slate-700 font-medium">Room Number *</label>
                  <input
                    type="text"
                    required
                    value={newResidentForm.room_number}
                    onChange={(e) => setNewResidentForm({ ...newResidentForm, room_number: e.target.value })}
                    placeholder="e.g. B-04-12"
                    className="w-full mt-1 px-3 py-2 bg-white border border-slate-200 rounded-xl text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-700 font-medium">Phone Number *</label>
                  <input
                    type="text"
                    required
                    value={newResidentForm.phone_number}
                    onChange={(e) => setNewResidentForm({ ...newResidentForm, phone_number: e.target.value })}
                    placeholder="e.g. +60123456789"
                    className="w-full mt-1 px-3 py-2 bg-white border border-slate-200 rounded-xl text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs text-slate-700 font-medium">Email Address *</label>
                <input
                  type="email"
                  required
                  value={newResidentForm.email}
                  onChange={(e) => setNewResidentForm({ ...newResidentForm, email: e.target.value })}
                  placeholder="e.g. student@university.edu"
                  className="w-full mt-1 px-3 py-2 bg-white border border-slate-200 rounded-xl text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400"
                />
              </div>

              <div>
                <label className="text-xs text-slate-700 font-medium">Telegram Username (Optional)</label>
                <input
                  type="text"
                  value={newResidentForm.telegram_chat_id}
                  onChange={(e) => setNewResidentForm({ ...newResidentForm, telegram_chat_id: e.target.value })}
                  placeholder="e.g. @jason_lim"
                  className="w-full mt-1 px-3 py-2 bg-white border border-slate-200 rounded-xl text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsQuickResidentModalOpen(false)}
                  className="flex-1 py-2 bg-slate-100 text-slate-700 font-medium rounded-xl text-xs hover:bg-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 bg-slate-900 hover:bg-slate-800 text-white font-medium rounded-xl text-xs"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/20 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden p-6 space-y-5">
            {/* Header */}
            <div className="text-center space-y-1.5">
              <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 mx-auto flex items-center justify-center border border-emerald-100">
                <Check className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-semibold text-slate-900">Intake Logged & Dispatched</h3>
              <p className="text-xs text-slate-500">
                Pickup notice sent to {intakeSuccessResult.parcel.resident_name}
              </p>
            </div>

            {/* Tokenized Pickup Details Card */}
            <div className="p-4 bg-slate-50 border border-slate-200/80 rounded-xl space-y-3">
              <div className="flex items-center justify-between border-b border-slate-200/60 pb-2.5">
                <span className="text-xs text-slate-500">Assigned Locker Slot</span>
                <span className="text-sm font-mono font-semibold text-slate-900 bg-white px-2.5 py-0.5 rounded border border-slate-200">
                  {intakeSuccessResult.parcel.slot_code || 'Shelf A-01'}
                </span>
              </div>

              {/* 4-digit PIN Highlight */}
              <div className="text-center py-2.5 bg-white rounded-xl border border-slate-200">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 block mb-0.5">
                  One-Time Pickup PIN
                </span>
                <div className="flex items-center justify-center gap-2">
                  <span className="text-3xl font-mono font-bold tracking-widest text-slate-900">
                    {intakeSuccessResult.parcel.pickup_pin}
                  </span>
                  <button
                    type="button"
                    onClick={() => copyPinToClipboard(intakeSuccessResult.parcel.pickup_pin)}
                    className="p-1.5 text-slate-400 hover:text-slate-700 rounded hover:bg-slate-100 transition"
                    title="Copy PIN"
                  >
                    {copiedPin ? <CheckCheck className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* QR Code */}
              <div className="flex justify-center py-1">
                <QRCodeDisplay value={intakeSuccessResult.parcel.pickup_qr_token} size={130} />
              </div>

              {/* Summary meta */}
              <div className="grid grid-cols-2 gap-2 text-xs text-slate-500 pt-2 border-t border-slate-200/60">
                <div>
                  <span className="block text-slate-400 text-[10px]">Resident</span>
                  <span className="font-medium text-slate-800">
                    {intakeSuccessResult.parcel.resident_name} (Rm {intakeSuccessResult.parcel.room_number})
                  </span>
                </div>
                <div>
                  <span className="block text-slate-400 text-[10px]">Tracking</span>
                  <span className="font-mono text-slate-800">{intakeSuccessResult.parcel.tracking_number}</span>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={() => {
                  if (onOpenPassPreview) {
                    onOpenPassPreview(intakeSuccessResult.parcel.pickup_qr_token);
                  }
                }}
                className="flex-1 py-2.5 px-3 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-medium rounded-xl text-xs flex items-center justify-center gap-1.5 transition"
              >
                <QrCode className="w-3.5 h-3.5" />
                <span>View Resident Pass</span>
              </button>

              <button
                type="button"
                onClick={() => setIntakeSuccessResult(null)}
                className="flex-1 py-2.5 px-3 bg-slate-900 hover:bg-slate-800 text-white font-medium rounded-xl text-xs transition"
              >
                Next Parcel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
