import React, { useState, useEffect } from 'react';
import { 
  Search, Filter, Clock, Bell, UserCheck, QrCode, 
  MapPin, AlertCircle, RefreshCw, Send, CheckCircle2, ChevronRight, Eye 
} from 'lucide-react';
import { Parcel } from '../types';
import { api } from '../services/api';
import { sounds } from '../utils/soundEffects';

interface InventoryTableProps {
  onSelectParcelForHandover: (parcel: Parcel) => void;
  onOpenPassPreview: (token: string) => void;
  refreshTrigger?: number;
}

export const InventoryTable: React.FC<InventoryTableProps> = ({
  onSelectParcelForHandover,
  onOpenPassPreview,
  refreshTrigger = 0
}) => {
  const [parcels, setParcels] = useState<Parcel[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCourier, setSelectedCourier] = useState('ALL');
  const [selectedStatus, setSelectedStatus] = useState('pending_pickup');
  const [roomFilter, setRoomFilter] = useState('');
  const [remindingId, setRemindingId] = useState<string | null>(null);
  const [bulkReminding, setBulkReminding] = useState(false);
  const [alertNotice, setAlertNotice] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const couriersList = ['ALL', 'Shopee Express', 'J&T Express', 'Lazada', 'Pos Laju', 'Ninja Van', 'DHL'];

  useEffect(() => {
    fetchParcels();
  }, [selectedCourier, selectedStatus, refreshTrigger]);

  const fetchParcels = async () => {
    setLoading(true);
    try {
      if (selectedStatus === 'pending_pickup' || selectedStatus === 'overdue') {
        const data = await api.getActiveParcels({
          courier: selectedCourier !== 'ALL' ? selectedCourier : undefined,
          room: roomFilter.trim() || undefined,
          search: searchQuery.trim() || undefined
        });
        setParcels(data);
      } else {
        const data = await api.getAllParcels({
          status: selectedStatus !== 'ALL' ? selectedStatus : undefined,
          courier: selectedCourier !== 'ALL' ? selectedCourier : undefined,
          search: searchQuery.trim() || undefined
        });
        setParcels(data);
      }
    } catch (err: any) {
      console.warn('Error fetching inventory:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchParcels();
  };

  const handleSendSingleReminder = async (parcel: Parcel) => {
    setRemindingId(parcel.id);
    try {
      const res = await api.sendReminder(parcel.id);
      sounds.playScanSuccess();
      setAlertNotice({
        type: 'success',
        message: `Pickup reminder nudge sent to ${parcel.resident_name} via Telegram/Email!`
      });
      setTimeout(() => setAlertNotice(null), 4000);
    } catch (err: any) {
      sounds.playError();
      setAlertNotice({
        type: 'error',
        message: err.message || 'Failed to dispatch reminder.'
      });
    } finally {
      setRemindingId(null);
    }
  };

  const handleBulkRemindOverdue = async () => {
    const overdueCount = parcels.filter((p) => p.isOverdue || p.status === 'overdue').length;
    if (overdueCount === 0) {
      alert('No overdue parcels currently in list.');
      return;
    }

    if (!confirm(`Are you sure you want to dispatch reminder alerts to all ${overdueCount} overdue parcel owners?`)) {
      return;
    }

    setBulkReminding(true);
    try {
      const res = await api.bulkRemindOverdue();
      sounds.playHandoverSuccess();
      setAlertNotice({
        type: 'success',
        message: `Successfully dispatched reminders for ${res.dispatchedCount} overdue parcels!`
      });
      setTimeout(() => setAlertNotice(null), 5000);
    } catch (err: any) {
      sounds.playError();
      setAlertNotice({
        type: 'error',
        message: err.message || 'Failed to dispatch bulk reminders.'
      });
    } finally {
      setBulkReminding(false);
    }
  };

  const overdueList = parcels.filter((p) => p.isOverdue || p.status === 'overdue');

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Alert Notice Banner */}
      {alertNotice && (
        <div className={`p-4 rounded-2xl border flex items-center justify-between text-sm transition-all animate-in slide-in-from-top-2 ${
          alertNotice.type === 'success' 
            ? 'bg-emerald-950/80 border-emerald-500/40 text-emerald-200' 
            : 'bg-rose-950/80 border-rose-500/40 text-rose-200'
        }`}>
          <div className="flex items-center gap-2">
            {alertNotice.type === 'success' ? <CheckCircle2 className="w-5 h-5 text-emerald-400" /> : <AlertCircle className="w-5 h-5 text-rose-400" />}
            <span className="font-semibold">{alertNotice.message}</span>
          </div>
          <button onClick={() => setAlertNotice(null)} className="text-slate-400 hover:text-white">✕</button>
        </div>
      )}

      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 bg-slate-900/90 rounded-3xl border border-slate-800 shadow-xl backdrop-blur-md">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider bg-indigo-500/20 text-indigo-300 rounded-full border border-indigo-500/30">
              Module C
            </span>
            <span className="text-xs text-slate-400">Live Inventory Management</span>
          </div>
          <h2 className="text-2xl font-bold text-white tracking-tight">Active Parcel Ledger</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            {parcels.length} item{parcels.length !== 1 ? 's' : ''} listed • {overdueList.length} requiring urgent pickup
          </p>
        </div>

        {/* Overdue Bulk Reminder Button */}
        <div className="flex items-center gap-2">
          {overdueList.length > 0 && (
            <button
              onClick={handleBulkRemindOverdue}
              disabled={bulkReminding}
              className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-amber-600 to-rose-600 hover:from-amber-500 hover:to-rose-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-amber-900/30 transition active:scale-95"
            >
              <Bell className="w-4 h-4 animate-bounce" />
              <span>{bulkReminding ? 'Dispatching...' : `Nudge All Overdue (${overdueList.length})`}</span>
            </button>
          )}

          <button
            onClick={fetchParcels}
            disabled={loading}
            className="p-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl transition"
            title="Refresh Inventory"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-4 bg-slate-900/70 rounded-2xl border border-slate-800 flex flex-col lg:flex-row gap-3">
        {/* Search */}
        <form onSubmit={handleSearchSubmit} className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by Tracking #, Resident Name, Room (e.g. B-04-12), or Slot..."
            className="w-full pl-10 pr-4 py-2 bg-slate-950/70 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </form>

        {/* Courier Filter */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-400 shrink-0">Courier:</span>
          <select
            value={selectedCourier}
            onChange={(e) => setSelectedCourier(e.target.value)}
            className="bg-slate-950 border border-slate-700 rounded-xl text-xs text-white px-3 py-2 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            {couriersList.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        {/* Status Filter */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-400 shrink-0">Status:</span>
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="bg-slate-950 border border-slate-700 rounded-xl text-xs text-white px-3 py-2 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            <option value="pending_pickup">Active (Pending Pickup)</option>
            <option value="collected">Collected (Handed Over)</option>
            <option value="ALL">All Records (History)</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-slate-900/90 rounded-3xl border border-slate-800 shadow-2xl overflow-hidden backdrop-blur-md">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/60 text-slate-400 font-semibold uppercase tracking-wider">
                <th className="py-4 px-4">Tracking # & Courier</th>
                <th className="py-4 px-4">Resident & Room</th>
                <th className="py-4 px-4">Physical Slot</th>
                <th className="py-4 px-4">Waiting Time</th>
                <th className="py-4 px-4">PIN / QR</th>
                <th className="py-4 px-4">Status</th>
                <th className="py-4 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80 text-slate-200">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-indigo-400" />
                    <span>Loading inventory ledger...</span>
                  </td>
                </tr>
              ) : parcels.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500">
                    No parcels found matching current filters.
                  </td>
                </tr>
              ) : (
                parcels.map((parcel) => {
                  const isOverdueItem = parcel.isOverdue || parcel.status === 'overdue';
                  return (
                    <tr 
                      key={parcel.id} 
                      className={`hover:bg-slate-800/40 transition duration-150 ${
                        isOverdueItem ? 'bg-amber-950/10' : ''
                      }`}
                    >
                      {/* Tracking & Courier */}
                      <td className="py-3.5 px-4">
                        <div className="font-mono font-bold text-white text-sm">{parcel.tracking_number}</div>
                        <div className="text-[11px] text-indigo-400 font-medium">{parcel.courier_name}</div>
                      </td>

                      {/* Resident & Room */}
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-100">{parcel.resident_name}</div>
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                          <span className="font-bold text-amber-400 bg-amber-950/60 px-1.5 py-0.2 rounded border border-amber-500/20">
                            Room {parcel.room_number}
                          </span>
                          {parcel.telegram_chat_id && (
                            <span className="text-sky-400">{parcel.telegram_chat_id}</span>
                          )}
                        </div>
                      </td>

                      {/* Physical Slot */}
                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center gap-1 font-mono font-bold text-xs bg-slate-950 text-amber-300 border border-amber-500/30 px-2.5 py-1 rounded-xl shadow-inner">
                          <MapPin className="w-3 h-3 text-amber-400" />
                          {parcel.slot_code || 'Hold Area'}
                        </span>
                      </td>

                      {/* Waiting Elapsed Time */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          <span className="font-medium text-slate-300">
                            {parcel.timeElapsedFormatted || 'Recent'}
                          </span>
                        </div>
                        {isOverdueItem && (
                          <span className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider bg-rose-500/20 text-rose-300 border border-rose-500/30 animate-pulse">
                            ⚠️ Overdue (&gt; 3 Days)
                          </span>
                        )}
                      </td>

                      {/* PIN & QR Token */}
                      <td className="py-3.5 px-4">
                        <div className="font-mono font-extrabold text-sm text-indigo-300 tracking-wider">
                          PIN: {parcel.pickup_pin}
                        </div>
                        <button
                          type="button"
                          onClick={() => onOpenPassPreview(parcel.pickup_qr_token)}
                          className="text-[11px] text-slate-400 hover:text-white flex items-center gap-1 mt-0.5"
                        >
                          <QrCode className="w-3 h-3" /> View Pass
                        </button>
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4">
                        {parcel.status === 'collected' ? (
                          <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                            Collected
                          </span>
                        ) : isOverdueItem ? (
                          <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                            Pending Pickup
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                            Ready for Pickup
                          </span>
                        )}
                      </td>

                      {/* Action Buttons */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {parcel.status !== 'collected' && (
                            <>
                              {/* Handover Button */}
                              <button
                                type="button"
                                onClick={() => onSelectParcelForHandover(parcel)}
                                className="px-3 py-1.5 bg-emerald-600/80 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs transition flex items-center gap-1 shadow-sm"
                                title="Process Handover"
                              >
                                <UserCheck className="w-3.5 h-3.5" />
                                <span>Handover</span>
                              </button>

                              {/* Reminder Nudge Button */}
                              <button
                                type="button"
                                disabled={remindingId === parcel.id}
                                onClick={() => handleSendSingleReminder(parcel)}
                                className="p-1.5 bg-slate-800 hover:bg-indigo-600/60 text-slate-300 hover:text-white rounded-xl transition"
                                title="Send Telegram / Email Reminder"
                              >
                                <Send className={`w-3.5 h-3.5 ${remindingId === parcel.id ? 'animate-spin' : ''}`} />
                              </button>
                            </>
                          )}

                          {/* Preview Pass */}
                          <button
                            type="button"
                            onClick={() => onOpenPassPreview(parcel.pickup_qr_token)}
                            className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl transition"
                            title="Open Resident Mobile Pass"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
