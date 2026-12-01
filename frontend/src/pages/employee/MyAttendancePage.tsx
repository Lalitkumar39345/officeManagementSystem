import React, { useState, useEffect } from 'react';
import api from '../../api/client';
import { CalendarCheck, Clock } from 'lucide-react';

interface AttendanceRecord {
  id: number;
  date: string;
  punch_in: string | null;
  punch_out: string | null;
  status: string;
}

export const MyAttendancePage: React.FC = () => {
  const [history, setHistory] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAttendance = async () => {
      try {
        setLoading(true);
        const res = await api.get('/attendance/my-attendance');
        setHistory(res.data.history || []);
      } catch (err) {
        console.error('Failed to load my attendance history', err);
      } finally {
        setLoading(false);
      }
    };

    fetchAttendance();
  }, []);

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
        <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Attendance Logs</h2>
        <p className="text-sm text-slate-500">View your recorded work shifts and clock-in timestamps</p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 text-xs font-semibold uppercase tracking-wider">
                <th className="py-4 px-6">Date</th>
                <th className="py-4 px-6">Clock In Time</th>
                <th className="py-4 px-6">Clock Out Time</th>
                <th className="py-4 px-6">Recorded Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={4} className="py-12 text-center text-slate-400">
                    Loading attendance entries...
                  </td>
                </tr>
              ) : history.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-12 text-center text-slate-400">
                    No attendance records logged yet.
                  </td>
                </tr>
              ) : (
                history.map((record) => (
                  <tr key={record.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-4 px-6 font-semibold text-slate-800">
                      {record.date}
                    </td>
                    <td className="py-4 px-6">
                      <span className="inline-flex items-center gap-1.5 font-mono text-xs bg-slate-100 px-2.5 py-1 rounded-md text-slate-700">
                        <Clock size={12} className="text-slate-400" />
                        {record.punch_in || '--:--:--'}
                      </span>
                    </td>
                    <td className="py-4 px-6">
                      <span className="inline-flex items-center gap-1.5 font-mono text-xs bg-slate-100 px-2.5 py-1 rounded-md text-slate-700">
                        <Clock size={12} className="text-slate-400" />
                        {record.punch_out || '--:--:--'}
                      </span>
                    </td>
                    <td className="py-4 px-6">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize border ${getStatusBadge(
                          record.status
                        )}`}
                      >
                        <CalendarCheck size={12} />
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

export default MyAttendancePage;
