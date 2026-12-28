import { ConversationRecord, NotificationRecord } from '../api/marketplaceTypes';

export const MAX_MESSAGE_LENGTH = 2000;

export function validateMessageText(text: string, maxLength = MAX_MESSAGE_LENGTH): string | null {
  const trimmed = text.trim();
  if (!trimmed) return 'Message cannot be empty.';
  if (trimmed.length > maxLength) {
    return `Message must be ${maxLength} characters or fewer.`;
  }
  return null;
}

export function validateReviewReply(text: string): string | null {
  const trimmed = text.trim();
  if (trimmed.length < 5) return 'Response must be at least 5 characters.';
  if (trimmed.length > 1000) return 'Response must be 1000 characters or fewer.';
  return null;
}

export function filterConversations(
  conversations: ConversationRecord[],
  query: string
): ConversationRecord[] {
  const q = query.trim().toLowerCase();
  if (!q) return conversations;
  return conversations.filter(
    (c) =>
      (c.title || '').toLowerCase().includes(q) ||
      (c.lastMessagePreview || '').toLowerCase().includes(q)
  );
}

export function getUnreadNotificationsCount(items: NotificationRecord[]): number {
  return items.reduce((count, item) => count + (item.isRead ? 0 : 1), 0);
}

export function formatShortTimestamp(value?: string | null): string {
  if (!value) return '';
  const ts = Date.parse(value);
  if (Number.isNaN(ts)) return '';
  const date = new Date(ts);
  const now = new Date();
  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();
  if (sameDay) {
    return date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  }
  return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
}
