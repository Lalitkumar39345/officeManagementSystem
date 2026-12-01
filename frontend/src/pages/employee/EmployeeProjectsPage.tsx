import React, { useState, useEffect } from 'react';
import api from '../../api/client';
import {
  FolderGit2,
  Globe,
  Calendar,
  Clock,
  CheckCircle2,
  Search,
  Layers,
  Users,
  Shield,
  Briefcase,
  AlertCircle,
  Sparkles,
} from 'lucide-react';

interface Teammate {
  project_id: number;
  user_id: number;
  role_in_project: string;
  employee_name: string;
  employee_department: string;
}

interface AssignedProject {
  id: number;
  name: string;
  domain: string;
  description: string | null;
  status: 'planning' | 'in-progress' | 'review' | 'completed' | 'on-hold';
  start_date: string | null;
  deadline: string | null;
  created_at: string;
  role_in_project: string;
  assignment_notes: string | null;
  assigned_at: string;
  manager_name?: string;
  manager_email?: string;
  assigned_employees?: any[];
  teammates?: Teammate[];
}

export const EmployeeProjectsPage: React.FC = () => {
  const [projects, setProjects] = useState<AssignedProject[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [domainFilter, setDomainFilter] = useState<string>('all');
  const [error, setError] = useState<string | null>(null);

  const fetchMyProjects = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await api.get('/projects/my-projects');
      setProjects(res.data.data || []);
    } catch (err: any) {
      console.error('Failed to load my projects', err);
      setError(err.response?.data?.message || 'Failed to load assigned projects');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMyProjects();
  }, []);

  const domains = Array.from(new Set(projects.map((p) => p.domain).filter(Boolean)));
  const completedCount = projects.filter((p) => p.status === 'completed').length;
  const inProgressCount = projects.filter((p) => p.status === 'in-progress').length;

  const filteredProjects = projects.filter((proj) => {
    const matchesSearch =
      proj.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      proj.domain.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (proj.role_in_project || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (proj.assignment_notes || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (proj.manager_name || '').toLowerCase().includes(searchTerm.toLowerCase());

    const matchesDomain = domainFilter === 'all' || proj.domain === domainFilter;
    return matchesSearch && matchesDomain;
  });

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2.5">
            <FolderGit2 className="text-emerald-600" />
            My Project Domains & Deliverables
          </h2>
          <p className="text-sm text-slate-500">
            Technical projects and domain deliverables assigned to you by Management
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="px-3.5 py-2 bg-white rounded-xl border border-slate-200/80 shadow-xs text-xs font-semibold text-slate-700">
            Assigned Projects: <span className="text-emerald-600 font-bold">{projects.length}</span>
          </div>
          <div className="px-3.5 py-2 bg-white rounded-xl border border-slate-200/80 shadow-xs text-xs font-semibold text-slate-700">
            In Progress: <span className="text-blue-600 font-bold">{inProgressCount}</span>
          </div>
          <div className="px-3.5 py-2 bg-white rounded-xl border border-slate-200/80 shadow-xs text-xs font-semibold text-slate-700">
            Completed: <span className="text-emerald-600 font-bold">{completedCount}</span>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm font-medium flex items-center gap-2 shadow-xs">
          <AlertCircle size={18} className="text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Domain Quick Overview Filter */}
      {domains.length > 0 && (
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
            <Layers size={14} className="text-emerald-500" /> My Active Technical Domains
          </span>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setDomainFilter('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                domainFilter === 'all'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200/70'
              }`}
            >
              All My Domains ({projects.length})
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
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200/70'
                  }`}
                >
                  <Globe size={13} className={isSelected ? 'text-white' : 'text-slate-500'} />
                  <span>{dom}</span>
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                      isSelected ? 'bg-emerald-700 text-white' : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
        <div className="relative w-full">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input
            type="text"
            placeholder="Search by project name, technical domain, your role, or instructions..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-emerald-500 outline-none transition"
          />
        </div>
      </div>

      {/* Projects Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {loading ? (
          <div className="col-span-full py-16 text-center text-slate-400">Loading your assigned projects...</div>
        ) : filteredProjects.length === 0 ? (
          <div className="col-span-full py-16 text-center bg-white rounded-2xl border border-slate-200/80 p-8 shadow-xs">
            <div className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
              <FolderGit2 size={28} />
            </div>
            <h3 className="font-bold text-slate-800 text-base mb-1">No Projects Assigned Yet</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Your Operations Manager will assign you to project domains and deliverables according to your technical specialty.
            </p>
          </div>
        ) : (
          filteredProjects.map((project) => {
            const teamMembers = project.assigned_employees || [];

            return (
              <div
                key={project.id}
                className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs flex flex-col justify-between hover:shadow-md transition-shadow relative"
              >
                <div>
                  {/* Domain Tag & Status Badge */}
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200/80">
                      <Globe size={13} className="text-emerald-600" />
                      {project.domain}
                    </span>

                    <span
                      className={`text-xs font-bold px-2.5 py-1 rounded-full border capitalize ${
                        project.status === 'completed'
                          ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                          : project.status === 'in-progress'
                          ? 'bg-blue-100 text-blue-800 border-blue-300'
                          : 'bg-amber-100 text-amber-800 border-amber-300'
                      }`}
                    >
                      {project.status.replace('-', ' ')}
                    </span>
                  </div>

                  {/* Project Name */}
                  <h3 className="font-extrabold text-slate-900 text-lg mb-2">
                    {project.name}
                  </h3>

                  {/* Your Assigned Role Card */}
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 mb-3 flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs mt-0.5">
                      <Briefcase size={16} />
                    </div>
                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Your Assigned Role
                      </div>
                      <div className="text-xs font-bold text-slate-900">
                        {project.role_in_project || 'Contributor'}
                      </div>
                      {project.assignment_notes && (
                        <div className="text-xs text-slate-600 mt-1 italic leading-relaxed">
                          "{project.assignment_notes}"
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Project Scope / Description */}
                  <p className="text-xs text-slate-600 leading-relaxed mb-4">
                    {project.description || 'No detailed instructions added.'}
                  </p>

                  {/* Teammates on this Project */}
                  {teamMembers.length > 0 && (
                    <div className="pt-3 border-t border-slate-100 mb-3">
                      <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                        <Users size={12} className="text-indigo-600" />
                        Domain Team Members ({teamMembers.length})
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {teamMembers.map((tm: any) => (
                          <span
                            key={tm.assignment_id || tm.user_id}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium"
                          >
                            <span className="w-4 h-4 rounded-full bg-indigo-500 text-white text-[9px] font-bold flex items-center justify-center">
                              {tm.employee_name.charAt(0)}
                            </span>
                            <span>{tm.employee_name}</span>
                            <span className="text-[10px] text-slate-400">({tm.role_in_project})</span>
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Footer Metadata */}
                <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 mt-2">
                  <div className="flex items-center gap-1.5 font-medium text-slate-700">
                    <Calendar size={13} className="text-slate-400" />
                    <span>Deadline: {project.deadline || 'Flexible'}</span>
                  </div>

                  <div className="text-[11px] text-slate-500 font-medium">
                    Manager: <span className="font-semibold text-slate-700">{project.manager_name || 'Operations'}</span>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default EmployeeProjectsPage;
