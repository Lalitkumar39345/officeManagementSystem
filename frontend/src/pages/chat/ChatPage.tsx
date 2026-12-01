import React, { useState, useEffect, useRef } from 'react';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import {
  MessageSquare,
  Search,
  Send,
  ShieldCheck,
  UserCheck,
  Building,
  Clock,
  CheckCheck,
  Check,
  Sparkles,
  RefreshCw,
  User as UserIcon,
} from 'lucide-react';

interface Contact {
  id: number;
  name: string;
  email: string;
  role: 'admin' | 'manager' | 'employee';
  department: string;
  last_message: string | null;
  last_message_time: string | null;
  unread_count: number;
}

interface Message {
  id: number;
  sender_id: number;
  receiver_id: number;
  message: string;
  is_read: boolean | number;
  created_at: string;
  sender_name?: string;
  sender_role?: string;
}

export const ChatPage: React.FC = () => {
  const { user } = useAuth();
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'admin' | 'manager' | 'employee'>('all');
  const [loadingContacts, setLoadingContacts] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const selectedContactRef = useRef<Contact | null>(null);

  // Keep ref updated for polling
  useEffect(() => {
    selectedContactRef.current = selectedContact;
  }, [selectedContact]);

  // Fetch contacts
  const fetchContacts = async (silent = false) => {
    try {
      if (!silent) setLoadingContacts(true);
      const res = await api.get('/chat/conversations');
      const data: Contact[] = res.data.data || [];
      setContacts(data);

      // Auto-select first contact if none selected
      if (!selectedContactRef.current && data.length > 0) {
        setSelectedContact(data[0]);
      }
    } catch (err) {
      console.error('Failed to load contacts', err);
    } finally {
      if (!silent) setLoadingContacts(false);
    }
  };

  // Fetch messages thread
  const fetchMessages = async (otherUserId: number, silent = false) => {
    try {
      if (!silent) setLoadingMessages(true);
      const res = await api.get(`/chat/messages/${otherUserId}`);
      setMessages(res.data.data || []);
    } catch (err) {
      console.error('Failed to load messages', err);
    } finally {
      if (!silent) setLoadingMessages(false);
    }
  };

  // Initial load
  useEffect(() => {
    fetchContacts();
  }, []);

  // When selected contact changes
  useEffect(() => {
    if (selectedContact) {
      fetchMessages(selectedContact.id);
      // Mark as read in local contact count
      setContacts((prev) =>
        prev.map((c) => (c.id === selectedContact.id ? { ...c, unread_count: 0 } : c))
      );
    }
  }, [selectedContact?.id]);

  // Auto-scroll to bottom of messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Polling for live updates every 3.5 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      fetchContacts(true);
      if (selectedContactRef.current) {
        fetchMessages(selectedContactRef.current.id, true);
      }
    }, 3500);

    return () => clearInterval(interval);
  }, []);

  // Send message
  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!inputText.trim() || !selectedContact || sending) return;

    const messageText = inputText.trim();
    setInputText('');

    try {
      setSending(true);
      const res = await api.post('/chat/messages', {
        receiver_id: selectedContact.id,
        message: messageText,
      });

      if (res.data.data) {
        setMessages((prev) => [...prev, res.data.data]);
      }

      // Refresh contact list to show latest snippet
      fetchContacts(true);
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to send message.');
    } finally {
      setSending(false);
    }
  };

  const handleQuickTemplate = (text: string) => {
    setInputText(text);
  };

  // Filter contacts
  const filteredContacts = contacts.filter((c) => {
    const matchesSearch =
      c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.department.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRole = roleFilter === 'all' || c.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  const getRoleBadge = (role: string) => {
    switch (role) {
      case 'admin':
        return 'bg-purple-100 text-purple-700 border-purple-200';
      case 'manager':
        return 'bg-amber-100 text-amber-700 border-amber-200';
      default:
        return 'bg-emerald-100 text-emerald-700 border-emerald-200';
    }
  };

  const quickTemplates = [
    'Hello! Could you please update me on this task? ⏱️',
    'Hi, I submitted a leave application for approval. 📋',
    'Approved, please proceed accordingly. ✅',
    'Please review the attendance log for today. 🔍',
  ];

  return (
    <div className="h-[calc(100vh-140px)] min-h-[600px] flex bg-white rounded-3xl border border-slate-200/80 shadow-md overflow-hidden">
      {/* Left Sidebar: Contacts List */}
      <div className="w-80 md:w-96 border-r border-slate-200 flex flex-col bg-slate-50/50 shrink-0">
        {/* Sidebar Header */}
        <div className="p-4 border-b border-slate-200 bg-white">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <MessageSquare size={18} className="text-indigo-600" />
              Direct Channels
            </h2>
            <button
              onClick={() => fetchContacts()}
              title="Refresh conversations"
              className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition"
            >
              <RefreshCw size={14} />
            </button>
          </div>

          {/* Search Box */}
          <div className="relative mb-2.5">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
            <input
              type="text"
              placeholder="Search managers, staff, admins..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-100 border border-slate-200 text-xs focus:ring-2 focus:ring-indigo-500 focus:bg-white outline-none transition"
            />
          </div>

          {/* Role Filter Tabs */}
          <div className="flex items-center gap-1 overflow-x-auto text-[11px] font-semibold text-slate-500">
            {(['all', 'manager', 'admin', 'employee'] as const).map((r) => (
              <button
                key={r}
                onClick={() => setRoleFilter(r)}
                className={`px-2.5 py-1 rounded-lg capitalize transition shrink-0 ${
                  roleFilter === r
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'hover:bg-slate-100 text-slate-600'
                }`}
              >
                {r === 'all' ? 'All Staff' : `${r}s`}
              </button>
            ))}
          </div>
        </div>

        {/* Contacts Scroll Area */}
        <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
          {loadingContacts ? (
            <div className="p-8 text-center text-xs text-slate-400">Loading contacts...</div>
          ) : filteredContacts.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400">No contacts found.</div>
          ) : (
            filteredContacts.map((contact) => {
              const isSelected = selectedContact?.id === contact.id;
              return (
                <button
                  key={contact.id}
                  onClick={() => setSelectedContact(contact)}
                  className={`w-full p-3.5 text-left flex items-start gap-3 transition-colors ${
                    isSelected
                      ? 'bg-indigo-50/70 border-r-4 border-indigo-600'
                      : 'hover:bg-slate-100/70'
                  }`}
                >
                  {/* Avatar */}
                  <div className="relative shrink-0">
                    <div
                      className={`w-10 h-10 rounded-2xl flex items-center justify-center font-bold text-sm text-white shadow-xs ${
                        contact.role === 'admin'
                          ? 'bg-gradient-to-tr from-purple-600 to-indigo-600'
                          : contact.role === 'manager'
                          ? 'bg-gradient-to-tr from-amber-600 to-amber-500'
                          : 'bg-gradient-to-tr from-emerald-600 to-teal-500'
                      }`}
                    >
                      {contact.name.charAt(0).toUpperCase()}
                    </div>
                    {/* Role dot */}
                    <span
                      className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-white ${
                        contact.role === 'admin'
                          ? 'bg-purple-500'
                          : contact.role === 'manager'
                          ? 'bg-amber-500'
                          : 'bg-emerald-500'
                      }`}
                    />
                  </div>

                  {/* Details */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1 mb-0.5">
                      <span className="font-semibold text-xs text-slate-900 truncate">
                        {contact.name}
                      </span>
                      {contact.last_message_time && (
                        <span className="text-[10px] text-slate-400 shrink-0">
                          {new Date(contact.last_message_time).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 mb-1">
                      <span
                        className={`inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded text-[9px] font-bold uppercase tracking-wider border ${getRoleBadge(
                          contact.role
                        )}`}
                      >
                        {contact.role}
                      </span>
                      <span className="text-[10px] text-slate-400 truncate">
                        {contact.department}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[11px] text-slate-500 truncate italic">
                        {contact.last_message || 'No messages yet'}
                      </p>
                      {contact.unread_count > 0 && (
                        <span className="shrink-0 px-1.5 py-0.5 rounded-full bg-rose-600 text-white font-bold text-[10px] shadow-xs">
                          {contact.unread_count}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Right Area: Active Chat Conversation */}
      <div className="flex-1 flex flex-col bg-slate-50/30">
        {selectedContact ? (
          <>
            {/* Header */}
            <div className="h-16 px-6 bg-white border-b border-slate-200 flex items-center justify-between shadow-xs">
              <div className="flex items-center gap-3">
                <div
                  className={`w-10 h-10 rounded-2xl flex items-center justify-center font-bold text-sm text-white shadow-xs ${
                    selectedContact.role === 'admin'
                      ? 'bg-gradient-to-tr from-purple-600 to-indigo-600'
                      : selectedContact.role === 'manager'
                      ? 'bg-gradient-to-tr from-amber-600 to-amber-500'
                      : 'bg-gradient-to-tr from-emerald-600 to-teal-500'
                  }`}
                >
                  {selectedContact.name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-slate-900 text-sm">{selectedContact.name}</h3>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${getRoleBadge(
                        selectedContact.role
                      )}`}
                    >
                      {selectedContact.role === 'admin' && <ShieldCheck size={11} />}
                      {selectedContact.role !== 'admin' && <UserCheck size={11} />}
                      {selectedContact.role}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <span className="flex items-center gap-1">
                      <Building size={11} />
                      {selectedContact.department}
                    </span>
                    <span>•</span>
                    <span>{selectedContact.email}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Active Channel
                </span>
              </div>
            </div>

            {/* Messages Body */}
            <div className="flex-1 p-6 overflow-y-auto space-y-4">
              {loadingMessages ? (
                <div className="py-20 text-center text-xs text-slate-400">Loading thread...</div>
              ) : messages.length === 0 ? (
                <div className="py-24 flex flex-col items-center justify-center text-center">
                  <div className="w-14 h-14 rounded-3xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-3">
                    <MessageSquare size={26} />
                  </div>
                  <p className="font-semibold text-slate-700 text-sm">
                    No messages with {selectedContact.name} yet
                  </p>
                  <p className="text-xs text-slate-400 mt-1 max-w-xs">
                    Start the direct conversation. Ask questions, request updates, or coordinate operations.
                  </p>
                </div>
              ) : (
                messages.map((msg) => {
                  const isMe = msg.sender_id === user?.id;
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                    >
                      <div className="flex items-center gap-1 text-[11px] text-slate-400 mb-1 px-1">
                        {!isMe && (
                          <span className="font-semibold text-slate-700">{msg.sender_name}</span>
                        )}
                        <span>
                          {new Date(msg.created_at).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>

                      <div
                        className={`max-w-md px-4 py-3 rounded-2xl text-sm leading-relaxed shadow-xs ${
                          isMe
                            ? user?.role === 'manager'
                              ? 'bg-amber-600 text-white rounded-br-xs'
                              : 'bg-indigo-600 text-white rounded-br-xs'
                            : 'bg-white text-slate-800 border border-slate-200/80 rounded-bl-xs'
                        }`}
                      >
                        <p className="whitespace-pre-wrap break-words">{msg.message}</p>
                      </div>

                      {isMe && (
                        <div className="flex items-center gap-1 text-[10px] text-slate-400 mt-0.5 px-1">
                          {msg.is_read ? (
                            <span className="flex items-center text-indigo-600 gap-0.5 font-medium">
                              <CheckCheck size={12} /> Read
                            </span>
                          ) : (
                            <span className="flex items-center gap-0.5">
                              <Check size={12} /> Sent
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Quick Templates Bar */}
            <div className="px-6 py-2 bg-slate-100/60 border-t border-slate-200/60 flex items-center gap-2 overflow-x-auto text-xs">
              <span className="text-[11px] font-semibold text-slate-400 shrink-0 flex items-center gap-1">
                <Sparkles size={12} className="text-amber-500" /> Quick replies:
              </span>
              {quickTemplates.map((template, idx) => (
                <button
                  key={idx}
                  onClick={() => handleQuickTemplate(template)}
                  className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:border-slate-300 text-xs shrink-0 transition"
                >
                  {template}
                </button>
              ))}
            </div>

            {/* Input Bar */}
            <form
              onSubmit={handleSendMessage}
              className="p-4 bg-white border-t border-slate-200 flex items-center gap-3"
            >
              <input
                type="text"
                placeholder={`Message ${selectedContact.name}... (Press Enter to send)`}
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                className="flex-1 px-4 py-3 rounded-2xl bg-slate-100/80 border border-slate-200 text-sm focus:ring-2 focus:ring-indigo-500 focus:bg-white outline-none transition"
              />
              <button
                type="submit"
                disabled={!inputText.trim() || sending}
                className={`px-5 py-3 rounded-2xl text-white font-semibold text-sm flex items-center gap-2 transition shadow-md disabled:opacity-50 disabled:shadow-none ${
                  user?.role === 'manager'
                    ? 'bg-amber-600 hover:bg-amber-500 shadow-amber-600/20'
                    : 'bg-indigo-600 hover:bg-indigo-500 shadow-indigo-600/20'
                }`}
              >
                <Send size={16} />
                <span>Send</span>
              </button>
            </form>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <div className="w-16 h-16 rounded-3xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-4">
              <MessageSquare size={32} />
            </div>
            <h3 className="font-bold text-slate-900 text-lg">Direct Chat Hub</h3>
            <p className="text-slate-500 text-sm mt-1 max-w-sm">
              Select a manager, admin, or employee from the left directory to start a real-time conversation.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default ChatPage;
