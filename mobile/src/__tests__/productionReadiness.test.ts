import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

describe('Phase 7.3 — Production & Store Readiness Config Guards', () => {
  const rootDir = path.resolve(__dirname, '..', '..');

  it('configures preview and production EAS profiles with HTTPS production API only', () => {
    const easRaw = fs.readFileSync(path.join(rootDir, 'eas.json'), 'utf8');
    const eas = JSON.parse(easRaw) as {
      build: Record<string, { env?: Record<string, string>; android?: { buildType?: string } }>;
    };

    const previewUrl = eas.build.preview?.env?.EXPO_PUBLIC_API_URL || '';
    const prodUrl = eas.build.production?.env?.EXPO_PUBLIC_API_URL || '';

    expect(previewUrl).toBe('https://api.mylegalteam.cv/api/v1');
    expect(prodUrl).toBe('https://api.mylegalteam.cv/api/v1');
    expect(prodUrl.startsWith('https://')).toBe(true);
    expect(prodUrl).not.toContain('localhost');
    expect(prodUrl).not.toContain('10.0.2.2');
    expect(prodUrl).not.toContain('/api/v1/api/v1');
    expect(eas.build.preview?.android?.buildType).toBe('apk');
    expect(eas.build.production?.android?.buildType).toBe('app-bundle');
  });

  it('preserves approved app identity, EAS project ID, and disables cleartext in app.json', () => {
    const appRaw = fs.readFileSync(path.join(rootDir, 'app.json'), 'utf8');
    const app = JSON.parse(appRaw) as {
      expo: {
        name: string;
        slug: string;
        scheme: string;
        ios: { bundleIdentifier: string };
        android: { package: string };
        extra: { eas: { projectId: string } };
        plugins: Array<string | [string, Record<string, unknown>]>;
      };
    };

    expect(app.expo.name).toBe('My Legal Team');
    expect(app.expo.slug).toBe('legal-partner-mobile');
    expect(app.expo.scheme).toBe('legalpartner');
    expect(app.expo.ios.bundleIdentifier).toBe('com.legalpartner.app');
    expect(app.expo.android.package).toBe('com.legalpartner.app');
    expect(app.expo.extra.eas.projectId).toBe('e15e8c3d-6ef0-4e32-a985-75314c73ac5f');

    const buildProps = app.expo.plugins.find(
      (p) => Array.isArray(p) && p[0] === 'expo-build-properties'
    ) as [string, { android?: { usesCleartextTraffic?: boolean } }] | undefined;
    expect(buildProps?.[1]?.android?.usesCleartextTraffic).toBe(false);

    const notifPlugin = app.expo.plugins.find(
      (p) => Array.isArray(p) && p[0] === 'expo-notifications'
    );
    expect(notifPlugin).toBeTruthy();
  });
});
