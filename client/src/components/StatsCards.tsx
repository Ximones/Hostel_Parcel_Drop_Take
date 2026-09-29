import React from 'react';
import { 
  Package, AlertTriangle, CheckCircle2, 
  MapPin, Users, TrendingUp, Bell 
} from 'lucide-react';
import { DashboardStats } from '../types';

interface StatsCardsProps {
  stats: DashboardStats | null;
  onNudgeOverdue?: () => void;
  onNavigateToTab?: (tab: string) => void;
}

export const StatsCards: React.FC<StatsCardsProps> = ({
  stats,
  onNudgeOverdue,
  onNavigateToTab
}) => {
  if (!stats) return null;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-in fade-in duration-300">
      {/* 1. Pending Pickup */}
      <div 
        onClick={() => onNavigateToTab && onNavigateToTab('inventory')}
        className="p-5 bg-slate-900/90 hover:bg-slate-800/80 rounded-3xl border border-slate-800 hover:border-indigo-500/40 shadow-xl backdrop-blur-md transition duration-200 cursor-pointer group"
      >
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Pending Collection
          </span>
          <div className="w-9 h-9 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center group-hover:scale-110 transition">
            <Package className="w-5 h-5" />
          </div>
        </div>
        <div className="flex items-baseline gap-2">
          <span className="text-3xl font-black text-white">{stats.pendingCount}</span>
          <span className="text-xs text-indigo-400 font-medium">on shelves</span>
        </div>
        <p className="text-[11px] text-slate-500 mt-2">
          {stats.receivedTodayCount} arrived today
        </p>
      </div>

      {/* 2. Overdue (> 3 Days) */}
      <div className={`p-5 rounded-3xl border shadow-xl backdrop-blur-md transition duration-200 ${
        stats.overdueCount > 0 
          ? 'bg-rose-950/20 border-rose-500/40 hover:border-rose-400' 
          : 'bg-slate-900/90 border-slate-800'
      }`}>
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-rose-300 flex items-center gap-1.5">
            {stats.overdueCount > 0 && <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />}
            Overdue (&gt; 3 Days)
          </span>
          <div className="w-9 h-9 rounded-xl bg-rose-500/20 text-rose-400 flex items-center justify-center">
            <AlertTriangle className="w-5 h-5" />
          </div>
        </div>
        <div className="flex items-baseline justify-between">
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black text-rose-300">{stats.overdueCount}</span>
            <span className="text-xs text-rose-400/80 font-medium">unclaimed</span>
          </div>

          {stats.overdueCount > 0 && onNudgeOverdue && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onNudgeOverdue();
              }}
              className="px-2.5 py-1 bg-rose-600/80 hover:bg-rose-500 text-white rounded-lg text-xs font-bold transition flex items-center gap-1 shadow-sm"
              title="Dispatch reminder nudges"
            >
              <Bell className="w-3 h-3" /> Nudge
            </button>
          )}
        </div>
        <p className="text-[11px] text-slate-500 mt-2">Awaiting resident collection</p>
      </div>

      {/* 3. Collected Today */}
      <div className="p-5 bg-slate-900/90 hover:bg-slate-800/80 rounded-3xl border border-slate-800 hover:border-emerald-500/40 shadow-xl backdrop-blur-md transition duration-200">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Collected Today
          </span>
          <div className="w-9 h-9 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
        <div className="flex items-baseline gap-2">
          <span className="text-3xl font-black text-white">{stats.collectedTodayCount}</span>
          <span className="text-xs text-emerald-400 font-medium">handed over</span>
        </div>
        <p className="text-[11px] text-slate-500 mt-2">PIN & QR token verified</p>
      </div>

      {/* 4. Slot Capacity */}
      <div 
        onClick={() => onNavigateToTab && onNavigateToTab('slots')}
        className="p-5 bg-slate-900/90 hover:bg-slate-800/80 rounded-3xl border border-slate-800 hover:border-amber-500/40 shadow-xl backdrop-blur-md transition duration-200 cursor-pointer group"
      >
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Locker Slot Usage
          </span>
          <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center group-hover:scale-110 transition">
            <MapPin className="w-5 h-5" />
          </div>
        </div>
        <div className="flex items-baseline gap-2">
          <span className="text-3xl font-black text-white">{stats.slotStats.occupancyRate}%</span>
          <span className="text-xs text-amber-400 font-medium">{stats.slotStats.occupied} / {stats.slotStats.total}</span>
        </div>
        <div className="w-full h-1.5 bg-slate-800 rounded-full mt-2.5 overflow-hidden">
          <div 
            className="h-full bg-amber-400 transition-all duration-500" 
            style={{ width: `${stats.slotStats.occupancyRate}%` }} 
          />
        </div>
      </div>
    </div>
  );
};
