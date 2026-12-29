import { ENDPOINTS } from '../api/endpoints';
import { InvoiceRecord } from '../api/marketplaceTypes';
import { downloadAuthenticatedFile } from './fileDownload';

const activeDownloads = new Set<string>();

export function sanitizeInvoicePdfFilename(invoiceNumber: string, userId?: string): string {
  const safeNum = (invoiceNumber || 'invoice')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 48) || 'invoice';
  const safeUser = (userId || '').replace(/[^a-zA-Z0-9]/g, '').slice(0, 8);
  return safeUser ? `mlt_${safeUser}_${safeNum}.pdf` : `mlt_${safeNum}.pdf`;
}

export async function downloadInvoicePdf(
  invoice: Pick<InvoiceRecord, '_id' | 'invoiceNumber'>,
  userId?: string
): Promise<{ ok: true; fileUri: string } | { ok: false; error: string }> {
  if (!invoice?._id) {
    return { ok: false, error: 'Invalid invoice selected.' };
  }
  if (activeDownloads.has(invoice._id)) {
    return { ok: false, error: 'Invoice PDF download is already in progress.' };
  }

  activeDownloads.add(invoice._id);
  try {
    return await downloadAuthenticatedFile({
      path: ENDPOINTS.INVOICE_PDF(invoice._id),
      filename: sanitizeInvoicePdfFilename(invoice.invoiceNumber, userId),
      mimeType: 'application/pdf',
      dialogTitle: `Invoice ${invoice.invoiceNumber}`,
      forbiddenMessage: 'You do not have permission to download this invoice.',
      notFoundMessage: 'Invoice PDF is unavailable on this server or invoice was not found.',
      cleanupAfterShare: true,
    });
  } finally {
    activeDownloads.delete(invoice._id);
  }
}
