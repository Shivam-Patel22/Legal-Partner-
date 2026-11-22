import { describe, it, expect, beforeEach } from 'vitest';
import { secureAuthStorage } from '../secureStore';
import { UserSession } from '../../api/types';

describe('SecureAuthStorage', () => {
  beforeEach(async () => {
    await secureAuthStorage.clearAllSession();
  });

  it('saves and retrieves the session token', async () => {
    await secureAuthStorage.saveToken('jwt_test_token_123');
    const token = await secureAuthStorage.getToken();
    expect(token).toBe('jwt_test_token_123');
  });

  it('saves and retrieves user session metadata', async () => {
    const user: UserSession = {
      id: 'usr_test_1',
      email: 'recruiter@legalpartner.com',
      role: 'RECRUITER',
      fullName: 'Rahul Sharma',
    };

    await secureAuthStorage.saveUser(user);
    const retrieved = await secureAuthStorage.getUser();
    expect(retrieved).toEqual(user);
  });

  it('saves and clears active role scope', async () => {
    await secureAuthStorage.saveActiveScope('FIRM_USER');
    expect(await secureAuthStorage.getActiveScope()).toBe('FIRM_USER');

    await secureAuthStorage.removeActiveScope();
    expect(await secureAuthStorage.getActiveScope()).toBeNull();
  });

  it('clears all session credentials on logout', async () => {
    await secureAuthStorage.saveToken('token_abc');
    await secureAuthStorage.saveUser({
      id: 'usr_test',
      email: 'test@lp.com',
      role: 'CONSULTANT',
      fullName: 'Devika Rao',
    });

    await secureAuthStorage.clearAllSession();

    expect(await secureAuthStorage.getToken()).toBeNull();
    expect(await secureAuthStorage.getUser()).toBeNull();
    expect(await secureAuthStorage.getActiveScope()).toBeNull();
  });
});
