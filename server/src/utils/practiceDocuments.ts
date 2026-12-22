import type { IPracticeBillingDoc } from '../models/practice.model.js';

function escapePdf(text: string): string {
  return String(text || '')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)')
    .replace(/[^\x20-\x7E]/g, ' ');
}

function buildSimplePdf(title: string, subtitle: string, bodyLines: string[]): Buffer {
  const commands: string[] = [];
  commands.push(`BT /F2 17 Tf 0.04 0.04 0.04 rg 1 0 0 1 48 760 Tm (${escapePdf(title)}) Tj ET`);
  commands.push(`BT /F1 10 Tf 0.25 0.25 0.25 rg 1 0 0 1 48 742 Tm (${escapePdf(subtitle)}) Tj ET`);
  commands.push('0.82 0.80 0.77 RG 0.75 w 48 730 m 564 730 l S');

  let y = 708;
  for (const rawLine of bodyLines) {
    if (y < 52) break;
    const line = rawLine.slice(0, 96);
    commands.push(`BT /F1 10 Tf 0.05 0.05 0.05 rg 1 0 0 1 48 ${y} Tm (${escapePdf(line)}) Tj ET`);
    y -= 16;
  }

  commands.push('0.82 0.80 0.77 RG 0.5 w 48 44 m 564 44 l S');
  commands.push(
    'BT /F1 8 Tf 0.4 0.4 0.4 rg 1 0 0 1 48 30 Tm (Generated locally by My Legal Team — no cloud storage used.) Tj ET'
  );

  const stream = commands.join('\n');
  const objects = [
    '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj',
    '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj',
    '3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >> endobj',
    '4 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj',
    '5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >> endobj',
    `6 0 obj << /Length ${Buffer.byteLength(stream, 'utf8')} >> stream\n${stream}\nendstream endobj`,
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'utf8'));
    pdf += `${obj}\n`;
  }
  const xrefOffset = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  return Buffer.from(pdf, 'utf8');
}

export function buildPracticeBillingPdf(doc: IPracticeBillingDoc): Buffer {
  const title = `${doc.docType === 'INVOICE' ? 'SERVICE INVOICE' : 'SERVICE QUOTATION'} — ${doc.docNumber}`;
  const subtitle = `Issued: ${new Date(doc.issuedAt).toISOString().slice(0, 10)}${
    doc.dueDate ? `  |  Due: ${new Date(doc.dueDate).toISOString().slice(0, 10)}` : ''
  }`;
  const lines: string[] = [
    `Client: ${doc.customerName}`,
    ...(doc.customerEmail ? [`Email: ${doc.customerEmail}`] : []),
    ...(doc.customerAddress ? [`Address: ${doc.customerAddress}`] : []),
    '',
    'LINE ITEMS',
    '------------------------------------------------------------------------',
    ...doc.lineItems.map(
      (item) =>
        `${item.description.slice(0, 46)}  x${item.quantity} @ ${doc.currency} ${item.rate.toFixed(
          2
        )}  = ${doc.currency} ${item.amount.toFixed(2)}`
    ),
    '------------------------------------------------------------------------',
    `Subtotal: ${doc.currency} ${doc.subtotal.toFixed(2)}`,
    `Tax (${doc.taxRate}%): ${doc.currency} ${doc.taxAmount.toFixed(2)}`,
    `TOTAL: ${doc.currency} ${doc.totalAmount.toFixed(2)}`,
    ...(doc.notes ? ['', `Notes: ${doc.notes}`] : []),
  ];
  return buildSimplePdf(title, subtitle, lines);
}

export function buildReportPdf(title: string, subtitle: string, rows: string[]): Buffer {
  return buildSimplePdf(title, subtitle, rows);
}

export function buildTemplatePdf(
  title: string,
  values: Record<string, string>
): Buffer {
  const lines = Object.entries(values).flatMap(([key, val]) => [
    `${key.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase())}:`,
    `  ${String(val || '').trim() || '____________________________'}`,
    '',
  ]);
  return buildSimplePdf(title, `Prepared on ${new Date().toISOString().slice(0, 10)}`, lines);
}

export function toCsv(headers: string[], rows: Array<Array<string | number | null | undefined>>): string {
  const esc = (cell: string | number | null | undefined) => {
    const str = String(cell ?? '');
    if (/[",\r\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  return [headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\r\n');
}
