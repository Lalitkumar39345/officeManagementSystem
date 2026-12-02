import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/client';
import {
  Users,
  CalendarCheck,
  CalendarDays,
  CheckSquare,
  ArrowUpRight,
  TrendingUp,
  AlertCircle,
  CheckCircle2,
  XCircle,
  Clock,
  Briefcase,
  Layers,
  Search,
  Video,
} from 'lucide-react';
import AnnouncementsWidget from '../../components/AnnouncementsWidget';

interface LeaveRequest {
  id: number;
  user_id: number;
  user_name: string;
  department: string;
  reason: string;
  start_date: string;
  end_date: string;
  status: 'pending' | 'approved' | 'rejected';
}

interface Task {
  id: number;
  assignee_name: string;
  department: string;
  title: string;
  status: string;
  due_date: string;
}

export const ManagerDashboard: React.FC = () => {
  const [stats, setStats] = useState({
    totalEmployees: 0,
    presentToday: 0,
    lateToday: 0,
    pendingLeaves: 0,
    activeTasks: 0,
  });
  const [pendingLeaves, setPendingLeaves] = useState<LeaveRequest[]>([]);
  const [recentTasks, setRecentTasks] = useState<Task[]>([]);
  const [departmentCounts, setDepartmentCounts] = useState<{ [dept: string]: number }>({});
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<number | null>(null);
  const [notification, setNotification] = useState<string | null>(null);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [usersRes, attendanceRes, leavesRes, tasksRes] = await Promise.all([
        api.get('/users'),
        api.get('/attendance/all'),
        api.get('/leaves'),
        api.get('/tasks'),
      ]);

      const allUsers = usersRes.data.data || [];
      const employeesOnly = allUsers.filter((u: any) => u.role !== 'admin');

      // Department breakdown
      const deptMap: { [dept: string]: number } = {};
      employeesOnly.forEach((u: any) => {
        const d = u.department || 'General';
        deptMap[d] = (deptMap[d] || 0) + 1;
      });
      setDepartmentCounts(deptMap);

      // Attendance
      const todayStr = new Date().toISOString().split('T')[0];
      const todayRecords = (attendanceRes.data.data || []).filter(
        (a: any) => a.date?.startsWith(todayStr)
      );
      const presentCount = todayRecords.filter((a: any) => a.status === 'present').length;
      const lateCount = todayRecords.filter((a: any) => a.status === 'late').length;

      // Leaves
      const allLeaves: LeaveRequest[] = leavesRes.data.data || [];
      const pending = allLeaves.filter((l) => l.status === 'pending');
      setPendingLeaves(pending.slice(0, 5)); // top 5 pending

      // Tasks
      const allTasks: Task[] = tasksRes.data.data || [];
      const active = allTasks.filter((t) => t.status !== 'completed');
      setRecentTasks(allTasks.slice(0, 6));

      setStats({
        totalEmployees: employeesOnly.length,
        presentToday: presentCount,
        lateToday: lateCount,
        pendingLeaves: pending.length,
        activeTasks: active.length,
      });
    } catch (error) {
      console.error('Failed to load manager dashboard data', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleLeaveDecision = async (id: number, status: 'approved' | 'rejected') => {
    try {
      setActionLoading(id);
      await api.put(`/leaves/${id}/status`, { status });
      setNotification(`Leave request ${status} successfully.`);
      setTimeout(() => setNotification(null), 3500);
      fetchDashboardData();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to update leave.');
    } finally {
      setActionLoading(null);
    }
  };

  const statCards = [
    {
      title: 'Supervised Team',
      value: stats.totalEmployees,
      label: 'Active Employees Managed',
      icon: <Users className="text-amber-600" size={24} />,
      bg: 'bg-amber-50/80 border-amber-200/60',
      link: '/manager/employees',
      badge: '450+ Capacity',
    },
    {
      title: "Today's Attendance",
      value: stats.presentToday,
      label: `${stats.lateToday} marked as Late today`,
      icon: <CalendarCheck className="text-emerald-600" size={24} />,
      bg: 'bg-emerald-50/80 border-emerald-200/60',
      link: '/manager/attendance',
      badge: 'Live Status',
    },
    {
      title: 'Pending Leave Approvals',
      value: stats.pendingLeaves,
      label: 'Awaiting Your Approval',
      icon: <CalendarDays className="text-rose-600" size={24} />,
      bg: 'bg-rose-50/80 border-rose-200/60',
      link: '/manager/leaves',
      badge: stats.pendingLeaves > 0 ? 'Action Required' : 'All Clear',
    },
    {
      title: 'Active Delegated Tasks',
      value: stats.activeTasks,
      label: 'Tasks Currently In-Progress',
      icon: <CheckSquare className="text-indigo-600" size={24} />,
      bg: 'bg-indigo-50/80 border-indigo-200/60',
      link: '/manager/tasks',
      badge: 'Task Flow',
    },
  ];

  return (
    <div className="space-y-8 pb-10">
      {/* Banner / Header */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-amber-950 p-6 md:p-8 rounded-3xl text-white shadow-xl shadow-slate-900/10 relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 opacity-10 flex items-center pr-10 pointer-events-none">
          <Briefcase size={220} />
        </div>
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/30 mb-3">
            <Briefcase size={13} />
            <span>Operations & Team Management Console</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight mb-2">
            Team Management Hub
          </h1>
          <p className="text-slate-300 text-sm leading-relaxed">
            Manage attendance, streamline leave approvals, and delegate tasks across 450+ team members with ease.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              to="/manager/live-cameras"
              className="inline-flex items-center gap-2 px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs rounded-xl transition shadow-lg shadow-rose-600/25"
            >
              <Video size={15} />
              Live Employee Cameras
            </Link>
            <Link
              to="/manager/leaves"
              className="inline-flex items-center gap-2 px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs rounded-xl transition shadow-lg shadow-amber-500/20"
            >
              <CalendarDays size={15} />
              Review Leave Requests ({stats.pendingLeaves})
            </Link>
            <Link
              to="/manager/tasks"
              className="inline-flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 text-white font-medium text-xs rounded-xl backdrop-blur-sm border border-white/10 transition"
            >
              <CheckSquare size={15} />
              Delegate New Task
            </Link>
            <Link
              to="/manager/employees"
              className="inline-flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 text-white font-medium text-xs rounded-xl backdrop-blur-sm border border-white/10 transition"
            >
              <Users size={15} />
              View Employee Directory
            </Link>
          </div>
        </div>
      </div>

      {notification && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium flex items-center justify-between shadow-sm animate-fadeIn">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={18} className="text-emerald-600" />
            <span>{notification}</span>
          </div>
          <button
            onClick={() => setNotification(null)}
            className="text-emerald-600 hover:text-emerald-800 text-xs font-semibold"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Official Company Broadcasts & Notices */}
      <AnnouncementsWidget />

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {statCards.map((card, idx) => (
          <Link
            key={idx}
            to={card.link}
            className={`p-5 rounded-2xl border ${card.bg} transition-all duration-200 hover:-translate-y-1 hover:shadow-lg flex flex-col justify-between group relative overflow-hidden`}
          >
            <div className="flex items-start justify-between">
              <div className="p-3 bg-white rounded-xl shadow-sm border border-slate-100">
                {card.icon}
              </div>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-white/80 text-slate-600 border border-slate-200/60 shadow-xs">
                {card.badge}
              </span>
            </div>

            <div className="mt-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                {card.title}
              </h3>
              <p className="text-3xl font-extrabold text-slate-900 tracking-tight">
                {loading ? '...' : card.value}
              </p>
              <p className="text-xs text-slate-600 font-medium mt-1 flex items-center justify-between">
                <span>{card.label}</span>
                <ArrowUpRight
                  size={15}
                  className="text-slate-400 group-hover:text-slate-700 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all"
                />
              </p>
            </div>
          </Link>
        ))}
      </div>

      {/* Department Breakdown Bar */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Layers size={18} className="text-indigo-600" />
            <h2 className="text-base font-bold text-slate-900">
              Department Distribution
            </h2>
          </div>
          <span className="text-xs text-slate-500 font-medium">
            {Object.keys(departmentCounts).length} Active Departments
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
          {Object.entries(departmentCounts).length > 0 ? (
            Object.entries(departmentCounts).map(([dept, count]) => (
              <div
                key={dept}
                className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex flex-col items-center justify-center text-center hover:bg-slate-100/70 transition"
              >
                <span className="text-xs font-semibold text-slate-500 truncate max-w-full">
                  {dept}
                </span>
                <span className="text-lg font-bold text-slate-900 mt-0.5">
                  {count} <span className="text-[11px] font-normal text-slate-400">staff</span>
                </span>
              </div>
            ))
          ) : (
            <p className="text-xs text-slate-400 col-span-full">No department data found.</p>
          )}
        </div>
      </div>

      {/* Main Two-Column Layout: Pending Leave Approvals & Delegated Tasks */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Action Center: Pending Leaves */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
              <div>
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <CalendarDays size={18} className="text-rose-500" />
                  Leave Approval Queue
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Pending employee applications requiring managerial decision
                </p>
              </div>
              <Link
                to="/manager/leaves"
                className="text-xs font-semibold text-amber-600 hover:text-amber-700 flex items-center gap-1"
              >
                View All
                <ArrowUpRight size={14} />
              </Link>
            </div>

            {loading ? (
              <div className="py-12 text-center text-slate-400 text-sm">Loading leave requests...</div>
            ) : pendingLeaves.length === 0 ? (
              <div className="py-12 flex flex-col items-center justify-center text-center">
                <CheckCircle2 size={36} className="text-emerald-500 mb-2 stroke-[1.5]" />
                <p className="text-sm font-semibold text-slate-700">All caught up!</p>
                <p className="text-xs text-slate-400 mt-1">No pending leave applications right now.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {pendingLeaves.map((leave) => (
                  <div
                    key={leave.id}
                    className="p-3.5 rounded-xl border border-slate-100 bg-slate-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50 transition"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-slate-800">{leave.user_name}</span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-100">
                          {leave.department}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-1 italic">
                        "{leave.reason}"
                      </p>
                      <div className="flex items-center gap-2 mt-1.5 text-[11px] text-slate-400">
                        <Clock size={12} />
                        <span>
                          {leave.start_date} to {leave.end_date}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                      <button
                        onClick={() => handleLeaveDecision(leave.id, 'approved')}
                        disabled={actionLoading === leave.id}
                        className="flex items-center gap-1 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold transition disabled:opacity-50 shadow-sm"
                      >
                        <CheckCircle2 size={13} />
                        Approve
                      </button>
                      <button
                        onClick={() => handleLeaveDecision(leave.id, 'rejected')}
                        disabled={actionLoading === leave.id}
                        className="flex items-center gap-1 px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg text-xs font-semibold transition disabled:opacity-50"
                      >
                        <XCircle size={13} />
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 text-center">
            <Link
              to="/manager/leaves"
              className="text-xs font-medium text-slate-500 hover:text-slate-800 transition"
            >
              Open Full Leave Management Page &rarr;
            </Link>
          </div>
        </div>

        {/* Delegated Tasks Overview */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
              <div>
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <CheckSquare size={18} className="text-indigo-600" />
                  Active Task Delegation
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Monitor recent tasks assigned across departments
                </p>
              </div>
              <Link
                to="/manager/tasks"
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 flex items-center gap-1"
              >
                Delegate Task
                <ArrowUpRight size={14} />
              </Link>
            </div>

            {loading ? (
              <div className="py-12 text-center text-slate-400 text-sm">Loading team tasks...</div>
            ) : recentTasks.length === 0 ? (
              <div className="py-12 text-center text-slate-400 text-xs">No tasks recorded yet.</div>
            ) : (
              <div className="space-y-3">
                {recentTasks.map((task) => (
                  <div
                    key={task.id}
                    className="p-3.5 rounded-xl border border-slate-100 bg-slate-50/60 flex items-center justify-between gap-3 hover:bg-slate-50 transition"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-800 truncate">
                        {task.title}
                      </p>
                      <div className="flex items-center gap-2 mt-1 text-xs text-slate-500">
                        <span className="font-medium text-slate-700">{task.assignee_name}</span>
                        <span>•</span>
                        <span>{task.department}</span>
                        <span>•</span>
                        <span className="text-[11px] text-slate-400">Due: {task.due_date}</span>
                      </div>
                    </div>

                    <span
                      className={`shrink-0 px-2.5 py-1 rounded-full text-xs font-semibold capitalize ${
                        task.status === 'completed'
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                          : task.status === 'in-progress'
                          ? 'bg-blue-100 text-blue-800 border border-blue-200'
                          : 'bg-amber-100 text-amber-800 border border-amber-200'
                      }`}
                    >
                      {task.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 text-center">
            <Link
              to="/manager/tasks"
              className="text-xs font-medium text-slate-500 hover:text-slate-800 transition"
            >
              Go to Full Task Delegation System &rarr;
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ManagerDashboard;
