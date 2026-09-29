import React, { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { StatsCards } from './components/StatsCards';
import { IntakeModule } from './components/IntakeModule';
import { HandoverModal } from './components/HandoverModal';
import { InventoryTable } from './components/InventoryTable';
import { ResidentDirectory } from './components/ResidentDirectory';
import { ShelfSlotManager } from './components/ShelfSlotManager';
import { NotificationSimulator } from './components/NotificationSimulator';
import { ResidentPickupPassModal } from './components/ResidentPickupPassModal';
import type { DashboardStats, Parcel } from './types';
import { api } from './services/api';
import { useBarcodeWedge } from './hooks/useBarcodeWedge';
import { sounds } from './utils/soundEffects';

export function App() {
  const [activeTab, setActiveTab] = useState<string>('intake');
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [refreshKey, setRefreshKey] = useState<number>(0);

  // Modals state
  const [isFastHandoverOpen, setIsFastHandoverOpen] = useState(false);
  const [selectedParcelForHandover, setSelectedParcelForHandover] = useState<Parcel | null>(null);
  const [activePassToken, setActivePassToken] = useState<string | null>(null);

  // Check URL pathname or hash for direct resident pass access (e.g. /pass/:token or #/pass/:token)
  useEffect(() => {
    const path = window.location.pathname;
    const hash = window.location.hash;
    const passMatch = path.match(/\/pass\/([a-zA-Z0-9_-]+)/) || hash.match(/pass\/([a-zA-Z0-9_-]+)/);
    if (passMatch && passMatch[1]) {
      setActivePassToken(passMatch[1]);
    }
  }, []);

  // Fetch Dashboard Stats periodically or on refreshKey change
  useEffect(() => {
    fetchStats();
    const interval = setInterval(fetchStats, 10000); // 10s auto-refresh for live counter operations
    return () => clearInterval(interval);
  }, [refreshKey]);

  const fetchStats = async () => {
    try {
      const data = await api.getStats();
      setStats(data);
    } catch (err) {
      console.warn('Stats fetch error:', err);
    }
  };

  const triggerRefresh = () => {
    setRefreshKey((k) => k + 1);
  };

  // Hardware USB Barcode Gun Listener
  useBarcodeWedge({
    onScan: (scannedBarcode) => {
      sounds.playScanSuccess();
      // If code starts with PKP (QR Token) or is a 4-digit PIN, open Handover directly
      if (scannedBarcode.startsWith('PKP-') || /^\d{4}$/.test(scannedBarcode)) {
        setIsFastHandoverOpen(true);
      } else {
        // Assume parcel tracking number scanned: switch to Intake tab or open Handover
        if (activeTab === 'intake') {
          // Handled inside Intake module via state or event
        } else {
          setActiveTab('intake');
        }
      }
    }
  });

  const handleOpenHandoverForParcel = (parcel: Parcel) => {
    setSelectedParcelForHandover(parcel);
    setIsFastHandoverOpen(true);
  };

  return (
    <div className="min-h-screen bg-[#0b0f19] text-slate-100 flex flex-col font-sans selection:bg-indigo-500 selection:text-white">
      {/* Header Navigation */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenFastHandover={() => {
          setSelectedParcelForHandover(null);
          setIsFastHandoverOpen(true);
        }}
        pendingCount={stats?.pendingCount || 0}
        overdueCount={stats?.overdueCount || 0}
      />

      {/* Main Content View */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Top Summary Metric Cards */}
        <StatsCards
          stats={stats}
          onNudgeOverdue={() => setActiveTab('inventory')}
          onNavigateToTab={(tab) => setActiveTab(tab)}
        />

        {/* Tab Modules */}
        {activeTab === 'intake' && (
          <IntakeModule
            onSuccessIntake={() => {
              triggerRefresh();
            }}
            onOpenPassPreview={(token) => setActivePassToken(token)}
          />
        )}

        {activeTab === 'handover' && (
          <div className="py-6">
            <HandoverModal
              isOpen={true}
              onClose={() => setActiveTab('inventory')}
              onHandoverComplete={() => {
                triggerRefresh();
              }}
            />
          </div>
        )}

        {activeTab === 'inventory' && (
          <InventoryTable
            onSelectParcelForHandover={handleOpenHandoverForParcel}
            onOpenPassPreview={(token) => setActivePassToken(token)}
            refreshTrigger={refreshKey}
          />
        )}

        {activeTab === 'residents' && <ResidentDirectory />}

        {activeTab === 'slots' && <ShelfSlotManager refreshTrigger={refreshKey} />}

        {activeTab === 'alerts' && (
          <NotificationSimulator
            onOpenPassPreview={(token) => setActivePassToken(token)}
            refreshTrigger={refreshKey}
          />
        )}
      </main>

      {/* Global Handover Modal (triggered from anywhere or from fast button) */}
      {isFastHandoverOpen && (
        <HandoverModal
          isOpen={isFastHandoverOpen}
          initialParcel={selectedParcelForHandover}
          onClose={() => {
            setIsFastHandoverOpen(false);
            setSelectedParcelForHandover(null);
          }}
          onHandoverComplete={() => {
            triggerRefresh();
          }}
        />
      )}

      {/* Resident Digital Pickup Pass Modal (phone view) */}
      <ResidentPickupPassModal
        token={activePassToken}
        onClose={() => setActivePassToken(null)}
      />

      {/* Footer */}
      <footer className="border-t border-slate-800/80 py-4 bg-slate-950/60 text-center text-xs text-slate-500">
        <p>Hostel Parcel Management System (Smart Drop & Collect) • Counter Desk Operations System</p>
      </footer>
    </div>
  );
}

export default App;
