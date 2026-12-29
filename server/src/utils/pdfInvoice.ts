import type { ISubscriptionInvoice } from '../models/subscriptionPayment.model.js';

export interface MarketplaceInvoicePdfParty {
  name?: string;
  companyName?: string;
  address?: string;
  billingAddress?: string;
  email?: string;
  phone?: string;
  gstin?: string;
  taxId?: string;
}

export interface MarketplaceInvoicePdfLineItem {
  description: string;
  quantity?: number;
  unitPrice?: number;
  amount: number;
}

export interface MarketplaceInvoicePdfPayment {
  amount: number;
  currency?: string;
  status: string;
  paymentMethod?: string;
  externalReference?: string;
  receiptNumber?: string;
  paidAt?: Date | string;
}

export interface MarketplaceInvoicePdfInput {
  invoiceNumber: string;
  serviceName?: string;
  status: string;
  effectiveStatus?: string;
  paymentStatus?: string;
  currency: string;
  issuedAt?: Date | string;
  dueDate?: Date | string;
  paidAt?: Date | string;
  subtotal: number;
  discountAmount?: number;
  taxRate?: number;
  taxAmount?: number;
  totalAmount: number;
  amountPaid?: number;
  outstandingAmount?: number;
  paymentTerms?: string;
  notes?: string;
  lineItems: MarketplaceInvoicePdfLineItem[];
  providerSnapshot?: MarketplaceInvoicePdfParty;
  customerSnapshot?: MarketplaceInvoicePdfParty;
  bookingCode?: string;
}

export function sanitizePdfFilename(value: string): string {
  const cleaned = (value || 'invoice')
    .replace(/[\r\n"]/g, '')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 64);
  return cleaned || 'invoice';
}

function escapePdfText(value: string): string {
  return value
    .replace(/₹/g, 'INR ')
    .replace(/[–—]/g, '-')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/•/g, '*')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)')
    .replace(/[^\x20-\x7E]/g, ' ');
}

