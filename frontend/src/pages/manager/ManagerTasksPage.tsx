import React, { useState, useEffect } from 'react';
import api from '../../api/client';
import {
  CheckSquare,
  Plus,
  Calendar,
  User,
  AlertCircle,
  Clock,
  CheckCircle2,
  Building,
  Search,
  Filter,
} from 'lucide-react';

interface Task {
  id: number;
  assigned_to: number;
  assignee_name: string;
  assignee_email: string;
  department: string;
  title: string;
  description: string | null;
  status: 'pending' | 'in-progress' | 'completed';
  due_date: string;
  created_at: string;
}

interface UserOption {
  id: number;
  name: string;
  email: string;
  department: string;
  role: string;
}

export const ManagerTasksPage: React.FC = () => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [users, setUsers] = useState<UserOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    assigned_to: '',
    title: '',
    description: '',
    due_date: '',
  });

  const fetchData = async () => {
    try {
      setLoading(true);
      const [tasksRes, usersRes] = await Promise.all([
        api.get('/tasks'),
        api.get('/users'),
      ]);
      setTasks(tasksRes.data.data || []);
      // Filter out admin users from assignment options
      const allUsers = usersRes.data.data || [];
      setUsers(allUsers.filter((u: any) => u.role !== 'admin'));
    } catch (err) {
      console.error('Failed to load tasks / staff list', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!formData.assigned_to) {
      setError('Please select an employee to assign this task to.');
      return;
    }

    try {
      await api.post('/tasks', {
        assigned_to: parseInt(formData.assigned_to, 10),
        title: formData.title,
        description: formData.description,
        due_date: formData.due_date,
      });

      setModalOpen(false);
      setFormData({
        assigned_to: '',
        title: '',
        description: '',
        due_date: '',
      });
      setSuccess('Task delegated successfully to team member!');
      setTimeout(() => setSuccess(null), 3500);
      fetchData();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to create task.');
    }
  };

  const filteredTasks = tasks.filter((task) => {
    const matchesStatus = statusFilter === 'all' || task.status === statusFilter;
    const matchesSearch =
      task.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (task.assignee_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (task.department || '').toLowerCase().includes(searchTerm.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  const pendingCount = tasks.filter((t) => t.status === 'pending').length;
  const inProgressCount = tasks.filter((t) => t.status === 'in-progress').length;
  const completedCount = tasks.filter((t) => t.status === 'completed').length;

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2.5">
            <CheckSquare className="text-amber-600" />
            Task Delegation & Operations
          </h2>
          <p className="text-sm text-slate-500">
            Assign deliverables, track progress, and manage accountability for 450+ employees
          </p>
        </div>

        <button
          onClick={() => {
            setError(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-sm font-semibold transition shadow-md shadow-amber-600/20"
        >
          <Plus size={18} />
          Delegate New Task
        </button>
      </div>

      {success && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium flex items-center gap-2 shadow-xs">
          <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {/* Counters & Filter Bar */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input
            type="text"
            placeholder="Search by task title, assignee, or department..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-amber-500 outline-none transition"
          />
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full md:w-44 px-3 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-700 font-medium focus:ring-2 focus:ring-amber-500 outline-none"
          >
            <option value="all">All Tasks ({tasks.length})</option>
            <option value="pending">Pending ({pendingCount})</option>
            <option value="in-progress">In Progress ({inProgressCount})</option>
            <option value="completed">Completed ({completedCount})</option>
          </select>
        </div>
      </div>

      {/* Task Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {loading ? (
          <div className="col-span-full py-16 text-center text-slate-400">Loading tasks...</div>
        ) : filteredTasks.length === 0 ? (
          <div className="col-span-full py-16 text-center text-slate-400">
            No tasks match the filter criteria.
          </div>
        ) : (
          filteredTasks.map((task) => (
            <div
              key={task.id}
              className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs flex flex-col justify-between hover:shadow-md transition-shadow relative"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-3">
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize border ${
                      task.status === 'completed'
                        ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                        : task.status === 'in-progress'
                        ? 'bg-blue-100 text-blue-800 border-blue-200'
                        : 'bg-amber-100 text-amber-800 border-amber-200'
                    }`}
                  >
                    {task.status === 'completed' && <CheckCircle2 size={12} />}
                    {task.status === 'in-progress' && <Clock size={12} />}
                    {task.status === 'pending' && <Clock size={12} />}
                    {task.status}
                  </span>

                  <span className="text-[11px] font-semibold text-slate-400 flex items-center gap-1">
                    <Calendar size={12} />
                    Due: {task.due_date}
                  </span>
                </div>

                <h3 className="font-bold text-slate-900 text-base mb-1.5 line-clamp-2">
                  {task.title}
                </h3>

                <p className="text-xs text-slate-600 line-clamp-3 mb-4 leading-relaxed">
                  {task.description || 'No detailed instructions provided.'}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center font-bold text-[10px] text-slate-600">
                    {task.assignee_name.charAt(0).toUpperCase()}
                  </div>
                  <span className="font-semibold text-slate-800 truncate max-w-[130px]">
                    {task.assignee_name}
                  </span>
                </div>

                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-medium border border-slate-200/60">
                  <Building size={10} />
                  {task.department}
                </span>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Delegate Task Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 border border-slate-100">
            <h3 className="text-lg font-bold text-slate-900 mb-1 flex items-center gap-2">
              <Plus size={20} className="text-amber-600" />
              Delegate Task to Personnel
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Select an employee and define the expectations and deadline.
            </p>

            {error && (
              <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 text-xs flex items-center gap-2">
                <AlertCircle size={16} />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleCreateTask} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                  Assign To (Employee)
                </label>
                <select
                  required
                  value={formData.assigned_to}
                  onChange={(e) => setFormData({ ...formData, assigned_to: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-amber-500 outline-none"
                >
                  <option value="">-- Choose Employee ({users.length} available) --</option>
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} — {u.department} ({u.email})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                  Task Title
                </label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="e.g. Complete quarterly inventory review"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-amber-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                  Description & Directives
                </label>
                <textarea
                  rows={3}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Detail exact milestones, references, and deliverables..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-amber-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                  Target Due Date
                </label>
                <input
                  type="date"
                  required
                  value={formData.due_date}
                  onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-amber-500 outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl text-sm font-semibold text-white bg-amber-600 hover:bg-amber-500 transition shadow"
                >
                  Delegate Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManagerTasksPage;
