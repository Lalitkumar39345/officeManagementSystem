import React, { useState, useEffect } from 'react';
import api from '../../api/client';
import {
  FolderGit2,
  Plus,
  Search,
  Building2,
  UserCheck,
  Calendar,
  AlertCircle,
  CheckCircle2,
  Trash2,
  Layers,
  Globe,
  Tag,
} from 'lucide-react';

interface Project {
  id: number;
  client_id: number;
  manager_id: number | null;
  name: string;
  domain: string;
  description: string | null;
  status: 'planning' | 'in-progress' | 'review' | 'completed' | 'on-hold';
  start_date: string | null;
  deadline: string | null;
  client_name?: string;
  client_company?: string;
  manager_name?: string;
  assigned_employees?: {
    assignment_id: number;
    user_id: number;
    employee_name: string;
    role_in_project: string;
  }[];
}

interface ClientOption {
  id: number;
  company: string;
  name: string;
}

interface ManagerOption {
  id: number;
  name: string;
  department: string;
}

export const AdminProjectsPage: React.FC = () => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [clients, setClients] = useState<ClientOption[]>([]);
  const [managers, setManagers] = useState<ManagerOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [domainFilter, setDomainFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    client_id: '',
    manager_id: '',
    name: '',
    domain: '',
    description: '',
    status: 'in-progress',
    start_date: new Date().toISOString().split('T')[0],
    deadline: '',
  });

  const fetchData = async () => {
    try {
      setLoading(true);
      const [projRes, clientsRes, usersRes] = await Promise.all([
        api.get('/projects'),
        api.get('/clients'),
        api.get('/users'),
      ]);

      setProjects(projRes.data.data || []);
      setClients(clientsRes.data.data || []);
      const allUsers = usersRes.data.data || [];
      // Filter managers and admins who can manage projects
      setManagers(allUsers.filter((u: any) => u.role === 'manager' || u.role === 'admin'));
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load projects');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!formData.client_id) {
      setError('Please select a client account.');
      return;
    }

    try {
      await api.post('/projects', {
        ...formData,
        client_id: parseInt(formData.client_id, 10),
        manager_id: formData.manager_id ? parseInt(formData.manager_id, 10) : null,
      });

      setModalOpen(false);
      setSuccess(`Project "${formData.name}" created under domain "${formData.domain}".`);
      setTimeout(() => setSuccess(null), 3500);
      setFormData({
        client_id: '',
        manager_id: '',
        name: '',
        domain: '',
        description: '',
        status: 'in-progress',
        start_date: new Date().toISOString().split('T')[0],
        deadline: '',
      });
      fetchData();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to create project.');
    }
  };

  const handleDeleteProject = async (id: number, name: string) => {
    if (!window.confirm(`Delete project "${name}"?`)) return;
    try {
      await api.delete(`/projects/${id}`);
      setSuccess('Project deleted.');
      setTimeout(() => setSuccess(null), 3000);
      fetchData();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to delete project.');
    }
  };

  const domains = Array.from(new Set(projects.map((p) => p.domain).filter(Boolean)));

  const filteredProjects = projects.filter((proj) => {
    const matchesSearch =
      proj.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      proj.domain.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (proj.client_company || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (proj.manager_name || '').toLowerCase().includes(searchTerm.toLowerCase());

    const matchesDomain = domainFilter === 'all' || proj.domain === domainFilter;
    const matchesStatus = statusFilter === 'all' || proj.status === statusFilter;
    return matchesSearch && matchesDomain && matchesStatus;
  });

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2.5">
            <FolderGit2 className="text-indigo-600" />
            Projects & Technical Domains
          </h2>
          <p className="text-sm text-slate-500">
            Link confidential clients to project domains and assign operational managers
          </p>
        </div>

        <button
          onClick={() => {
            setError(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-semibold transition shadow-md shadow-indigo-600/20"
        >
          <Plus size={18} />
          Create Project & Assign Domain
        </button>
      </div>

      {success && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium flex items-center gap-2 shadow-xs">
          <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col md:flex-row items-center gap-4">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input
            type="text"
            placeholder="Search by project name, domain, client, or manager..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition"
          />
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <select
            value={domainFilter}
            onChange={(e) => setDomainFilter(e.target.value)}
            className="w-full md:w-44 px-3 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-700 font-medium focus:ring-2 focus:ring-indigo-500 outline-none"
          >
            <option value="all">All Domains ({domains.length})</option>
            {domains.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full md:w-36 px-3 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-700 font-medium focus:ring-2 focus:ring-indigo-500 outline-none"
          >
            <option value="all">All Status</option>
            <option value="in-progress">In Progress</option>
            <option value="planning">Planning</option>
            <option value="review">Review</option>
            <option value="completed">Completed</option>
          </select>
        </div>
      </div>

      {/* Projects Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/75 border-b border-slate-200/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-3.5 px-6">Project Title & Description</th>
                <th className="py-3.5 px-6">Assigned Domain</th>
                <th className="py-3.5 px-6">Linked Client (Admin Only)</th>
                <th className="py-3.5 px-6">Assigned Manager</th>
                <th className="py-3.5 px-6">Target Deadline</th>
                <th className="py-3.5 px-6">Status</th>
                <th className="py-3.5 px-6 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    Loading enterprise projects...
                  </td>
                </tr>
              ) : filteredProjects.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    No matching projects found.
                  </td>
                </tr>
              ) : (
                filteredProjects.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-4 px-6 max-w-xs">
                      <div className="font-bold text-slate-900">{p.name}</div>
                      <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">
                        {p.description || 'No description added.'}
                      </p>
                      {p.assigned_employees && p.assigned_employees.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1 mt-2">
                          {p.assigned_employees.map((emp) => (
                            <span
                              key={emp.user_id}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-100"
                            >
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                              {emp.employee_name} ({emp.role_in_project})
                            </span>
                          ))}
                        </div>
                      )}
                    </td>

                    <td className="py-4 px-6">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                        <Globe size={13} className="text-indigo-600" />
                        {p.domain}
                      </span>
                    </td>

                    <td className="py-4 px-6 text-slate-700">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                        <Building2 size={13} className="text-slate-400" />
                        {p.client_company}
                      </div>
                      <span className="text-[11px] text-slate-400">Rep: {p.client_name}</span>
                    </td>

                    <td className="py-4 px-6 text-slate-700">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-700">
                        <UserCheck size={13} className="text-amber-600" />
                        {p.manager_name || 'Unassigned'}
                      </div>
                    </td>

                    <td className="py-4 px-6 text-xs text-slate-600 font-medium">
                      {p.deadline ? (
                        <span className="flex items-center gap-1">
                          <Calendar size={13} className="text-slate-400" />
                          {p.deadline}
                        </span>
                      ) : (
                        'Flexible'
                      )}
                    </td>

                    <td className="py-4 px-6">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${
                          p.status === 'completed'
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                            : p.status === 'in-progress'
                            ? 'bg-blue-100 text-blue-800 border border-blue-200'
                            : 'bg-amber-100 text-amber-800 border border-amber-200'
                        }`}
                      >
                        {p.status}
                      </span>
                    </td>

                    <td className="py-4 px-6 text-right">
                      <button
                        onClick={() => handleDeleteProject(p.id, p.name)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Project Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 border border-slate-100 max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-bold text-slate-900 mb-1 flex items-center gap-2">
              <FolderGit2 size={20} className="text-indigo-600" />
              Create Project & Define Domain
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Link a client to a project. Only the project name & domain will be shared with the manager.
            </p>

            {error && (
              <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 text-xs flex items-center gap-2">
                <AlertCircle size={16} />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleCreateProject} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                  Corporate Client (Confidential)
                </label>
                <select
                  required
                  value={formData.client_id}
                  onChange={(e) => setFormData({ ...formData, client_id: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                >
                  <option value="">-- Select Client Account ({clients.length} available) --</option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.company} — {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                  Project Title
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Apex ERP Cloud Modernization"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                  Project Domain (Visible to Managers)
                </label>
                <input
                  type="text"
                  required
                  value={formData.domain}
                  onChange={(e) => setFormData({ ...formData, domain: e.target.value })}
                  placeholder="e.g. Enterprise Cloud & ERP, FinTech & Banking, Healthcare"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                />
                <span className="text-[11px] text-slate-400 mt-1 block">
                  Managers will only see this project title & domain tag to direct their team.
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                  Assign Operations Manager
                </label>
                <select
                  value={formData.manager_id}
                  onChange={(e) => setFormData({ ...formData, manager_id: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                >
                  <option value="">-- Optional: Assign Responsible Manager --</option>
                  {managers.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.department})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                  Project Scope & Technical Description
                </label>
                <textarea
                  rows={3}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Technical objectives, deliverables, and domain specifications..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                    Start Date
                  </label>
                  <input
                    type="date"
                    value={formData.start_date}
                    onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                    Target Deadline
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.deadline}
                    onChange={(e) => setFormData({ ...formData, deadline: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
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
                  className="px-4 py-2 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-500 transition shadow"
                >
                  Create & Assign Project
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminProjectsPage;
