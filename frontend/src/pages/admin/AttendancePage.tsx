import React, { useState, useEffect } from 'react';
import api from '../../api/client';
import { CalendarCheck, Search, Clock } from 'lucide-react';

interface AttendanceRecord {
  id: number;
  user_id: number;
  user_name: string;
  user_email: string;
  department: string;
  date: string;
  punch_in: string | null;
  punch_out: string | null;
  status: 'present' | 'absent' | 'half-day' | 'late';
}

export const AttendancePage: React.FC = () => {
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAttendance = async () => {
      try {
        setLoading(true);
        const res = await api.get('/attendance/all');
        setRecords(res.data.data || []);
      } catch (err) {
        console.error('Failed to load attendance logs', err);
      } finally {
        setLoading(false);
      }
    };

    fetchAttendance();
  }, []);

  const filtered = records.filter((r) => {
    const matchesSearch =
      (r.user_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (r.department || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (r.date || '').includes(searchTerm);

    const matchesStatus = statusFilter === 'all' || r.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'present':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'late':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'half-day':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      default:
        return 'bg-rose-100 text-rose-800 border-rose-200';
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Personnel Attendance Records</h2>
        <p className="text-sm text-slate-500">Live check-in and check-out logs across all departments</p>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:w-80">
          <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by employee, date (YYYY-MM-DD)..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-lg bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition"
          />
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <label className="text-xs font-semibold text-slate-500 uppercase">Status:</label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="all">All Statuses</option>
            <option value="present">Present</option>
            <option value="late">Late</option>
            <option value="half-day">Half Day</option>
            <option value="absent">Absent</option>
          </select>
        </div>
      </div>

      {/* Attendance Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 text-xs font-semibold uppercase tracking-wider">
                <th className="py-4 px-6">Employee</th>
                <th className="py-4 px-6">Department</th>
                <th className="py-4 px-6">Date</th>
                <th className="py-4 px-6">Punch In</th>
                <th className="py-4 px-6">Punch Out</th>
                <th className="py-4 px-6">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    Loading attendance entries...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    No attendance logs found.
                  </td>
                </tr>
              ) : (
                filtered.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-4 px-6">
                      <div className="font-semibold text-slate-800">{r.user_name}</div>
                      <div className="text-xs text-slate-400">{r.user_email}</div>
                    </td>
                    <td className="py-4 px-6 text-slate-600 font-medium text-xs">
                      {r.department}
                    </td>
                    <td className="py-4 px-6 text-slate-700 font-medium">
                      {r.date}
                    </td>
                    <td className="py-4 px-6 text-slate-700">
                      <span className="inline-flex items-center gap-1.5 font-mono text-xs bg-slate-100 px-2.5 py-1 rounded-md">
                        <Clock size={12} className="text-slate-400" />
                        {r.punch_in || '--:--:--'}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-slate-700">
                      <span className="inline-flex items-center gap-1.5 font-mono text-xs bg-slate-100 px-2.5 py-1 rounded-md">
                        <Clock size={12} className="text-slate-400" />
                        {r.punch_out || '--:--:--'}
                      </span>
                    </td>
                    <td className="py-4 px-6">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize border ${getStatusBadge(
                          r.status
                        )}`}
                      >
                        <CalendarCheck size={12} />
                        {r.status}
                      </span>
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

export default AttendancePage;
