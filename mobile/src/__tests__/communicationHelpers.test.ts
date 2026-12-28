import { describe, expect, it } from 'vitest';
import {
  MAX_MESSAGE_LENGTH,
  filterConversations,
  formatShortTimestamp,
  getUnreadNotificationsCount,
  validateMessageText,
  validateReviewReply,
} from '../utils/communicationHelpers';

describe('Phase 4.5 — Messages, Reviews & Notifications helpers', () => {
  it('validates message empty, whitespace-only, and max length constraints', () => {
    expect(validateMessageText('')).toBe('Message cannot be empty.');
    expect(validateMessageText('   \n\t  ')).toBe('Message cannot be empty.');
    expect(validateMessageText('a'.repeat(MAX_MESSAGE_LENGTH + 1))).toContain(`${MAX_MESSAGE_LENGTH}`);
    expect(validateMessageText('Hello, please review the draft.')).toBeNull();
  });

  it('validates provider review response lengths', () => {
    expect(validateReviewReply('ok')).toContain('at least 5');
    expect(validateReviewReply('a'.repeat(1001))).toContain('1000');
    expect(validateReviewReply('Thank you for trusting our team!')).toBeNull();
  });

  it('filters conversations by title or last message preview', () => {
    const convs = [
      { _id: '1', title: 'Acme LLP — Trademark', lastMessagePreview: 'Please share logo' },
      { _id: '2', title: 'Rohan Sharma', lastMessagePreview: 'Invoice received' },
    ];
    expect(filterConversations(convs, '').length).toBe(2);
    expect(filterConversations(convs, 'trademark').length).toBe(1);
    expect(filterConversations(convs, 'invoice')[0]._id).toBe('2');
  });

  it('counts unread notifications and formats timestamps safely', () => {
    const items = [
      { _id: '1', title: 'A', message: 'm', isRead: false, createdAt: '2026-12-28T10:00:00.000Z' },
      { _id: '2', title: 'B', message: 'm', isRead: true, createdAt: '2026-12-28T09:00:00.000Z' },
      { _id: '3', title: 'C', message: 'm', isRead: false, createdAt: '2026-12-27T09:00:00.000Z' },
    ];
    expect(getUnreadNotificationsCount(items)).toBe(2);
    expect(formatShortTimestamp('not-a-date')).toBe('');
    expect(formatShortTimestamp('2026-12-27T09:00:00.000Z').length).toBeGreaterThan(0);
  });
});
