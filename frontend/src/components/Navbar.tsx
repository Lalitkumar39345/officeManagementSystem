import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LogOut, User as UserIcon, Building2, ShieldCheck, UserCheck, MessageSquare } from 'lucide-react';
import NotificationBell from './NotificationBell';

interface NavbarProps {
  title?: string;
}

export const Navbar: React.FC<NavbarProps> = ({ title = 'Office Management System' }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const chatPath = user?.role === 'admin' ? '/admin/chat' : user?.role === 'manager' ? '/manager/chat' : '/chat';

  return (
    <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between sticky top-0 z-30 shadow-sm">
      <div className="flex items-center gap-3">
        <h1 className="text-xl font-bold text-slate-800 tracking-tight">{title}</h1>
        <span className="hidden md:inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
          v1.0 Live
        </span>
      </div>

      <div className="flex items-center gap-2 md:gap-3">
        {/* Direct Chat Shortcut */}
        <button
          onClick={() => navigate(chatPath)}
          title="Direct Chat"
          className="p-2.5 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-all focus:outline-none"
          aria-label="Direct Chat"
        >
          <MessageSquare size={19} />
        </button>

        {/* Notification Bell with Dropdown */}
        <NotificationBell />

        {/* User Profile Badge */}
        <div className="flex items-center gap-3 pl-3 border-l border-slate-200">
          <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-indigo-600 to-indigo-400 text-white flex items-center justify-center font-bold text-sm shadow">
            {user?.name ? user.name.charAt(0).toUpperCase() : <UserIcon size={18} />}
          </div>
          <div className="hidden sm:flex flex-col text-left">
            <span className="text-sm font-semibold text-slate-800 leading-tight">
              {user?.name}
            </span>
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              {user?.role === 'admin' ? (
                <span className="capitalize flex items-center gap-1 text-indigo-600 font-semibold">
                  <ShieldCheck size={13} className="text-indigo-600" /> Admin
                </span>
              ) : user?.role === 'manager' ? (
                <span className="capitalize flex items-center gap-1 text-amber-600 font-semibold">
                  <UserCheck size={13} className="text-amber-600" /> Manager
                </span>
              ) : (
                <span className="capitalize flex items-center gap-1 text-emerald-600 font-semibold">
                  <UserCheck size={13} className="text-emerald-600" /> Employee
                </span>
              )}
              <span>•</span>
              <span className="flex items-center gap-1 text-slate-500">
                <Building2 size={12} />
                {user?.department}
              </span>
            </div>
          </div>
        </div>

        {/* Logout Button */}
        <button
          onClick={logout}
          title="Sign Out"
          className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-rose-600 hover:text-white hover:bg-rose-600 rounded-lg transition-all duration-150 border border-rose-200 hover:border-transparent"
        >
          <LogOut size={16} />
          <span className="hidden md:inline">Logout</span>
        </button>
      </div>
    </header>
  );
};

export default Navbar;
