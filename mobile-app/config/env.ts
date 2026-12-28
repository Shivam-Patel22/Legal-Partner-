import Constants from 'expo-constants';
import { Platform } from 'react-native';

const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '10.0.2.2', '::1']);
const LAN_IPV4_RE = /^(192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)$/;

function isLoopbackUrl(url: string): boolean {
  const match = url.match(/^https?:\/\/([^/:?#]+)/i);
  return match ? LOOPBACK_HOSTS.has(match[1].toLowerCase()) : false;
}

function getMetroLanHost(): string | null {
  try {
    const expoGoConfig = Constants as unknown as {
      expoGoConfig?: { debuggerHost?: string };
      expoConfig?: { hostUri?: string };
    };
    const hostUri = expoGoConfig.expoConfig?.hostUri || expoGoConfig.expoGoConfig?.debuggerHost;
    if (!hostUri) return null;
    const host = hostUri.split(':')[0]?.trim();
    if (!host || LOOPBACK_HOSTS.has(host)) return null;
    return LAN_IPV4_RE.test(host) ? host : null;
  } catch {
    return null;
  }
}

export function getApiBaseUrl(): string {
  const envUrl = process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/+$/, '');
  if (envUrl && !isLoopbackUrl(envUrl)) {
    return envUrl;
  }
  if (typeof __DEV__ !== 'undefined' && __DEV__) {
    const lanHost = getMetroLanHost();
    if (lanHost) return `http://${lanHost}:5000/api/v1`;
  }
  if (envUrl) return envUrl;
  return Platform.OS === 'android' ? 'http://10.0.2.2:5000/api/v1' : 'http://localhost:5000/api/v1';
}

export function getSanitizedApiHost(): string {
  const url = getApiBaseUrl();
  try {
    const match = url.match(/^(https?:\/\/[^/]+)/i);
    return match ? match[1] : url;
  } catch {
    return 'unknown';
  }
}

export const ENV = {
  get apiBaseUrl() {
    return getApiBaseUrl();
  },
  get environmentLabel(): 'production' | 'development' {
    return getApiBaseUrl().includes('api.mylegalteam.cv') ? 'production' : 'development';
  },
  requestTimeoutMs: 15000,
} as const;
