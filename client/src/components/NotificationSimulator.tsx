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
    <div className="space-y-5">
      {/* Banner */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 p-6 bg-white rounded-2xl border border-slate-200/80 shadow-sm">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider bg-slate-100 text-slate-700 rounded-md">
              Alerts Telemetry
            </span>
            <span className="text-xs text-slate-400">Telegram Bot & Email Dispatcher</span>
          </div>
          <h2 className="text-xl font-semibold text-slate-900 tracking-tight">Automated Resident Alerts</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time inspection of resident pickup notifications, Telegram bot dispatches, and email alerts.
          </p>
        </div>

        <button
          onClick={fetchLogs}
          disabled={loading}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 hover:bg-slate-100 text-slate-700 font-medium text-xs rounded-lg border border-slate-200 transition"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Feed</span>
        </button>
      </div>

      {/* Simulator Previews (Telegram Smartphone View & Email View) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Phone Preview: Telegram Bot Message */}
        <div className="p-6 bg-white rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-slate-600" />
              <h3 className="text-sm font-semibold text-slate-900">Telegram Bot Smartphone View</h3>
            </div>
            <span className="text-xs text-slate-500 font-medium flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              @UniHostelParcelBot
            </span>
          </div>

          {/* Smartphone Shell */}
          <div className="max-w-xs mx-auto bg-slate-50 border border-slate-200 rounded-[32px] p-3 shadow-sm relative overflow-hidden">
            {/* Phone Speaker Notch */}
            <div className="w-16 h-3 bg-slate-200 mx-auto rounded-full mb-3" />

            {/* Telegram Header */}
            <div className="bg-slate-900 text-white p-2.5 rounded-xl flex items-center justify-between mb-3 text-xs">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center font-bold text-[10px]">🤖</div>
                <div>
                  <div className="font-semibold leading-tight text-xs">Hostel Parcel Bot</div>
                  <div className="text-[10px] text-slate-300">automated service</div>
                </div>
              </div>
              <span className="text-[10px] text-slate-300">Official</span>
            </div>

            {/* Message Bubble */}
            {latestTelegram ? (
              <div className="bg-white border border-slate-200/90 rounded-xl p-3 space-y-2 text-xs text-slate-800 shadow-xs">
                <div className="flex items-center justify-between text-[10px] text-slate-500 font-semibold border-b border-slate-100 pb-1.5">
                  <span>{latestTelegram.title}</span>
                  <span>{new Date(latestTelegram.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                </div>
                <div 
                  className="space-y-1 text-[11px] leading-relaxed text-slate-700"
                  dangerouslySetInnerHTML={{ __html: latestTelegram.message.replace(/\n/g, '<br/>') }}
                />
                <div className="pt-2 border-t border-slate-100 flex justify-end text-[10px] text-slate-400">
                  <span>To: {latestTelegram.recipient}</span>
                </div>
              </div>
            ) : (
              <div className="py-12 text-center text-xs text-slate-400">
                Perform an intake check-in to trigger a live Telegram Bot notification!
              </div>
            )}
          </div>
        </div>

        {/* Email Client Preview */}
        <div className="p-6 bg-white rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-slate-600" />
              <h3 className="text-sm font-semibold text-slate-900">Student Email Inbox Preview</h3>
            </div>
            <span className="text-xs text-slate-400 font-medium">Transactional Dispatch</span>
          </div>

          {latestEmail ? (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3 text-xs">
              <div className="space-y-1 border-b border-slate-200/80 pb-2.5 text-slate-600">
                <div className="flex justify-between">
                  <span className="text-slate-400">From:</span>
                  <span className="text-slate-800 font-medium">parcel-desk@university.edu</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">To:</span>
                  <span className="text-slate-800 font-medium">{latestEmail.recipient}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Subject:</span>
                  <span className="text-slate-900 font-semibold">{latestEmail.title}</span>
                </div>
              </div>

              <div className="p-3.5 bg-white rounded-lg border border-slate-200 whitespace-pre-line text-slate-700 font-mono text-[11px] leading-relaxed">
                {latestEmail.message}
              </div>

              <div className="flex items-center justify-between text-[11px] text-slate-400 pt-0.5">
                <span>Dispatch Status: <strong className="text-emerald-600 font-medium">Delivered (200 OK)</strong></span>
                <span>{new Date(latestEmail.created_at).toLocaleString()}</span>
              </div>
            </div>
          ) : (
            <div className="py-20 text-center text-xs text-slate-400">
              No email dispatches yet. Complete an intake to generate emails!
            </div>
          )}
        </div>
      </div>

      {/* Dispatches Audit Log */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
            <Bell className="w-3.5 h-3.5 text-slate-500" />
            Notification Dispatch Audit Ledger
          </h3>
          <span className="text-xs text-slate-400">{logs.length} events logged</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/75 text-slate-500 font-medium uppercase tracking-wider text-[11px]">
                <th className="py-2.5 px-4">Channel</th>
                <th className="py-2.5 px-4">Recipient</th>
                <th className="py-2.5 px-4">Subject / Title</th>
                <th className="py-2.5 px-4">Status</th>
                <th className="py-2.5 px-4 text-right">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50/80 transition">
                  <td className="py-3 px-4">
                    <span className="inline-flex items-center gap-1 font-medium bg-slate-100 text-slate-700 border border-slate-200 px-2 py-0.5 rounded text-[10px]">
                      {log.channel === 'telegram' ? 'Telegram' : 'Email'}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-medium text-slate-800">{log.recipient}</td>
                  <td className="py-3 px-4 text-slate-900 font-medium">{log.title}</td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded-full font-medium text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200">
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
