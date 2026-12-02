import React, { useEffect, useState, useRef, useMemo } from 'react';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { getCameraWebSocketUrl } from '../../context/CameraStreamContext';
import {
  Video,
  VideoOff,
  Search,
  ShieldCheck,
  Clock,
  Building2,
  Maximize2,
  X,
  Wifi,
  WifiOff,
  Users,
} from 'lucide-react';

interface LiveCameraStream {
  userId: number;
  name: string;
  email: string;
  role: string;
  department: string;
  punchIn: string | null;
  startedAt: string;
  lastFrameAt: string;
  latestFrame: string | null;
}

export const LiveCamerasPage: React.FC = () => {
  const { token, user } = useAuth();
  const [streams, setStreams] = useState<Record<number, LiveCameraStream>>({});
  const [wsConnected, setWsConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [deptFilter, setDeptFilter] = useState('all');
  const [expandedUserId, setExpandedUserId] = useState<number | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);

  const isAuthorizedViewer = user?.role === 'admin' || user?.role === 'manager';

  useEffect(() => {
    if (!token || !isAuthorizedViewer) return;

    let unmounted = false;

    const fetchInitialSnapshot = async () => {
      try {
        const res = await api.get('/attendance/live-cameras');
        if (unmounted) return;
        const list: LiveCameraStream[] = res.data?.data || [];
        const map: Record<number, LiveCameraStream> = {};
        list.forEach((s) => {
          map[s.userId] = s;
        });
        setStreams(map);
      } catch (err) {
        console.error('Failed to fetch live cameras snapshot', err);
      } finally {
        if (!unmounted) setLoading(false);
      }
    };

    const connectViewerWs = () => {
      if (unmounted) return;
      const ws = new WebSocket(getCameraWebSocketUrl(token, 'view'));
      wsRef.current = ws;

      ws.onopen = () => {
        if (!unmounted) {
          setWsConnected(true);
          setLoading(false);
        }
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);

          if (msg.type === 'streams:snapshot') {
            const list: LiveCameraStream[] = msg.streams || [];
            const map: Record<number, LiveCameraStream> = {};
            list.forEach((s) => {
              map[s.userId] = s;
            });
            setStreams(map);
          } else if (msg.type === 'stream:started' && msg.stream) {
            setStreams((prev) => ({
              ...prev,
              [msg.stream.userId]: msg.stream,
            }));
          } else if (msg.type === 'stream:frame') {
            setStreams((prev) => {
              const existing = prev[msg.userId];
              if (!existing) return prev;
              return {
                ...prev,
                [msg.userId]: {
                  ...existing,
                  latestFrame: msg.frame,
                  lastFrameAt: msg.lastFrameAt || new Date().toISOString(),
                },
              };
            });
          } else if (msg.type === 'stream:stopped') {
            setStreams((prev) => {
              const next = { ...prev };
              delete next[msg.userId];
              return next;
            });
            setExpandedUserId((prevId) => (prevId === msg.userId ? null : prevId));
          }
        } catch {
          // ignore malformed messages
        }
      };

      ws.onclose = () => {
        if (!unmounted) {
          setWsConnected(false);
          if (reconnectTimerRef.current === null) {
            reconnectTimerRef.current = window.setTimeout(() => {
              reconnectTimerRef.current = null;
              connectViewerWs();
            }, 3000);
          }
        }
      };

      ws.onerror = () => {
        ws.close();
      };
    };

    fetchInitialSnapshot();
    connectViewerWs();

    return () => {
      unmounted = true;
      if (reconnectTimerRef.current !== null) {
        window.clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [token, isAuthorizedViewer]);

  const streamList = useMemo(() => Object.values(streams), [streams]);

  const departments = useMemo(
    () => Array.from(new Set(streamList.map((s) => s.department).filter(Boolean))),
    [streamList]
  );

  const filteredStreams = useMemo(() => {
    return streamList.filter((s) => {
      const matchesSearch =
        s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.department.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesDept = deptFilter === 'all' || s.department === deptFilter;
      return matchesSearch && matchesDept;
    });
  }, [streamList, searchTerm, deptFilter]);

  const expandedStream = expandedUserId ? streams[expandedUserId] || null : null;

  if (!isAuthorizedViewer) {
    return (
      <div className="bg-rose-50 border border-rose-200 text-rose-700 p-6 rounded-2xl">
        Access denied. Live camera monitoring is restricted to Admin and Manager accounts only.
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2.5">
              <Video className="text-rose-600" />
              Live Employee Cameras
            </h2>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-700 border border-rose-200">
              <span className="w-2 h-2 rounded-full bg-rose-600 animate-pulse" />
              {streamList.length} Live
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-0.5">
            Real-time webcam monitoring activated automatically when employees punch in.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
            <ShieldCheck size={14} />
            Admin &amp; Manager Only
          </span>

          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border ${
              wsConnected
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-amber-50 text-amber-700 border-amber-200'
            }`}
          >
            {wsConnected ? <Wifi size={14} /> : <WifiOff size={14} />}
            {wsConnected ? 'Stream Connected' : 'Reconnecting...'}
          </span>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:w-80">
          <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by employee name, email, department..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition"
          />
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <label className="text-xs font-semibold text-slate-500 uppercase">Department:</label>
          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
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

      {/* Camera Grid */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-16 text-center text-slate-400">
          Connecting to live camera relay...
        </div>
      ) : filteredStreams.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-14 text-center">
          <div className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-4">
            <VideoOff size={28} />
          </div>
          <h3 className="text-lg font-bold text-slate-800">
            {streamList.length === 0 ? 'No Active Employee Cameras' : 'No Matching Cameras Found'}
          </h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto mt-1">
            {streamList.length === 0
              ? 'Live camera feeds will appear here automatically as soon as an employee clicks Punch In on their dashboard.'
              : 'Try clearing your search or department filter to view active streams.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredStreams.map((stream) => (
            <div
              key={stream.userId}
              className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col hover:shadow-md transition"
            >
              {/* Video Frame Container */}
              <div className="relative bg-slate-950 aspect-video flex items-center justify-center overflow-hidden">
                {stream.latestFrame ? (
                  <img
                    src={stream.latestFrame}
                    alt={`${stream.name} live feed`}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="text-slate-400 text-xs flex flex-col items-center gap-2">
                    <Video size={24} className="animate-pulse text-indigo-400" />
                    <span>Initializing camera feed...</span>
                  </div>
                )}

                {/* Top Overlay Badges */}
                <div className="absolute top-3 left-3 right-3 flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-600/90 text-white shadow">
                    <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                    LIVE
                  </span>

                  <button
                    type="button"
                    onClick={() => setExpandedUserId(stream.userId)}
                    title="Expand Live View"
                    className="p-1.5 rounded-lg bg-slate-900/75 hover:bg-slate-900 text-white transition"
                  >
                    <Maximize2 size={15} />
                  </button>
                </div>

                {stream.punchIn && (
                  <div className="absolute bottom-3 left-3 px-2.5 py-1 rounded-lg bg-slate-900/75 text-slate-100 text-[11px] font-mono flex items-center gap-1.5">
                    <Clock size={12} className="text-emerald-400" />
                    In: {stream.punchIn}
                  </div>
                )}
              </div>

              {/* Employee Info Footer */}
              <div className="p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="font-bold text-slate-900 text-sm truncate">{stream.name}</h3>
                  <p className="text-xs text-slate-500 truncate">{stream.email}</p>
                </div>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold shrink-0">
                  <Building2 size={12} className="text-slate-500" />
                  {stream.department}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Expanded Spotlight Modal */}
      {expandedStream && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-4xl w-full overflow-hidden shadow-2xl">
            <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between text-white">
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-600 text-white">
                  <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                  LIVE
                </span>
                <div>
                  <div className="font-bold text-sm flex items-center gap-2">
                    <Users size={15} className="text-indigo-400" />
                    {expandedStream.name}
                  </div>
                  <div className="text-xs text-slate-400">
                    {expandedStream.department}
                    {expandedStream.punchIn ? ` • Punched In at ${expandedStream.punchIn}` : ''}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setExpandedUserId(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
              >
                <X size={20} />
              </button>
            </div>

            <div className="bg-black aspect-video flex items-center justify-center">
              {expandedStream.latestFrame ? (
                <img
                  src={expandedStream.latestFrame}
                  alt={`${expandedStream.name} live view`}
                  className="w-full h-full object-contain"
                />
              ) : (
                <span className="text-slate-400 text-sm">Waiting for video frames...</span>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LiveCamerasPage;
