import React, { useState, useEffect } from 'react';
import api from '../../api/client';
import { CheckCircle2, XCircle, Clock, CalendarDays, AlertCircle } from 'lucide-react';

interface LeaveRequest {
  id: number;
  user_id: number;
  user_name: string;
  user_email: string;
  department: string;
  reason: string;
  start_date: string;
  end_date: string;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
}

export const LeaveRequestsPage: React.FC = () => {
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<number | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const fetchLeaves = async () => {
    try {
      setLoading(true);
      const res = await api.get('/leaves');
      setLeaves(res.data.data || []);
    } catch (err) {
      console.error('Failed to load leave applications', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaves();
  }, []);

  const handleUpdateStatus = async (id: number, status: 'approved' | 'rejected') => {
    try {
      setActionLoading(id);
      await api.put(`/leaves/${id}/status`, { status });
      setMessage(`Leave application marked as ${status}.`);
      setTimeout(() => setMessage(null), 3000);
      fetchLeaves();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to update leave status.');
    } finally {
      setActionLoading(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Leave Authorization</h2>
        <p className="text-sm text-slate-500">Review, approve, or reject employee leave requests</p>
      </div>

      {message && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center gap-2">
          <CheckCircle2 size={18} className="text-emerald-600" />
          <span>{message}</span>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 text-xs font-semibold uppercase tracking-wider">
                <th className="py-4 px-6">Applicant</th>
                <th className="py-4 px-6">Department</th>
                <th className="py-4 px-6">Leave Duration</th>
                <th className="py-4 px-6">Reason</th>
                <th className="py-4 px-6">Current Status</th>
                <th className="py-4 px-6 text-right">Approval Decision</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    Loading leave requests...
                  </td>
                </tr>
              ) : leaves.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    No leave requests found.
                  </td>
                </tr>
              ) : (
                leaves.map((l) => (
                  <tr key={l.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-4 px-6">
                      <div className="font-semibold text-slate-900">{l.user_name}</div>
                      <div className="text-xs text-slate-400">{l.user_email}</div>
                    </td>
                    <td className="py-4 px-6 text-xs text-slate-600 font-medium">
                      {l.department}
                    </td>
                    <td className="py-4 px-6">
                      <div className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                        <CalendarDays size={14} className="text-indigo-500" />
                        {l.start_date} &rarr; {l.end_date}
                      </div>
                    </td>
                    <td className="py-4 px-6 text-slate-600 text-xs max-w-xs">
                      {l.reason}
                    </td>
                    <td className="py-4 px-6">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${
                          l.status === 'approved'
                            ? 'bg-emerald-100 text-emerald-800'
                            : l.status === 'rejected'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {l.status === 'approved' && <CheckCircle2 size={12} />}
                        {l.status === 'rejected' && <XCircle size={12} />}
                        {l.status === 'pending' && <Clock size={12} />}
                        {l.status}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-right">
                      {l.status === 'pending' ? (
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleUpdateStatus(l.id, 'approved')}
                            disabled={actionLoading === l.id}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition disabled:opacity-50 shadow-sm"
                          >
                            <CheckCircle2 size={14} />
                            Approve
                          </button>
                          <button
                            onClick={() => handleUpdateStatus(l.id, 'rejected')}
                            disabled={actionLoading === l.id}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold transition disabled:opacity-50 shadow-sm"
                          >
                            <XCircle size={14} />
                            Reject
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400 italic">Resolved</span>
                      )}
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

export default LeaveRequestsPage;
