import React, { useState, useEffect } from 'react';
import api from '../../api/client';
import {
  Megaphone,
  Users,
  Briefcase,
  Globe,
  AlertCircle,
  CheckCircle2,
  Trash2,
  Calendar,
  Sparkles,
  Send,
  ShieldAlert,
  Clock,
} from 'lucide-react';

interface Announcement {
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

export const BroadcastsPage: React.FC = () => {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [notification, setNotification] = useState<string | null>(null);
  const [errorNotification, setErrorNotification] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    title: '',
    message: '',
    target_role: 'employee' as 'all' | 'employee' | 'manager',
    priority: 'important' as 'normal' | 'important' | 'urgent',
  });

  const fetchAnnouncements = async () => {
    try {
      setLoading(true);
      const res = await api.get('/announcements?includeDismissed=true');
      setAnnouncements(res.data.data || []);
    } catch (err: any) {
      console.error('Failed to load announcements', err);
      setErrorNotification('Failed to load announcements history.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnnouncements();
  }, []);

  const handleTemplateClick = (title: string, message: string, priority: 'normal' | 'important' | 'urgent') => {
    setFormData((prev) => ({
      ...prev,
      title,
      message,
      priority,
    }));
  };

  const handleBroadcastSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim() || !formData.message.trim()) {
      alert('Please fill in both title and message.');
      return;
    }

    try {
      setSubmitting(true);
      const res = await api.post('/announcements', formData);

      setNotification(res.data.message || 'Announcement broadcasted successfully!');
      setTimeout(() => setNotification(null), 4000);

      setFormData({
        title: '',
        message: '',
        target_role: 'employee',
        priority: 'important',
      });

      fetchAnnouncements();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to send broadcast.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteAnnouncement = async (id: number, title: string) => {
    if (!window.confirm(`Delete announcement "${title}"?`)) return;

    try {
      await api.delete(`/announcements/${id}`);
      setNotification('Announcement removed from notice boards.');
      setTimeout(() => setNotification(null), 3000);
      setAnnouncements((prev) => prev.filter((a) => a.id !== id));
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to delete announcement.');
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2.5">
            <Megaphone className="text-indigo-600" />
            Company Broadcast & Announcement Console
          </h2>
          <p className="text-sm text-slate-500">
            Send instant broadcast notifications to all 450+ employees, managers, or the entire organization
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="px-3.5 py-2 bg-white rounded-xl border border-slate-200/80 shadow-xs text-xs font-semibold text-slate-700">
            Total Broadcasts: <span className="text-indigo-600 font-bold">{announcements.length}</span>
          </div>
        </div>
      </div>

      {notification && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium flex items-center gap-2 shadow-xs animate-in fade-in">
          <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
          <span>{notification}</span>
        </div>
      )}

      {errorNotification && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm font-medium flex items-center gap-2 shadow-xs">
          <AlertCircle size={18} className="text-rose-600 shrink-0" />
          <span>{errorNotification}</span>
        </div>
      )}

      {/* Composer Section */}
      <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200/80 shadow-xs">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-6">
          <div>
            <h3 className="font-extrabold text-slate-900 text-base flex items-center gap-2">
              <Send size={18} className="text-indigo-600" />
              Compose New Broadcast
            </h3>
            <p className="text-xs text-slate-500">
              Recipients will receive an instant notification in their bell icon 🔔 and see it on their dashboard
            </p>
          </div>

          {/* Quick templates */}
          <div className="hidden lg:flex items-center gap-1.5">
            <span className="text-xs text-slate-400 font-medium">Quick Templates:</span>
            <button
              type="button"
              onClick={() =>
                handleTemplateClick(
                  'All-Hands Townhall Sync',
                  'Dear Team,\n\nPlease join us for our quarterly all-hands sync tomorrow at 10:00 AM IST. We will be sharing major company milestones, domain roadmaps, and answering questions.',
                  'important'
                )
              }
              className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-indigo-50 hover:text-indigo-600 text-slate-600 transition"
            >
              + Townhall
            </button>
            <button
              type="button"
              onClick={() =>
                handleTemplateClick(
                  'Official Company Holiday Notice',
                  'Office will remain closed this Friday for the public holiday. Normal business operations and client domain support will resume on Monday.',
                  'normal'
                )
              }
              className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-emerald-50 hover:text-emerald-600 text-slate-600 transition"
            >
              + Holiday
            </button>
            <button
              type="button"
              onClick={() =>
                handleTemplateClick(
                  'Urgent: Scheduled Infrastructure Maintenance',
                  'Critical database maintenance will take place tonight between 02:00 AM - 04:00 AM IST. Internal portals may experience momentary disruptions.',
                  'urgent'
                )
              }
              className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-rose-50 hover:text-rose-600 text-slate-600 transition"
            >
              + Maintenance
            </button>
          </div>
        </div>

        <form onSubmit={handleBroadcastSubmit} className="space-y-6">
          {/* Target Audience Selector (Visual Radio Cards) */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
              Step 1: Choose Target Audience <span className="text-rose-500">*</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Option 1: All Employees */}
              <div
                onClick={() => setFormData({ ...formData, target_role: 'employee' })}
                className={`p-4 rounded-xl border-2 cursor-pointer transition-all flex items-start gap-3 ${
                  formData.target_role === 'employee'
                    ? 'border-indigo-600 bg-indigo-50/40 shadow-xs'
                    : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    formData.target_role === 'employee'
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  <Users size={20} />
                </div>
                <div>
                  <div className="font-bold text-slate-900 text-sm">
                    All Employees
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                    Broadcasts directly to all 450+ engineering, QA, and corporate staff.
                  </p>
                </div>
              </div>

              {/* Option 2: All Managers */}
              <div
                onClick={() => setFormData({ ...formData, target_role: 'manager' })}
                className={`p-4 rounded-xl border-2 cursor-pointer transition-all flex items-start gap-3 ${
                  formData.target_role === 'manager'
                    ? 'border-amber-600 bg-amber-50/40 shadow-xs'
                    : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    formData.target_role === 'manager'
                      ? 'bg-amber-600 text-white'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  <Briefcase size={20} />
                </div>
                <div>
                  <div className="font-bold text-slate-900 text-sm">
                    Managers Only
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                    Sends exclusively to Operations and Department Project Managers.
                  </p>
                </div>
              </div>

              {/* Option 3: Whole Organization */}
              <div
                onClick={() => setFormData({ ...formData, target_role: 'all' })}
                className={`p-4 rounded-xl border-2 cursor-pointer transition-all flex items-start gap-3 ${
                  formData.target_role === 'all'
                    ? 'border-emerald-600 bg-emerald-50/40 shadow-xs'
                    : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    formData.target_role === 'all'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  <Globe size={20} />
                </div>
                <div>
                  <div className="font-bold text-slate-900 text-sm">
                    Entire Organization
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                    Broadcasts to every employee, manager, and team member.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Priority Level */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
              Step 2: Priority Level
            </label>
            <div className="flex flex-wrap gap-2">
              {[
                { id: 'normal', label: 'Normal Announcement', color: 'bg-slate-100 text-slate-700 border-slate-200' },
                { id: 'important', label: '⭐ Important Notice', color: 'bg-amber-100 text-amber-800 border-amber-300' },
                { id: 'urgent', label: '🚨 Urgent Alert (Top Banner)', color: 'bg-rose-100 text-rose-800 border-rose-300' },
              ].map((p) => (
                <button
                  type="button"
                  key={p.id}
                  onClick={() => setFormData({ ...formData, priority: p.id as any })}
                  className={`px-4 py-2 rounded-xl text-xs font-bold border transition ${
                    formData.priority === p.id
                      ? `${p.color} ring-2 ring-indigo-500 shadow-xs`
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Title & Message */}
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                Announcement Title <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Mandatory Townhall Meeting Tomorrow 10 AM"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-indigo-500 outline-none font-semibold text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                Broadcast Message Content <span className="text-rose-500">*</span>
              </label>
              <textarea
                required
                rows={4}
                placeholder="Write the full announcement or directive here..."
                value={formData.message}
                onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-indigo-500 outline-none leading-relaxed"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-slate-100">
            <div className="text-xs text-slate-500 flex items-center gap-1.5">
              <Sparkles size={16} className="text-indigo-600" />
              <span>
                Targeting:{' '}
                <strong className="text-slate-800">
                  {formData.target_role === 'employee'
                    ? 'All Employees (450+)'
                    : formData.target_role === 'manager'
                    ? 'Managers Only'
                    : 'Whole Organization'}
                </strong>{' '}
                with <strong>{formData.priority}</strong> priority.
              </span>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full sm:w-auto px-6 py-3 rounded-xl bg-indigo-600 text-white font-bold text-sm shadow-lg shadow-indigo-500/20 hover:bg-indigo-700 transition flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <Send size={16} />
              {submitting ? 'Broadcasting...' : 'Broadcast Announcement Now 🚀'}
            </button>
          </div>
        </form>
      </div>

      {/* Broadcast History Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-extrabold text-slate-900 text-base flex items-center gap-2">
            <Clock size={18} className="text-slate-500" />
            Broadcast History & Active Notice Board
          </h3>
          <span className="text-xs text-slate-500">
            {announcements.length} Sent Announcements
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/75 border-b border-slate-200/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-3.5 px-6">Announcement Title & Message</th>
                <th className="py-3.5 px-6">Target Audience</th>
                <th className="py-3.5 px-6">Priority</th>
                <th className="py-3.5 px-6">Date Broadcasted</th>
                <th className="py-3.5 px-6 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-400">
                    Loading broadcasts...
                  </td>
                </tr>
              ) : announcements.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-400">
                    No announcements broadcasted yet. Use the composer above to send one.
                  </td>
                </tr>
              ) : (
                announcements.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-4 px-6 max-w-md">
                      <div className="font-bold text-slate-900">{a.title}</div>
                      <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                        {a.message}
                      </p>
                    </td>

                    <td className="py-4 px-6">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold capitalize ${
                          a.target_role === 'employee'
                            ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                            : a.target_role === 'manager'
                            ? 'bg-amber-50 text-amber-800 border border-amber-200'
                            : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        }`}
                      >
                        {a.target_role === 'all'
                          ? 'Whole Organization'
                          : a.target_role === 'employee'
                          ? 'All Employees'
                          : 'Managers Only'}
                      </span>
                    </td>

                    <td className="py-4 px-6">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider ${
                          a.priority === 'urgent'
                            ? 'bg-rose-600 text-white'
                            : a.priority === 'important'
                            ? 'bg-amber-500 text-white'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {a.priority}
                      </span>
                    </td>

                    <td className="py-4 px-6 text-xs text-slate-500">
                      <div className="flex items-center gap-1">
                        <Calendar size={13} className="text-slate-400" />
                        <span>{new Date(a.created_at).toLocaleString()}</span>
                      </div>
                    </td>

                    <td className="py-4 px-6 text-right">
                      <button
                        title="Delete Announcement"
                        onClick={() => handleDeleteAnnouncement(a.id, a.title)}
                        className="text-slate-400 hover:text-rose-600 p-1.5 rounded-lg hover:bg-rose-50 transition"
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default BroadcastsPage;
