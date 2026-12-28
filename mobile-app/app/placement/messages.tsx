import React, { useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { MessageSquare } from 'lucide-react-native';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppHeader } from '@/components/navigation/AppHeader';
import { CustomTextInput } from '@/components/forms/Inputs';
import { PrimaryButton, SecondaryButton } from '@/components/common/Buttons';
import {
  EmptyState,
  ErrorMessage,
  FeatureCard,
  LoadingIndicator,
} from '@/components/common/Feedback';
import { apiClient } from '@/services/api/apiClient';
import { ENDPOINTS } from '@/services/api/endpoints';
import { colors, radii, spacing, typography } from '@/theme';

interface ConversationItem {
  _id: string;
  subject?: string;
  lastMessage?: string;
}

interface MessageItem {
  _id: string;
  body: string;
  senderName?: string;
  createdAt?: string;
}

export default function MessagesScreen() {
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);

  const convosQuery = useQuery({
    queryKey: ['conversations'],
    queryFn: () => apiClient<ConversationItem[]>(ENDPOINTS.CONVERSATIONS),
  });

  const messagesQuery = useQuery({
    queryKey: ['conversation-messages', selectedId],
    enabled: Boolean(selectedId),
    queryFn: () => apiClient<MessageItem[]>(ENDPOINTS.CONVERSATION_MESSAGES(String(selectedId))),
  });

  const conversations = Array.isArray(convosQuery.data?.data) ? convosQuery.data.data : [];
  const messages = Array.isArray(messagesQuery.data?.data) ? messagesQuery.data.data : [];

  const handleSend = async () => {
    if (!selectedId || !draft.trim() || sending) return;
    setSending(true);
    try {
      const res = await apiClient(ENDPOINTS.CONVERSATION_MESSAGES(selectedId), {
        method: 'POST',
        body: JSON.stringify({ body: draft.trim() }),
      });
      if (res.success) {
        setDraft('');
        await queryClient.invalidateQueries({ queryKey: ['conversation-messages', selectedId] });
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <ScreenContainer scrollable keyboardAware edges={['top', 'bottom', 'left', 'right']}>
      <AppHeader title={selectedId ? 'Conversation' : 'Encrypted Messages'} showBack />
      {selectedId ? (
        <View style={styles.body}>
          <SecondaryButton
            label="Back to Conversations"
            onPress={() => setSelectedId(null)}
            style={styles.backBtn}
          />
          {messagesQuery.isLoading ? (
            <LoadingIndicator label="Loading messages..." />
          ) : (
            messages.map((m) => (
              <View key={m._id} style={styles.msgBubble}>
                {m.senderName ? <Text style={styles.sender}>{m.senderName}</Text> : null}
                <Text style={styles.msgText}>{m.body}</Text>
              </View>
            ))
          )}
          <CustomTextInput
            label="New Encrypted Message"
            value={draft}
            onChangeText={setDraft}
            placeholder="Write a confidential message..."
          />
          <PrimaryButton label="Send Message" onPress={handleSend} loading={sending} />
        </View>
      ) : convosQuery.isLoading ? (
        <LoadingIndicator label="Loading conversations..." />
      ) : convosQuery.data && !convosQuery.data.success ? (
        <View style={styles.body}>
          <ErrorMessage
            message={convosQuery.data.error?.message || 'Unable to load conversations.'}
            onRetry={() => convosQuery.refetch()}
          />
        </View>
      ) : conversations.length === 0 ? (
        <EmptyState
          title="No conversations yet"
          description="Confidential threads will appear here once initiated."
        />
      ) : (
        <FlatList
          data={conversations}
          scrollEnabled={false}
          keyExtractor={(c) => c._id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <FeatureCard
              title={item.subject || `Thread #${item._id.slice(-6)}`}
              subtitle={item.lastMessage}
              icon={<MessageSquare size={20} color={colors.accent} />}
              onPress={() => setSelectedId(item._id)}
            />
          )}
        />
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  body: { paddingTop: spacing.lg },
  list: { paddingTop: spacing.lg },
  backBtn: { marginBottom: spacing.lg },
  msgBubble: {
    backgroundColor: colors.card,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  sender: { ...typography.caption, color: colors.accentDark, marginBottom: 2 },
  msgText: { ...typography.body, color: colors.text },
});
