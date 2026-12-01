import React, { useState, useEffect } from 'react';
import api from '../../api/client';
import {
  FolderGit2,
  Globe,
  Search,
  Calendar,
  Clock,
  CheckCircle2,
  AlertCircle,
  Filter,
  Layers,
  Users,
  UserPlus,
  UserCheck,
  X,
  Trash2,
  Briefcase,
  Sparkles,
} from 'lucide-react';

interface AssignedEmployee {
  assignment_id: number;
  project_id: number;
  user_id: number;
  role_in_project: string;
  notes: string | null;
  assigned_at: string;
  employee_name: string;
  employee_email: string;
  employee_department: string;
}

interface Project {
  id: number;
  name: string;
  domain: string;
  description: string | null;
  status: 'planning' | 'in-progress' | 'review' | 'completed' | 'on-hold';
  start_date: string | null;
  deadline: string | null;
  created_at: string;
  manager_name?: string;
  assigned_employees: AssignedEmployee[];
}

interface UserOption {
  id: number;
  name: string;
  email: string;
  department: string;
  role: string;
}

export const ManagerProjectsPage: React.FC = () => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [employees, setEmployees] = useState<UserOption[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [domainFilter, setDomainFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [notification, setNotification] = useState<string | null>(null);
  const [errorNotification, setErrorNotification] = useState<string | null>(null);

  // Modal State for Assigning Employee
  const [assignModalOpen, setAssignModalOpen] = useState<boolean>(false);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [assignSubmitting, setAssignSubmitting] = useState<boolean>(false);
  const [assignForm, setAssignForm] = useState({
    user_id: '',
    role_in_project: 'Developer / Contributor',
    notes: '',
  });

  const fetchData = async () => {
    try {
      setLoading(true);
      const [projsRes, usersRes] = await Promise.all([
        api.get('/projects'),
        api.get('/users'),
      ]);
      setProjects(projsRes.data.data || []);
      const allUsers: UserOption[] = usersRes.data.data || [];
      // Include employees and staff available for assignment
      setEmployees(allUsers.filter((u) => u.role === 'employee'));
    } catch (err: any) {
      console.error('Failed to load project domains or users', err);
      setErrorNotification(err.response?.data?.message || 'Failed to load projects');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleStatusChange = async (id: number, newStatus: string) => {
    try {
      setUpdatingId(id);
      await api.put(`/projects/${id}`, { status: newStatus });
      setNotification(`Project status updated to "${newStatus}".`);
      setTimeout(() => setNotification(null), 3000);
      setProjects((prev) =>
        prev.map((p) => (p.id === id ? { ...p, status: newStatus as any } : p))
      );
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to update project status.');
    } finally {
      setUpdatingId(null);
    }
  };

  const openAssignModal = (project: Project) => {
    setSelectedProject(project);
    setAssignForm({
      user_id: '',
      role_in_project: 'Developer / Contributor',
      notes: '',
    });
    setAssignModalOpen(true);
  };

  const handleAssignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProject || !assignForm.user_id) {
      alert('Please select an employee to assign.');
      return;
    }

    try {
      setAssignSubmitting(true);
      const res = await api.post(`/projects/${selectedProject.id}/assign`, {
        user_id: parseInt(assignForm.user_id, 10),
        role_in_project: assignForm.role_in_project.trim(),
        notes: assignForm.notes.trim(),
      });

      setNotification(res.data.message || 'Employee assigned successfully.');
      setTimeout(() => setNotification(null), 3500);

      // Refresh list to update assigned employees immediately
      const updatedProjects = await api.get('/projects');
      setProjects(updatedProjects.data.data || []);

      setAssignModalOpen(false);
      setSelectedProject(null);
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to assign employee.');
    } finally {
      setAssignSubmitting(false);
    }
  };

  const handleUnassignEmployee = async (projectId: number, userId: number, employeeName: string) => {
    if (!window.confirm(`Are you sure you want to remove ${employeeName} from this project?`)) {
      return;
    }

    try {
      await api.delete(`/projects/${projectId}/assign/${userId}`);
      setNotification(`${employeeName} removed from project.`);
      setTimeout(() => setNotification(null), 3000);

      // Update state locally
      setProjects((prev) =>
        prev.map((proj) => {
          if (proj.id === projectId) {
            return {
              ...proj,
              assigned_employees: (proj.assigned_employees || []).filter(
                (a) => a.user_id !== userId
              ),
            };
          }
          return proj;
        })
      );
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to unassign employee.');
    }
  };

  // Distinct domains
  const domains = Array.from(new Set(projects.map((p) => p.domain).filter(Boolean)));

  // Total delegations count
  const totalDelegations = projects.reduce(
    (acc, p) => acc + (p.assigned_employees?.length || 0),
    0
  );

  const filteredProjects = projects.filter((proj) => {
    const matchesSearch =
      proj.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      proj.domain.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (proj.description || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (proj.assigned_employees || []).some((emp) =>
        emp.employee_name.toLowerCase().includes(searchTerm.toLowerCase())
      );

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
            <FolderGit2 className="text-amber-600" />
            Project Domains & Team Delegation
          </h2>
          <p className="text-sm text-slate-500">
            Assign company employees to project domains delegated by Executive Admin
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="px-3.5 py-2 bg-white rounded-xl border border-slate-200/80 shadow-xs text-xs font-semibold text-slate-700 flex items-center gap-1.5">
            <span>Total Projects:</span>
            <span className="text-amber-600 font-bold">{projects.length}</span>
          </div>
          <div className="px-3.5 py-2 bg-white rounded-xl border border-slate-200/80 shadow-xs text-xs font-semibold text-slate-700 flex items-center gap-1.5">
            <span>Active Domains:</span>
            <span className="text-indigo-600 font-bold">{domains.length}</span>
          </div>
          <div className="px-3.5 py-2 bg-white rounded-xl border border-slate-200/80 shadow-xs text-xs font-semibold text-slate-700 flex items-center gap-1.5">
            <Users size={14} className="text-emerald-600" />
            <span>Assigned Staff:</span>
            <span className="text-emerald-600 font-bold">{totalDelegations}</span>
          </div>
        </div>
      </div>

      {notification && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium flex items-center gap-2 shadow-xs animate-in fade-in">
          <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
          <span>{notification}</span>
        </div>
      )}

      {errorNotification && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm font-medium flex items-center gap-2 shadow-xs">
          <AlertCircle size={18} className="text-rose-600 shrink-0" />
          <span>{errorNotification}</span>
        </div>
      )}

      {/* Domain Quick Overview Pills */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
          <Layers size={14} className="text-amber-500" /> Active Technical Domains
        </span>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setDomainFilter('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
              domainFilter === 'all'
                ? 'bg-amber-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200/70'
            }`}
          >
            All Domains ({projects.length})
          </button>
          {domains.map((dom) => {
            const count = projects.filter((p) => p.domain === dom).length;
            const isSelected = domainFilter === dom;
            return (
              <button
                key={dom}
                onClick={() => setDomainFilter(dom)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 ${
                  isSelected
                    ? 'bg-amber-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200/70'
                }`}
              >
                <Globe size={13} className={isSelected ? 'text-white' : 'text-slate-500'} />
                <span>{dom}</span>
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                    isSelected ? 'bg-amber-700 text-white' : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col md:flex-row items-center gap-4">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input
            type="text"
            placeholder="Search by project name, domain, instructions, or assigned employee..."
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
            <option value="all">All Status</option>
            <option value="in-progress">In Progress</option>
            <option value="planning">Planning</option>
            <option value="review">Review</option>
            <option value="completed">Completed</option>
            <option value="on-hold">On Hold</option>
          </select>
        </div>
      </div>

      {/* Projects Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {loading ? (
          <div className="col-span-full py-16 text-center text-slate-400">Loading projects & team assignments...</div>
        ) : filteredProjects.length === 0 ? (
          <div className="col-span-full py-16 text-center text-slate-400">
            No projects found matching the criteria.
          </div>
        ) : (
          filteredProjects.map((project) => {
            const assignedList = project.assigned_employees || [];

            return (
              <div
                key={project.id}
                className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs flex flex-col justify-between hover:shadow-md transition-shadow relative"
              >
                <div>
                  {/* Domain Pill & Status */}
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200/80">
                      <Globe size={13} className="text-amber-600" />
                      {project.domain}
                    </span>

                    {/* Status Dropdown */}
                    <select
                      value={project.status}
                      disabled={updatingId === project.id}
                      onChange={(e) => handleStatusChange(project.id, e.target.value)}
                      className={`text-xs font-bold px-2.5 py-1 rounded-full border outline-none cursor-pointer capitalize transition ${
                        project.status === 'completed'
                          ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                          : project.status === 'in-progress'
                          ? 'bg-blue-100 text-blue-800 border-blue-300'
                          : 'bg-amber-100 text-amber-800 border-amber-300'
                      }`}
                    >
                      <option value="planning">Planning</option>
                      <option value="in-progress">In Progress</option>
                      <option value="review">Review</option>
                      <option value="completed">Completed</option>
                      <option value="on-hold">On Hold</option>
                    </select>
                  </div>

                  <h3 className="font-extrabold text-slate-900 text-lg mb-2">
                    {project.name}
                  </h3>

                  <p className="text-xs text-slate-600 leading-relaxed mb-4">
                    {project.description || 'No detailed instructions added.'}
                  </p>

                  {/* Assigned Team Section */}
                  <div className="my-4 pt-4 border-t border-slate-100">
                    <div className="flex items-center justify-between mb-2.5">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 uppercase tracking-wider">
                        <Users size={14} className="text-indigo-600" />
                        <span>Assigned Employees ({assignedList.length})</span>
                      </div>
                      <button
                        onClick={() => openAssignModal(project)}
                        className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 transition border border-indigo-200/70"
                      >
                        <UserPlus size={13} />
                        Assign Employee
                      </button>
                    </div>

                    {assignedList.length === 0 ? (
                      <div className="p-3 rounded-xl border border-dashed border-slate-200 bg-slate-50/60 text-center">
                        <p className="text-xs text-slate-500">
                          No employee assigned yet. Click <span className="font-semibold text-indigo-600 cursor-pointer" onClick={() => openAssignModal(project)}>Assign Employee</span> to delegate this domain.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {assignedList.map((emp) => (
                          <div
                            key={emp.assignment_id}
                            className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50/80 border border-slate-200/70 text-xs"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="w-7 h-7 rounded-lg bg-indigo-600 text-white font-bold flex items-center justify-center text-xs shrink-0 shadow-xs">
                                {emp.employee_name.charAt(0)}
                              </div>
                              <div className="min-w-0">
                                <div className="font-bold text-slate-900 truncate">
                                  {emp.employee_name}
                                </div>
                                <div className="text-[11px] text-indigo-600 font-medium truncate">
                                  {emp.role_in_project || 'Contributor'}
                                  {emp.employee_department && ` • ${emp.employee_department}`}
                                </div>
                                {emp.notes && (
                                  <div className="text-[10px] text-slate-500 italic truncate mt-0.5">
                                    "{emp.notes}"
                                  </div>
                                )}
                              </div>
                            </div>

                            <button
                              title={`Remove ${emp.employee_name} from project`}
                              onClick={() =>
                                handleUnassignEmployee(project.id, emp.user_id, emp.employee_name)
                              }
                              className="text-slate-400 hover:text-rose-600 p-1 rounded-md hover:bg-rose-50 transition shrink-0 ml-2"
                            >
                              <X size={15} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Bottom Metadata */}
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 mt-2">
                  <div className="flex items-center gap-1.5 font-medium text-slate-700">
                    <Calendar size={13} className="text-slate-400" />
                    <span>Due: {project.deadline || 'Flexible'}</span>
                  </div>

                  <span className="text-[11px] text-slate-400 font-medium">
                    Delegated by Admin
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Modal: Assign Employee to Project */}
      {assignModalOpen && selectedProject && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-100">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-5">
              <div>
                <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <UserPlus className="text-indigo-600" size={20} />
                  Assign Employee to Project
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Project: <span className="font-semibold text-slate-800">{selectedProject.name}</span> ({selectedProject.domain})
                </p>
              </div>
              <button
                onClick={() => setAssignModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleAssignSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Select Employee <span className="text-rose-500">*</span>
                </label>
                <select
                  required
                  value={assignForm.user_id}
                  onChange={(e) => setAssignForm({ ...assignForm, user_id: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-indigo-500 outline-none bg-white font-medium"
                >
                  <option value="">-- Choose Employee --</option>
                  {employees.map((emp) => {
                    const isAlreadyAssigned = (selectedProject.assigned_employees || []).some(
                      (a) => a.user_id === emp.id
                    );
                    return (
                      <option key={emp.id} value={emp.id}>
                        {emp.name} ({emp.department || 'Staff'}) {isAlreadyAssigned ? '✓ (Currently Assigned)' : ''}
                      </option>
                    );
                  })}
                </select>
                <p className="text-[11px] text-slate-500 mt-1">
                  Employees from your 450+ organization directory can be delegated here.
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Role / Responsibility in Project
                </label>
                <input
                  type="text"
                  placeholder="e.g. Lead Full-Stack Engineer, QA Specialist, Cloud Architect"
                  value={assignForm.role_in_project}
                  onChange={(e) => setAssignForm({ ...assignForm, role_in_project: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                />
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {[
                    'Lead Developer',
                    'Frontend Engineer',
                    'Backend Engineer',
                    'QA Specialist',
                    'DevOps & Cloud',
                    'UI/UX Designer',
                  ].map((preset) => (
                    <button
                      type="button"
                      key={preset}
                      onClick={() => setAssignForm({ ...assignForm, role_in_project: preset })}
                      className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-100 hover:bg-indigo-50 hover:text-indigo-600 text-slate-600 transition"
                    >
                      +{preset}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Assignment Instructions & Directives
                </label>
                <textarea
                  rows={3}
                  placeholder="Specific tasks, deliverables, or technical guidelines for this employee..."
                  value={assignForm.notes}
                  onChange={(e) => setAssignForm({ ...assignForm, notes: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>

              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-center gap-2">
                <Sparkles size={16} className="text-amber-600 shrink-0" />
                <span>
                  The employee will receive an instant notification on their dashboard and bell icon.
                </span>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setAssignModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-slate-600 font-semibold text-xs hover:bg-slate-100 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={assignSubmitting}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white font-semibold text-xs shadow-md shadow-indigo-500/20 hover:bg-indigo-700 transition flex items-center gap-2 disabled:opacity-50"
                >
                  <UserPlus size={15} />
                  {assignSubmitting ? 'Assigning...' : 'Assign & Notify Employee'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManagerProjectsPage;
