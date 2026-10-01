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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/20 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-sm bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden p-6 space-y-4">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute right-4 top-4 p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Card Header (Hostel Pass Brand) */}
        <div className="text-center pt-1">
          <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-slate-700 text-[10px] font-medium mb-1.5">
            <Building2 className="w-3 h-3 text-slate-500" />
            <span>Hostel Residential Desk</span>
          </div>
          <h3 className="text-base font-semibold text-slate-900 tracking-tight">Digital Pickup Pass</h3>
          <p className="text-[11px] text-slate-400">Present this QR code or PIN at counter</p>
        </div>

        {loading ? (
          <div className="py-12 text-center text-xs text-slate-400">
            Loading digital pass...
          </div>
        ) : pass ? (
          <div className="space-y-4">
            {/* Boarding Pass Ticket Body */}
            <div className="bg-slate-50 border border-slate-200/90 rounded-xl p-4 space-y-3 relative">
              {/* Status Header */}
              <div className="flex items-center justify-between border-b border-dashed border-slate-200 pb-2.5">
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-medium block">Resident</span>
                  <span className="text-xs font-semibold text-slate-900">{pass.resident_name}</span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-slate-400 uppercase font-medium block">Room</span>
                  <span className="text-xs font-mono font-medium text-slate-800 bg-white px-2 py-0.5 rounded border border-slate-200">
                    {pass.room_number}
                  </span>
                </div>
              </div>

              {/* QR Code Centerpiece */}
              <div className="flex flex-col items-center justify-center py-1">
                <QRCodeDisplay value={pass.pickup_qr_token} size={130} />
                <span className="text-[10px] text-slate-400 mt-1.5 font-mono">
                  Token: {pass.pickup_qr_token.slice(0, 16)}...
                </span>
              </div>

              {/* 4-Digit PIN */}
              <div className="text-center py-2 bg-white rounded-xl border border-slate-200">
                <span className="text-[10px] uppercase font-semibold tracking-wider text-slate-500 block mb-0.5">
                  One-Time Pickup PIN
                </span>
                <span className="text-3xl font-mono font-bold tracking-widest text-slate-900">
                  {pass.pickup_pin}
                </span>
              </div>

              {/* Storage Shelf & Courier Details */}
              <div className="grid grid-cols-2 gap-2 text-[11px] pt-0.5">
                <div className="p-2 bg-white rounded-lg border border-slate-200">
                  <span className="text-slate-400 text-[10px] block">Storage Slot</span>
                  <span className="font-mono font-semibold text-slate-800 flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-slate-500" />
                    {pass.slot_code || 'Counter'}
                  </span>
                </div>
                <div className="p-2 bg-white rounded-lg border border-slate-200">
                  <span className="text-slate-400 text-[10px] block">Courier</span>
                  <span className="font-medium text-slate-800 truncate block">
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
                className="w-full py-2 px-3 bg-slate-900 hover:bg-slate-800 text-white font-medium rounded-xl text-xs flex items-center justify-center gap-1.5 transition"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>{copiedLink ? 'Pass Link Copied!' : 'Share Pass with Roommate'}</span>
              </button>

              <div className="text-[10px] text-slate-400 text-center space-y-0.5">
                <p>Counter Hours: Mon-Sun 08:00 AM - 10:00 PM</p>
                <p>Hostel Residential Services Desk</p>
              </div>
            </div>
          </div>
        ) : (
          <div className="text-center py-6 text-xs text-rose-500">
            Pass not found or invalid token.
          </div>
        )}
      </div>
    </div>
  );
};
