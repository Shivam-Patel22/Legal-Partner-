import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  useWindowDimensions,
  RefreshControl,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  MessageSquare,
  Lock,
  Send,
  Plus,
  ArrowLeft,
  ShieldCheck,
} from 'lucide-react-native';
import { Screen } from '../../src/components/common/Screen';
import { Badge } from '../../src/components/common/Badge';
import { Button } from '../../src/components/common/Button';
import { TextField } from '../../src/components/common/TextField';
import { EmptyState } from '../../src/components/common/EmptyState';
import { Skeleton } from '../../src/components/common/Skeleton';
import { ErrorPanel } from '../../src/components/common/ErrorPanel';
import { BottomSheet } from '../../src/components/common/BottomSheet';
import { apiClient } from '../../src/api/client';
import { ENDPOINTS } from '../../src/api/endpoints';
import { useAuth } from '../../src/auth/authContext';
import { colors, spacing, radii } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

export interface Participant {
  userId: string;
  role: string;
  name: string;
  email: string;
}

export interface ConversationItem {
  id: string;
  title?: string;
  mandateId?: string;
  participants: Participant[];
  lastMessageAt?: string;
  lastMessagePreview?: string;
  isEncrypted: boolean;
  unreadCount?: number;
  createdAt: string;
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

export default function MessagesScreen() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { width, height } = useWindowDimensions();
  const isTablet = width >= 768 && height >= 600;

  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);
  const [inputText, setInputText] = useState('');

  // New Chat Modal
  const [newChatModalOpen, setNewChatModalOpen] = useState(false);
  const [targetUserSearch, setTargetUserSearch] = useState('');
  const [selectedParticipantId, setSelectedParticipantId] = useState<string | null>(null);
  const [initialMsg, setInitialMsg] = useState('');
  const [newChatError, setNewChatError] = useState<string | null>(null);

  // 1. Fetch Conversations
  const {
    data: conversations = [],
    isLoading: convsLoading,
    isRefetching: convsRefetching,
    error: convsError,
    refetch: refetchConvs,
  } = useQuery<ConversationItem[]>({
    queryKey: ['conversations'],
    queryFn: async () => {
      const res = await apiClient.get<ConversationItem[]>(ENDPOINTS.CONVERSATIONS);
      if (!res.success || !res.data) {
        throw new Error(res.error?.message || 'Failed to fetch messages');
      }
      return res.data;
    },
  });

  // Auto-select first conversation on tablet
  const activeConversationId = selectedConversationId || (isTablet && conversations[0]?.id) || null;
  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeConversationId),
    [conversations, activeConversationId]
  );

  // 2. Fetch Thread Messages
  const {
    data: messages = [],
    isLoading: messagesLoading,
  } = useQuery<ChatMessage[]>({
    queryKey: ['conversation-messages', activeConversationId],
    queryFn: async () => {
      if (!activeConversationId) return [];
      const res = await apiClient.get<ChatMessage[]>(
        ENDPOINTS.CONVERSATION_MESSAGES(activeConversationId)
      );
      if (!res.success || !res.data) {
        throw new Error(res.error?.message || 'Failed to load thread');
      }
      return res.data;
    },
    enabled: Boolean(activeConversationId),
  });

  // 3. Send Message Mutation
  const sendMessageMutation = useMutation({
    mutationFn: async ({ convId, text }: { convId: string; text: string }) => {
      const res = await apiClient.post<ChatMessage>(ENDPOINTS.CONVERSATION_MESSAGES(convId), {
        text,
      });
      if (!res.success || !res.data) {
        throw new Error(res.error?.message || 'Failed to send message');
      }
      return res.data;
    },
    onSuccess: () => {
      setInputText('');
      queryClient.invalidateQueries({ queryKey: ['conversation-messages', activeConversationId] });
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    },
  });

  // 4. Fetch Eligible Participants for New Chat
  const { data: eligibleParticipants = [] } = useQuery<Participant[]>({
    queryKey: ['message-participants'],
    queryFn: async () => {
      const res = await apiClient.get<Participant[]>(ENDPOINTS.PARTICIPANTS);
      if (!res.success || !res.data) return [];
      return res.data;
    },
    enabled: newChatModalOpen,
  });

  // 5. Create Conversation Mutation
  const createConvMutation = useMutation({
    mutationFn: async (payload: { participantUserIds: string[]; initialMessage: string }) => {
      const res = await apiClient.post<ConversationItem>(ENDPOINTS.CONVERSATIONS, payload);
      if (!res.success || !res.data) {
        throw new Error(res.error?.message || 'Failed to create conversation');
      }
      return res.data;
    },
    onSuccess: (newConv) => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      setNewChatModalOpen(false);
      setSelectedConversationId(newConv.id);
      setSelectedParticipantId(null);
      setInitialMsg('');
    },
    onError: (err: Error) => {
      setNewChatError(err.message);
    },
  });

  const handleSendMessage = () => {
    if (!inputText.trim() || !activeConversationId) return;
    sendMessageMutation.mutate({ convId: activeConversationId, text: inputText.trim() });
  };

  const handleStartChat = () => {
    if (!selectedParticipantId) {
      setNewChatError('Please select a participant to message.');
      return;
    }
    createConvMutation.mutate({
      participantUserIds: [selectedParticipantId],
      initialMessage: initialMsg.trim() || 'Hello, starting a secure communication thread.',
    });
  };

  const filteredParticipants = useMemo(() => {
    return eligibleParticipants.filter(
      (p) =>
        p.name.toLowerCase().includes(targetUserSearch.toLowerCase()) ||
        p.role.toLowerCase().includes(targetUserSearch.toLowerCase())
    );
  }, [eligibleParticipants, targetUserSearch]);

  const renderConversationItem = (item: ConversationItem) => {
    const isSelected = activeConversationId === item.id;
    const otherParticipants = item.participants.filter((p) => p.userId !== user?.id);
    const title =
      item.title ||
      otherParticipants.map((p) => p.name).join(', ') ||
      'Confidential Communication';

    const otherRole = otherParticipants[0]?.role || 'PLATFORM_MEMBER';
    const timeFormatted = item.lastMessageAt
      ? new Date(item.lastMessageAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      : '';

    return (
      <Pressable
        key={item.id}
        style={[styles.convCard, isSelected && styles.convCardSelected]}
        onPress={() => setSelectedConversationId(item.id)}
        accessibilityRole="button"
      >
        <View style={styles.convHeader}>
          <Text style={styles.convTitle} numberOfLines={1}>
            {title}
          </Text>
          <Text style={styles.convTime}>{timeFormatted}</Text>
        </View>

        <View style={styles.convSubRow}>
          <Badge label={otherRole.replace('_', ' ')} variant="neutral" size="sm" />
          <View style={styles.encryptedPill}>
            <Lock size={12} color={colors.accent.coral} />
            <Text style={styles.encryptedPillText}>Encrypted</Text>
          </View>
        </View>

        <Text style={styles.lastMsgText} numberOfLines={1}>
          {item.lastMessagePreview || 'No messages yet'}
        </Text>
      </Pressable>
    );
  };

  const renderThreadView = () => {
    if (!activeConversation) {
      return (
        <EmptyState
          icon={<MessageSquare size={36} color={colors.navy.primary} />}
          title="Select a Conversation"
          description="Choose a conversation from the left to view the encrypted messaging history."
        />
      );
    }

    const otherParticipants = activeConversation.participants.filter((p) => p.userId !== user?.id);
    const chatTitle =
      activeConversation.title ||
      otherParticipants.map((p) => p.name).join(', ') ||
      'Confidential Channel';

    return (
      <KeyboardAvoidingView
        style={styles.chatThreadWrapper}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        {/* Thread Header */}
        <View style={styles.threadHeader}>
          {!isTablet && (
            <Pressable
              style={styles.backBtn}
              onPress={() => setSelectedConversationId(null)}
              accessibilityLabel="Back to conversation list"
            >
              <ArrowLeft size={20} color={colors.navy.primary} />
            </Pressable>
          )}
          <View style={styles.threadHeaderInfo}>
            <Text style={styles.threadHeaderTitle} numberOfLines={1}>
              {chatTitle}
            </Text>
            <View style={styles.threadSecurityRow}>
              <ShieldCheck size={14} color={colors.semantic.success} />
              <Text style={styles.threadSecurityText}>AES-256 GCM Audited Channel</Text>
            </View>
          </View>
        </View>

        {/* Message Bubble List */}
        {messagesLoading && !messages.length ? (
          <View style={styles.chatLoading}>
            <Skeleton width={180} height={40} borderRadius={16} style={{ alignSelf: 'flex-start', marginBottom: 12 }} />
            <Skeleton width={220} height={50} borderRadius={16} style={{ alignSelf: 'flex-end', marginBottom: 12 }} />
            <Skeleton width={190} height={40} borderRadius={16} style={{ alignSelf: 'flex-start' }} />
          </View>
        ) : (
          <FlatList
            data={messages}
            keyExtractor={(m) => m.id}
            contentContainerStyle={styles.messagesListContent}
            renderItem={({ item }) => {
              const isOwn = item.isOwnMessage;
              const time = new Date(item.createdAt).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              });

              return (
                <View style={[styles.bubbleWrapper, isOwn ? styles.bubbleRight : styles.bubbleLeft]}>
                  {!isOwn && (
                    <Text style={styles.bubbleSender}>
                      {item.senderName} ({item.senderRole})
                    </Text>
                  )}
                  <View style={[styles.bubble, isOwn ? styles.bubbleOwn : styles.bubbleOther]}>
                    <Text style={[styles.bubbleText, isOwn ? styles.bubbleTextOwn : styles.bubbleTextOther]}>
                      {item.text}
                    </Text>
                    <Text style={[styles.bubbleTime, isOwn ? styles.bubbleTimeOwn : styles.bubbleTimeOther]}>
                      {time}
                    </Text>
                  </View>
                </View>
              );
            }}
          />
        )}

        {/* Chat Input Bar */}
        <View style={styles.inputBar}>
          <TextField
            value={inputText}
            onChangeText={setInputText}
            placeholder="Type confidential message..."
            containerStyle={styles.inputField}
            onSubmitEditing={handleSendMessage}
            returnKeyType="send"
          />
          <Pressable
            style={[styles.sendButton, !inputText.trim() && styles.sendButtonDisabled]}
            onPress={handleSendMessage}
            disabled={!inputText.trim() || sendMessageMutation.isPending}
            accessibilityRole="button"
            accessibilityLabel="Send message"
            hitSlop={8}
          >
            <Send size={18} color={colors.white} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    );
  };

  return (
    <Screen contentContainerStyle={styles.container}>
      {/* Phone View: Switch between list and thread */}
      {!isTablet ? (
        activeConversationId ? (
          renderThreadView()
        ) : (
          <View style={styles.phoneListWrapper}>
            <View style={styles.header}>
              <View style={styles.headerTop}>
                <View>
                  <Text style={styles.pageTitle}>Encrypted Messages</Text>
                  <Text style={styles.pageSubtitle}>
                    {conversations.length} secure communication channels
                  </Text>
                </View>
                <Button
                  label="New"
                  size="sm"
                  icon={<Plus size={16} color={colors.white} />}
                  onPress={() => setNewChatModalOpen(true)}
                />
              </View>
            </View>

            {convsLoading && !conversations.length ? (
              <View style={styles.loadingArea}>
                <Skeleton width="100%" height={80} borderRadius={12} style={{ marginBottom: 12 }} />
                <Skeleton width="100%" height={80} borderRadius={12} style={{ marginBottom: 12 }} />
              </View>
            ) : convsError && !conversations.length ? (
              <ErrorPanel
                title="Messaging Offline"
                message={convsError.message}
                onRetry={refetchConvs}
              />
            ) : conversations.length === 0 ? (
              <EmptyState
                icon={<MessageSquare size={36} color={colors.navy.primary} />}
                title="No Conversations Yet"
                description="Start a confidential messaging thread with retained search partners or hiring committees."
              />
            ) : (
              <FlatList
                data={conversations}
                keyExtractor={(item) => item.id}
                contentContainerStyle={styles.listContent}
                refreshControl={
                  <RefreshControl
                    refreshing={convsRefetching}
                    onRefresh={() => {
                      refetchConvs();
                    }}
                    tintColor={colors.navy.primary}
                  />
                }
                renderItem={({ item }) => renderConversationItem(item)}
              />
            )}
          </View>
        )
      ) : (
        /* Tablet Master-Detail Layout */
        <View style={styles.tabletLayout}>
          <View style={styles.tabletSidebar}>
            <View style={styles.header}>
              <View style={styles.headerTop}>
                <Text style={styles.pageTitle}>Messages</Text>
                <Button
                  label="New"
                  size="sm"
                  icon={<Plus size={16} color={colors.white} />}
                  onPress={() => setNewChatModalOpen(true)}
                />
              </View>
            </View>
            <FlatList
              data={conversations}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.listContent}
              renderItem={({ item }) => renderConversationItem(item)}
            />
          </View>

          <View style={styles.tabletChatArea}>{renderThreadView()}</View>
        </View>
      )}

      {/* New Conversation BottomSheet */}
      <BottomSheet
        visible={newChatModalOpen}
        onClose={() => setNewChatModalOpen(false)}
        title="Start Encrypted Thread"
      >
        <ScrollView style={styles.modalScroll}>
          {Boolean(newChatError) && (
            <View style={styles.errorBox}>
              <Text style={styles.errorBoxText}>{newChatError}</Text>
            </View>
          )}

          <TextField
            label="Search Eligible Participants"
            value={targetUserSearch}
            onChangeText={setTargetUserSearch}
            placeholder="Search by colleague or hiring partner name..."
          />

          <View style={styles.participantsList}>
            {filteredParticipants.slice(0, 6).map((p) => {
              const isSelected = selectedParticipantId === p.userId;
              return (
                <Pressable
                  key={p.userId}
                  style={[styles.participantItem, isSelected && styles.participantSelected]}
                  onPress={() => setSelectedParticipantId(p.userId)}
                  accessibilityRole="button"
                >
                  <View style={styles.participantLeft}>
                    <Text style={styles.participantName}>{p.name}</Text>
                    <Badge label={p.role.replace('_', ' ')} variant="neutral" size="sm" />
                  </View>
                  {isSelected && <ShieldCheck size={18} color={colors.accent.coral} />}
                </Pressable>
              );
            })}
          </View>

          <TextField
            label="Initial Message"
            value={initialMsg}
            onChangeText={setInitialMsg}
            placeholder="Enter initial confidential briefing..."
            multiline
            numberOfLines={3}
            containerStyle={{ marginTop: spacing.md }}
          />

          <Button
            label="Start Secure Channel"
            variant="primary"
            loading={createConvMutation.isPending}
            onPress={handleStartChat}
            style={styles.startBtn}
          />
        </ScrollView>
      </BottomSheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.canvas.background,
  },
  phoneListWrapper: {
    flex: 1,
  },
  header: {
    padding: spacing.base,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.slate.border,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  pageTitle: {
    ...typography.h2,
    color: colors.navy.primary,
  },
  pageSubtitle: {
    ...typography.caption,
    color: colors.slate.muted,
  },
  loadingArea: {
    padding: spacing.base,
  },
  listContent: {
    padding: spacing.base,
    gap: spacing.sm,
    paddingBottom: spacing['3xl'],
  },
  convCard: {
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.slate.border,
  },
  convCardSelected: {
    backgroundColor: colors.canvas.cool,
    borderColor: colors.navy.primary,
  },
  convHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  convTitle: {
    ...typography.bodyMedium,
    fontFamily: 'Inter_700Bold',
    color: colors.navy.primary,
    flex: 1,
    marginRight: spacing.sm,
  },
  convTime: {
    ...typography.caption,
    color: colors.slate.muted,
  },
  convSubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  encryptedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  encryptedPillText: {
    ...typography.caption,
    fontSize: 10,
    fontFamily: 'Inter_700Bold',
    color: colors.coral.primary,
  },
  lastMsgText: {
    ...typography.bodySmall,
    color: colors.slate.body,
  },
  chatThreadWrapper: {
    flex: 1,
    backgroundColor: colors.canvas.background,
  },
  threadHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.base,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.slate.border,
    gap: spacing.sm,
  },
  backBtn: {
    padding: spacing.xs,
  },
  threadHeaderInfo: {
    flex: 1,
  },
  threadHeaderTitle: {
    ...typography.bodyMedium,
    fontFamily: 'Inter_700Bold',
    color: colors.navy.primary,
  },
  threadSecurityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  threadSecurityText: {
    ...typography.caption,
    fontSize: 10,
    color: colors.semantic.success,
  },
  chatLoading: {
    flex: 1,
    padding: spacing.base,
  },
  messagesListContent: {
    padding: spacing.base,
    gap: spacing.sm,
  },
  bubbleWrapper: {
    marginBottom: spacing.xs,
    maxWidth: '82%',
  },
  bubbleLeft: {
    alignSelf: 'flex-start',
  },
  bubbleRight: {
    alignSelf: 'flex-end',
  },
  bubbleSender: {
    ...typography.caption,
    fontSize: 10,
    color: colors.slate.muted,
    marginBottom: 2,
    marginLeft: 6,
  },
  bubble: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.md,
  },
  bubbleOwn: {
    backgroundColor: colors.navy.primary,
    borderBottomRightRadius: 2,
  },
  bubbleOther: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.slate.border,
    borderBottomLeftRadius: 2,
  },
  bubbleText: {
    ...typography.bodySmall,
    lineHeight: 18,
  },
  bubbleTextOwn: {
    color: colors.white,
  },
  bubbleTextOther: {
    color: colors.navy.primary,
  },
  bubbleTime: {
    ...typography.caption,
    fontSize: 9,
    marginTop: 4,
    alignSelf: 'flex-end',
  },
  bubbleTimeOwn: {
    color: 'rgba(255, 255, 255, 0.7)',
  },
  bubbleTimeOther: {
    color: colors.slate.muted,
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.sm,
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.slate.border,
    gap: spacing.sm,
  },
  inputField: {
    flex: 1,
    marginBottom: 0,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.coral.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButtonDisabled: {
    opacity: 0.5,
  },
  tabletLayout: {
    flex: 1,
    flexDirection: 'row',
  },
  tabletSidebar: {
    width: 340,
    borderRightWidth: 1,
    borderRightColor: colors.slate.border,
  },
  tabletChatArea: {
    flex: 1,
  },
  modalScroll: {
    maxHeight: 460,
  },
  errorBox: {
    backgroundColor: colors.semantic.errorBg,
    borderColor: colors.semantic.errorBorder,
    borderWidth: 1,
    padding: spacing.sm,
    borderRadius: radii.sm,
    marginBottom: spacing.sm,
  },
  errorBoxText: {
    ...typography.bodySmall,
    color: colors.semantic.errorText,
  },
  participantsList: {
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  participantItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.sm,
    borderRadius: radii.sm,
    backgroundColor: colors.canvas.card,
    borderWidth: 1,
    borderColor: colors.slate.border,
  },
  participantSelected: {
    borderColor: colors.accent.coral,
    backgroundColor: '#FFF5F4',
  },
  participantLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  participantName: {
    ...typography.bodySmall,
    fontFamily: 'Inter_700Bold',
    color: colors.navy.primary,
  },
  startBtn: {
    marginTop: spacing.md,
    marginBottom: spacing.xl,
  },
});
