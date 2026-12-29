import { describe, expect, it, vi, beforeEach } from 'vitest';

const { writeAsStringAsync, deleteAsync, isAvailableAsync, shareAsync, getToken } = vi.hoisted(() => ({
  writeAsStringAsync: vi.fn().mockResolvedValue(undefined),
  deleteAsync: vi.fn().mockResolvedValue(undefined),
  isAvailableAsync: vi.fn().mockResolvedValue(true),
  shareAsync: vi.fn().mockResolvedValue(undefined),
  getToken: vi.fn().mockResolvedValue('test-jwt-token'),
}));

vi.mock('expo-file-system/legacy', () => ({
  cacheDirectory: 'file:///cache/',
  EncodingType: { Base64: 'base64', UTF8: 'utf8' },
  writeAsStringAsync,
  deleteAsync,
}));

vi.mock('expo-sharing', () => ({
  isAvailableAsync,
  shareAsync,
}));

vi.mock('../auth/secureStore', () => ({
  secureAuthStorage: { getToken },
}));

vi.mock('../api/client', () => ({
  getApiBaseUrl: () => 'https://api.mylegalteam.cv/api/v1',
}));

import { ENDPOINTS } from '../api/endpoints';
import { isValidPdfHeader } from '../utils/fileDownload';
import { downloadInvoicePdf, sanitizeInvoicePdfFilename } from '../utils/invoicePdf';

const VALID_PDF_BYTES = new TextEncoder().encode('%PDF-1.4\n1 0 obj <<>> endobj\n%%EOF');

describe('Phase 7.2.2 — Native Marketplace Invoice PDF Download & Share', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getToken.mockResolvedValue('test-jwt-token');
    isAvailableAsync.mockResolvedValue(true);
    shareAsync.mockResolvedValue(undefined);
    writeAsStringAsync.mockResolvedValue(undefined);
    deleteAsync.mockResolvedValue(undefined);
  });

  it('builds the correct authenticated PDF endpoint and sanitizes filenames', () => {
    expect(ENDPOINTS.INVOICE_PDF('abc123')).toBe('/invoices/abc123/pdf');
    expect(sanitizeInvoicePdfFilename('INV/2026:01', 'user_99887766')).toBe('mlt_user9988_INV_2026_01.pdf');
    expect(sanitizeInvoicePdfFilename('../bad name')).not.toContain('..');
    expect(sanitizeInvoicePdfFilename('INV-1', 'u1')).not.toContain('test-jwt-token');
  });

  it('validates PDF magic bytes accurately', () => {
    expect(isValidPdfHeader(VALID_PDF_BYTES)).toBe(true);
    expect(isValidPdfHeader(new TextEncoder().encode('<html>error</html>'))).toBe(false);
    expect(isValidPdfHeader(new Uint8Array([1, 2]))).toBe(false);
  });

  it('downloads authenticated PDF, shares it natively, and cleans up temp file', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers({ 'content-type': 'application/pdf' }),
      arrayBuffer: async () => VALID_PDF_BYTES.buffer.slice(0),
    });
    vi.stubGlobal('fetch', fetchMock);

    const res = await downloadInvoicePdf({ _id: 'inv1', invoiceNumber: 'INV-101' }, 'user1234');
    expect(res.ok).toBe(true);
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.mylegalteam.cv/api/v1/invoices/inv1/pdf',
      expect.objectContaining({
        method: 'GET',
        headers: { Authorization: 'Bearer test-jwt-token' },
      })
    );
    expect(writeAsStringAsync).toHaveBeenCalledTimes(1);
    expect(shareAsync).toHaveBeenCalledWith(
      expect.stringContaining('mlt_user1234_INV-101.pdf'),
      expect.objectContaining({ mimeType: 'application/pdf', UTI: 'com.adobe.pdf' })
    );
    expect(deleteAsync).toHaveBeenCalledTimes(2); // stale pre-clean + post-share cleanup
  });

  it('rejects HTML/JSON error bodies disguised with HTTP 200', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        headers: new Headers({ 'content-type': 'text/html' }),
        arrayBuffer: async () => new TextEncoder().encode('<html>not pdf</html>').buffer,
      })
    );
    const res = await downloadInvoicePdf({ _id: 'inv2', invoiceNumber: 'INV-102' });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error).toContain('unexpected response');
    expect(shareAsync).not.toHaveBeenCalled();
  });

  it('handles 401, 403, 404 (endpoint unavailable), and network errors safely', async () => {
    for (const [status, expected] of [
      [401, 'session has expired'],
      [403, 'permission'],
      [404, 'unavailable'],
    ] as const) {
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status }));
      const res = await downloadInvoicePdf({ _id: `inv-${status}`, invoiceNumber: 'INV-ERR' });
      expect(res.ok).toBe(false);
      if (!res.ok) expect(res.error.toLowerCase()).toContain(expected);
    }

    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    const netRes = await downloadInvoicePdf({ _id: 'inv-net', invoiceNumber: 'INV-NET' });
    expect(netRes.ok).toBe(false);
    if (!netRes.ok) expect(netRes.error).toContain('Unable to download');
  });

  it('prevents duplicate concurrent downloads for the same invoice ID', async () => {
    let resolveFetch!: (val: unknown) => void;
    vi.stubGlobal(
      'fetch',
      vi.fn(
        () =>
          new Promise((resolve) => {
            resolveFetch = resolve;
          })
      )
    );
    const p1 = downloadInvoicePdf({ _id: 'inv-dup', invoiceNumber: 'INV-DUP' });
    const p2 = downloadInvoicePdf({ _id: 'inv-dup', invoiceNumber: 'INV-DUP' });
    const r2 = await p2;
    expect(r2.ok).toBe(false);
    if (!r2.ok) expect(r2.error).toContain('already in progress');

    resolveFetch({
      ok: true,
      status: 200,
      headers: new Headers({ 'content-type': 'application/pdf' }),
      arrayBuffer: async () => VALID_PDF_BYTES.buffer.slice(0),
    });
    const r1 = await p1;
    expect(r1.ok).toBe(true);
  });
});
