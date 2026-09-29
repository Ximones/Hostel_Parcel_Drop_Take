import React, { useState, useEffect } from 'react';
import { 
  Layers, MapPin, Package, CheckCircle2, AlertCircle, 
  Plus, RefreshCw, Box, Grid3X3, Filter 
} from 'lucide-react';
import { ParcelSlot } from '../types';
import { api } from '../services/api';
import { sounds } from '../utils/soundEffects';

interface ShelfSlotManagerProps {
  onSelectSlot?: (slot: ParcelSlot) => void;
  refreshTrigger?: number;
}

export const ShelfSlotManager: React.FC<ShelfSlotManagerProps> = ({
  onSelectSlot,
  refreshTrigger = 0
}) => {
  const [slots, setSlots] = useState<ParcelSlot[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [selectedZone, setSelectedZone] = useState('ALL');
  const [selectedOccupancy, setSelectedOccupancy] = useState('ALL');

  // Add slot modal
  const [isAddSlotOpen, setIsAddSlotOpen] = useState(false);
  const [newSlotCode, setNewSlotCode] = useState('');
  const [newSlotZone, setNewSlotZone] = useState('Zone A');
  const [newSlotType, setNewSlotType] = useState('Shelf');

  // Active inspected slot detail
  const [inspectedSlot, setInspectedSlot] = useState<ParcelSlot | null>(null);

  useEffect(() => {
    fetchSlots();
  }, [selectedZone, selectedOccupancy, refreshTrigger]);

  const fetchSlots = async () => {
    setLoading(true);
    try {
      const data = await api.getSlots({
        zone: selectedZone !== 'ALL' ? selectedZone : undefined,
        occupied: selectedOccupancy !== 'ALL' ? selectedOccupancy : undefined
      });
      setSlots(data.slots || []);
      setStats(data.stats);
    } catch (err) {
      console.warn('Error fetching slots:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSlotCode.trim()) return;

    try {
      await api.createSlot({
        slot_code: newSlotCode.trim().toUpperCase(),
        zone: newSlotZone,
        location_type: newSlotType
      });
      sounds.playScanSuccess();
      setIsAddSlotOpen(false);
      setNewSlotCode('');
      fetchSlots();
    } catch (err: any) {
      sounds.playError();
      alert(err.message || 'Failed to create slot');
    }
  };

  // Group slots by Zone for visual layout
  const zones = Array.from(new Set(slots.map((s) => s.zone))).sort();

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Top Banner & Stats */}
      <div className="p-6 bg-slate-900/90 rounded-3xl border border-slate-800 shadow-xl backdrop-blur-md space-y-4">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider bg-indigo-500/20 text-indigo-300 rounded-full border border-indigo-500/30">
                Physical Inventory
              </span>
              <span className="text-xs text-slate-400">Hostel Counter Shelf & Bin Grid</span>
            </div>
            <h2 className="text-2xl font-bold text-white tracking-tight">Storage Locations Matrix</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Live physical map of shelves, bins, and oversized storage racks
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsAddSlotOpen(true)}
              className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-indigo-600/20 transition"
            >
              <Plus className="w-4 h-4" />
              <span>Add Storage Slot</span>
            </button>
            <button
              onClick={fetchSlots}
              disabled={loading}
              className="p-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl transition"
              title="Refresh Slots"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Occupancy Progress Bar */}
        {stats && (
          <div className="p-4 bg-slate-950/70 rounded-2xl border border-slate-800/80 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400">Total Counter Capacity: <strong className="text-white">{stats.total}</strong> slots</span>
              <span className="text-slate-300 font-bold">
                {stats.occupied} Occupied ({stats.occupancyRate}%) • {stats.available} Free
              </span>
            </div>
            <div className="w-full h-3 bg-slate-800 rounded-full overflow-hidden flex">
              <div 
                className="h-full bg-gradient-to-r from-amber-500 to-rose-500 transition-all duration-500"
                style={{ width: `${stats.occupancyRate}%` }}
              />
              <div 
                className="h-full bg-emerald-500/80 transition-all duration-500"
                style={{ width: `${100 - stats.occupancyRate}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-500 pt-0.5">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500" /> Occupied Slots ({stats.occupied})
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Free Slots ({stats.available})
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="p-4 bg-slate-900/70 rounded-2xl border border-slate-800 flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-400">Zone:</span>
          <select
            value={selectedZone}
            onChange={(e) => setSelectedZone(e.target.value)}
            className="bg-slate-950 border border-slate-700 rounded-xl text-xs text-white px-3 py-1.5 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            <option value="ALL">All Zones</option>
            <option value="Zone A">Zone A (Shelves)</option>
            <option value="Zone B">Zone B (Shelves)</option>
            <option value="Zone C">Zone C (Bins)</option>
            <option value="Zone D">Zone D (Oversized)</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-400">Status:</span>
          <select
            value={selectedOccupancy}
            onChange={(e) => setSelectedOccupancy(e.target.value)}
            className="bg-slate-950 border border-slate-700 rounded-xl text-xs text-white px-3 py-1.5 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            <option value="ALL">All Slots</option>
            <option value="0">Available Only</option>
            <option value="1">Occupied Only</option>
          </select>
        </div>
      </div>

      {/* Slot Matrix by Zone */}
      <div className="space-y-6">
        {zones.map((zoneName) => {
          const zoneSlots = slots.filter((s) => s.zone === zoneName);
          const occupiedInZone = zoneSlots.filter((s) => s.is_occupied === 1).length;

          return (
            <div key={zoneName} className="p-6 bg-slate-900/80 rounded-3xl border border-slate-800 shadow-xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <Grid3X3 className="w-5 h-5 text-indigo-400" />
                  <h3 className="text-base font-bold text-white">{zoneName}</h3>
                  <span className="text-xs text-slate-400">({zoneSlots[0]?.location_type || 'Storage'})</span>
                </div>
                <span className="text-xs font-semibold text-slate-400">
                  {occupiedInZone} / {zoneSlots.length} Occupied
                </span>
              </div>

              {/* Grid Tiles */}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                {zoneSlots.map((slot) => {
                  const isOcc = slot.is_occupied === 1;
                  return (
                    <div
                      key={slot.id}
                      onClick={() => setInspectedSlot(slot)}
                      className={`p-3.5 rounded-2xl border transition-all duration-200 cursor-pointer text-left relative overflow-hidden group hover:scale-[1.03] ${
                        isOcc
                          ? 'bg-rose-950/20 border-rose-500/40 hover:border-rose-400 shadow-md shadow-rose-950/20'
                          : 'bg-emerald-950/20 border-emerald-500/40 hover:border-emerald-400 shadow-md shadow-emerald-950/20'
                      }`}
                    >
                      {/* Top Bar */}
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-mono font-black text-sm text-white">{slot.slot_code}</span>
                        <div
                          className={`w-2.5 h-2.5 rounded-full ${
                            isOcc ? 'bg-rose-500 shadow-[0_0_6px_#f43f5e]' : 'bg-emerald-400 shadow-[0_0_6px_#34d399]'
                          }`}
                        />
                      </div>

                      {/* Content Info */}
                      {isOcc ? (
                        <div className="space-y-0.5 text-[11px]">
                          <p className="font-bold text-slate-200 truncate">{slot.resident_name || 'Resident'}</p>
                          <p className="text-amber-400 font-medium">Rm {slot.room_number || '—'}</p>
                          <p className="text-[10px] text-slate-400 truncate">{slot.courier_name}</p>
                        </div>
                      ) : (
                        <div className="py-2 text-center text-xs font-semibold text-emerald-400">
                          AVAILABLE
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Inspected Slot Modal */}
      {inspectedSlot && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md">
          <div className="w-full max-w-sm bg-slate-900 border border-slate-700 rounded-3xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <MapPin className="w-5 h-5 text-indigo-400" />
                <h3 className="text-lg font-mono font-black text-white">{inspectedSlot.slot_code}</h3>
              </div>
              <span className={`px-2.5 py-0.5 text-xs font-bold rounded-lg ${
                inspectedSlot.is_occupied === 1
                  ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                  : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
              }`}>
                {inspectedSlot.is_occupied === 1 ? 'Occupied' : 'Free / Available'}
              </span>
            </div>

            <div className="text-xs space-y-2 text-slate-300">
              <div className="flex justify-between">
                <span className="text-slate-500">Zone:</span>
                <span className="font-medium text-white">{inspectedSlot.zone}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Storage Type:</span>
                <span className="font-medium text-white">{inspectedSlot.location_type}</span>
              </div>

              {inspectedSlot.is_occupied === 1 && (
                <>
                  <div className="pt-2 border-t border-slate-800 space-y-2">
                    <span className="font-bold text-amber-300 block">Current Parcel Holding:</span>
                    <div className="p-3 bg-slate-950 rounded-xl space-y-1">
                      <p className="text-slate-400">Tracking: <strong className="font-mono text-white">{inspectedSlot.tracking_number}</strong></p>
                      <p className="text-slate-400">Resident: <strong className="text-white">{inspectedSlot.resident_name}</strong> (Rm {inspectedSlot.room_number})</p>
                      <p className="text-slate-400">Courier: <strong className="text-indigo-400">{inspectedSlot.courier_name}</strong></p>
                    </div>
                  </div>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => setInspectedSlot(null)}
              className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-semibold rounded-xl text-xs transition"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Add Slot Modal */}
      {isAddSlotOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md">
          <div className="w-full max-w-sm bg-slate-900 border border-slate-700 rounded-3xl p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-white mb-1">Add Storage Slot</h3>
            <p className="text-xs text-slate-400 mb-4">Create a new shelf or bin location</p>

            <form onSubmit={handleCreateSlot} className="space-y-3">
              <div>
                <label className="text-xs text-slate-300 font-medium">Slot Code (e.g. SHELF-A13, BIN-C09) *</label>
                <input
                  type="text"
                  required
                  value={newSlotCode}
                  onChange={(e) => setNewSlotCode(e.target.value.toUpperCase())}
                  placeholder="SHELF-A13"
                  className="w-full mt-1 px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white font-mono text-sm uppercase"
                />
              </div>

              <div>
                <label className="text-xs text-slate-300 font-medium">Zone</label>
                <select
                  value={newSlotZone}
                  onChange={(e) => setNewSlotZone(e.target.value)}
                  className="w-full mt-1 px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white text-xs"
                >
                  <option value="Zone A">Zone A</option>
                  <option value="Zone B">Zone B</option>
                  <option value="Zone C">Zone C</option>
                  <option value="Zone D">Zone D</option>
                </select>
              </div>

              <div>
                <label className="text-xs text-slate-300 font-medium">Location Type</label>
                <select
                  value={newSlotType}
                  onChange={(e) => setNewSlotType(e.target.value)}
                  className="w-full mt-1 px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white text-xs"
                >
                  <option value="Shelf">Shelf</option>
                  <option value="Bin">Bin (Small Envelopes)</option>
                  <option value="Oversized Rack">Oversized Rack</option>
                </select>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddSlotOpen(false)}
                  className="flex-1 py-2.5 bg-slate-800 text-slate-300 font-medium rounded-xl text-xs hover:bg-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl text-xs"
                >
                  Create Slot
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
