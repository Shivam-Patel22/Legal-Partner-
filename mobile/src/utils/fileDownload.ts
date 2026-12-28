import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { getApiBaseUrl } from '../api/client';
import { secureAuthStorage } from '../auth/secureStore';

export async function downloadAuthenticatedFile(options: {
  path: string;
  method?: 'GET' | 'POST';
  body?: Record<string, unknown>;
  filename: string;
  mimeType: string;
  dialogTitle: string;
  forbiddenMessage?: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const token = await secureAuthStorage.getToken();
    const headers: Record<string, string> = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    if (options.body) headers['Content-Type'] = 'application/json';

    const res = await fetch(`${getApiBaseUrl()}${options.path}`, {
      method: options.method || 'GET',
      headers,
      body: options.body ? JSON.stringify(options.body) : undefined,
    });

    if (res.status === 403) {
      return {
        ok: false,
        error: options.forbiddenMessage || 'This export requires a higher subscription plan.',
      };
    }
    if (!res.ok) {
      return { ok: false, error: `Download failed (HTTP ${res.status}).` };
    }

    const safeName = options.filename.replace(/[^a-zA-Z0-9._-]/g, '_');
    const fileUri = `${FileSystem.cacheDirectory || ''}${safeName}`;

    if (options.mimeType === 'application/pdf') {
      const buffer = await res.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      let binary = '';
      for (let i = 0; i < bytes.byteLength; i++) {
        binary += String.fromCharCode(bytes[i]);
      }
      const b64 =
        typeof globalThis.btoa === 'function'
          ? globalThis.btoa(binary)
          : Buffer.from(binary, 'binary').toString('base64');
      await FileSystem.writeAsStringAsync(fileUri, b64, {
        encoding: FileSystem.EncodingType.Base64,
      });
    } else {
      const text = await res.text();
      await FileSystem.writeAsStringAsync(fileUri, text, {
        encoding: FileSystem.EncodingType.UTF8,
      });
    }

    const canShare = await Sharing.isAvailableAsync();
    if (!canShare) {
      return { ok: false, error: 'Sharing is not available on this device.' };
    }
    await Sharing.shareAsync(fileUri, {
      mimeType: options.mimeType,
      dialogTitle: options.dialogTitle,
    });
    return { ok: true };
  } catch {
    return { ok: false, error: 'Unable to download file right now. Please try again.' };
  }
}