function formatAmount(amount: number, currency: string): string {
  const code = (currency || 'INR').toUpperCase();
  const safe = Number.isFinite(amount) ? amount : 0;
  return `${code} ${safe.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatDate(date: Date | string | undefined): string {
  if (!date) return 'N/A';
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return 'N/A';
  return d.toISOString().replace('T', ' ').slice(0, 16) + ' UTC';
}

function formatShortDate(date: Date | string | undefined): string {
  if (!date) return 'N/A';
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return 'N/A';
  return d.toISOString().slice(0, 10);
}

function wrapText(input: string, maxChars: number): string[] {
  const normalized = (input || '').replace(/\s+/g, ' ').trim();
  if (!normalized) return [];
  const words = normalized.split(' ');
  const out: string[] = [];
  let current = '';
  for (const word of words) {
    if (word.length > maxChars) {
      if (current) {
        out.push(current);
        current = '';
      }
      for (let i = 0; i < word.length; i += maxChars) {
        out.push(word.slice(i, i + maxChars));
      }
      continue;
    }
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxChars) {
      current = candidate;
    } else {
      out.push(current);
      current = word;
    }
  }
  if (current) out.push(current);
  return out;
}

function getDisplayInvoiceStatus(invoice: MarketplaceInvoicePdfInput): string {
  const raw = (invoice.effectiveStatus || invoice.status || '').toUpperCase();
  if (raw === 'VOID') return 'CANCELLED';
  if (raw === 'PARTIALLY_PAID') return 'PARTIALLY PAID';
  if (raw === 'OVERDUE') return 'PENDING (OVERDUE)';
  if (raw === 'ISSUED' || raw === 'UNPAID') return 'PENDING';
  return raw || 'PENDING';
}

function assembleMultiPagePdf(pageStreams: string[]): Buffer {
  // Objects: 1=Catalog, 2=Pages, 3=F1, 4=F2, then pairs (Page, Content) for each page
  const pageIds: number[] = [];
  const objects: string[] = [];

  objects.push(''); // placeholder 1: Catalog
  objects.push(''); // placeholder 2: Pages
  objects.push('3 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj');
  objects.push('4 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >> endobj');

  for (let i = 0; i < pageStreams.length; i++) {
    const pageObjId = objects.length + 1;
    const contentObjId = pageObjId + 1;
    pageIds.push(pageObjId);

    const stream = pageStreams[i];
    objects.push(
      `${pageObjId} 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentObjId} 0 R >> endobj`
    );
    objects.push(
      `${contentObjId} 0 obj << /Length ${Buffer.byteLength(stream, 'utf8')} >> stream\n${stream}\nendstream endobj`
    );
  }

  objects[0] = '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj';
  objects[1] = `2 0 obj << /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >> endobj`;

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'utf8'));
    pdf += `${obj}\n`;
  }

  const xrefOffset = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  return Buffer.from(pdf, 'utf8');
}

/**
 * Generates a standards-compliant, multi-page-capable PDF 1.4 invoice buffer
 * for marketplace service invoices using pure Node.js (zero external dependencies).
 * Strictly read-only — uses stored invoice and payment records directly.
 */
export function buildMarketplaceInvoicePdf(
  invoice: MarketplaceInvoicePdfInput,
  payments: MarketplaceInvoicePdfPayment[] = []
): Buffer {
  const PAGE_TOP = 748;
  const PAGE_BOTTOM = 68;
  const MARGIN_X = 48;
  const RIGHT_X = 564;

  const pageStreams: string[][] = [[]];
  let pageIndex = 0;
  let y = PAGE_TOP;

  const addOp = (op: string) => {
    pageStreams[pageIndex].push(op);
  };

  const drawText = (
    text: string,
    x: number,
    posY: number,
    size = 9,
    bold = false,
    color = '0.06 0.09 0.16'
  ) => {
    const fontKey = bold ? '/F2' : '/F1';
    addOp(`BT ${fontKey} ${size} Tf ${color} rg 1 0 0 1 ${x} ${posY} Tm (${escapePdfText(text)}) Tj ET`);
  };

  const drawLine = (x1: number, y1: number, x2: number, y2: number, width = 0.6, color = '0.84 0.86 0.89') => {
    addOp(`${color} RG ${width} w ${x1} ${y1} m ${x2} ${y2} l S`);
  };

  const startNewPage = () => {
    pageStreams.push([]);
    pageIndex += 1;
    y = PAGE_TOP;
    drawText('MY LEGAL TEAM', MARGIN_X, y, 10, true, '0.08 0.13 0.24');
    drawText(`Invoice #: ${invoice.invoiceNumber} (continued)`, RIGHT_X - 210, y, 8, false, '0.39 0.45 0.55');
    y -= 10;
    drawLine(MARGIN_X, y, RIGHT_X, y, 0.7);
    y -= 20;
  };

  const ensureSpace = (needed: number) => {
    if (y - needed < PAGE_BOTTOM) {
      startNewPage();
    }
  };

  // --- Header ---
  drawText('MY LEGAL TEAM', MARGIN_X, y, 19, true, '0.08 0.13 0.24');
  drawText('MARKETPLACE SERVICE INVOICE', MARGIN_X, y - 16, 9, true, '0.02 0.45 0.55');

  const displayStatus = getDisplayInvoiceStatus(invoice);
  drawText(`STATUS: ${displayStatus}`, 368, y, 11, true, displayStatus === 'PAID' ? '0.04 0.45 0.26' : displayStatus === 'CANCELLED' ? '0.40 0.44 0.50' : '0.68 0.35 0.05');
  drawText(`Invoice #: ${invoice.invoiceNumber}`, 368, y - 15, 9, false);
  drawText(`Issued: ${formatShortDate(invoice.issuedAt)}`, 368, y - 28, 9, false);
  if (invoice.dueDate) {
    drawText(`Due Date: ${formatShortDate(invoice.dueDate)}`, 368, y - 41, 9, false);
  }
  if (invoice.bookingCode) {
    drawText(`Booking: ${invoice.bookingCode}`, 368, y - 54, 8, false, '0.39 0.45 0.55');
  }

  y -= 66;
  drawLine(MARGIN_X, y, RIGHT_X, y, 1, '0.08 0.13 0.24');
  y -= 18;

  // --- FROM & TO side-by-side (kept together) ---
  const fromLines: Array<{ text: string; bold?: boolean }> = [];
  wrapText(invoice.providerSnapshot?.name || 'Service Provider', 30).forEach((l) =>
    fromLines.push({ text: l, bold: true })
  );
  if (invoice.providerSnapshot?.address) {
    wrapText(invoice.providerSnapshot.address, 36).forEach((l) => fromLines.push({ text: l }));
  }
  if (invoice.providerSnapshot?.email) fromLines.push({ text: `Email: ${invoice.providerSnapshot.email}` });
  if (invoice.providerSnapshot?.phone) fromLines.push({ text: `Phone: ${invoice.providerSnapshot.phone}` });
  if (invoice.providerSnapshot?.gstin) fromLines.push({ text: `GSTIN: ${invoice.providerSnapshot.gstin}` });
  if (invoice.providerSnapshot?.taxId) fromLines.push({ text: `Tax ID: ${invoice.providerSnapshot.taxId}` });

  const toLines: Array<{ text: string; bold?: boolean }> = [];
  wrapText(invoice.customerSnapshot?.name || 'Customer', 30).forEach((l) =>
    toLines.push({ text: l, bold: true })
  );
  if (invoice.customerSnapshot?.companyName) {
    wrapText(invoice.customerSnapshot.companyName, 34).forEach((l) => toLines.push({ text: l }));
  }
  const toAddr = invoice.customerSnapshot?.billingAddress || invoice.customerSnapshot?.address;
  if (toAddr) {
    wrapText(toAddr, 36).forEach((l) => toLines.push({ text: l }));
  }
  if (invoice.customerSnapshot?.email) toLines.push({ text: `Email: ${invoice.customerSnapshot.email}` });
  if (invoice.customerSnapshot?.phone) toLines.push({ text: `Phone: ${invoice.customerSnapshot.phone}` });
  if (invoice.customerSnapshot?.gstin) toLines.push({ text: `GSTIN: ${invoice.customerSnapshot.gstin}` });

  drawText('FROM', MARGIN_X, y, 8, true, '0.39 0.45 0.55');
  drawText('TO (BILLED TO)', 316, y, 8, true, '0.39 0.45 0.55');
  y -= 13;

  const partyRows = Math.max(fromLines.length, toLines.length);
  for (let i = 0; i < partyRows; i++) {
    if (fromLines[i]) drawText(fromLines[i].text, MARGIN_X, y, fromLines[i].bold ? 10 : 8.5, Boolean(fromLines[i].bold));
    if (toLines[i]) drawText(toLines[i].text, 316, y, toLines[i].bold ? 10 : 8.5, Boolean(toLines[i].bold));
    y -= 12;
  }

  if (invoice.serviceName) {
    y -= 6;
    drawText(`Service: ${invoice.serviceName.slice(0, 90)}`, MARGIN_X, y, 9, true, '0.08 0.13 0.24');
    y -= 12;
  }

  y -= 8;
  drawLine(MARGIN_X, y, RIGHT_X, y, 0.8);
  y -= 16;

  // --- Line Items Header ---
  const drawTableHeader = () => {
    drawText('DESCRIPTION', MARGIN_X, y, 8.5, true, '0.20 0.25 0.33');
    drawText('QTY', 330, y, 8.5, true, '0.20 0.25 0.33');
    drawText('UNIT PRICE', 372, y, 8.5, true, '0.20 0.25 0.33');
    drawText('AMOUNT', 476, y, 8.5, true, '0.20 0.25 0.33');
    y -= 7;
    drawLine(MARGIN_X, y, RIGHT_X, y, 0.6);
    y -= 14;
  };

  drawTableHeader();

  for (const item of invoice.lineItems) {
    const descLines = wrapText(item.description || 'Service Item', 46);
    const rowHeight = Math.max(1, descLines.length) * 12 + 6;
    if (y - rowHeight < PAGE_BOTTOM) {
      startNewPage();
      drawTableHeader();
    }
    const qty = typeof item.quantity === 'number' ? item.quantity : 1;
    const unit = typeof item.unitPrice === 'number' ? item.unitPrice : item.amount / qty;
    drawText(descLines[0] || '', MARGIN_X, y, 9, false);
    drawText(String(qty), 334, y, 9, false);
    drawText(formatAmount(unit, invoice.currency), 372, y, 8.5, false);
    drawText(formatAmount(item.amount, invoice.currency), 476, y, 8.5, false);
    for (let i = 1; i < descLines.length; i++) {
      y -= 12;
      drawText(descLines[i], MARGIN_X, y, 8.5, false, '0.25 0.30 0.38');
    }
    y -= 16;
  }

  drawLine(MARGIN_X, y + 4, RIGHT_X, y + 4, 0.6);
  y -= 10;

  // --- Financial Totals (stored authoritative values) ---
  const paid = typeof invoice.amountPaid === 'number'
    ? invoice.amountPaid
    : invoice.status === 'PAID'
      ? invoice.totalAmount
      : 0;
  const outstanding = typeof invoice.outstandingAmount === 'number'
    ? invoice.outstandingAmount
    : Math.max(0, invoice.totalAmount - paid);

  const totalsRows: Array<{ label: string; value: string; bold?: boolean }> = [
    { label: 'Subtotal:', value: formatAmount(invoice.subtotal, invoice.currency) },
  ];
  if (typeof invoice.discountAmount === 'number' && invoice.discountAmount > 0) {
    totalsRows.push({ label: 'Discount:', value: `- ${formatAmount(invoice.discountAmount, invoice.currency)}` });
  }
  if (typeof invoice.taxAmount === 'number' && (invoice.taxAmount > 0 || (invoice.taxRate ?? 0) > 0)) {
    const rateSuffix = (invoice.taxRate ?? 0) > 0 ? ` (${invoice.taxRate}%)` : '';
    totalsRows.push({ label: `Tax${rateSuffix}:`, value: formatAmount(invoice.taxAmount, invoice.currency) });
  }
  totalsRows.push({ label: 'Total Amount:', value: formatAmount(invoice.totalAmount, invoice.currency), bold: true });
  totalsRows.push({ label: 'Amount Paid:', value: formatAmount(paid, invoice.currency) });
  totalsRows.push({ label: 'Balance Due:', value: formatAmount(outstanding, invoice.currency), bold: true });

  ensureSpace(totalsRows.length * 16 + 16);
  for (const row of totalsRows) {
    if (row.label === 'Total Amount:') {
      drawLine(340, y + 10, RIGHT_X, y + 10, 0.7, '0.08 0.13 0.24');
    }
    drawText(row.label, 344, y, row.bold ? 9.5 : 9, Boolean(row.bold));
    drawText(row.value, 468, y, row.bold ? 9.5 : 9, Boolean(row.bold));
    y -= 15;
  }

  // --- Payment References (if stored) ---
  if (payments.length > 0) {
    ensureSpace(32);
    y -= 8;
    drawText('PAYMENT RECORDS', MARGIN_X, y, 8.5, true, '0.20 0.25 0.33');
    y -= 12;
    for (const p of payments) {
      ensureSpace(16);
      const parts = [
        `${formatAmount(p.amount, p.currency || invoice.currency)}`,
        `[${(p.status || '').toUpperCase()}]`,
        p.paymentMethod ? p.paymentMethod.replace(/_/g, ' ') : '',
        p.externalReference ? `Ref: ${p.externalReference}` : '',
        p.receiptNumber ? `Receipt: ${p.receiptNumber}` : '',
      ].filter(Boolean);
      const pLines = wrapText(parts.join(' | '), 90);
      for (const pl of pLines) {
        ensureSpace(13);
        drawText(pl, MARGIN_X, y, 8, false, '0.25 0.30 0.38');
        y -= 12;
      }
    }
  }

  // --- Notes & Payment Terms ---
  if (invoice.paymentTerms) {
    const termLines = wrapText(`Payment Terms: ${invoice.paymentTerms}`, 92);
    ensureSpace(termLines.length * 12 + 12);
    y -= 8;
    for (const line of termLines) {
      drawText(line, MARGIN_X, y, 8, false, '0.30 0.35 0.43');
      y -= 11;
    }
  }
  if (invoice.notes) {
    const noteLines = wrapText(`Notes: ${invoice.notes}`, 92);
    ensureSpace(noteLines.length * 12 + 12);
    y -= 4;
    for (const line of noteLines) {
      drawText(line, MARGIN_X, y, 8, false, '0.30 0.35 0.43');
      y -= 11;
    }
  }

  if (invoice.paidAt) {
    ensureSpace(16);
    y -= 4;
    drawText(`Paid Timestamp: ${formatDate(invoice.paidAt)}`, MARGIN_X, y, 8, false, '0.39 0.45 0.55');
  }

  // --- Footer on every page ---
  const totalPages = pageStreams.length;
  for (let i = 0; i < totalPages; i++) {
    const footerOps = [
      '0.84 0.86 0.89 RG 0.5 w 48 52 m 564 52 l S',
      `BT /F1 7.5 Tf 0.42 0.46 0.52 rg 1 0 0 1 48 39 Tm (${escapePdfText(
        'Computer-generated marketplace invoice issued by My Legal Team. Retain for your records.'
      )}) Tj ET`,
      `BT /F1 7.5 Tf 0.42 0.46 0.52 rg 1 0 0 1 516 39 Tm (${escapePdfText(
        `Page ${i + 1} of ${totalPages}`
      )}) Tj ET`,
    ];
    pageStreams[i].push(...footerOps);
  }

  return assembleMultiPagePdf(pageStreams.map((ops) => ops.join('\n')));
}

