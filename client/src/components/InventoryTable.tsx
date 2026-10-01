import React, { useState, useEffect } from 'react';
import { 
  Search, Filter, Clock, Bell, UserCheck, QrCode, 
  MapPin, AlertCircle, RefreshCw, Send, CheckCircle2, ChevronRight, Eye, Package 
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
  const [quickFilterTab, setQuickFilterTab] = useState<'all' | 'overdue' | 'ready' | 'collected'>('all');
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
  const readyList = parcels.filter((p) => !p.isOverdue && p.status === 'pending_pickup');

  // Client-side quick filter
  const displayedParcels = parcels.filter((p) => {
    if (quickFilterTab === 'overdue') return p.isOverdue || p.status === 'overdue';
    if (quickFilterTab === 'ready') return !p.isOverdue && p.status === 'pending_pickup';
    return true;
  });

  return (
    <div className="space-y-5">
      {/* Alert Notice Banner */}
      {alertNotice && (
        <div className={`p-4 rounded-xl border flex items-center justify-between text-xs transition-all ${
          alertNotice.type === 'success' 
            ? 'bg-emerald-50 border-emerald-200 text-emerald-800' 
            : 'bg-rose-50 border-rose-200 text-rose-800'
        }`}>
          <div className="flex items-center gap-2">
            {alertNotice.type === 'success' ? <CheckCircle2 className="w-5 h-5 text-emerald-600" /> : <AlertCircle className="w-5 h-5 text-rose-600" />}
            <span className="font-semibold text-sm">{alertNotice.message}</span>
          </div>
          <button onClick={() => setAlertNotice(null)} className="text-slate-400 hover:text-slate-700 text-sm font-bold">✕</button>
        </div>
      )}

      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 bg-white rounded-2xl border border-slate-200/80 shadow-sm">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider bg-slate-100 text-slate-800 rounded-md">
              Inventory Ledger
            </span>
            <span className="text-xs text-slate-400">Live Parcel Queue</span>
          </div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Active Parcel Ledger</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {parcels.length} item{parcels.length !== 1 ? 's' : ''} listed • {overdueList.length} requiring urgent pickup
          </p>
        </div>

        {/* Overdue Bulk Reminder Button */}
        <div className="flex items-center gap-2.5">
          {overdueList.length > 0 && (
            <button
              onClick={handleBulkRemindOverdue}
              disabled={bulkReminding}
              className="flex items-center gap-2 px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs rounded-xl shadow-sm transition active:scale-95"
            >
              <Bell className="w-4 h-4" />
              <span>{bulkReminding ? 'Dispatching...' : `Nudge All Overdue (${overdueList.length})`}</span>
            </button>
          )}

          <button
            onClick={fetchParcels}
            disabled={loading}
            className="p-2.5 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-xl transition"
            title="Refresh Inventory"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Quick Filter Pill Buttons */}
      <div className="flex items-center gap-2 flex-wrap">
        <button
          type="button"
          onClick={() => {
            setQuickFilterTab('all');
            setSelectedStatus('pending_pickup');
          }}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
            quickFilterTab === 'all' && selectedStatus === 'pending_pickup'
              ? 'bg-slate-900 text-white shadow-sm'
              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <span>All Active</span>
          <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-slate-100 text-slate-800 font-bold">
            {parcels.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setQuickFilterTab('overdue');
            setSelectedStatus('pending_pickup');
          }}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
            quickFilterTab === 'overdue'
              ? 'bg-rose-600 text-white shadow-sm'
              : 'bg-white border border-slate-200 text-slate-700 hover:bg-rose-50'
          }`}
        >
          <span>🔴 Overdue (&gt; 3 Days)</span>
          <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
            quickFilterTab === 'overdue' ? 'bg-white/20 text-white' : 'bg-rose-100 text-rose-700'
          }`}>
            {overdueList.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setQuickFilterTab('ready');
            setSelectedStatus('pending_pickup');
          }}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
            quickFilterTab === 'ready'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'bg-white border border-slate-200 text-slate-700 hover:bg-emerald-50'
          }`}
        >
          <span>🟢 Ready for Pickup</span>
          <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
            quickFilterTab === 'ready' ? 'bg-white/20 text-white' : 'bg-emerald-100 text-emerald-800'
          }`}>
            {readyList.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setQuickFilterTab('collected');
            setSelectedStatus('collected');
          }}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
            selectedStatus === 'collected'
              ? 'bg-slate-900 text-white shadow-sm'
              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <span>Collected History</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-3.5 bg-white rounded-xl border border-slate-200/80 flex flex-col lg:flex-row gap-3 shadow-xs">
        {/* Search */}
        <form onSubmit={handleSearchSubmit} className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by Tracking #, Resident Name, Room (e.g. B-04-12), or Slot..."
            className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400"
          />
        </form>

        {/* Courier Filter */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500 font-semibold shrink-0">Courier:</span>
          <select
            value={selectedCourier}
            onChange={(e) => setSelectedCourier(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400"
          >
            {couriersList.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        {/* Status Filter */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500 font-semibold shrink-0">Status:</span>
          <select
            value={selectedStatus}
            onChange={(e) => {
              setSelectedStatus(e.target.value);
              setQuickFilterTab('all');
            }}
            className="bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400"
          >
            <option value="pending_pickup">Active (Pending Pickup)</option>
            <option value="collected">Collected (Handed Over)</option>
            <option value="ALL">All Records (History)</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm border-collapse">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/75 text-slate-600 font-bold uppercase tracking-wider text-[11px]">
                <th className="py-4 px-4">Tracking # & Courier</th>
                <th className="py-4 px-4">Resident & Room</th>
                <th className="py-4 px-4">Physical Slot</th>
                <th className="py-4 px-4">Waiting Time</th>
                <th className="py-4 px-4">PIN / Pass</th>
                <th className="py-4 px-4">Status</th>
                <th className="py-4 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-14 text-center text-slate-400">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-slate-500" />
                    <span className="font-medium text-sm">Loading inventory ledger...</span>
                  </td>
                </tr>
              ) : displayedParcels.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-14 text-center text-slate-400">
                    <Package className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                    <span className="font-medium text-sm">No parcels found matching current filters.</span>
                  </td>
                </tr>
              ) : (
                displayedParcels.map((parcel) => {
                  const isOverdueItem = parcel.isOverdue || parcel.status === 'overdue';
                  return (
                    <tr 
                      key={parcel.id} 
                      className={`hover:bg-slate-50/80 transition duration-150 ${
                        isOverdueItem ? 'bg-rose-50/30' : ''
                      }`}
                    >
                      {/* Tracking & Courier */}
                      <td className="py-4 px-4">
                        <div className="font-mono font-bold text-slate-900 text-sm">{parcel.tracking_number}</div>
                        <div className="text-xs text-slate-500 font-medium">{parcel.courier_name}</div>
                      </td>

                      {/* Resident & Room */}
                      <td className="py-4 px-4">
                        <div className="font-bold text-slate-900 text-sm">{parcel.resident_name}</div>
                        <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-0.5">
                          <span className="font-bold bg-slate-100 text-slate-800 px-2 py-0.5 rounded border border-slate-200 text-xs">
                            Room {parcel.room_number}
                          </span>
                          {parcel.telegram_chat_id && (
                            <span className="text-slate-400">{parcel.telegram_chat_id}</span>
                          )}
                        </div>
                      </td>

                      {/* Physical Slot */}
                      <td className="py-4 px-4">
                        <span className="inline-flex items-center gap-1.5 font-mono font-bold text-xs bg-slate-100 text-slate-900 border border-slate-200 px-2.5 py-1 rounded-lg">
                          <MapPin className="w-3.5 h-3.5 text-slate-600" />
                          {parcel.slot_code || 'Hold Area'}
                        </span>
                      </td>

                      {/* Waiting Elapsed Time */}
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-1.5 text-slate-700 font-medium text-xs">
                          <Clock className="w-4 h-4 text-slate-400" />
                          <span>{parcel.timeElapsedFormatted || 'Recent'}</span>
                        </div>
                        {isOverdueItem && (
                          <span className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                            Overdue (&gt; 3 Days)
                          </span>
                        )}
                      </td>

                      {/* PIN & QR Token */}
                      <td className="py-4 px-4">
                        <div className="font-mono font-black text-sm text-slate-900 tracking-wider">
                          PIN: {parcel.pickup_pin}
                        </div>
                        <button
                          type="button"
                          onClick={() => onOpenPassPreview(parcel.pickup_qr_token)}
                          className="text-xs text-slate-600 hover:text-slate-900 font-medium flex items-center gap-1 mt-1"
                        >
                          <QrCode className="w-3.5 h-3.5" /> View Pass
                        </button>
                      </td>

                      {/* Status */}
                      <td className="py-4 px-4">
                        {parcel.status === 'collected' ? (
                          <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                            Collected
                          </span>
                        ) : isOverdueItem ? (
                          <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                            Pending (Overdue)
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            Ready
                          </span>
                        )}
                      </td>

                      {/* Action Buttons */}
                      <td className="py-4 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {parcel.status !== 'collected' && (
                            <>
                              {/* Prominent Handover Button */}
                              <button
                                type="button"
                                onClick={() => onSelectParcelForHandover(parcel)}
                                className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-xl text-xs transition flex items-center gap-1.5 shadow-sm active:scale-95"
                                title="Process Handover"
                              >
                                <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
                                <span>Handover</span>
                              </button>

                              {/* Prominent Reminder Nudge Button */}
                              <button
                                type="button"
                                disabled={remindingId === parcel.id}
                                onClick={() => handleSendSingleReminder(parcel)}
                                className="px-2.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl text-xs transition flex items-center gap-1"
                                title="Send Reminder Nudge"
                              >
                                <Send className={`w-3.5 h-3.5 ${remindingId === parcel.id ? 'animate-spin' : ''}`} />
                                <span className="hidden sm:inline">Nudge</span>
                              </button>
                            </>
                          )}

                          {/* Preview Pass */}
                          <button
                            type="button"
                            onClick={() => onOpenPassPreview(parcel.pickup_qr_token)}
                            className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition"
                            title="Open Resident Mobile Pass"
                          >
                            <Eye className="w-4 h-4" />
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
