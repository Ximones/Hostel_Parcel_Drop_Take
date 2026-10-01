import React, { useState, useEffect } from 'react';
import { 
  Building2, Package, UserCheck, Layers, 
  Users, Bell, KeyRound, Clock, Monitor, Sparkles
} from 'lucide-react';

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onOpenFastHandover: () => void;
  pendingCount?: number;
  overdueCount?: number;
  isTouchMode?: boolean;
  onToggleTouchMode?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  onOpenFastHandover,
  pendingCount = 0,
  overdueCount = 0,
  isTouchMode = false,
  onToggleTouchMode
}) => {
  const [currentTime, setCurrentTime] = useState<string>('');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const navItems = [
    { id: 'intake', label: 'Intake (Check-In)', icon: Package, shortcut: 'F1' },
    { id: 'handover', label: 'Pickup Handover', icon: UserCheck },
    { 
      id: 'inventory', 
      label: 'Live Inventory', 
      icon: Layers, 
      badge: pendingCount, 
      isOverdue: overdueCount > 0 
    },
    { id: 'residents', label: 'Residents', icon: Users },
    { id: 'slots', label: 'Storage Slots', icon: Building2 },
    { id: 'alerts', label: 'Bot & Email Alerts', icon: Bell }
  ];

  return (
    <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Top Branding Row */}
        <div className="flex items-center justify-between h-18 border-b border-slate-100 py-2">
          {/* Logo & Desk Info */}
          <div className="flex items-center space-x-3.5">
            <div className="w-11 h-11 rounded-2xl bg-slate-900 text-white flex items-center justify-center shadow-md">
              <Package className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold text-slate-900 tracking-tight">
                  Hostel Parcel Hub
                </h1>
                <span className="px-2 py-0.5 text-[11px] font-semibold bg-slate-100 text-slate-700 rounded-full border border-slate-200">
                  Drop & Collect
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Counter Desk #01 • Staff: <span className="text-slate-700 font-medium">Amy Wong</span>
              </p>
            </div>
          </div>

          {/* Right Actions & Clock */}
          <div className="flex items-center space-x-2.5">
            {/* Live Counter Clock */}
            <div className="hidden lg:flex items-center gap-2 px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 font-mono">
              <Clock className="w-4 h-4 text-slate-400" />
              <span>{currentTime || '08:00 AM'}</span>
            </div>

            {/* Counter Desk Touch Mode Toggle */}
            {onToggleTouchMode && (
              <button
                type="button"
                onClick={onToggleTouchMode}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-semibold transition active:scale-95 ${
                  isTouchMode
                    ? 'bg-slate-900 border-slate-900 text-white shadow-sm'
                    : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'
                }`}
                title="Toggle Large Touchscreen / Counter Desk Mode"
              >
                <Monitor className="w-4 h-4" />
                <span className="hidden sm:inline">{isTouchMode ? 'Touch Mode (ON)' : 'Touch Mode'}</span>
              </button>
            )}

            {/* Fast Handover Button (F2) */}
            <button
              type="button"
              onClick={onOpenFastHandover}
              className="flex items-center gap-2.5 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs md:text-sm rounded-xl shadow-sm transition active:scale-95"
            >
              <KeyRound className="w-4 h-4 text-emerald-400" />
              <span>Fast Handover</span>
              <span className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-mono bg-white/20 rounded text-slate-200 font-normal">
                F2
              </span>
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center space-x-1.5 py-2.5 overflow-x-auto no-scrollbar">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition-all duration-150 ${
                  isActive
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                <span>{item.label}</span>
                {item.shortcut && (
                  <span className={`px-1 py-0.2 text-[9px] font-mono rounded ${isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'}`}>
                    {item.shortcut}
                  </span>
                )}
                {item.badge !== undefined && item.badge > 0 && (
                  <span
                    className={`ml-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : item.isOverdue
                        ? 'bg-rose-100 text-rose-700 border border-rose-200'
                        : 'bg-slate-100 text-slate-800'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
};
