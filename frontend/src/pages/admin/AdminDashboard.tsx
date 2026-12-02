import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/client';
import { Users, CalendarCheck, CalendarDays, CheckSquare, ArrowUpRight, TrendingUp, Megaphone, Video } from 'lucide-react';
import AnnouncementsWidget from '../../components/AnnouncementsWidget';

export const AdminDashboard: React.FC = () => {
  const [stats, setStats] = useState({
    totalUsers: 0,
    todayAttendance: 0,
    pendingLeaves: 0,
    activeTasks: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardStats = async () => {
      try {
        const [usersRes, attendanceRes, leavesRes, tasksRes] = await Promise.all([
          api.get('/users'),
          api.get('/attendance/all'),
          api.get('/leaves'),
          api.get('/tasks'),
        ]);

        const todayStr = new Date().toISOString().split('T')[0];
        const presentToday = (attendanceRes.data.data || []).filter(
          (a: any) => a.date?.startsWith(todayStr)
        ).length;

        const pendingLeavesCount = (leavesRes.data.data || []).filter(
          (l: any) => l.status === 'pending'
        ).length;

        const activeTasksCount = (tasksRes.data.data || []).filter(
          (t: any) => t.status !== 'completed'
        ).length;

        setStats({
          totalUsers: usersRes.data.count || usersRes.data.data?.length || 0,
          todayAttendance: presentToday,
          pendingLeaves: pendingLeavesCount,
          activeTasks: activeTasksCount,
        });
      } catch (error) {
        console.error('Failed to load dashboard metrics', error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardStats();
  }, []);

  const statCards = [
    {
      title: 'Total Personnel',
      value: stats.totalUsers,
      label: 'Registered Employees & Admins',
      icon: <Users className="text-indigo-600" size={24} />,
      bg: 'bg-indigo-50 border-indigo-100',
      link: '/admin/employees',
    },
    {
      title: "Today's Attendance",
      value: stats.todayAttendance,
      label: 'Employees Punched-in Today',
      icon: <CalendarCheck className="text-emerald-600" size={24} />,
      bg: 'bg-emerald-50 border-emerald-100',
      link: '/admin/attendance',
    },
    {
      title: 'Pending Leaves',
      value: stats.pendingLeaves,
      label: 'Awaiting Administrator Review',
      icon: <CalendarDays className="text-amber-600" size={24} />,
      bg: 'bg-amber-50 border-amber-100',
      link: '/admin/leaves',
    },
    {
      title: 'In-Progress Tasks',
      value: stats.activeTasks,
      label: 'Active & Pending Assignments',
      icon: <CheckSquare className="text-blue-600" size={24} />,
      bg: 'bg-blue-50 border-blue-100',
      link: '/admin/tasks',
    },
  ];

  return (
    <div className="space-y-8">
      {/* Welcome banner */}
      <div className="bg-gradient-to-r from-slate-900 to-indigo-900 rounded-2xl p-6 sm:p-8 text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-500/20 text-indigo-300 border border-indigo-400/30 mb-3">
            <TrendingUp size={14} /> Real-Time Operations Overview
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Executive Dashboard</h2>
          <p className="text-slate-300 text-sm mt-1 max-w-xl">
            Monitor company personnel, track attendance check-ins, approve employee leave requests, and manage workflow assignments.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            to="/admin/live-cameras"
            className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-medium text-sm transition shadow-lg shadow-rose-600/30 flex items-center gap-1.5"
          >
            <Video size={16} />
            <span>Live Cameras</span>
          </Link>
          <Link
            to="/admin/broadcasts"
            className="px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-medium text-sm transition shadow-lg shadow-amber-600/30 flex items-center gap-1.5"
          >
            <Megaphone size={16} />
            <span>Broadcast Message</span>
          </Link>
          <Link
            to="/admin/employees"
            className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-sm transition shadow-lg shadow-indigo-600/30 flex items-center gap-1.5"
          >
            <span>Manage Staff</span>
            <ArrowUpRight size={16} />
          </Link>
          <Link
            to="/admin/tasks"
            className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium text-sm transition border border-slate-700 flex items-center gap-1.5"
          >
            <span>Assign Tasks</span>
          </Link>
        </div>
      </div>

      {/* Official Company Broadcasts & Notice Board */}
      <AnnouncementsWidget />

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {statCards.map((c, i) => (
          <Link
            key={i}
            to={c.link}
            className={`p-6 rounded-2xl border ${c.bg} transition-all duration-200 hover:-translate-y-1 hover:shadow-lg block bg-white`}
          >
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                {c.title}
              </span>
              <div className="p-2.5 rounded-xl bg-white shadow-sm border border-slate-100">
                {c.icon}
              </div>
            </div>
            <div className="text-3xl font-extrabold text-slate-900 mb-1">
              {loading ? '...' : c.value}
            </div>
            <p className="text-xs text-slate-500 font-medium">{c.label}</p>
          </Link>
        ))}
      </div>

      {/* Quick Navigation Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-slate-900 text-base mb-2">Staff Directory</h3>
            <p className="text-sm text-slate-500 mb-4">
              Create employee profiles, edit department tags, and update account credentials.
            </p>
          </div>
          <Link
            to="/admin/employees"
            className="inline-flex items-center text-sm font-semibold text-indigo-600 hover:text-indigo-800"
          >
            Open Staff Directory &rarr;
          </Link>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-slate-900 text-base mb-2">Leave Approvals</h3>
            <p className="text-sm text-slate-500 mb-4">
              Review vacation, medical, and personal leave requests with single-click approvals.
            </p>
          </div>
          <Link
            to="/admin/leaves"
            className="inline-flex items-center text-sm font-semibold text-indigo-600 hover:text-indigo-800"
          >
            Manage Leave Approvals &rarr;
          </Link>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-slate-900 text-base mb-2">Attendance Audit</h3>
            <p className="text-sm text-slate-500 mb-4">
              Inspect punch-in and punch-out stamps with timestamps and daily status logs.
            </p>
          </div>
          <Link
            to="/admin/attendance"
            className="inline-flex items-center text-sm font-semibold text-indigo-600 hover:text-indigo-800"
          >
            View Attendance Records &rarr;
          </Link>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
