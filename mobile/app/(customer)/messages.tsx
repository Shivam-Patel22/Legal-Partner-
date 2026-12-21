import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable, TextInput } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft, Send } from 'lucide-react-native';
import { Screen } from '../../src/components/common/Screen';
import { Card } from '../../src/components/common/Card';
import { EmptyState } from '../../src/components/common/EmptyState';
import { apiClient } from '../../src/api/client';
import { ENDPOINTS } from '../../src/api/endpoints';
import { ConversationRecord, MessageRecord } from '../../src/api/marketplaceTypes';
import { colors, radii, spacing } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

export default function CustomerMessagesScreen() {
  const router = useRouter();
  const [conversations, setConversations] = useState<ConversationRecord[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<MessageRecord[]>([]);
  const [text, setText] = useState('');

  const loadConversations = useCallback(async () => {
    const res = await apiClient<ConversationRecord[]>(ENDPOINTS.CONVERSATIONS);
    if (res.success && Array.isArray(res.data)) {
      setConversations(res.data);
      if (!activeId && res.data.length > 0) {
        setActiveId(res.data[0].id || res.data[0]._id || null);
      }
    }
  }, [activeId]);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    if (!activeId) return;
    apiClient<MessageRecord[]>(ENDPOINTS.CONVERSATION_MESSAGES(activeId)).then((res) => {
      if (res.success && Array.isArray(res.data)) setMessages(res.data);
    });
  }, [activeId]);

  const sendMessage = async () => {
    if (!activeId || !text.trim()) return;
    const res = await apiClient.post(ENDPOINTS.CONVERSATION_MESSAGES(activeId), { text: text.trim() });
    if (res.success) {
      setText('');
      const mRes = await apiClient<MessageRecord[]>(ENDPOINTS.CONVERSATION_MESSAGES(activeId));
      if (mRes.success && Array.isArray(mRes.data)) setMessages(mRes.data);
    }
  };

  return (
    <Screen edges={['top', 'left', 'right', 'bottom']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.iconBtn}>
          <ArrowLeft size={20} color={colors.navy.primary} />
        </Pressable>
        <Text style={styles.headerTitle}>Messages</Text>
      </View>
      {conversations.length === 0 ? (
        <EmptyState title="No conversations" description="Booking messages with providers appear here." />
      ) : (
        <View style={styles.flex}>
          <FlatList
            data={messages}
            keyExtractor={(m, idx) => m.id || m._id || String(idx)}
            contentContainerStyle={styles.list}
            renderItem={({ item }) => (
              <Card style={[styles.msg, item.isOwnMessage ? styles.ownMsg : undefined]}>
                <Text style={styles.sender}>{item.senderName}</Text>
                <Text style={styles.body}>{item.text || item.body}</Text>
              </Card>
            )}
          />
          <View style={styles.composer}>
            <TextInput
              value={text}
              onChangeText={setText}
              placeholder="Write a message..."
              placeholderTextColor={colors.slate.muted}
              style={styles.input}
            />
            <Pressable onPress={sendMessage} style={styles.sendBtn}>
              <Send size={18} color={colors.white} />
            </Pressable>
          </View>
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.base, backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.brand.cardBorder },
  iconBtn: { padding: 4 },
  headerTitle: { ...typography.h3, color: colors.navy.primary },
  list: { padding: spacing.base, gap: spacing.xs },
  msg: { padding: spacing.sm + 2, gap: 2, borderColor: colors.brand.cardBorder, borderRadius: radii.lg },
  ownMsg: { backgroundColor: '#EFF6FF', borderColor: colors.brand.cyan },
  sender: { ...typography.caption, fontWeight: '700', color: colors.navy.primary },
  body: { ...typography.bodySmall, color: colors.slate.body },
  composer: { flexDirection: 'row', gap: spacing.xs, padding: spacing.sm, backgroundColor: colors.white, borderTopWidth: 1, borderTopColor: colors.brand.cardBorder, alignItems: 'center' },
  input: { flex: 1, backgroundColor: colors.canvas.cool, borderRadius: radii.lg, paddingHorizontal: spacing.md, paddingVertical: 10, color: colors.slate.dark },
  sendBtn: { backgroundColor: colors.brand.cyan, padding: 11, borderRadius: radii.lg },
});
