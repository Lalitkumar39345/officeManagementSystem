import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  Users,
  CalendarCheck,
  CalendarDays,
  CheckSquare,
  Building,
  Shield,
  UserCheck,
  Briefcase,
  MessageSquare,
  FolderGit2,
  Megaphone,
  Video,
} from 'lucide-react';

interface NavItem {
  name: string;
  path: string;
  icon: React.ReactNode;
}

export const Sidebar: React.FC = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const isManager = user?.role === 'manager';

  const adminNavItems: NavItem[] = [
    { name: 'Dashboard', path: '/admin', icon: <LayoutDashboard size={20} /> },
    { name: 'Company Broadcast', path: '/admin/broadcasts', icon: <Megaphone size={20} /> },
    { name: 'Clients (Confidential)', path: '/admin/clients', icon: <Briefcase size={20} /> },
    { name: 'Projects & Domains', path: '/admin/projects', icon: <FolderGit2 size={20} /> },
    { name: 'Employees', path: '/admin/employees', icon: <Users size={20} /> },
    { name: 'Attendance', path: '/admin/attendance', icon: <CalendarCheck size={20} /> },
    { name: 'Live Cameras', path: '/admin/live-cameras', icon: <Video size={20} /> },
    { name: 'Leave Requests', path: '/admin/leaves', icon: <CalendarDays size={20} /> },
    { name: 'Task Manager', path: '/admin/tasks', icon: <CheckSquare size={20} /> },
  ];

  const managerNavItems: NavItem[] = [
    { name: 'Manager Overview', path: '/manager', icon: <LayoutDashboard size={20} /> },
    { name: 'Project Domains', path: '/manager/projects', icon: <FolderGit2 size={20} /> },
    { name: 'Team Directory', path: '/manager/employees', icon: <Users size={20} /> },
    { name: 'Team Attendance', path: '/manager/attendance', icon: <CalendarCheck size={20} /> },
    { name: 'Live Cameras', path: '/manager/live-cameras', icon: <Video size={20} /> },
    { name: 'Leave Approvals', path: '/manager/leaves', icon: <CalendarDays size={20} /> },
    { name: 'Task Delegation', path: '/manager/tasks', icon: <CheckSquare size={20} /> },
  ];

  const employeeNavItems: NavItem[] = [
    { name: 'My Dashboard', path: '/dashboard', icon: <LayoutDashboard size={20} /> },
    { name: 'My Projects', path: '/projects', icon: <FolderGit2 size={20} /> },
    { name: 'My Tasks', path: '/tasks', icon: <CheckSquare size={20} /> },
    { name: 'Leave Application', path: '/leaves', icon: <CalendarDays size={20} /> },
    { name: 'My Attendance', path: '/attendance', icon: <CalendarCheck size={20} /> },
  ];

  const navItems = isAdmin ? adminNavItems : isManager ? managerNavItems : employeeNavItems;

  return (
    <aside className="w-64 bg-slate-900 text-slate-300 flex flex-col shrink-0 h-screen sticky top-0 border-r border-slate-800 z-40 select-none">
      {/* Brand Header */}
      <div className="h-16 flex items-center gap-3 px-6 border-b border-slate-800 bg-slate-950/40">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-lg ${
          isAdmin 
            ? 'bg-gradient-to-tr from-indigo-600 to-indigo-400 shadow-indigo-500/20' 
            : isManager 
            ? 'bg-gradient-to-tr from-amber-600 to-amber-400 shadow-amber-500/20' 
            : 'bg-gradient-to-tr from-emerald-600 to-emerald-400 shadow-emerald-500/20'
        }`}>
          <Building size={22} className="stroke-[2.5]" />
        </div>
        <div>
          <span className="font-extrabold text-base tracking-tight text-white block">
            OMS CORE
          </span>
          <span className="text-[11px] font-medium text-slate-400 flex items-center gap-1">
            {isAdmin ? (
              <>
                <Shield size={12} className="text-indigo-400" /> Admin Console
              </>
            ) : isManager ? (
              <>
                <Briefcase size={12} className="text-amber-400" /> Manager Console
              </>
            ) : (
              <>
                <UserCheck size={12} className="text-emerald-400" /> Employee Portal
              </>
            )}
          </span>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto">
        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 px-3 pb-2">
          {isAdmin ? 'Administration' : isManager ? 'Team Management' : 'Self-Service'}
        </div>
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === '/admin' || item.path === '/manager' || item.path === '/dashboard'}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-medium text-sm transition-all duration-150 ${
                isActive
                  ? isManager
                    ? 'bg-amber-600 text-white shadow-md shadow-amber-600/30'
                    : 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60'
              }`
            }
          >
            {item.icon}
            <span>{item.name}</span>
          </NavLink>
        ))}
      </nav>

      {/* Footer Info */}
      <div className="p-4 border-t border-slate-800 text-xs text-slate-500 text-center">
        Office Management System &bull; 2026
      </div>
    </aside>
  );
};

export default Sidebar;
