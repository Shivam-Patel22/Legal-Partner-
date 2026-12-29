import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { getApiBaseUrl } from '../api/client';
import { secureAuthStorage } from '../auth/secureStore';

export function isValidPdfHeader(bytes: Uint8Array): boolean {
  if (bytes.byteLength < 5) return false;
  // ASCII "%PDF-"
  return (
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46 &&
    bytes[4] === 0x2d
  );
}

export async function downloadAuthenticatedFile(options: {
  path: string;
  method?: 'GET' | 'POST';
  body?: Record<string, unknown>;
  filename: string;
  mimeType: string;
  dialogTitle: string;
  forbiddenMessage?: string;
  notFoundMessage?: string;
  cleanupAfterShare?: boolean;
}): Promise<{ ok: true; fileUri: string } | { ok: false; error: string }> {
  let fileUri = '';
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

    if (res.status === 401) {
      return { ok: false, error: 'Your session has expired. Please sign in again.' };
    }
    if (res.status === 403) {
      return {
        ok: false,
        error: options.forbiddenMessage || 'This export requires a higher subscription plan.',
      };
    }
    if (res.status === 404) {
      return {
        ok: false,
        error: options.notFoundMessage || 'Requested file was not found or is not yet available.',
      };
    }
    if (res.status === 503) {
      return { ok: false, error: 'This service is temporarily unavailable. Please try again shortly.' };
    }
    if (!res.ok) {
      return { ok: false, error: `Download failed (HTTP ${res.status}).` };
    }

    const safeName = options.filename.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80);
    fileUri = `${FileSystem.cacheDirectory || ''}${safeName}`;

    if (options.mimeType === 'application/pdf') {
      const contentType = res.headers?.get?.('content-type') || '';
      if (contentType && !contentType.toLowerCase().includes('application/pdf')) {
        return { ok: false, error: 'Server returned an unexpected response instead of a PDF.' };
      }

      const buffer = await res.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      if (!isValidPdfHeader(bytes)) {
        return { ok: false, error: 'Downloaded file is not a valid PDF document.' };
      }

      let binary = '';
      for (let i = 0; i < bytes.byteLength; i++) {
        binary += String.fromCharCode(bytes[i]);
      }
      const b64 =
        typeof globalThis.btoa === 'function'
          ? globalThis.btoa(binary)
          : Buffer.from(binary, 'binary').toString('base64');

      await FileSystem.deleteAsync(fileUri, { idempotent: true }).catch(() => {});
      await FileSystem.writeAsStringAsync(fileUri, b64, {
        encoding: FileSystem.EncodingType.Base64,
      });
    } else {
      const text = await res.text();
      await FileSystem.deleteAsync(fileUri, { idempotent: true }).catch(() => {});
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
      ...(options.mimeType === 'application/pdf' ? { UTI: 'com.adobe.pdf' } : {}),
    });

    if (options.cleanupAfterShare && fileUri) {
      await FileSystem.deleteAsync(fileUri, { idempotent: true }).catch(() => {});
    }

    return { ok: true, fileUri };
  } catch {
    if (fileUri) {
      await FileSystem.deleteAsync(fileUri, { idempotent: true }).catch(() => {});
    }
    return { ok: false, error: 'Unable to download file right now. Please try again.' };
  }
}
