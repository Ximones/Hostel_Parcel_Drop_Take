import React, { useState, useEffect } from 'react';
import { 
  Users, Search, UploadCloud, Plus, Edit2, CheckCircle2, 
  AlertCircle, RefreshCw, FileText, Download, UserPlus 
} from 'lucide-react';
import { Resident } from '../types';
import { api } from '../services/api';
import { sounds } from '../utils/soundEffects';

export const ResidentDirectory: React.FC = () => {
  const [residents, setResidents] = useState<Resident[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isCsvModalOpen, setIsCsvModalOpen] = useState(false);
  const [csvText, setCsvText] = useState('');
  const [isImporting, setIsImporting] = useState(false);
  const [importSummary, setImportSummary] = useState<string | null>(null);

  // Edit resident modal
  const [editingResident, setEditingResident] = useState<Resident | null>(null);
  const [isAddResidentModalOpen, setIsAddResidentModalOpen] = useState(false);
  const [residentFormData, setResidentFormData] = useState({
    full_name: '',
    room_number: '',
    phone_number: '',
    email: '',
    telegram_chat_id: '',
    status: 'active' as 'active' | 'inactive'
  });

  useEffect(() => {
    fetchResidents();
  }, [searchQuery]);

  const fetchResidents = async () => {
    setLoading(true);
    try {
      const data = await api.getResidents({ search: searchQuery.trim() || undefined });
      setResidents(data);
    } catch (err) {
      console.warn('Error fetching residents:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenEdit = (resident: Resident) => {
    setEditingResident(resident);
    setResidentFormData({
      full_name: resident.full_name,
      room_number: resident.room_number,
      phone_number: resident.phone_number,
      email: resident.email,
      telegram_chat_id: resident.telegram_chat_id || '',
      status: resident.status
    });
  };

  const handleSaveResident = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingResident) {
        await api.updateResident(editingResident.id, residentFormData);
      } else {
        await api.createResident(residentFormData);
      }
      sounds.playScanSuccess();
      setEditingResident(null);
      setIsAddResidentModalOpen(false);
      fetchResidents();
    } catch (err: any) {
      sounds.playError();
      alert(err.message || 'Operation failed');
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      const content = evt.target?.result as string;
      if (content) setCsvText(content);
    };
    reader.readAsText(file);
  };

  const handleExecuteCsvImport = async () => {
    if (!csvText.trim()) {
      alert('Please select a CSV file or paste CSV content.');
      return;
    }

    setIsImporting(true);
    try {
      const res = await api.bulkImportResidents(csvText);
      sounds.playHandoverSuccess();
      setImportSummary(`Imported successfully: ${res.inserted} added, ${res.updated} updated.`);
      setTimeout(() => {
        setIsCsvModalOpen(false);
        setImportSummary(null);
        setCsvText('');
        fetchResidents();
      }, 2000);
    } catch (err: any) {
      sounds.playError();
      alert(err.message || 'CSV Import failed');
    } finally {
      setIsImporting(false);
    }
  };

  const downloadSampleCsv = () => {
    const sample = `full_name,room_number,phone_number,email,telegram_chat_id
Sarah Jenkins,B-04-12,+60123456789,sarah.j@student.edu,@sarah_j
Muhammad Daniel,A-02-04,+60198765432,daniel.m@student.edu,@mdaniel99
Chen Wei Ting,C-01-08,+60172345678,chen.wt@student.edu,@chen_wt
Aisha Al-Mansoor,B-03-02,+60112345678,aisha.m@student.edu,@aisha_alm`;

    const blob = new Blob([sample], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'hostel_residents_sample.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Banner */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 p-6 bg-slate-900/90 rounded-3xl border border-slate-800 shadow-xl backdrop-blur-md">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider bg-indigo-500/20 text-indigo-300 rounded-full border border-indigo-500/30">
              Module C
            </span>
            <span className="text-xs text-slate-400">Resident Directory & Roster</span>
          </div>
          <h2 className="text-2xl font-bold text-white tracking-tight">Hostel Residents</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            {residents.length} student{residents.length !== 1 ? 's' : ''} enrolled in hostel parcels database
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* CSV Bulk Import Button */}
          <button
            onClick={() => setIsCsvModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs rounded-xl border border-slate-700 transition"
          >
            <UploadCloud className="w-4 h-4 text-indigo-400" />
            <span>CSV Bulk Import</span>
          </button>

          {/* Add Resident Button */}
          <button
            onClick={() => {
              setEditingResident(null);
              setResidentFormData({
                full_name: '',
                room_number: '',
                phone_number: '',
                email: '',
                telegram_chat_id: '',
                status: 'active'
              });
              setIsAddResidentModalOpen(true);
            }}
            className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-indigo-600/20 transition"
          >
            <UserPlus className="w-4 h-4" />
            <span>Add Resident</span>
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="p-4 bg-slate-900/70 rounded-2xl border border-slate-800">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search resident by Room Number (e.g. B-04-12), Name, Phone, or Email..."
            className="w-full pl-10 pr-4 py-2.5 bg-slate-950/70 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-slate-900/90 rounded-3xl border border-slate-800 shadow-2xl overflow-hidden backdrop-blur-md">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/60 text-slate-400 font-semibold uppercase tracking-wider">
                <th className="py-4 px-4">Resident Name</th>
                <th className="py-4 px-4">Room Number</th>
                <th className="py-4 px-4">Phone Number</th>
                <th className="py-4 px-4">Email Address</th>
                <th className="py-4 px-4">Telegram</th>
                <th className="py-4 px-4">Parcels Pending</th>
                <th className="py-4 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80 text-slate-200">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-indigo-400" />
                    <span>Loading directory...</span>
                  </td>
                </tr>
              ) : residents.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500">
                    No residents found.
                  </td>
                </tr>
              ) : (
                residents.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-800/40 transition">
                    <td className="py-3.5 px-4 font-bold text-white flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-lg bg-indigo-500/20 text-indigo-300 flex items-center justify-center font-bold text-xs">
                        {r.full_name.charAt(0)}
                      </div>
                      <span>{r.full_name}</span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-bold text-amber-300 bg-amber-950/60 border border-amber-500/30 px-2 py-0.5 rounded-lg font-mono">
                        {r.room_number}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-300">{r.phone_number}</td>
                    <td className="py-3.5 px-4 text-slate-300">{r.email}</td>
                    <td className="py-3.5 px-4">
                      {r.telegram_chat_id ? (
                        <span className="text-sky-400 font-mono font-medium">{r.telegram_chat_id}</span>
                      ) : (
                        <span className="text-slate-600">—</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      {(r.active_parcels_count || 0) > 0 ? (
                        <span className="px-2 py-0.5 rounded-full font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                          {r.active_parcels_count} waiting
                        </span>
                      ) : (
                        <span className="text-slate-500">0</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => handleOpenEdit(r)}
                        className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-lg transition"
                        title="Edit Resident Details"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* CSV Bulk Import Modal */}
      {isCsvModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md">
          <div className="w-full max-w-xl bg-slate-900 border border-slate-700 rounded-3xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-lg font-bold text-white">CSV Bulk Resident Import</h3>
                <p className="text-xs text-slate-400">Import student roster via CSV spreadsheet</p>
              </div>
              <button
                type="button"
                onClick={downloadSampleCsv}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-indigo-300 rounded-xl text-xs font-semibold"
              >
                <Download className="w-3.5 h-3.5" /> Sample Template
              </button>
            </div>

            {/* File Drag and Drop / Input */}
            <div className="space-y-2">
              <label className="text-xs text-slate-300 font-semibold block">Select CSV File</label>
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={handleFileUpload}
                className="w-full text-xs text-slate-400 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-indigo-600 file:text-white hover:file:bg-indigo-500 cursor-pointer"
              />
            </div>

            {/* Direct Paste Area */}
            <div className="space-y-1">
              <label className="text-xs text-slate-400">Or Paste CSV Data (name, room, phone, email, [telegram]):</label>
              <textarea
                rows={6}
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                placeholder="Sarah Jenkins,B-04-12,+60123456789,sarah@student.edu,@sarah_j"
                className="w-full p-3 bg-slate-950 border border-slate-800 rounded-xl text-xs font-mono text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            {importSummary && (
              <div className="p-3 bg-emerald-950/60 border border-emerald-500/30 rounded-xl text-xs text-emerald-300 font-semibold">
                {importSummary}
              </div>
            )}

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsCsvModalOpen(false)}
                className="flex-1 py-2.5 bg-slate-800 text-slate-300 font-medium rounded-xl text-xs hover:bg-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isImporting || !csvText.trim()}
                onClick={handleExecuteCsvImport}
                className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl text-xs disabled:opacity-50"
              >
                {isImporting ? 'Processing Import...' : 'Import Residents'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Resident Modal */}
      {(isAddResidentModalOpen || editingResident) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md">
          <div className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-3xl p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-white mb-1">
              {editingResident ? 'Edit Resident Profile' : 'Register New Resident'}
            </h3>
            <p className="text-xs text-slate-400 mb-4">University Hostel Student Directory</p>

            <form onSubmit={handleSaveResident} className="space-y-3">
              <div>
                <label className="text-xs text-slate-300 font-medium">Student Full Name *</label>
                <input
                  type="text"
                  required
                  value={residentFormData.full_name}
                  onChange={(e) => setResidentFormData({ ...residentFormData, full_name: e.target.value })}
                  placeholder="e.g. Jason Lim"
                  className="w-full mt-1 px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-slate-300 font-medium">Room Number *</label>
                  <input
                    type="text"
                    required
                    value={residentFormData.room_number}
                    onChange={(e) => setResidentFormData({ ...residentFormData, room_number: e.target.value })}
                    placeholder="e.g. B-04-12"
                    className="w-full mt-1 px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-300 font-medium">Phone Number *</label>
                  <input
                    type="text"
                    required
                    value={residentFormData.phone_number}
                    onChange={(e) => setResidentFormData({ ...residentFormData, phone_number: e.target.value })}
                    placeholder="e.g. +60123456789"
                    className="w-full mt-1 px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs text-slate-300 font-medium">Email Address *</label>
                <input
                  type="email"
                  required
                  value={residentFormData.email}
                  onChange={(e) => setResidentFormData({ ...residentFormData, email: e.target.value })}
                  placeholder="e.g. student@university.edu"
                  className="w-full mt-1 px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white text-sm"
                />
              </div>

              <div>
                <label className="text-xs text-slate-300 font-medium">Telegram Username (Optional)</label>
                <input
                  type="text"
                  value={residentFormData.telegram_chat_id}
                  onChange={(e) => setResidentFormData({ ...residentFormData, telegram_chat_id: e.target.value })}
                  placeholder="e.g. @jason_lim"
                  className="w-full mt-1 px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white text-sm"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditingResident(null);
                    setIsAddResidentModalOpen(false);
                  }}
                  className="flex-1 py-2.5 bg-slate-800 text-slate-300 font-medium rounded-xl text-sm hover:bg-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl text-sm"
                >
                  {editingResident ? 'Update Profile' : 'Register Resident'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
