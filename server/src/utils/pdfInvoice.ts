import type { ISubscriptionInvoice } from '../models/subscriptionPayment.model.js';

function escapePdfText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)')
    .replace(/[^\x20-\x7E]/g, ' ');
}

function formatAmount(amount: number, currency: string): string {
  return `${currency.toUpperCase()} ${amount.toLocaleString('en-IN', {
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
