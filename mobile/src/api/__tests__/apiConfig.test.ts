/// <reference types="node" />
import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect, afterEach } from 'vitest';
import {
  PRODUCTION_API_URL,
  getApiBaseUrl,
  getSanitizedApiHost,
  normalizeApiBaseUrl,
} from '../client';

describe('Phase 7.0.1 — Production API & EAS configuration', () => {
  const originalEnvUrl = process.env.EXPO_PUBLIC_API_URL;
  const originalDev = (globalThis as unknown as { __DEV__?: boolean }).__DEV__;

  afterEach(() => {
    if (originalEnvUrl !== undefined) {
      process.env.EXPO_PUBLIC_API_URL = originalEnvUrl;
    } else {
      delete process.env.EXPO_PUBLIC_API_URL;
    }
    (globalThis as unknown as { __DEV__?: boolean }).__DEV__ = originalDev;
  });

  it('normalizes trailing slashes and collapses duplicate /api/v1 segments', () => {
    expect(normalizeApiBaseUrl('https://api.mylegalteam.cv/api/v1/')).toBe(
      'https://api.mylegalteam.cv/api/v1'
    );
    expect(normalizeApiBaseUrl('https://api.mylegalteam.cv/api/v1/api/v1/')).toBe(
      'https://api.mylegalteam.cv/api/v1'
    );
    expect(normalizeApiBaseUrl('  https://api.mylegalteam.cv/api/v1///  ')).toBe(
      'https://api.mylegalteam.cv/api/v1'
    );
  });

  it('prefers explicit production HTTPS URL and extracts sanitized host safely', () => {
    process.env.EXPO_PUBLIC_API_URL = 'https://api.mylegalteam.cv/api/v1/api/v1/';
    expect(getApiBaseUrl()).toBe('https://api.mylegalteam.cv/api/v1');
    expect(getSanitizedApiHost()).toBe('https://api.mylegalteam.cv');
    expect(getSanitizedApiHost('not-a-url')).toBe('invalid-host');
  });

  it('configures mobile/eas.json preview and production profiles with the live HTTPS API', () => {
    const easPath = path.resolve(process.cwd(), 'eas.json');
    const eas = JSON.parse(fs.readFileSync(easPath, 'utf8'));

    expect(eas.build.preview.env.EXPO_PUBLIC_API_URL).toBe('https://api.mylegalteam.cv/api/v1');
    expect(eas.build.production.env.EXPO_PUBLIC_API_URL).toBe('https://api.mylegalteam.cv/api/v1');
    expect(eas.build.preview.env.EXPO_PUBLIC_API_URL).not.toContain('192.168.');
    expect(eas.build.production.env.EXPO_PUBLIC_API_URL).not.toContain('legalpartner.com');
    expect(eas.build.production.env.EXPO_PUBLIC_API_URL.startsWith('https://')).toBe(true);
  });

  it('never falls back to localhost/10.0.2.2 in non-dev OTA/release bundles when EXPO_PUBLIC_API_URL is unset', () => {
    (globalThis as unknown as { __DEV__?: boolean }).__DEV__ = false;
    delete process.env.EXPO_PUBLIC_API_URL;
    expect(getApiBaseUrl()).toBe(PRODUCTION_API_URL);
    expect(getApiBaseUrl()).toBe('https://api.mylegalteam.cv/api/v1');
  });

  it('overrides accidental loopback EXPO_PUBLIC_API_URL in non-dev OTA/release bundles', () => {
    (globalThis as unknown as { __DEV__?: boolean }).__DEV__ = false;
    process.env.EXPO_PUBLIC_API_URL = 'http://10.0.2.2:5000/api/v1';
    expect(getApiBaseUrl()).toBe(PRODUCTION_API_URL);

    process.env.EXPO_PUBLIC_API_URL = 'http://localhost:5000/api/v1';
    expect(getApiBaseUrl()).toBe(PRODUCTION_API_URL);
  });

  it('preserves loopback fallback in __DEV__ local development mode', () => {
    (globalThis as unknown as { __DEV__?: boolean }).__DEV__ = true;
    process.env.EXPO_PUBLIC_API_URL = 'http://10.0.2.2:5000/api/v1';
    expect(getApiBaseUrl()).toBe('http://10.0.2.2:5000/api/v1');
  });
});
