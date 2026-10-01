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
      <div className="p-6 bg-white rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider bg-slate-100 text-slate-700 rounded-md">
                Storage Matrix
              </span>
              <span className="text-xs text-slate-400">Hostel Counter Shelf & Bin Grid</span>
            </div>
            <h2 className="text-xl font-semibold text-slate-900 tracking-tight">Storage Locations Matrix</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Live physical map of shelves, bins, and oversized storage racks
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsAddSlotOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white font-medium text-xs rounded-lg shadow-sm transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Storage Slot</span>
            </button>
            <button
              onClick={fetchSlots}
              disabled={loading}
              className="p-1.5 bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200 rounded-lg transition"
              title="Refresh Slots"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Occupancy Progress Bar */}
        {stats && (
          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500">Total Locker Capacity: <strong className="text-slate-900 font-medium">{stats.total}</strong> slots</span>
              <span className="text-slate-700 font-medium">
                {stats.occupied} Occupied ({stats.occupancyRate}%) • {stats.available} Free
              </span>
            </div>
            <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden flex">
              <div 
                className="h-full bg-slate-900 transition-all duration-500 rounded-full"
                style={{ width: `${stats.occupancyRate}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-400 pt-0.5">
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-slate-900" /> Occupied ({stats.occupied})
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-slate-300" /> Free ({stats.available})
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="p-3 bg-white rounded-xl border border-slate-200/80 flex flex-wrap items-center gap-3 shadow-xs">
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-slate-500">Zone:</span>
          <select
            value={selectedZone}
            onChange={(e) => setSelectedZone(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400"
          >
            <option value="ALL">All Zones</option>
            <option value="Zone A">Zone A (Shelves)</option>
            <option value="Zone B">Zone B (Shelves)</option>
            <option value="Zone C">Zone C (Bins)</option>
            <option value="Zone D">Zone D (Oversized)</option>
          </select>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="text-xs text-slate-500">Status:</span>
          <select
            value={selectedOccupancy}
            onChange={(e) => setSelectedOccupancy(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400"
          >
            <option value="ALL">All Slots</option>
            <option value="0">Available Only</option>
            <option value="1">Occupied Only</option>
          </select>
        </div>
      </div>

      {/* Slot Matrix by Zone */}
      <div className="space-y-5">
        {zones.map((zoneName) => {
          const zoneSlots = slots.filter((s) => s.zone === zoneName);
          const occupiedInZone = zoneSlots.filter((s) => s.is_occupied === 1).length;

          return (
            <div key={zoneName} className="p-5 bg-white rounded-2xl border border-slate-200/80 shadow-sm space-y-3.5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <div className="flex items-center gap-2">
                  <Grid3X3 className="w-4 h-4 text-slate-500" />
                  <h3 className="text-sm font-semibold text-slate-900">{zoneName}</h3>
                  <span className="text-xs text-slate-400">({zoneSlots[0]?.location_type || 'Storage'})</span>
                </div>
                <span className="text-xs text-slate-500 font-medium">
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
                      className={`p-3.5 rounded-2xl border-2 transition-all duration-150 cursor-pointer text-left relative flex flex-col justify-between min-h-[95px] active:scale-95 ${
                        isOcc
                          ? 'bg-slate-50/90 border-slate-300 hover:border-slate-400 shadow-xs'
                          : 'bg-white border-slate-200/90 hover:border-slate-400 hover:bg-slate-50/50 shadow-xs'
                      }`}
                    >
                      {/* Top Bar */}
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="font-mono font-black text-sm text-slate-900">{slot.slot_code}</span>
                        <div
                          className={`w-2.5 h-2.5 rounded-full ${
                            isOcc ? 'bg-amber-500 ring-2 ring-amber-200' : 'bg-emerald-400'
                          }`}
                        />
                      </div>

                      {/* Content Info */}
                      {isOcc ? (
                        <div className="space-y-0.5 text-xs">
                          <p className="font-bold text-slate-900 truncate">{slot.resident_name || 'Resident'}</p>
                          <p className="text-slate-600 font-medium text-[11px]">Rm {slot.room_number || '—'}</p>
                          <p className="text-[10px] text-slate-400 truncate">{slot.courier_name}</p>
                        </div>
                      ) : (
                        <div className="pt-2">
                          <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                            Vacant
                          </span>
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/20 backdrop-blur-sm">
          <div className="w-full max-w-sm bg-white border border-slate-200 rounded-2xl p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-slate-600" />
                <h3 className="text-base font-mono font-semibold text-slate-900">{inspectedSlot.slot_code}</h3>
              </div>
              <span className={`px-2 py-0.5 text-[10px] font-medium rounded ${
                inspectedSlot.is_occupied === 1
                  ? 'bg-amber-50 text-amber-700 border border-amber-200'
                  : 'bg-slate-100 text-slate-700 border border-slate-200'
              }`}>
                {inspectedSlot.is_occupied === 1 ? 'Occupied' : 'Free / Available'}
              </span>
            </div>

            <div className="text-xs space-y-2 text-slate-600">
              <div className="flex justify-between">
                <span className="text-slate-400">Zone:</span>
                <span className="font-medium text-slate-800">{inspectedSlot.zone}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Storage Type:</span>
                <span className="font-medium text-slate-800">{inspectedSlot.location_type}</span>
              </div>

              {inspectedSlot.is_occupied === 1 && (
                <div className="pt-2 border-t border-slate-100 space-y-2">
                  <span className="font-medium text-slate-900 block">Holding Parcel:</span>
                  <div className="p-3 bg-slate-50 border border-slate-200/80 rounded-xl space-y-1">
                    <p className="text-slate-500">Tracking: <strong className="font-mono text-slate-800">{inspectedSlot.tracking_number}</strong></p>
                    <p className="text-slate-500">Resident: <strong className="text-slate-800">{inspectedSlot.resident_name}</strong> (Rm {inspectedSlot.room_number})</p>
                    <p className="text-slate-500">Courier: <strong className="text-slate-800">{inspectedSlot.courier_name}</strong></p>
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setInspectedSlot(null)}
              className="w-full py-2 bg-slate-900 hover:bg-slate-800 text-white font-medium rounded-xl text-xs transition"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Add Slot Modal */}
      {isAddSlotOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/20 backdrop-blur-sm">
          <div className="w-full max-w-sm bg-white border border-slate-200 rounded-2xl p-6 shadow-xl space-y-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">Add Storage Slot</h3>
              <p className="text-xs text-slate-500">Create a new shelf or bin location</p>
            </div>

            <form onSubmit={handleCreateSlot} className="space-y-3">
              <div>
                <label className="text-xs text-slate-700 font-medium">Slot Code (e.g. SHELF-A13, BIN-C09) *</label>
                <input
                  type="text"
                  required
                  value={newSlotCode}
                  onChange={(e) => setNewSlotCode(e.target.value.toUpperCase())}
                  placeholder="SHELF-A13"
                  className="w-full mt-1 px-3 py-2 bg-white border border-slate-200 rounded-xl text-slate-900 font-mono text-xs uppercase focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400"
                />
              </div>

              <div>
                <label className="text-xs text-slate-700 font-medium">Zone</label>
                <select
                  value={newSlotZone}
                  onChange={(e) => setNewSlotZone(e.target.value)}
                  className="w-full mt-1 px-3 py-2 bg-white border border-slate-200 rounded-xl text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400"
                >
                  <option value="Zone A">Zone A</option>
                  <option value="Zone B">Zone B</option>
                  <option value="Zone C">Zone C</option>
                  <option value="Zone D">Zone D</option>
                </select>
              </div>

              <div>
                <label className="text-xs text-slate-700 font-medium">Location Type</label>
                <select
                  value={newSlotType}
                  onChange={(e) => setNewSlotType(e.target.value)}
                  className="w-full mt-1 px-3 py-2 bg-white border border-slate-200 rounded-xl text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400"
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
                  className="flex-1 py-2 bg-slate-100 text-slate-700 font-medium rounded-xl text-xs hover:bg-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 bg-slate-900 hover:bg-slate-800 text-white font-medium rounded-xl text-xs"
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
