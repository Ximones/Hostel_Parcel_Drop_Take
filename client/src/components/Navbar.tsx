import React, { useState, useEffect } from 'react';
import { 
  Building2, Package, UserCheck, Layers, 
  Users, Bell, KeyRound, Sparkles, Clock, QrCode 
} from 'lucide-react';

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onOpenFastHandover: () => void;
  pendingCount?: number;
  overdueCount?: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  onOpenFastHandover,
  pendingCount = 0,
  overdueCount = 0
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
    { id: 'intake', label: 'Intake (Check-In)', icon: Package },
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
    <header className="sticky top-0 z-40 w-full bg-slate-950/80 backdrop-blur-xl border-b border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Top Branding Row */}
        <div className="flex items-center justify-between h-16 border-b border-slate-800/60">
          {/* Logo & Desk Info */}
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-indigo-600 via-violet-600 to-emerald-500 p-0.5 shadow-lg shadow-indigo-500/20">
              <div className="w-full h-full bg-slate-950 rounded-[14px] flex items-center justify-center text-white">
                <Package className="w-5 h-5 text-indigo-400" />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-black text-white tracking-tight">
                  Hostel Parcel Hub
                </h1>
                <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-300 rounded-md border border-emerald-500/30">
                  Smart Drop & Collect
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Residential Counter Desk #01 • Staff: <span className="text-slate-300 font-medium">Amy Wong</span>
              </p>
            </div>
          </div>

          {/* Right Action & Clock */}
          <div className="flex items-center space-x-3">
            {/* Live Counter Clock */}
            <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-300 font-mono">
              <Clock className="w-3.5 h-3.5 text-indigo-400" />
              <span>{currentTime || '08:00 AM'}</span>
            </div>

            {/* Fast Handover Button (Always Ready) */}
            <button
              onClick={onOpenFastHandover}
              className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-emerald-900/30 transition active:scale-95"
            >
              <KeyRound className="w-4 h-4" />
              <span>Fast Handover (PIN/QR)</span>
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center space-x-1 sm:space-x-2 py-2 overflow-x-auto no-scrollbar">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition duration-150 ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/25'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                <span>{item.label}</span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span
                    className={`ml-1 px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : item.isOverdue
                        ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40 animate-pulse'
                        : 'bg-indigo-500/20 text-indigo-300'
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
