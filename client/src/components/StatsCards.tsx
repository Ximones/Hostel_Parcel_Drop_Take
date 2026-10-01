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
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* 1. Pending Pickup */}
      <div 
        onClick={() => onNavigateToTab && onNavigateToTab('inventory')}
        className="p-5 bg-white hover:border-slate-300 rounded-2xl border border-slate-200/80 shadow-sm transition duration-150 cursor-pointer group"
      >
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-500">
            Pending Collection
          </span>
          <div className="w-8 h-8 rounded-lg bg-slate-50 border border-slate-100 text-slate-700 flex items-center justify-center group-hover:bg-slate-100 transition">
            <Package className="w-4 h-4" />
          </div>
        </div>
        <div className="flex items-baseline gap-2">
          <span className="text-3xl font-semibold tracking-tight text-slate-900">{stats.pendingCount}</span>
          <span className="text-xs text-slate-500 font-medium">on shelves</span>
        </div>
        <p className="text-[11px] text-slate-400 mt-2">
          {stats.receivedTodayCount} arrived today
        </p>
      </div>

      {/* 2. Overdue (> 3 Days) */}
      <div className={`p-5 rounded-2xl border transition duration-150 ${
        stats.overdueCount > 0 
          ? 'bg-rose-50/50 border-rose-200 shadow-sm' 
          : 'bg-white border-slate-200/80 shadow-sm'
      }`}>
        <div className="flex items-center justify-between mb-3">
          <span className={`text-xs font-medium uppercase tracking-wider flex items-center gap-1.5 ${
            stats.overdueCount > 0 ? 'text-rose-700' : 'text-slate-500'
          }`}>
            {stats.overdueCount > 0 && <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />}
            Overdue (&gt; 3 Days)
          </span>
          <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
            stats.overdueCount > 0 ? 'bg-rose-100 text-rose-600' : 'bg-slate-50 border border-slate-100 text-slate-700'
          }`}>
            <AlertTriangle className="w-4 h-4" />
          </div>
        </div>
        <div className="flex items-baseline justify-between">
          <div className="flex items-baseline gap-2">
            <span className={`text-3xl font-semibold tracking-tight ${
              stats.overdueCount > 0 ? 'text-rose-900' : 'text-slate-900'
            }`}>
              {stats.overdueCount}
            </span>
            <span className={`text-xs font-medium ${
              stats.overdueCount > 0 ? 'text-rose-600' : 'text-slate-500'
            }`}>
              unclaimed
            </span>
          </div>

          {stats.overdueCount > 0 && onNudgeOverdue && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onNudgeOverdue();
              }}
              className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-medium transition flex items-center gap-1 shadow-sm"
              title="Dispatch reminder nudges"
            >
              <Bell className="w-3 h-3" /> Nudge
            </button>
          )}
        </div>
        <p className="text-[11px] text-slate-400 mt-2">Awaiting resident collection</p>
      </div>

      {/* 3. Collected Today */}
      <div className="p-5 bg-white hover:border-slate-300 rounded-2xl border border-slate-200/80 shadow-sm transition duration-150">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-500">
            Collected Today
          </span>
          <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-4 h-4" />
          </div>
        </div>
        <div className="flex items-baseline gap-2">
          <span className="text-3xl font-semibold tracking-tight text-slate-900">{stats.collectedTodayCount}</span>
          <span className="text-xs text-emerald-600 font-medium">handed over</span>
        </div>
        <p className="text-[11px] text-slate-400 mt-2">PIN & QR token verified</p>
      </div>

      {/* 4. Slot Capacity */}
      <div 
        onClick={() => onNavigateToTab && onNavigateToTab('slots')}
        className="p-5 bg-white hover:border-slate-300 rounded-2xl border border-slate-200/80 shadow-sm transition duration-150 cursor-pointer group"
      >
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-500">
            Storage Slot Usage
          </span>
          <div className="w-8 h-8 rounded-lg bg-slate-50 border border-slate-100 text-slate-700 flex items-center justify-center group-hover:bg-slate-100 transition">
            <MapPin className="w-4 h-4" />
          </div>
        </div>
        <div className="flex items-baseline gap-2">
          <span className="text-3xl font-semibold tracking-tight text-slate-900">{stats.slotStats.occupancyRate}%</span>
          <span className="text-xs text-slate-500 font-medium">{stats.slotStats.occupied} / {stats.slotStats.total}</span>
        </div>
        <div className="w-full h-1.5 bg-slate-100 rounded-full mt-2.5 overflow-hidden">
          <div 
            className="h-full bg-slate-900 transition-all duration-500 rounded-full" 
            style={{ width: `${stats.slotStats.occupancyRate}%` }} 
          />
        </div>
      </div>
    </div>
  );
};
