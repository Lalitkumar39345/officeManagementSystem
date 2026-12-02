import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useCameraStream } from '../../context/CameraStreamContext';
import {
  Clock,
  CheckCircle2,
  AlertCircle,
  CalendarDays,
  CheckSquare,
  ArrowRight,
  Sparkles,
  Video,
  VideoOff,
} from 'lucide-react';
import AnnouncementsWidget from '../../components/AnnouncementsWidget';

interface AttendanceRecord {
  id: number;
  date: string;
  punch_in: string | null;
  punch_out: string | null;
  status: string;
}

export const EmployeeDashboard: React.FC = () => {
  const { user } = useAuth();
  const { cameraActive, cameraStatus, cameraError, startCamera, stopCamera } = useCameraStream();
  const [todayAttendance, setTodayAttendance] = useState<AttendanceRecord | null>(null);
  const [punchLoading, setPunchLoading] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [stats, setStats] = useState({
    pendingTasks: 0,
    activeLeaves: 0,
  });
  const [currentTime, setCurrentTime] = useState(new Date().toLocaleTimeString());

  // Clock ticker
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date().toLocaleTimeString());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const fetchAttendanceStatus = async () => {
    try {
      const res = await api.get('/attendance/my-attendance');
      setTodayAttendance(res.data.today || null);

      const [tasksRes, leavesRes] = await Promise.all([
        api.get('/tasks/my-tasks'),
        api.get('/leaves/my-leaves'),
      ]);

      const pending = (tasksRes.data.data || []).filter((t: any) => t.status !== 'completed').length;
      const leaves = (leavesRes.data.data || []).filter((l: any) => l.status === 'pending').length;

      setStats({
        pendingTasks: pending,
        activeLeaves: leaves,
      });
    } catch (err) {
      console.error('Failed to load employee status', err);
    }
  };

  useEffect(() => {
    fetchAttendanceStatus();
  }, []);

  const handlePunch = async () => {
    setPunchLoading(true);
    setMessage(null);
    try {
      const res = await api.post('/attendance/punch');
      setMessage({ text: res.data.message, type: 'success' });
      setTodayAttendance(res.data.data);

      if (res.data.action === 'punch-in') {
        await startCamera(res.data.data?.punch_in || null);
      } else if (res.data.action === 'punch-out') {
        stopCamera();
      }

      fetchAttendanceStatus();
    } catch (err: any) {
      const errorMsg =
        err.response?.data?.message || 'Failed to register attendance punch.';
      setMessage({ text: errorMsg, type: 'error' });
    } finally {
      setPunchLoading(false);
    }
  };

  // Determine punch button state
  const isPunchedIn = !!todayAttendance?.punch_in;
  const isPunchedOut = !!todayAttendance?.punch_out;

  return (
    <div className="space-y-8">
      {/* Welcome & Punch Hero Card */}
      <div className="bg-gradient-to-r from-indigo-900 via-indigo-800 to-slate-900 rounded-3xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 translate-x-12 -translate-y-8 w-64 h-64 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-500/30 text-indigo-200 border border-indigo-400/30 mb-3">
              <Sparkles size={14} className="text-amber-300" /> Welcome back, {user?.name}
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Workday Attendance Console
            </h2>
            <p className="text-indigo-200 text-sm mt-1">
              Department: <span className="font-semibold text-white">{user?.department}</span> &bull; Today: {new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' })}
            </p>
          </div>

          {/* Smart Punch Card */}
          <div className="bg-slate-950/50 backdrop-blur-md border border-indigo-500/30 rounded-2xl p-5 flex flex-col sm:flex-row items-center gap-6">
            <div className="text-center sm:text-left">
              <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-300 block">
                Official Work Clock
              </span>
              <span className="font-mono text-2xl font-extrabold text-white">
                {currentTime}
              </span>
              <div className="text-xs text-indigo-200 mt-1">
                {isPunchedOut ? (
                  <span className="text-emerald-400 font-semibold">Done for the day</span>
                ) : isPunchedIn ? (
                  <span className="text-amber-400 font-semibold">Currently Punched In ({todayAttendance?.punch_in})</span>
                ) : (
                  <span>Ready to start shift</span>
                )}
              </div>
            </div>

            <button
              onClick={handlePunch}
              disabled={punchLoading || isPunchedOut}
              className={`px-6 py-3 rounded-xl font-bold text-sm transition-all duration-200 flex items-center gap-2 shadow-lg ${
                isPunchedOut
                  ? 'bg-slate-700 text-slate-400 cursor-not-allowed border border-slate-600'
                  : isPunchedIn
                  ? 'bg-rose-600 hover:bg-rose-500 text-white shadow-rose-600/30 active:scale-95'
                  : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-600/30 active:scale-95'
              }`}
            >
              <Clock size={18} />
              {punchLoading ? (
                'Processing...'
              ) : isPunchedOut ? (
                'Day Completed'
              ) : isPunchedIn ? (
                'Punch Out Now'
              ) : (
                'Punch In Now'
              )}
            </button>
          </div>
        </div>

        {/* Message notification */}
        {message && (
          <div
            className={`mt-4 p-3 rounded-xl text-xs font-medium flex items-center gap-2 ${
              message.type === 'success'
                ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-500/30'
                : 'bg-rose-500/20 text-rose-200 border border-rose-500/30'
            }`}
          >
            {message.type === 'success' ? (
              <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
            ) : (
              <AlertCircle size={16} className="text-rose-400 shrink-0" />
            )}
            <span>{message.text}</span>
          </div>
        )}

        {/* Camera Monitoring Status (shown while punched in) */}
        {isPunchedIn && !isPunchedOut && (
          <div
            className={`mt-3 p-3 rounded-xl text-xs font-medium flex flex-wrap items-center justify-between gap-3 ${
              cameraActive
                ? 'bg-emerald-500/15 text-emerald-100 border border-emerald-400/30'
                : cameraStatus === 'starting'
                ? 'bg-indigo-500/20 text-indigo-100 border border-indigo-400/30'
                : 'bg-amber-500/20 text-amber-100 border border-amber-400/30'
            }`}
          >
            <div className="flex items-center gap-2">
              {cameraActive ? (
                <>
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse shrink-0" />
                  <Video size={15} className="text-emerald-300 shrink-0" />
                  <span>
                    Work camera is ON &bull; Live view is streaming to Manager and Admin only.
                  </span>
                </>
              ) : cameraStatus === 'starting' ? (
                <>
                  <Video size={15} className="text-indigo-300 shrink-0" />
                  <span>Starting work camera...</span>
                </>
              ) : (
                <>
                  <VideoOff size={15} className="text-amber-300 shrink-0" />
                  <span>{cameraError || 'Camera is currently inactive.'}</span>
                </>
              )}
            </div>

            {!cameraActive && cameraStatus !== 'starting' && (
              <button
                type="button"
                onClick={() => startCamera(todayAttendance?.punch_in || null)}
                className="px-3 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold transition"
              >
                Enable Camera
              </button>
            )}
          </div>
        )}
      </div>

      {/* Official Announcements & Notice Board */}
      <AnnouncementsWidget />

      {/* Quick Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Shift Status
            </span>
            <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600">
              <Clock size={20} />
            </div>
          </div>
          <div className="text-xl font-bold text-slate-800">
            {isPunchedOut ? 'Punched Out' : isPunchedIn ? 'On Clock' : 'Not Punched In'}
          </div>
          <p className="text-xs text-slate-400 mt-1">
            {todayAttendance?.punch_in ? `In: ${todayAttendance.punch_in}` : 'No punch-in yet'}
            {todayAttendance?.punch_out ? ` | Out: ${todayAttendance.punch_out}` : ''}
          </p>
        </div>

        <Link
          to="/tasks"
          className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:border-indigo-300 transition block group"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Assigned Tasks
            </span>
            <div className="p-2 rounded-xl bg-blue-50 text-blue-600 group-hover:scale-110 transition">
              <CheckSquare size={20} />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-slate-900">
            {stats.pendingTasks}
          </div>
          <p className="text-xs text-indigo-600 font-semibold mt-1 flex items-center gap-1">
            View Task Board <ArrowRight size={12} />
          </p>
        </Link>

        <Link
          to="/leaves"
          className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:border-indigo-300 transition block group"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Pending Leaves
            </span>
            <div className="p-2 rounded-xl bg-amber-50 text-amber-600 group-hover:scale-110 transition">
              <CalendarDays size={20} />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-slate-900">
            {stats.activeLeaves}
          </div>
          <p className="text-xs text-amber-600 font-semibold mt-1 flex items-center gap-1">
            Apply / Check Status <ArrowRight size={12} />
          </p>
        </Link>
      </div>
    </div>
  );
};

export default EmployeeDashboard;
