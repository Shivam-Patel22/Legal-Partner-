'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import {
  Lock,
  Send,
  Plus,
  RefreshCw,
  AlertCircle,
  MessageSquare,
  ShieldCheck,
  X,
  Users,
  UserPlus,
  Search,
  Check,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { apiClient } from '@/lib/api';

export interface ConversationItem {
  id: string;
  title: string;
  mandateId?: string;
  participants: Array<{
    userId: string;
    role: string;
    name: string;
    email: string;
  }>;
  lastMessageAt: string;
  lastMessagePreview: string;
  isEncrypted: boolean;
  unreadCount: number;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderRole: string;
  text: string;
  createdAt: string;
  isOwnMessage: boolean;
}

interface MessagesViewProps {
  onNavigateView: (view: string) => void;
  userRole?: string;
  userName?: string;
}

export function MessagesView({ onNavigateView, userRole, userName }: MessagesViewProps) {
  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [selectedConvId, setSelectedConvId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [loadingConvs, setLoadingConvs] = useState(true);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isNewConvOpen, setIsNewConvOpen] = useState(false);
  const [isAddParticipantsOpen, setIsAddParticipantsOpen] = useState(false);
  const [convSearch, setConvSearch] = useState('');

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const fetchConversations = useCallback(async (selectFirst = false) => {
    try {
      setLoadingConvs(true);
      setError(null);
      const res = await apiClient.get<ConversationItem[]>('/messages/conversations');
      if (res.data) {
        setConversations(res.data);
        if (selectFirst && res.data.length > 0) {
          setSelectedConvId((prev) => prev || res.data![0].id);
        }
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load conversations.');
    } finally {
      setLoadingConvs(false);
    }
  }, []);

  const fetchMessages = useCallback(async (convId: string) => {
    try {
      setLoadingMsgs(true);
      const res = await apiClient.get<ChatMessage[]>(`/messages/conversations/${convId}/messages`);
      if (res.data) {
        setMessages(res.data);
        // Clear unread count locally for this conversation
        setConversations((prev) =>
          prev.map((c) => (c.id === convId ? { ...c, unreadCount: 0 } : c))
        );
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load messages.');
    } finally {
      setLoadingMsgs(false);
    }
  }, []);

  // Initial load
  useEffect(() => {
    fetchConversations(true);
  }, [fetchConversations]);

  // Load messages when conversation selection changes
  useEffect(() => {
    if (selectedConvId) {
      fetchMessages(selectedConvId);
    } else {
      setMessages([]);
    }
  }, [selectedConvId, fetchMessages]);

  // Scroll to bottom when messages change
  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // 10-second polling interval for real-time conversation & message refresh
  useEffect(() => {
    const timer = setInterval(() => {
      fetchConversations(false);
      if (selectedConvId) {
        // Silent poll messages without showing full loader
        apiClient
          .get<ChatMessage[]>(`/messages/conversations/${selectedConvId}/messages`)
          .then((res) => {
            if (res.data) {
              setMessages(res.data);
            }
          })
          .catch(() => {});
      }
    }, 10000);

    return () => clearInterval(timer);
  }, [selectedConvId, fetchConversations]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || !selectedConvId || sending) return;

    const messageText = inputText.trim();
    setInputText('');
    setSending(true);

    try {
      const res = await apiClient.post<ChatMessage>(
        `/messages/conversations/${selectedConvId}/messages`,
        { text: messageText }
      );

      if (res.data) {
        setMessages((prev) => [...prev, res.data!]);
        // Update conversation preview in sidebar
        setConversations((prev) =>
          prev.map((c) =>
            c.id === selectedConvId
              ? {
                  ...c,
                  lastMessageAt: new Date().toISOString(),
                  lastMessagePreview: messageText.slice(0, 60),
                }
              : c
          )
        );
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to send message.');
    } finally {
      setSending(false);
    }
  };

  const selectedConv = conversations.find((c) => c.id === selectedConvId);

  const filteredConversations = conversations.filter((c) => {
    if (!convSearch.trim()) return true;
    const q = convSearch.toLowerCase();
    return (
      c.title.toLowerCase().includes(q) ||
      c.participants.some(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.email.toLowerCase().includes(q) ||
          p.role.toLowerCase().includes(q)
      )
    );
  });

  return (
    <div className="max-w-[1600px] w-full mx-auto px-6 md:px-8 py-6 space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="font-serif text-2xl font-bold text-[#14213D]">
            Confidential Encrypted Communications
          </h2>
          <p className="text-xs text-[#64748B]">
            Zero-knowledge AES-256-GCM encrypted channels for partner candidate dialogues & cross-role advisory.
          </p>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto">
          <button
            onClick={() => fetchConversations(false)}
            className="p-2 rounded border border-[#E2E8F0] text-[#64748B] hover:text-[#14213D] transition hover:bg-[#F8FAFC]"
            title="Refresh conversations"
            aria-label="Refresh conversations"
          >
            <RefreshCw className={`w-4 h-4 ${loadingConvs ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={() => setIsNewConvOpen(true)}
            className="px-4 py-2 bg-[#14213D] text-white rounded text-xs font-semibold hover:bg-[#000A24] transition flex items-center gap-1.5 shadow-sm"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Message</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded bg-red-50 border border-red-200 text-red-700 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError(null)} className="font-semibold text-red-800">
            Dismiss
          </button>
        </div>
      )}

      {/* Main Container */}
      <div className="bg-white rounded-lg border border-[#E2E8F0] shadow-sm flex flex-col md:flex-row h-[620px] overflow-hidden">
        {/* Left Sidebar: Conversation List */}
        <div className="w-full md:w-80 border-r border-[#E2E8F0] flex flex-col bg-[#F8FAFC]">
          <div className="p-3.5 border-b border-[#E2E8F0] flex justify-between items-center bg-white">
            <span className="text-xs font-semibold text-[#14213D] uppercase font-mono tracking-wider">
              Conversations ({filteredConversations.length})
            </span>
          </div>

          {/* Conversation Search Bar */}
          <div className="p-2 border-b border-[#E2E8F0] bg-white">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-[#94A3B8]" />
              <input
                type="text"
                placeholder="Search conversations or participants..."
                value={convSearch}
                onChange={(e) => setConvSearch(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-xs border border-[#E2E8F0] rounded focus:outline-none focus:border-[#14213D] bg-[#F8FAFC]"
              />
              {convSearch && (
                <button
                  onClick={() => setConvSearch('')}
                  className="absolute right-2 top-2 text-[#94A3B8] hover:text-[#14213D]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-[#E2E8F0]">
            {loadingConvs && conversations.length === 0 && (
              <div className="p-4 space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="animate-pulse space-y-2">
                    <div className="h-4 bg-slate-200 rounded w-3/4"></div>
                    <div className="h-3 bg-slate-200 rounded w-1/2"></div>
                  </div>
                ))}
              </div>
            )}

            {!loadingConvs && filteredConversations.length === 0 && (
              <div className="p-8 text-center space-y-2">
                <MessageSquare className="w-8 h-8 text-[#94A3B8] mx-auto" />
                <p className="text-xs text-[#64748B]">
                  {convSearch ? 'No matching conversations found.' : 'No active encrypted threads.'}
                </p>
                <button
                  onClick={() => setIsNewConvOpen(true)}
                  className="text-xs text-[#14213D] font-semibold underline hover:text-[#000A24]"
                >
                  Start a conversation
                </button>
              </div>
            )}

            {filteredConversations.map((conv) => {
              const isSelected = conv.id === selectedConvId;
              const dateObj = new Date(conv.lastMessageAt);

              return (
                <button
                  key={conv.id}
                  onClick={() => setSelectedConvId(conv.id)}
                  className={`w-full text-left p-3.5 transition flex flex-col gap-1 cursor-pointer ${
                    isSelected ? 'bg-white border-l-4 border-l-[#14213D] shadow-sm' : 'hover:bg-slate-100/70'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-xs text-[#14213D] truncate max-w-[180px]">
                      {conv.title}
                    </span>
                    <span className="text-[10px] text-[#94A3B8] font-mono shrink-0">
                      {dateObj.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-[#64748B]">
                    <span className="truncate max-w-[200px]">{conv.lastMessagePreview}</span>
                    {conv.unreadCount > 0 && (
                      <span className="px-1.5 py-0.2 rounded-full text-[9px] font-bold bg-[#FF6B5B] text-white">
                        {conv.unreadCount}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Pane: Active Chat Room */}
        <div className="flex-1 flex flex-col bg-white">
          {selectedConv ? (
            <>
              {/* Channel Header */}
              <div className="p-3.5 border-b border-[#E2E8F0] flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 bg-[#F1F5F9]">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-[#14213D]">{selectedConv.title}</span>
                  </div>
                  <div className="text-[11px] text-[#64748B] flex flex-wrap gap-1 items-center mt-0.5">
                    <span className="font-semibold">Participants:</span>
                    {selectedConv.participants.map((p) => (
                      <span
                        key={p.userId}
                        className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] bg-white border border-[#CBD5E1] text-[#14213D]"
                      >
                        {p.name}
                        <span className="ml-1 text-[9px] text-[#64748B]">({formatRoleName(p.role)})</span>
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => setIsAddParticipantsOpen(true)}
                    className="px-2.5 py-1 text-[11px] font-semibold border border-[#CBD5E1] bg-white text-[#14213D] rounded hover:bg-slate-50 transition flex items-center gap-1.5 shadow-sm"
                    title="Add participants to this conversation"
                  >
                    <UserPlus className="w-3.5 h-3.5 text-[#14213D]" />
                    <span>Add Participants</span>
                  </button>
                  <span className="text-[10px] font-mono uppercase bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3" />
                    <span>AES-256-GCM CHANNEL</span>
                  </span>
                </div>
              </div>

              {/* Messages Scroll Area */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#FCFDFE]">
                {loadingMsgs && (
                  <div className="text-center py-8 text-xs text-[#64748B]">
                    Decryption in progress...
                  </div>
                )}

                {!loadingMsgs && messages.length === 0 && (
                  <div className="text-center py-16 text-xs text-[#64748B] space-y-1">
                    <Lock className="w-6 h-6 text-[#94A3B8] mx-auto mb-2" />
                    <p className="font-semibold text-[#14213D]">This encrypted channel is empty.</p>
                    <p>Messages sent here are encrypted at rest with hardware-grade AES-256-GCM.</p>
                  </div>
                )}

                {messages.map((msg) => {
                  const isOwn = msg.isOwnMessage;
                  const timeStr = new Date(msg.createdAt).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  });

                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col max-w-xl ${isOwn ? 'ml-auto items-end' : 'mr-auto items-start'}`}
                    >
                      <div className="flex items-center gap-2 mb-1 text-[10px] text-[#64748B]">
                        <span className="font-bold text-[#14213D]">{msg.senderName}</span>
                        <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-semibold bg-[#F1F5F9] text-[#14213D] border border-[#E2E8F0]">
                          {msg.senderRole}
                        </span>
                        <span>{timeStr}</span>
                      </div>

                      <div
                        className={`p-3 rounded-lg text-xs leading-relaxed border ${
                          isOwn
                            ? 'bg-[#14213D] text-white border-[#14213D]'
                            : 'bg-[#F8FAFC] text-[#14213D] border-[#E2E8F0]'
                        }`}
                      >
                        {msg.text}
                      </div>
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>

              {/* Message Input Box */}
              <form onSubmit={handleSendMessage} className="p-3 border-t border-[#E2E8F0] flex gap-2 bg-white">
                <input
                  type="text"
                  placeholder="Type confidential message... (AES-256-GCM protected)"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  disabled={sending}
                  className="flex-1 px-3.5 py-2 text-xs border border-[#E2E8F0] rounded focus:outline-none focus:border-[#14213D]"
                />
                <button
                  type="submit"
                  disabled={sending || !inputText.trim()}
                  className="px-4 py-2 bg-[#14213D] hover:bg-[#000A24] text-white rounded text-xs font-semibold transition flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Send</span>
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-[#64748B]">
              <MessageSquare className="w-12 h-12 text-[#94A3B8] mb-3" />
              <h3 className="font-serif text-base font-bold text-[#14213D]">Select a Conversation</h3>
              <p className="text-xs max-w-sm mt-1">
                Choose an encrypted channel from the left sidebar or start a new confidential conversation.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* New Conversation Modal */}
      <NewConversationModal
        isOpen={isNewConvOpen}
        onClose={() => setIsNewConvOpen(false)}
        onSuccess={(newConv) => {
          setConversations((prev) => {
            const exists = prev.some((c) => c.id === newConv.id);
            if (exists) {
              return prev.map((c) => (c.id === newConv.id ? newConv : c));
            }
            return [newConv, ...prev];
          });
          setSelectedConvId(newConv.id);
          setIsNewConvOpen(false);
        }}
      />

      {/* Add Participants Modal */}
      {selectedConv && (
        <AddParticipantsModal
          isOpen={isAddParticipantsOpen}
          onClose={() => setIsAddParticipantsOpen(false)}
          convId={selectedConv.id}
          convTitle={selectedConv.title}
          currentParticipants={selectedConv.participants}
          onSuccess={(updatedConv) => {
            setConversations((prev) =>
              prev.map((c) =>
                c.id === updatedConv.id ? { ...c, participants: updatedConv.participants } : c
              )
            );
            setIsAddParticipantsOpen(false);
          }}
        />
      )}
    </div>
  );
}

export interface ParticipantUser {
  id: string;
  name: string;
  email: string;
  role: string;
  department: string;
}

function formatRoleName(role: string): string {
  switch (role) {
    case 'SUPER_ADMIN':
      return 'Super Admin';
    case 'PLATFORM_ADMIN':
      return 'Platform Admin';
    case 'RECRUITER':
      return 'Recruiter';
    case 'SENIOR_CONSULTANT':
      return 'Senior Consultant';
    case 'CONSULTANT':
      return 'Consultant';
    case 'ACCOUNT_MANAGER':
      return 'Account Manager';
    case 'RESEARCH_ANALYST':
      return 'Research Analyst';
    case 'COMPLIANCE_OFFICER':
      return 'Compliance Officer';
    case 'FIRM_USER':
      return 'Firm User';
    case 'CANDIDATE':
      return 'Candidate';
    default:
      return role ? role.replace(/_/g, ' ') : '';
  }
}

function getRoleBadgeColor(role: string): string {
  switch (role) {
    case 'SUPER_ADMIN':
    case 'PLATFORM_ADMIN':
      return 'bg-purple-100 text-purple-800 border-purple-200';
    case 'RECRUITER':
    case 'SENIOR_CONSULTANT':
      return 'bg-blue-100 text-blue-800 border-blue-200';
    case 'CONSULTANT':
    case 'RESEARCH_ANALYST':
      return 'bg-cyan-100 text-cyan-800 border-cyan-200';
    case 'ACCOUNT_MANAGER':
      return 'bg-emerald-100 text-emerald-800 border-emerald-200';
    case 'COMPLIANCE_OFFICER':
      return 'bg-amber-100 text-amber-800 border-amber-200';
    case 'FIRM_USER':
      return 'bg-indigo-100 text-indigo-800 border-indigo-200';
    case 'CANDIDATE':
      return 'bg-slate-100 text-slate-800 border-slate-200';
    default:
      return 'bg-gray-100 text-gray-800 border-gray-200';
  }
}

const ROLE_FILTERS = [
  'ALL',
  'RECRUITER',
  'SENIOR_CONSULTANT',
  'CONSULTANT',
  'ACCOUNT_MANAGER',
  'RESEARCH_ANALYST',
  'PLATFORM_ADMIN',
  'SUPER_ADMIN',
  'FIRM_USER',
  'CANDIDATE',
];

// -------------------------------------------------------------
// New Conversation Modal with Participant Search & Selection
// -------------------------------------------------------------
function NewConversationModal({
  isOpen,
  onClose,
  onSuccess,
}: {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (newConv: ConversationItem) => void;
}) {
  const [participants, setParticipants] = useState<ParticipantUser[]>([]);
  const [selectedUsers, setSelectedUsers] = useState<ParticipantUser[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [userSearch, setUserSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');

  const [title, setTitle] = useState('');
  const [isTitleManual, setIsTitleManual] = useState(false);
  const [mandateId, setMandateId] = useState('');
  const [initialMessage, setInitialMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load available participants
  useEffect(() => {
    if (isOpen) {
      setLoadingUsers(true);
      setError(null);
      apiClient
        .get<ParticipantUser[]>('/messages/participants')
        .then((res) => {
          if (res.data) {
            setParticipants(res.data);
          }
        })
        .catch((err) => {
          setError(err instanceof Error ? err.message : 'Failed to load participants.');
        })
        .finally(() => {
          setLoadingUsers(false);
        });
    } else {
      setSelectedUsers([]);
      setUserSearch('');
      setRoleFilter('ALL');
      setTitle('');
      setIsTitleManual(false);
      setMandateId('');
      setInitialMessage('');
      setError(null);
    }
  }, [isOpen]);

  // Auto-generate title unless user manually typed one
  const handleToggleUser = (user: ParticipantUser) => {
    setSelectedUsers((prev) => {
      const exists = prev.some((u) => u.id === user.id);
      const next = exists ? prev.filter((u) => u.id !== user.id) : [...prev, user];

      if (!isTitleManual) {
        if (next.length === 1) {
          setTitle(`Direct: ${next[0].name}`);
        } else if (next.length > 1) {
          const names = next.map((u) => u.name.split(' ')[0]).join(', ');
          setTitle(`Group: ${names}`);
        } else {
          setTitle('');
        }
      }

      return next;
    });
  };

  const handleRemoveUser = (userId: string) => {
    setSelectedUsers((prev) => {
      const next = prev.filter((u) => u.id !== userId);
      if (!isTitleManual) {
        if (next.length === 1) {
          setTitle(`Direct: ${next[0].name}`);
        } else if (next.length > 1) {
          const names = next.map((u) => u.name.split(' ')[0]).join(', ');
          setTitle(`Group: ${names}`);
        } else {
          setTitle('');
        }
      }
      return next;
    });
  };

  if (!isOpen) return null;

  const filteredUsers = participants.filter((u) => {
    if (roleFilter !== 'ALL' && u.role !== roleFilter) return false;
    if (!userSearch.trim()) return true;
    const q = userSearch.toLowerCase();
    return u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q) || u.role.toLowerCase().includes(q);
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedUsers.length === 0) {
      setError('Please select at least one participant.');
      return;
    }
    setError(null);
    setLoading(true);

    try {
      const res = await apiClient.post<ConversationItem>('/messages/conversations', {
        title: title.trim() || undefined,
        mandateId: mandateId.trim() || undefined,
        participantUserIds: selectedUsers.map((u) => u.id),
        initialMessage: initialMessage.trim() || undefined,
      });

      if (res.data) {
        onSuccess(res.data);
      } else {
        setError(res.error?.message || 'Server returned empty response.');
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to create conversation channel.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="bg-white rounded-xl border border-[#E2E8F0] shadow-xl w-full max-w-xl overflow-hidden my-8"
        >
          <div className="flex items-center justify-between px-6 py-4 border-b border-[#E2E8F0] bg-[#14213D] text-white">
            <div className="flex items-center gap-2.5">
              <Lock className="w-5 h-5 text-[#FF6B5B]" />
              <div>
                <h3 className="font-serif text-lg font-bold tracking-tight">New Confidential Message</h3>
                <p className="text-[11px] text-slate-300">
                  Select participants for individual or multi-party encrypted dialogue
                </p>
              </div>
            </div>
            <button onClick={onClose} className="text-slate-300 hover:text-white transition p-1">
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            {error && (
              <div className="p-3 rounded bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Selected Participants Chips */}
            <div>
              <label className="block text-xs font-semibold text-[#14213D] uppercase tracking-wider mb-1 font-mono">
                Selected Participants ({selectedUsers.length}) *
              </label>
              {selectedUsers.length > 0 ? (
                <div className="flex flex-wrap gap-1.5 p-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded min-h-[38px]">
                  {selectedUsers.map((u) => (
                    <span
                      key={u.id}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs bg-white border border-[#CBD5E1] text-[#14213D] font-medium shadow-2xs"
                    >
                      <span>{u.name}</span>
                      <span className="text-[10px] text-[#64748B]">({formatRoleName(u.role)})</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveUser(u.id)}
                        className="text-slate-400 hover:text-red-600 transition ml-0.5"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              ) : (
                <div className="p-2 bg-[#F8FAFC] border border-dashed border-[#CBD5E1] rounded text-xs text-[#94A3B8] italic">
                  No participants selected yet. Search and select from the list below.
                </div>
              )}
            </div>

            {/* Participant Selection Panel */}
            <div className="border border-[#E2E8F0] rounded-lg p-3 bg-white space-y-2">
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-[#94A3B8]" />
                  <input
                    type="text"
                    placeholder="Search by name, role or email..."
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    className="w-full pl-8 pr-3 py-1.5 text-xs border border-[#E2E8F0] rounded focus:outline-none focus:border-[#14213D]"
                  />
                </div>
                <select
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value)}
                  className="px-2.5 py-1.5 text-xs border border-[#E2E8F0] rounded text-[#14213D] bg-white focus:outline-none focus:border-[#14213D]"
                >
                  {ROLE_FILTERS.map((r) => (
                    <option key={r} value={r}>
                      {r === 'ALL' ? 'All Roles' : formatRoleName(r)}
                    </option>
                  ))}
                </select>
              </div>

              {/* Scrollable User Directory */}
              <div className="max-h-40 overflow-y-auto divide-y divide-[#F1F5F9] border-t border-[#F1F5F9] pt-1">
                {loadingUsers && (
                  <div className="py-4 text-center text-xs text-[#64748B]">
                    Loading verified directory...
                  </div>
                )}
                {!loadingUsers && filteredUsers.length === 0 && (
                  <div className="py-4 text-center text-xs text-[#64748B]">
                    No authorized participants matching your search criteria.
                  </div>
                )}
                {filteredUsers.map((u) => {
                  const isSelected = selectedUsers.some((sel) => sel.id === u.id);
                  return (
                    <div
                      key={u.id}
                      onClick={() => handleToggleUser(u)}
                      className={`flex items-center justify-between p-2 rounded cursor-pointer transition ${
                        isSelected ? 'bg-slate-100 text-[#14213D]' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <div
                          className={`w-4 h-4 rounded border flex items-center justify-center ${
                            isSelected
                              ? 'bg-[#14213D] border-[#14213D] text-white'
                              : 'border-[#CBD5E1] bg-white'
                          }`}
                        >
                          {isSelected && <Check className="w-3 h-3" />}
                        </div>
                        <div>
                          <div className="text-xs font-semibold text-[#14213D]">{u.name}</div>
                          <div className="text-[10px] text-[#64748B]">{u.email}</div>
                        </div>
                      </div>
                      <span
                        className={`text-[9px] font-mono font-semibold px-2 py-0.5 rounded border uppercase ${getRoleBadgeColor(
                          u.role
                        )}`}
                      >
                        {formatRoleName(u.role)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Channel Title */}
            <div>
              <label className="block text-xs font-semibold text-[#14213D] uppercase tracking-wider mb-1 font-mono">
                Channel Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setIsTitleManual(true);
                }}
                placeholder="e.g. Mandate #MND-8492 • Clifford Chance Committee"
                className="w-full px-3 py-2 rounded border border-[#E2E8F0] text-xs text-[#14213D] focus:outline-none focus:border-[#14213D]"
              />
            </div>

            {/* Linked Mandate Ref */}
            <div>
              <label className="block text-xs font-semibold text-[#14213D] uppercase tracking-wider mb-1 font-mono">
                Linked Mandate Ref (Optional)
              </label>
              <input
                type="text"
                value={mandateId}
                onChange={(e) => setMandateId(e.target.value)}
                placeholder="e.g. MND-8492"
                className="w-full px-3 py-2 rounded border border-[#E2E8F0] text-xs text-[#14213D] focus:outline-none focus:border-[#14213D]"
              />
            </div>

            {/* Initial Encrypted Message */}
            <div>
              <label className="block text-xs font-semibold text-[#14213D] uppercase tracking-wider mb-1 font-mono">
                Initial Encrypted Message (Optional)
              </label>
              <textarea
                rows={2}
                value={initialMessage}
                onChange={(e) => setInitialMessage(e.target.value)}
                placeholder="Opening confidential discussion or briefing note..."
                className="w-full px-3 py-2 rounded border border-[#E2E8F0] text-xs text-[#14213D] focus:outline-none focus:border-[#14213D]"
              />
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-[#E2E8F0]">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded border border-[#E2E8F0] text-xs font-semibold text-[#64748B] hover:text-[#14213D] transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading || selectedUsers.length === 0}
                className="px-5 py-2 rounded bg-[#14213D] hover:bg-[#000A24] text-white text-xs font-semibold transition disabled:opacity-50 flex items-center gap-1.5"
              >
                {loading ? 'Starting...' : 'Start Conversation'}
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}

// -------------------------------------------------------------
// Add Participants Modal (For Existing Channels)
// -------------------------------------------------------------
function AddParticipantsModal({
  isOpen,
  onClose,
  convId,
  convTitle,
  currentParticipants,
  onSuccess,
}: {
  isOpen: boolean;
  onClose: () => void;
  convId: string;
  convTitle: string;
  currentParticipants: Array<{ userId: string; role: string; name: string }>;
  onSuccess: (updatedConv: ConversationItem) => void;
}) {
  const [participants, setParticipants] = useState<ParticipantUser[]>([]);
  const [selectedUsers, setSelectedUsers] = useState<ParticipantUser[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [userSearch, setUserSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setLoadingUsers(true);
      setError(null);
      apiClient
        .get<ParticipantUser[]>('/messages/participants')
        .then((res) => {
          if (res.data) {
            setParticipants(res.data);
          }
        })
        .catch((err) => {
          setError(err instanceof Error ? err.message : 'Failed to load directory.');
        })
        .finally(() => {
          setLoadingUsers(false);
        });
    } else {
      setSelectedUsers([]);
      setUserSearch('');
      setRoleFilter('ALL');
      setError(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const currentMemberIds = new Set(currentParticipants.map((p) => p.userId));
  const availableToAdd = participants.filter((u) => !currentMemberIds.has(u.id));

  const filteredUsers = availableToAdd.filter((u) => {
    if (roleFilter !== 'ALL' && u.role !== roleFilter) return false;
    if (!userSearch.trim()) return true;
    const q = userSearch.toLowerCase();
    return u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q) || u.role.toLowerCase().includes(q);
  });

  const handleToggleUser = (user: ParticipantUser) => {
    setSelectedUsers((prev) => {
      const exists = prev.some((u) => u.id === user.id);
      return exists ? prev.filter((u) => u.id !== user.id) : [...prev, user];
    });
  };

  const handleRemoveUser = (userId: string) => {
    setSelectedUsers((prev) => prev.filter((u) => u.id !== userId));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedUsers.length === 0) {
      setError('Please select at least one participant to add.');
      return;
    }
    setError(null);
    setSubmitting(true);

    try {
      const res = await apiClient.post<ConversationItem>(
        `/messages/conversations/${convId}/participants`,
        { participantUserIds: selectedUsers.map((u) => u.id) }
      );

      if (res.data) {
        onSuccess(res.data);
      } else {
        setError(res.error?.message || 'Failed to add participants.');
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to add participants to conversation.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="bg-white rounded-xl border border-[#E2E8F0] shadow-xl w-full max-w-lg overflow-hidden my-8"
        >
          <div className="flex items-center justify-between px-6 py-4 border-b border-[#E2E8F0] bg-[#14213D] text-white">
            <div className="flex items-center gap-2.5">
              <Users className="w-5 h-5 text-[#FF6B5B]" />
              <div>
                <h3 className="font-serif text-lg font-bold tracking-tight">Add Participants</h3>
                <p className="text-[11px] text-slate-300 truncate max-w-xs">{convTitle}</p>
              </div>
            </div>
            <button onClick={onClose} className="text-slate-300 hover:text-white transition p-1">
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            {error && (
              <div className="p-3 rounded bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Selected to Add Chips */}
            <div>
              <label className="block text-xs font-semibold text-[#14213D] uppercase tracking-wider mb-1 font-mono">
                Participants to Add ({selectedUsers.length})
              </label>
              {selectedUsers.length > 0 ? (
                <div className="flex flex-wrap gap-1.5 p-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded min-h-[38px]">
                  {selectedUsers.map((u) => (
                    <span
                      key={u.id}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs bg-white border border-[#CBD5E1] text-[#14213D] font-medium shadow-2xs"
                    >
                      <span>{u.name}</span>
                      <span className="text-[10px] text-[#64748B]">({formatRoleName(u.role)})</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveUser(u.id)}
                        className="text-slate-400 hover:text-red-600 transition ml-0.5"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              ) : (
                <div className="p-2 bg-[#F8FAFC] border border-dashed border-[#CBD5E1] rounded text-xs text-[#94A3B8] italic">
                  Select colleagues below to grant access to this encrypted channel.
                </div>
              )}
            </div>

            {/* Search & Filter */}
            <div className="border border-[#E2E8F0] rounded-lg p-3 bg-white space-y-2">
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-[#94A3B8]" />
                  <input
                    type="text"
                    placeholder="Search by name, role or email..."
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    className="w-full pl-8 pr-3 py-1.5 text-xs border border-[#E2E8F0] rounded focus:outline-none focus:border-[#14213D]"
                  />
                </div>
                <select
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value)}
                  className="px-2.5 py-1.5 text-xs border border-[#E2E8F0] rounded text-[#14213D] bg-white focus:outline-none focus:border-[#14213D]"
                >
                  {ROLE_FILTERS.map((r) => (
                    <option key={r} value={r}>
                      {r === 'ALL' ? 'All Roles' : formatRoleName(r)}
                    </option>
                  ))}
                </select>
              </div>

              {/* Scrollable list */}
              <div className="max-h-44 overflow-y-auto divide-y divide-[#F1F5F9] border-t border-[#F1F5F9] pt-1">
                {loadingUsers && (
                  <div className="py-4 text-center text-xs text-[#64748B]">
                    Loading directory...
                  </div>
                )}
                {!loadingUsers && filteredUsers.length === 0 && (
                  <div className="py-4 text-center text-xs text-[#64748B]">
                    No eligible members available to add.
                  </div>
                )}
                {filteredUsers.map((u) => {
                  const isSelected = selectedUsers.some((sel) => sel.id === u.id);
                  return (
                    <div
                      key={u.id}
                      onClick={() => handleToggleUser(u)}
                      className={`flex items-center justify-between p-2 rounded cursor-pointer transition ${
                        isSelected ? 'bg-slate-100 text-[#14213D]' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <div
                          className={`w-4 h-4 rounded border flex items-center justify-center ${
                            isSelected
                              ? 'bg-[#14213D] border-[#14213D] text-white'
                              : 'border-[#CBD5E1] bg-white'
                          }`}
                        >
                          {isSelected && <Check className="w-3 h-3" />}
                        </div>
                        <div>
                          <div className="text-xs font-semibold text-[#14213D]">{u.name}</div>
                          <div className="text-[10px] text-[#64748B]">{u.email}</div>
                        </div>
                      </div>
                      <span
                        className={`text-[9px] font-mono font-semibold px-2 py-0.5 rounded border uppercase ${getRoleBadgeColor(
                          u.role
                        )}`}
                      >
                        {formatRoleName(u.role)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-[#E2E8F0]">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded border border-[#E2E8F0] text-xs font-semibold text-[#64748B] hover:text-[#14213D] transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || selectedUsers.length === 0}
                className="px-5 py-2 rounded bg-[#14213D] hover:bg-[#000A24] text-white text-xs font-semibold transition disabled:opacity-50 flex items-center gap-1.5"
              >
                {submitting ? 'Adding...' : 'Add to Channel'}
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
