import React, { useState, useEffect } from 'react';
import api from '../../api/client';
import { CheckSquare, Calendar, Clock, CheckCircle2, ChevronDown } from 'lucide-react';

interface Task {
  id: number;
  assigned_to: number;
  title: string;
  description: string | null;
  status: 'pending' | 'in-progress' | 'completed';
  due_date: string;
  created_at: string;
}

export const MyTasksPage: React.FC = () => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'pending' | 'in-progress' | 'completed'>('all');
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const fetchTasks = async () => {
    try {
      setLoading(true);
      const res = await api.get('/tasks/my-tasks');
      setTasks(res.data.data || []);
    } catch (err) {
      console.error('Failed to load tasks', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, []);

  const handleStatusChange = async (taskId: number, newStatus: 'pending' | 'in-progress' | 'completed') => {
    try {
      setUpdatingId(taskId);
      await api.put(`/tasks/${taskId}/status`, { status: newStatus });
      fetchTasks();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to update task status.');
    } finally {
      setUpdatingId(null);
    }
  };

  const filteredTasks = tasks.filter((t) => (filter === 'all' ? true : t.status === filter));

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'in-progress':
        return 'bg-indigo-100 text-indigo-800 border-indigo-200';
      default:
        return 'bg-amber-100 text-amber-800 border-amber-200';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">My Assigned Tasks</h2>
          <p className="text-sm text-slate-500">Track project milestones and update workflow progress</p>
        </div>

        {/* Status Tab Filters */}
        <div className="flex items-center gap-1.5 p-1 bg-white border border-slate-200 rounded-xl shadow-sm">
          {(['all', 'pending', 'in-progress', 'completed'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition ${
                filter === tab
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              {tab.replace('-', ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* Task Cards Grid */}
      {loading ? (
        <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center text-slate-400">
          Loading assigned tasks...
        </div>
      ) : filteredTasks.length === 0 ? (
        <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center text-slate-400">
          No tasks found matching this criteria.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredTasks.map((task) => (
            <div
              key={task.id}
              className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between hover:shadow-md transition"
            >
              <div>
                <div className="flex items-start justify-between gap-3 mb-3">
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize border ${getStatusBadge(
                      task.status
                    )}`}
                  >
                    {task.status === 'completed' && <CheckCircle2 size={12} />}
                    {task.status === 'in-progress' && <Clock size={12} />}
                    {task.status === 'pending' && <Clock size={12} />}
                    {task.status}
                  </span>

                  <span className="inline-flex items-center gap-1 text-xs text-slate-500 font-medium">
                    <Calendar size={13} className="text-slate-400" />
                    Due {task.due_date}
                  </span>
                </div>

                <h3 className="font-bold text-slate-900 text-base mb-2">{task.title}</h3>
                {task.description && (
                  <p className="text-xs text-slate-600 leading-relaxed mb-4">{task.description}</p>
                )}
              </div>

              {/* Status Update Dropdown */}
              <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">Update Status:</span>
                <div className="relative">
                  <select
                    disabled={updatingId === task.id}
                    value={task.status}
                    onChange={(e) =>
                      handleStatusChange(
                        task.id,
                        e.target.value as 'pending' | 'in-progress' | 'completed'
                      )
                    }
                    className="appearance-none pl-3 pr-8 py-1.5 rounded-lg text-xs font-semibold bg-slate-50 border border-slate-200 text-slate-700 hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer disabled:opacity-50"
                  >
                    <option value="pending">Pending</option>
                    <option value="in-progress">In-Progress</option>
                    <option value="completed">Completed</option>
                  </select>
                  <ChevronDown
                    size={14}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default MyTasksPage;
