import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/client';
import { MessageSquare, Sparkles } from 'lucide-react';

export const FloatingChatButton: React.FC = () => {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [unreadChatCount, setUnreadChatCount] = useState<number>(0);

  // Determine chat route based on user role
  const getChatPath = () => {
    if (user?.role === 'admin') return '/admin/chat';
    if (user?.role === 'manager') return '/manager/chat';
    return '/chat';
  };

  const chatPath = getChatPath();
  const isChatPage = location.pathname.includes('/chat');

  // Fetch unread messages count
  const fetchUnreadCount = async () => {
    try {
      const res = await api.get('/chat/conversations');
      const convs = res.data.data || [];
      const totalUnread = convs.reduce((acc: number, curr: any) => acc + (curr.unread_count || 0), 0);
      setUnreadChatCount(totalUnread);
    } catch {
      // Silently catch background errors
    }
  };

  useEffect(() => {
    fetchUnreadCount();
    const interval = setInterval(fetchUnreadCount, 4000);
    return () => clearInterval(interval);
  }, [location.pathname]);

  // Hide the floating button when user is already on the Chat page
  if (isChatPage) return null;

  return (
    <div className="fixed bottom-6 right-6 z-40">
      <button
        onClick={() => navigate(chatPath)}
        title="Open Direct Chat"
        className={`group flex items-center gap-2.5 px-4 py-3 rounded-2xl text-white font-semibold text-sm shadow-2xl transition-all duration-200 hover:-translate-y-1 active:translate-y-0 ${
          user?.role === 'manager'
            ? 'bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 shadow-amber-600/30'
            : user?.role === 'admin'
            ? 'bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 shadow-indigo-600/30'
            : 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 shadow-emerald-600/30'
        }`}
      >
        <div className="relative flex items-center justify-center">
          <MessageSquare size={20} className="group-hover:scale-110 transition-transform" />
          {unreadChatCount > 0 && (
            <span className="absolute -top-2 -right-2 flex h-4 min-w-4 px-1 items-center justify-center rounded-full bg-rose-600 text-white font-bold text-[10px] ring-2 ring-white animate-bounce">
              {unreadChatCount > 9 ? '9+' : unreadChatCount}
            </span>
          )}
        </div>

        <span className="hidden sm:inline tracking-tight font-medium">Direct Chat</span>

        {unreadChatCount > 0 && (
          <span className="sm:hidden px-1.5 py-0.5 rounded-full bg-rose-600 text-[10px] font-bold">
            {unreadChatCount}
          </span>
        )}
      </button>
    </div>
  );
};

export default FloatingChatButton;
