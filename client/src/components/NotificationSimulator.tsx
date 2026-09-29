import React, { useState, useEffect } from 'react';
import { 
  Send, Mail, Bell, MessageSquare, ExternalLink, 
  CheckCircle2, Clock, Smartphone, RefreshCw 
} from 'lucide-react';
import { NotificationLog } from '../types';
import { api } from '../services/api';

interface NotificationSimulatorProps {
  onOpenPassPreview?: (token: string) => void;
  refreshTrigger?: number;
}

export const NotificationSimulator: React.FC<NotificationSimulatorProps> = ({
  onOpenPassPreview,
  refreshTrigger = 0
}) => {
  const [logs, setLogs] = useState<NotificationLog[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeChannelTab, setActiveChannelTab] = useState<'telegram' | 'email'>('telegram');

  useEffect(() => {
    fetchLogs();
  }, [refreshTrigger]);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const data = await api.getNotifications(30);
      setLogs(data);
    } catch (err) {
      console.warn('Could not fetch notifications:', err);
    } finally {
      setLoading(false);
    }
  };

  const telegramLogs = logs.filter((l) => l.channel === 'telegram');
  const emailLogs = logs.filter((l) => l.channel === 'email');

  const latestTelegram = telegramLogs[0];
  const latestEmail = emailLogs[0];

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Banner */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 p-6 bg-slate-900/90 rounded-3xl border border-slate-800 shadow-xl backdrop-blur-md">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider bg-sky-500/20 text-sky-300 rounded-full border border-sky-500/30">
              Notification Engine
            </span>
            <span className="text-xs text-slate-400">Telegram Bot & Email Dispatcher</span>
          </div>
          <h2 className="text-2xl font-bold text-white tracking-tight">Automated Resident Alerts</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Real-time inspection of resident pickup notifications, Telegram bot dispatches, and email alerts.
          </p>
        </div>

        <button
          onClick={fetchLogs}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs rounded-xl border border-slate-700 transition"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Feed</span>
        </button>
      </div>

      {/* Simulator Previews (Telegram Smartphone View & Email View) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Phone Preview: Telegram Bot Message */}
        <div className="p-6 bg-slate-900/80 rounded-3xl border border-slate-800 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Smartphone className="w-5 h-5 text-sky-400" />
              <h3 className="text-base font-bold text-white">Telegram Bot Smartphone View</h3>
            </div>
            <span className="text-xs text-sky-400 font-semibold flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-sky-400 animate-pulse" />
              @UniHostelParcelBot
            </span>
          </div>

          {/* Smartphone Shell */}
          <div className="max-w-xs mx-auto bg-slate-950 border-4 border-slate-800 rounded-[36px] p-3 shadow-2xl relative overflow-hidden">
            {/* Phone Speaker Notch */}
            <div className="w-20 h-4 bg-slate-800 mx-auto rounded-full mb-3" />

            {/* Telegram Header */}
            <div className="bg-sky-600/90 text-white p-2.5 rounded-2xl flex items-center justify-between mb-3 text-xs">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center font-bold">🤖</div>
                <div>
                  <div className="font-bold leading-tight">Hostel Parcel Bot</div>
                  <div className="text-[10px] text-sky-100">bot service</div>
                </div>
              </div>
              <span className="text-[10px] text-sky-200">Official</span>
            </div>

            {/* Message Bubble */}
            {latestTelegram ? (
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 space-y-2 text-xs text-slate-200 shadow-md">
                <div className="flex items-center justify-between text-[10px] text-sky-400 font-bold border-b border-slate-800 pb-1.5">
                  <span>{latestTelegram.title}</span>
                  <span>{new Date(latestTelegram.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                </div>
                <div 
                  className="space-y-1.5 text-[11px] leading-relaxed"
                  dangerouslySetInnerHTML={{ __html: latestTelegram.message.replace(/\n/g, '<br/>') }}
                />
                <div className="pt-2 border-t border-slate-800 flex justify-end text-[10px] text-slate-400">
                  <span>To: {latestTelegram.recipient}</span>
                </div>
              </div>
            ) : (
              <div className="py-12 text-center text-xs text-slate-500">
                Perform an intake check-in to trigger a live Telegram Bot notification!
              </div>
            )}
          </div>
        </div>

        {/* Email Client Preview */}
        <div className="p-6 bg-slate-900/80 rounded-3xl border border-slate-800 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Mail className="w-5 h-5 text-indigo-400" />
              <h3 className="text-base font-bold text-white">Student Email Inbox Preview</h3>
            </div>
            <span className="text-xs text-indigo-400 font-semibold">SMTP / Transactional Dispatch</span>
          </div>

          {latestEmail ? (
            <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-4 text-xs">
              <div className="space-y-1 border-b border-slate-800 pb-3 text-slate-400">
                <div className="flex justify-between">
                  <span>From:</span>
                  <span className="text-slate-200">parcel-desk@university.edu</span>
                </div>
                <div className="flex justify-between">
                  <span>To:</span>
                  <span className="text-indigo-300 font-medium">{latestEmail.recipient}</span>
                </div>
                <div className="flex justify-between">
                  <span>Subject:</span>
                  <span className="text-white font-bold">{latestEmail.title}</span>
                </div>
              </div>

              <div className="p-4 bg-slate-900 rounded-xl border border-slate-800 whitespace-pre-line text-slate-300 font-mono text-[11px] leading-relaxed">
                {latestEmail.message}
              </div>

              <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                <span>Dispatch Status: <strong className="text-emerald-400">Delivered (200 OK)</strong></span>
                <span>{new Date(latestEmail.created_at).toLocaleString()}</span>
              </div>
            </div>
          ) : (
            <div className="py-20 text-center text-xs text-slate-500">
              No email dispatches yet. Complete an intake to generate emails!
            </div>
          )}
        </div>
      </div>

      {/* Dispatches Audit Log */}
      <div className="bg-slate-900/90 rounded-3xl border border-slate-800 shadow-2xl overflow-hidden backdrop-blur-md">
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Bell className="w-4 h-4 text-indigo-400" />
            Live Notification Dispatch Audit Ledger
          </h3>
          <span className="text-xs text-slate-400">{logs.length} events logged</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/60 text-slate-400 font-semibold uppercase tracking-wider">
                <th className="py-3 px-4">Channel</th>
                <th className="py-3 px-4">Recipient</th>
                <th className="py-3 px-4">Subject / Title</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80 text-slate-200">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-800/40 transition">
                  <td className="py-3 px-4">
                    {log.channel === 'telegram' ? (
                      <span className="inline-flex items-center gap-1 font-bold text-sky-400 bg-sky-950/60 border border-sky-500/30 px-2 py-0.5 rounded-lg text-[11px]">
                        Telegram
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 font-bold text-indigo-400 bg-indigo-950/60 border border-indigo-500/30 px-2 py-0.5 rounded-lg text-[11px]">
                        Email
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 font-medium text-slate-300">{log.recipient}</td>
                  <td className="py-3 px-4 font-semibold text-white">{log.title}</td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded-full font-bold text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                      Delivered
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right text-slate-400 font-mono text-[11px]">
                    {new Date(log.created_at).toLocaleTimeString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