/**
 * Generates a standards-compliant, single-page PDF 1.4 invoice buffer
 * using pure Node.js (zero external PDF library dependencies).
 */
export function buildSubscriptionInvoicePdf(invoice: ISubscriptionInvoice): Buffer {
  const lines: Array<{ text: string; size: number; bold?: boolean; y: number; x?: number }> = [];

  const companyName = invoice.companySnapshot?.name || 'My Legal Team';
  lines.push({ text: companyName, size: 20, bold: true, y: 760 });
  lines.push({ text: 'SUBSCRIPTION TAX INVOICE / RECEIPT', size: 10, bold: true, y: 742 });

  if (invoice.companySnapshot?.website) {
    lines.push({ text: invoice.companySnapshot.website, size: 9, y: 726 });
  }
  if (invoice.companySnapshot?.email) {
    lines.push({ text: `Support: ${invoice.companySnapshot.email}`, size: 9, y: 713 });
  }
  if (invoice.companySnapshot?.address) {
    lines.push({ text: invoice.companySnapshot.address.slice(0, 90), size: 9, y: 700 });
  }
  if (invoice.companySnapshot?.gstin) {
    lines.push({ text: `GSTIN: ${invoice.companySnapshot.gstin}`, size: 9, y: 687 });
  }

  // Right-side status badge text
  lines.push({ text: `STATUS: ${invoice.status}`, size: 12, bold: true, x: 430, y: 760 });
  lines.push({ text: `Invoice #: ${invoice.invoiceNumber}`, size: 9, x: 380, y: 740 });
  lines.push({ text: `Issued: ${formatDate(invoice.issuedAt)}`, size: 9, x: 380, y: 726 });
  lines.push({ text: `Paid On: ${formatDate(invoice.paidAt)}`, size: 9, x: 380, y: 712 });

  // Customer Details
  lines.push({ text: 'BILLED TO', size: 10, bold: true, y: 650 });
  lines.push({ text: invoice.customerSnapshot.fullName, size: 11, bold: true, y: 634 });
  lines.push({ text: invoice.customerSnapshot.email, size: 9, y: 620 });
  if (invoice.customerSnapshot.companyName) {
    lines.push({ text: `Company: ${invoice.customerSnapshot.companyName}`, size: 9, y: 606 });
  }
  if (invoice.customerSnapshot.phone) {
    lines.push({ text: `Phone: ${invoice.customerSnapshot.phone}`, size: 9, y: 592 });
  }

  // Transaction Details
  lines.push({ text: 'TRANSACTION DETAILS', size: 10, bold: true, y: 556 });
  lines.push({ text: `Transaction ID: ${invoice.transactionId}`, size: 9, y: 540 });
  lines.push({
    text: `Payment Method: ${invoice.paymentMethod || 'Online Payment'}`,
    size: 9,
    y: 526,
  });
  if (invoice.subscriptionStartDate) {
    lines.push({
      text: `Subscription Start: ${formatDate(invoice.subscriptionStartDate)}`,
      size: 9,
      y: 512,
    });
  }
  if (invoice.subscriptionEndDate) {
    lines.push({
      text: `Subscription Expiry: ${formatDate(invoice.subscriptionEndDate)}`,
      size: 9,
      y: 498,
    });
  }

  // Line Items Header
  lines.push({ text: 'DESCRIPTION', size: 10, bold: true, y: 458 });
  lines.push({ text: 'CYCLE', size: 10, bold: true, x: 310, y: 458 });
  lines.push({ text: 'AMOUNT', size: 10, bold: true, x: 430, y: 458 });

  lines.push({ text: `${invoice.planName} Plan`, size: 10, y: 436 });
  lines.push({
    text: invoice.billingCycle === 'yearly' ? 'Yearly' : 'Monthly',
    size: 10,
    x: 310,
    y: 436,
  });
  lines.push({
    text: formatAmount(invoice.subtotal, invoice.currency),
    size: 10,
    x: 430,
    y: 436,
  });

  // Totals
  lines.push({ text: 'Subtotal:', size: 10, x: 330, y: 386 });
  lines.push({
    text: formatAmount(invoice.subtotal, invoice.currency),
    size: 10,
    x: 430,
    y: 386,
  });

  lines.push({
    text: invoice.taxRate > 0 ? `Tax (${invoice.taxRate}%):` : 'Tax:',
    size: 10,
    x: 330,
    y: 368,
  });
  lines.push({
    text: formatAmount(invoice.taxAmount, invoice.currency),
    size: 10,
    x: 430,
    y: 368,
  });

  lines.push({ text: 'TOTAL PAID:', size: 11, bold: true, x: 330, y: 344 });
  lines.push({
    text: formatAmount(invoice.totalAmount, invoice.currency),
    size: 11,
    bold: true,
    x: 430,
    y: 344,
  });

  // Footer
  lines.push({
    text: 'This is a computer-generated invoice issued upon verified payment confirmation.',
    size: 8,
    y: 96,
  });
  lines.push({
    text: 'No signature required. Retain for your billing records.',
    size: 8,
    y: 84,
  });

  const streamParts: string[] = [];
  // Horizontal rule dividers
  streamParts.push('0.85 0.84 0.82 RG 0.75 w');
  streamParts.push('48 672 m 564 672 l S');
  streamParts.push('48 474 m 564 474 l S');
  streamParts.push('48 450 m 564 450 l S');
  streamParts.push('48 418 m 564 418 l S');
  streamParts.push('325 358 m 564 358 l S');
  streamParts.push('48 118 m 564 118 l S');

  for (const item of lines) {
    const fontKey = item.bold ? '/F2' : '/F1';
    const x = item.x ?? 48;
    streamParts.push(
      `BT ${fontKey} ${item.size} Tf 0.03 0.03 0.03 rg 1 0 0 1 ${x} ${item.y} Tm (${escapePdfText(
        item.text
      )}) Tj ET`
    );
  }

  const streamContent = streamParts.join('\n');
  const objects: string[] = [
    '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj',
    '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj',
    '3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >> endobj',
    '4 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj',
    '5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >> endobj',
    `6 0 obj << /Length ${Buffer.byteLength(streamContent, 'utf8')} >> stream\n${streamContent}\nendstream endobj`,
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'utf8'));
    pdf += `${obj}\n`;
  }

  const xrefOffset = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  return Buffer.from(pdf, 'utf8');
}
