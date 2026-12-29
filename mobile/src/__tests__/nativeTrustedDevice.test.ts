import { describe, expect, it, beforeEach, vi } from 'vitest';

const backingStore = new Map<string, string>();

vi.mock('react-native', () => ({
  Platform: { OS: 'android' },
}));

vi.mock('expo-secure-store', () => ({
  AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY: 'after_first_unlock_this_device_only',
  setItemAsync: vi.fn(async (key: string, value: string) => {
    backingStore.set(key, value);
  }),
  getItemAsync: vi.fn(async (key: string) => backingStore.get(key) ?? null),
  deleteItemAsync: vi.fn(async (key: string) => {
    backingStore.delete(key);
  }),
}));

import { secureAuthStorage } from '../auth/secureStore';

describe('Phase 7.2.3 — Native Trusted-Device SecureStore Management', () => {
  beforeEach(() => {
    backingStore.clear();
    vi.clearAllMocks();
  });

  it('stores and retrieves trusted-device credentials per normalized account email', async () => {
    await secureAuthStorage.saveTrustedDevice('Alice@Example.com ', 'td_token_alice_12345678901234567890');
    expect(await secureAuthStorage.getTrustedDevice('alice@example.com')).toBe(
      'td_token_alice_12345678901234567890'
    );
    expect(await secureAuthStorage.getTrustedDevice('bob@example.com')).toBeNull();
  });

  it('isolates credentials across multiple accounts', async () => {
    await secureAuthStorage.saveTrustedDevice('alice@example.com', 'alice_opaque_token_1234567890123456');
    await secureAuthStorage.saveTrustedDevice('bob@example.com', 'bob_opaque_token_987654321098765432');

    expect(await secureAuthStorage.getTrustedDevice('alice@example.com')).toBe(
      'alice_opaque_token_1234567890123456'
    );
    expect(await secureAuthStorage.getTrustedDevice('bob@example.com')).toBe(
      'bob_opaque_token_987654321098765432'
    );

    await secureAuthStorage.removeTrustedDevice('alice@example.com');
    expect(await secureAuthStorage.getTrustedDevice('alice@example.com')).toBeNull();
    expect(await secureAuthStorage.getTrustedDevice('bob@example.com')).toBe(
      'bob_opaque_token_987654321098765432'
    );
  });

  it('preserves trusted-device credentials on normal logout (clearAllSession)', async () => {
    await secureAuthStorage.saveToken('jwt-access-token');
    await secureAuthStorage.saveTrustedDevice('alice@example.com', 'alice_td_token_1234567890123456789');

    await secureAuthStorage.clearAllSession();

    expect(await secureAuthStorage.getToken()).toBeNull();
    expect(await secureAuthStorage.getTrustedDevice('alice@example.com')).toBe(
      'alice_td_token_1234567890123456789'
    );
  });

  it('clears all stored trusted-device credentials on logout-all / account deletion', async () => {
    await secureAuthStorage.saveTrustedDevice('alice@example.com', 'alice_td_token_1234567890123456789');
    await secureAuthStorage.saveTrustedDevice('bob@example.com', 'bob_td_token_98765432109876543210');

    await secureAuthStorage.removeAllTrustedDevices();

    expect(await secureAuthStorage.getTrustedDevice('alice@example.com')).toBeNull();
    expect(await secureAuthStorage.getTrustedDevice('bob@example.com')).toBeNull();
  });
});
