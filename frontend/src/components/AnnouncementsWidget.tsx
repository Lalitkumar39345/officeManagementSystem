import React, { useState, useEffect } from 'react';
import api from '../api/client';
import {
  Megaphone,
  Calendar,
  User,
  ShieldAlert,
  X,
  CheckCheck,
} from 'lucide-react';

export interface Announcement {
  id: number;
  sender_id: number;
  title: string;
  message: string;
  target_role: 'all' | 'employee' | 'manager';
  priority: 'normal' | 'important' | 'urgent';
  created_at: string;
  sender_name?: string;
  sender_email?: string;
}

interface AnnouncementsWidgetProps {
  limit?: number;
  showHeader?: boolean;
}

export const AnnouncementsWidget: React.FC<AnnouncementsWidgetProps> = ({
  limit = 5,
  showHeader = true,
}) => {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [dismissingId, setDismissingId] = useState<number | null>(null);
  const [clearingAll, setClearingAll] = useState<boolean>(false);

  useEffect(() => {
    const fetchAnnouncements = async () => {
      try {
        setLoading(true);
        const res = await api.get('/announcements');
        setAnnouncements(res.data.data || []);
      } catch (err) {
        console.error('Failed to load announcements', err);
      } finally {
        setLoading(false);
      }
    };

    fetchAnnouncements();
  }, []);

  const handleDismiss = async (id: number) => {
    const previous = announcements;
    setDismissingId(id);
    setAnnouncements((prev) => prev.filter((item) => item.id !== id));

    try {
      await api.post(`/announcements/${id}/dismiss`);
    } catch (err) {
      console.error('Failed to dismiss announcement', err);
      setAnnouncements(previous);
    } finally {
      setDismissingId(null);
    }
  };

  const handleDismissAll = async () => {
    const previous = announcements;
    setClearingAll(true);
    setAnnouncements([]);

    try {
      await api.post('/announcements/dismiss-all');
    } catch (err) {
      console.error('Failed to dismiss all announcements', err);
      setAnnouncements(previous);
    } finally {
      setClearingAll(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs animate-pulse">
        <div className="h-4 w-40 bg-slate-200 rounded mb-4"></div>
        <div className="h-12 bg-slate-100 rounded-xl mb-2"></div>
      </div>
    );
  }

  if (announcements.length === 0) {
    return null; // Don't take up space if there are no announcements
  }

  const displayedAnnouncements = announcements.slice(0, limit);
  const urgentAnnouncement = displayedAnnouncements.find((a) => a.priority === 'urgent');

  return (
    <div className="space-y-4">
      {/* Urgent Alert Banner (if any) */}
      {urgentAnnouncement && (
        <div className="p-4 rounded-2xl bg-gradient-to-r from-rose-600 to-red-600 text-white shadow-md shadow-rose-500/20 flex items-start gap-3.5">
          <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
            <ShieldAlert size={20} className="text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-white text-rose-700">
                  Urgent Alert
                </span>
                <span className="text-xs text-rose-100 font-medium">
                  From {urgentAnnouncement.sender_name || 'Admin'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleDismiss(urgentAnnouncement.id)}
                disabled={dismissingId === urgentAnnouncement.id}
                title="Mark as seen & remove"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-white text-[11px] font-semibold transition shrink-0"
              >
                <X size={13} />
                <span>Remove</span>
              </button>
            </div>
            <h4 className="font-extrabold text-sm sm:text-base mt-1">
              {urgentAnnouncement.title}
            </h4>
            <p className="text-xs sm:text-sm text-rose-100 mt-1 leading-relaxed whitespace-pre-line">
              {urgentAnnouncement.message}
            </p>
          </div>
        </div>
      )}

      {/* Official Notice Board Card */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs">
        {showHeader && (
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100 mb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <Megaphone size={18} />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-sm">
                  Official Company Broadcasts & Notices
                </h3>
                <p className="text-[11px] text-slate-400">
                  Live announcements broadcasted directly by Executive Admin
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-100 text-slate-600">
                {announcements.length} active
              </span>
              <button
                type="button"
                onClick={handleDismissAll}
                disabled={clearingAll}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-600 border border-slate-200 hover:border-rose-200 transition"
              >
                <CheckCheck size={13} />
                <span>{clearingAll ? 'Removing...' : 'Clear All Seen'}</span>
              </button>
            </div>
          </div>
        )}

        <div className="space-y-3">
          {displayedAnnouncements.map((item) => {
            const isUrgent = item.priority === 'urgent';
            const isImportant = item.priority === 'important';

            return (
              <div
                key={item.id}
                className={`p-4 rounded-xl border transition-all ${
                  isUrgent
                    ? 'bg-rose-50/50 border-rose-200'
                    : isImportant
                    ? 'bg-amber-50/50 border-amber-200'
                    : 'bg-slate-50/70 border-slate-200/80 hover:bg-slate-50'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider ${
                        isUrgent
                          ? 'bg-rose-600 text-white'
                          : isImportant
                          ? 'bg-amber-500 text-white'
                          : 'bg-indigo-100 text-indigo-700'
                      }`}
                    >
                      {item.priority}
                    </span>

                    <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-white border border-slate-200 text-slate-600 capitalize">
                      Target:{' '}
                      {item.target_role === 'all'
                        ? 'All Staff & Managers'
                        : item.target_role === 'employee'
                        ? 'Employees Only'
                        : 'Managers Only'}
                    </span>

                    <h4 className="font-extrabold text-slate-900 text-sm">
                      {item.title}
                    </h4>
                  </div>

                  <div className="flex items-center gap-1.5 text-[11px] text-slate-400 font-medium shrink-0">
                    <Calendar size={12} />
                    <span>{new Date(item.created_at).toLocaleString()}</span>
                  </div>
                </div>

                <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line pl-1">
                  {item.message}
                </p>

                <div className="mt-2.5 pt-2 border-t border-slate-200/60 flex items-center justify-between gap-2 text-[11px] text-slate-400">
                  <span className="flex items-center gap-1">
                    <User size={11} className="text-slate-400" />
                    Sent by: <span className="font-semibold text-slate-600">{item.sender_name || 'Admin'}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDismiss(item.id)}
                    disabled={dismissingId === item.id}
                    title="Seen — Remove from my notices"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white hover:bg-rose-50 text-slate-500 hover:text-rose-600 border border-slate-200 hover:border-rose-200 font-semibold transition"
                  >
                    <X size={12} />
                    <span>Mark Seen &amp; Remove</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default AnnouncementsWidget;
