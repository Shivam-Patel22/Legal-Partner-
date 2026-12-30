import React, { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  TextInput,
  RefreshControl,
  KeyboardAvoidingView,
  Platform,
  AppState,
} from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft, Search, Send } from 'lucide-react-native';
import { Screen } from '../common/Screen';
import { Card } from '../common/Card';
import { Badge } from '../common/Badge';
import { EmptyState } from '../common/EmptyState';
import { ErrorPanel } from '../common/ErrorPanel';
import { apiClient } from '../../api/client';
import { ENDPOINTS } from '../../api/endpoints';
import { ConversationRecord, MessageRecord } from '../../api/marketplaceTypes';
import {
  filterConversations,
  formatShortTimestamp,
  validateMessageText,
} from '../../utils/communicationHelpers';
import { colors, radii, spacing } from '../../theme/tokens';
import { typography } from '../../theme/typography';

const POLL_INTERVAL_MS = 15_000;

export function NativeMessagesView({
  headerTitle,
  emptyDescription,
  composerPlaceholder,
}: {
  headerTitle: string;
  emptyDescription: string;
  composerPlaceholder: string;
}) {
  const router = useRouter();
  const [conversations, setConversations] = useState<ConversationRecord[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');

  const [activeConv, setActiveConv] = useState<ConversationRecord | null>(null);
  const [messages, setMessages] = useState<MessageRecord[]>([]);
  const [msgError, setMsgError] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const sendLockRef = useRef(false);
  const appStateRef = useRef(AppState.currentState);

  const activeId = activeConv?.id || activeConv?._id || null;

  const loadConversations = useCallback(async () => {
    setListError(null);
    const res = await apiClient<ConversationRecord[]>(ENDPOINTS.CONVERSATIONS);
    if (res.success && Array.isArray(res.data)) {
      setConversations(res.data);
    } else {
      setListError(res.error?.message || 'Unable to load conversations.');
    }
    setLoadingList(false);
  }, []);

  const loadMessages = useCallback(async (convId: string) => {
    setMsgError(null);
    const res = await apiClient<MessageRecord[]>(ENDPOINTS.CONVERSATION_MESSAGES(convId));
    if (res.success && Array.isArray(res.data)) {
      setMessages(res.data);
    } else {
      setMsgError(res.error?.message || 'Unable to load messages.');
    }
  }, []);

  useEffect(() => {
    void loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    if (!activeId) return;
    void loadMessages(activeId);
  }, [activeId, loadMessages]);

  // Controlled AppState-aware REST polling (pauses in background, resumes on foreground)
  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      const wasBg = (appStateRef.current || '').match(/inactive|background/);
      appStateRef.current = nextState;
      if (wasBg && nextState === 'active') {
        void loadConversations();
        if (activeId) void loadMessages(activeId);
      }
    });

    const timer = setInterval(() => {
      if (appStateRef.current !== 'active') return;
      if (activeId) void loadMessages(activeId);
      else void loadConversations();
    }, POLL_INTERVAL_MS);

    return () => {
      sub.remove();
      clearInterval(timer);
    };
  }, [activeId, loadConversations, loadMessages]);

  const handleSend = async () => {
    if (!activeId || sending || sendLockRef.current) return;
    const err = validateMessageText(text);
    if (err) {
      setSendError(err);
      return;
    }
    sendLockRef.current = true;
    setSending(true);
    setSendError(null);
    try {
      const res = await apiClient.post(ENDPOINTS.CONVERSATION_MESSAGES(activeId), {
        text: text.trim(),
      });
      if (res.success) {
        setText('');
        await Promise.all([loadMessages(activeId), loadConversations()]);
      } else {
        setSendError(res.error?.message || 'Failed to send message. Please try again.');
      }
    } finally {
      sendLockRef.current = false;
      setSending(false);
    }
  };

  const filteredConversations = useMemo(
    () => filterConversations(conversations, search),
    [conversations, search]
  );

  if (activeConv) {
    return (
      <Screen edges={['top', 'left', 'right', 'bottom']}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.header}>
            <Pressable
              onPress={() => {
                setActiveConv(null);
                setMessages([]);
                setSendError(null);
              }}
              style={styles.iconBtn}
              accessibilityLabel="Back to conversations"
            >
              <ArrowLeft size={20} color={colors.navy.primary} />
            </Pressable>
            <Text style={styles.headerTitle} numberOfLines={1}>
              {activeConv.title}
            </Text>
          </View>

          <FlatList
            data={messages}
            keyExtractor={(m, idx) => m.id || m._id || String(idx)}
            contentContainerStyle={styles.list}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={async () => {
                  setRefreshing(true);
                  if (activeId) await loadMessages(activeId);
                  setRefreshing(false);
                }}
              />
            }
            ListEmptyComponent={
              msgError ? (
                <ErrorPanel
                  title="Unable to load messages"
                  message={msgError}
                  onRetry={() => { if (activeId) void loadMessages(activeId); }}
                />
              ) : (
                <EmptyState title="No messages yet" description="Start the conversation below." />
              )
            }
            renderItem={({ item }) => (
              <Card style={[styles.msg, item.isOwnMessage ? styles.ownMsg : styles.incomingMsg]}>
                <View style={styles.rowBetween}>
                  <Text style={styles.sender}>{item.senderName}</Text>
                  <Text style={styles.time}>{formatShortTimestamp(item.createdAt)}</Text>
                </View>
                <Text style={styles.body}>{item.text || item.body}</Text>
              </Card>
            )}
          />

          {sendError ? <Text style={styles.errText}>{sendError}</Text> : null}
          <View style={styles.composer}>
            <TextInput
              value={text}
              onChangeText={(val) => {
                setText(val);
                if (sendError) setSendError(null);
              }}
              placeholder={composerPlaceholder}
              placeholderTextColor={colors.slate.muted}
              style={styles.input}
              multiline
              maxLength={2000}
            />
            <Pressable
              onPress={() => void handleSend()}
              style={[styles.sendBtn, sending && styles.sendBtnDisabled]}
              disabled={sending}
              accessibilityLabel="Send message"
            >
              <Send size={18} color={colors.white} />
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </Screen>
    );
  }

  return (
    <Screen edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.iconBtn} accessibilityLabel="Go back">
          <ArrowLeft size={20} color={colors.navy.primary} />
        </Pressable>
        <Text style={styles.headerTitle}>{headerTitle}</Text>
      </View>

      <View style={styles.searchWrap}>
        <View style={styles.searchBar}>
          <Search size={16} color={colors.slate.muted} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search conversations..."
            placeholderTextColor={colors.slate.muted}
            style={styles.searchInput}
          />
        </View>
      </View>

      <FlatList
        data={filteredConversations}
        keyExtractor={(c, idx) => c.id || c._id || String(idx)}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={async () => {
              setRefreshing(true);
              await loadConversations();
              setRefreshing(false);
            }}
          />
        }
        ListEmptyComponent={
          !loadingList ? (
            listError ? (
              <ErrorPanel
                title="Unable to load conversations"
                message={listError}
                onRetry={() => void loadConversations()}
              />
            ) : (
              <EmptyState title="No conversations" description={emptyDescription} />
            )
          ) : undefined
        }
        renderItem={({ item }) => (
          <Card onPress={() => setActiveConv(item)} style={styles.convCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.convTitle} numberOfLines={1}>{item.title}</Text>
              {(item.unreadCount || 0) > 0 ? (
                <Badge label={String(item.unreadCount)} tone="info" size="sm" />
              ) : (
                <Text style={styles.time}>{formatShortTimestamp(item.lastMessageAt)}</Text>
              )}
            </View>
            {item.lastMessagePreview ? (
              <Text style={styles.preview} numberOfLines={2}>{item.lastMessagePreview}</Text>
            ) : null}
          </Card>
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.base,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.brand.cardBorder,
  },
  iconBtn: { padding: 4 },
  headerTitle: { ...typography.h3, color: colors.navy.primary, flex: 1 },
  searchWrap: { paddingHorizontal: spacing.base, paddingTop: spacing.sm },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.brand.cardBorder,
    borderRadius: radii.lg,
    paddingHorizontal: spacing.md,
  },
  searchInput: { flex: 1, paddingVertical: 10, color: colors.slate.dark, fontSize: 13 },
  list: { padding: spacing.base, gap: spacing.xs },
  convCard: { gap: 4, borderColor: colors.brand.cardBorder, backgroundColor: colors.brand.cardBg, borderRadius: radii.xl },
  convTitle: { ...typography.bodyMedium, fontFamily: 'Inter_700Bold', color: colors.navy.primary, flex: 1 },
  preview: { ...typography.caption, color: colors.slate.muted },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.xs },
  msg: { padding: spacing.sm + 2, gap: 3, borderColor: colors.brand.cardBorder, borderRadius: radii.lg, maxWidth: '88%' },
  ownMsg: { alignSelf: 'flex-end', backgroundColor: colors.semantic.infoBg, borderColor: colors.brand.cyan },
  incomingMsg: { alignSelf: 'flex-start', backgroundColor: colors.white },
  sender: { ...typography.caption, fontFamily: 'Inter_700Bold', color: colors.navy.primary },
  time: { fontSize: 10, color: colors.slate.muted },
  body: { ...typography.bodySmall, color: colors.slate.body },
  errText: { paddingHorizontal: spacing.base, paddingVertical: 4, fontSize: 12, color: colors.semantic.error, fontFamily: 'Inter_600SemiBold' },
  composer: {
    flexDirection: 'row',
    gap: spacing.xs,
    padding: spacing.sm,
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.brand.cardBorder,
    alignItems: 'flex-end',
  },
  input: {
    flex: 1,
    backgroundColor: colors.canvas.cool,
    borderRadius: radii.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    color: colors.slate.dark,
    maxHeight: 100,
  },
  sendBtn: { backgroundColor: colors.brand.cyan, padding: 11, borderRadius: radii.lg },
  sendBtnDisabled: { opacity: 0.6 },
});
