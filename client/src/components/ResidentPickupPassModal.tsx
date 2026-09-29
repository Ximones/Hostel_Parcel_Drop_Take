import React, { useEffect, useState } from 'react';
import { 
  QrCode, Package, MapPin, Clock, KeyRound, ShieldCheck, 
  Share2, X, AlertCircle, CheckCircle2, Building2, User 
} from 'lucide-react';
import { Parcel } from '../types';
import { api } from '../services/api';
import { QRCodeDisplay } from './QRCodeDisplay';

interface ResidentPickupPassModalProps {
  token: string | null;
  onClose: () => void;
}

export const ResidentPickupPassModal: React.FC<ResidentPickupPassModalProps> = ({
  token,
  onClose
}) => {
  const [pass, setPass] = useState<Parcel | null>(null);
  const [loading, setLoading] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    if (!token) return;
    setLoading(true);
    api.getPickupPass(token)
      .then((data) => setPass(data))
      .catch((err) => console.warn('Pass fetch error:', err))
      .finally(() => setLoading(false));
  }, [token]);

  if (!token) return null;

  const handleShare = () => {
    const url = window.location.origin + `/pass/${token}`;
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-sm bg-gradient-to-b from-slate-900 via-slate-900 to-indigo-950 border border-indigo-500/30 rounded-[32px] shadow-2xl overflow-hidden p-6 space-y-5">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute right-4 top-4 p-2 text-slate-400 hover:text-white rounded-full bg-slate-800/60 hover:bg-slate-800 transition"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Card Header (Hostel Pass Brand) */}
        <div className="text-center pt-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-500/30 text-indigo-300 text-xs font-bold mb-2">
            <Building2 className="w-3.5 h-3.5" />
            <span>Hostel Residential Desk</span>
          </div>
          <h3 className="text-xl font-black text-white tracking-tight">Digital Pickup Pass</h3>
          <p className="text-[11px] text-slate-400">Present this QR code or PIN at counter</p>
        </div>

        {loading ? (
          <div className="py-12 text-center text-xs text-slate-400">
            Loading digital pass...
          </div>
        ) : pass ? (
          <div className="space-y-4">
            {/* Boarding Pass Ticket Body */}
            <div className="bg-slate-950 border border-slate-800 rounded-3xl p-5 shadow-inner space-y-4 relative overflow-hidden">
              {/* Notch Cutouts */}
              <div className="absolute -left-3 top-1/2 -translate-y-1/2 w-6 h-6 bg-slate-900 rounded-full border-r border-slate-800" />
              <div className="absolute -right-3 top-1/2 -translate-y-1/2 w-6 h-6 bg-slate-900 rounded-full border-l border-slate-800" />

              {/* Status Header */}
              <div className="flex items-center justify-between border-b border-dashed border-slate-800 pb-3">
                <div>
                  <span className="text-[10px] text-slate-500 uppercase font-bold block">Resident</span>
                  <span className="text-xs font-bold text-white">{pass.resident_name}</span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-slate-500 uppercase font-bold block">Room</span>
                  <span className="text-xs font-mono font-bold text-amber-300 bg-amber-950/60 px-2 py-0.5 rounded border border-amber-500/30">
                    {pass.room_number}
                  </span>
                </div>
              </div>

              {/* QR Code Centerpiece */}
              <div className="flex flex-col items-center justify-center py-1">
                <QRCodeDisplay value={pass.pickup_qr_token} size={150} />
                <span className="text-[10px] text-slate-500 mt-2 font-mono">
                  Token: {pass.pickup_qr_token.slice(0, 18)}...
                </span>
              </div>

              {/* 4-Digit PIN */}
              <div className="text-center py-2.5 bg-gradient-to-r from-indigo-950/60 to-purple-950/60 rounded-2xl border border-indigo-500/30">
                <span className="text-[10px] uppercase font-bold tracking-wider text-indigo-300 block mb-0.5">
                  One-Time Pickup PIN
                </span>
                <span className="text-3xl font-mono font-black tracking-widest text-white">
                  {pass.pickup_pin}
                </span>
              </div>

              {/* Storage Shelf & Courier Details */}
              <div className="grid grid-cols-2 gap-2 text-[11px] pt-1">
                <div className="p-2 bg-slate-900/60 rounded-xl border border-slate-800/80">
                  <span className="text-slate-500 text-[10px] block">Storage Slot</span>
                  <span className="font-mono font-bold text-amber-300 flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-amber-400" />
                    {pass.slot_code || 'Counter'}
                  </span>
                </div>
                <div className="p-2 bg-slate-900/60 rounded-xl border border-slate-800/80">
                  <span className="text-slate-500 text-[10px] block">Courier</span>
                  <span className="font-semibold text-slate-200 truncate block">
                    {pass.courier_name}
                  </span>
                </div>
              </div>

              <div className="text-[10px] text-slate-400 font-mono truncate">
                Track: {pass.tracking_number}
              </div>
            </div>

            {/* Operating info & Proxy Share button */}
            <div className="space-y-2">
              <button
                type="button"
                onClick={handleShare}
                className="w-full py-2.5 px-4 bg-indigo-600/30 hover:bg-indigo-600/50 border border-indigo-500/40 text-indigo-200 font-semibold rounded-2xl text-xs flex items-center justify-center gap-2 transition"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>{copiedLink ? 'Pass Link Copied!' : 'Share Pass with Roommate (Proxy)'}</span>
              </button>

              <div className="text-[10px] text-slate-500 text-center space-y-0.5">
                <p>Counter Hours: Mon-Sun 08:00 AM - 10:00 PM</p>
                <p>University Residential Services Policy</p>
              </div>
            </div>
          </div>
        ) : (
          <div className="text-center py-6 text-xs text-rose-400">
            Pass not found or invalid token.
          </div>
        )}
      </div>
    </div>
  );
};
