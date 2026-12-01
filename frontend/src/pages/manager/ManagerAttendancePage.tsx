import React, { useState, useEffect } from 'react';
import api from '../../api/client';
import {
  CalendarCheck,
  Search,
  Clock,
  Filter,
  Building,
  CheckCircle2,
  AlertTriangle,
  XCircle,
} from 'lucide-react';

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

export const ManagerAttendancePage: React.FC = () => {
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [deptFilter, setDeptFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAttendance = async () => {
      try {
        setLoading(true);
        const res = await api.get('/attendance/all');
        setRecords(res.data.data || []);
      } catch (err) {
        console.error('Failed to load team attendance', err);
      } finally {
        setLoading(false);
      }
    };

    fetchAttendance();
  }, []);

  const departments = Array.from(new Set(records.map((r) => r.department).filter(Boolean)));

  const filtered = records.filter((r) => {
    const matchesSearch =
      (r.user_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (r.user_email || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (r.department || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (r.date || '').includes(searchTerm);

    const matchesStatus = statusFilter === 'all' || r.status === statusFilter;
    const matchesDept = deptFilter === 'all' || r.department === deptFilter;
    return matchesSearch && matchesStatus && matchesDept;
  });

  const presentCount = records.filter((r) => r.status === 'present').length;
  const lateCount = records.filter((r) => r.status === 'late').length;
  const halfDayCount = records.filter((r) => r.status === 'half-day').length;
  const absentCount = records.filter((r) => r.status === 'absent').length;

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
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2.5">
            <CalendarCheck className="text-amber-600" />
            Team Attendance Tracker
          </h2>
          <p className="text-sm text-slate-500">
            Real-time daily punch-in timestamps and attendance compliance
          </p>
        </div>

        {/* Quick summary stats */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="px-3 py-1.5 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-xl text-xs font-semibold flex items-center gap-1.5">
            <CheckCircle2 size={13} className="text-emerald-600" />
            Present: {presentCount}
          </div>
          <div className="px-3 py-1.5 bg-amber-50 text-amber-800 border border-amber-200 rounded-xl text-xs font-semibold flex items-center gap-1.5">
            <AlertTriangle size={13} className="text-amber-600" />
            Late: {lateCount}
          </div>
          <div className="px-3 py-1.5 bg-blue-50 text-blue-800 border border-blue-200 rounded-xl text-xs font-semibold">
            Half-Day: {halfDayCount}
          </div>
          <div className="px-3 py-1.5 bg-rose-50 text-rose-800 border border-rose-200 rounded-xl text-xs font-semibold">
            Absent: {absentCount}
          </div>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col md:flex-row items-center gap-4">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input
            type="text"
            placeholder="Search by employee name, email, department, or date (YYYY-MM-DD)..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-amber-500 outline-none transition"
          />
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full md:w-36 px-3 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-700 font-medium focus:ring-2 focus:ring-amber-500 outline-none"
          >
            <option value="all">All Status</option>
            <option value="present">Present</option>
            <option value="late">Late</option>
            <option value="half-day">Half Day</option>
            <option value="absent">Absent</option>
          </select>

          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="w-full md:w-44 px-3 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-700 font-medium focus:ring-2 focus:ring-amber-500 outline-none"
          >
            <option value="all">All Departments</option>
            {departments.map((dept) => (
              <option key={dept} value={dept}>
                {dept}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Attendance Records Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/75 border-b border-slate-200/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-3.5 px-6">Employee</th>
                <th className="py-3.5 px-6">Department</th>
                <th className="py-3.5 px-6">Date</th>
                <th className="py-3.5 px-6">Clock In</th>
                <th className="py-3.5 px-6">Clock Out</th>
                <th className="py-3.5 px-6 text-right">Status</th>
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
                    No matching attendance logs found.
                  </td>
                </tr>
              ) : (
                filtered.map((record) => (
                  <tr key={record.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-4 px-6">
                      <div className="font-semibold text-slate-900">{record.user_name}</div>
                      <div className="text-xs text-slate-400">{record.user_email}</div>
                    </td>

                    <td className="py-4 px-6 text-slate-700">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200/60">
                        <Building size={12} className="text-slate-400" />
                        {record.department}
                      </span>
                    </td>

                    <td className="py-4 px-6 text-xs font-medium text-slate-700">
                      {record.date}
                    </td>

                    <td className="py-4 px-6 text-xs text-slate-600">
                      {record.punch_in ? (
                        <span className="flex items-center gap-1.5 font-mono">
                          <Clock size={13} className="text-emerald-500" />
                          {record.punch_in}
                        </span>
                      ) : (
                        <span className="text-slate-400 italic">--:--</span>
                      )}
                    </td>

                    <td className="py-4 px-6 text-xs text-slate-600">
                      {record.punch_out ? (
                        <span className="flex items-center gap-1.5 font-mono">
                          <Clock size={13} className="text-amber-500" />
                          {record.punch_out}
                        </span>
                      ) : (
                        <span className="text-slate-400 italic">Active Shift</span>
                      )}
                    </td>

                    <td className="py-4 px-6 text-right">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize border ${getStatusBadge(
                          record.status
                        )}`}
                      >
                        {record.status}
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

export default ManagerAttendancePage;
