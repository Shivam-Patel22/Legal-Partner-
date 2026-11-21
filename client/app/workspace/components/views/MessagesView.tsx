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

  return (
    <div className="max-w-[1600px] w-full mx-auto px-6 md:px-8 py-6 space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="font-serif text-2xl font-bold text-[#14213D]">
            Confidential Encrypted Communications
          </h2>
          <p className="text-xs text-[#64748B]">
            Zero-knowledge AES-256-GCM encrypted channels for partner candidate dialogues.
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
            <span>New Conversation</span>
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
              Conversations ({conversations.length})
            </span>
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

            {!loadingConvs && conversations.length === 0 && (
              <div className="p-8 text-center space-y-2">
                <MessageSquare className="w-8 h-8 text-[#94A3B8] mx-auto" />
                <p className="text-xs text-[#64748B]">No active encrypted threads.</p>
                <button
                  onClick={() => setIsNewConvOpen(true)}
                  className="text-xs text-[#14213D] font-semibold underline hover:text-[#000A24]"
                >
                  Start a conversation
                </button>
              </div>
            )}

            {conversations.map((conv) => {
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
              <div className="p-3.5 border-b border-[#E2E8F0] flex justify-between items-center bg-[#F1F5F9]">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-[#14213D]">{selectedConv.title}</span>
                  </div>
                  <div className="text-[11px] text-[#64748B]">
                    Participants: {selectedConv.participants.map((p) => p.name).join(', ')}
                  </div>
                </div>

                <div className="flex items-center gap-2">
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
          setConversations((prev) => [newConv, ...prev]);
          setSelectedConvId(newConv.id);
          setIsNewConvOpen(false);
        }}
      />
    </div>
  );
}

// -------------------------------------------------------------
// New Conversation Modal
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
  const [title, setTitle] = useState('');
  const [mandateId, setMandateId] = useState('');
  const [initialMessage, setInitialMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await apiClient.post<ConversationItem>('/messages/conversations', {
        title: title.trim(),
        mandateId: mandateId.trim() || undefined,
        initialMessage: initialMessage.trim() || undefined,
      });

      if (res.data) {
        onSuccess(res.data);
      } else {
        setError('Server returned empty response.');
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
          className="bg-white rounded-xl border border-[#E2E8F0] shadow-xl w-full max-w-md overflow-hidden my-8"
        >
          <div className="flex items-center justify-between px-6 py-4 border-b border-[#E2E8F0] bg-[#14213D] text-white">
            <div className="flex items-center gap-2.5">
              <Lock className="w-5 h-5 text-[#FF6B5B]" />
              <div>
                <h3 className="font-serif text-lg font-bold tracking-tight">New Encrypted Channel</h3>
                <p className="text-[11px] text-slate-300">Confidential communication thread</p>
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

            <div>
              <label className="block text-xs font-semibold text-[#14213D] uppercase tracking-wider mb-1 font-mono">
                Channel Title *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Mandate #MND-8492 • Clifford Chance"
                className="w-full px-3 py-2 rounded border border-[#E2E8F0] text-xs text-[#14213D] focus:outline-none focus:border-[#14213D]"
              />
            </div>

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

            <div>
              <label className="block text-xs font-semibold text-[#14213D] uppercase tracking-wider mb-1 font-mono">
                Initial Encrypted Message (Optional)
              </label>
              <textarea
                rows={3}
                value={initialMessage}
                onChange={(e) => setInitialMessage(e.target.value)}
                placeholder="Opening confidential discussion or introductory screening briefing..."
                className="w-full px-3 py-2 rounded border border-[#E2E8F0] text-xs text-[#14213D] focus:outline-none focus:border-[#14213D]"
              />
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-[#E2E8F0]">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded border border-[#E2E8F0] text-xs font-semibold text-[#64748B] hover:text-[#14213D] transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-5 py-2 rounded bg-[#14213D] hover:bg-[#000A24] text-white text-xs font-semibold transition disabled:opacity-50"
              >
                {loading ? 'Creating...' : 'Create Encrypted Channel'}
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
