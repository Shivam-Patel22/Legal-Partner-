import * as XLSX from 'xlsx';
import JSZip from 'jszip';

export type ExportFormat = 'csv' | 'xlsx' | 'pdf';

export interface ExportColumn {
  key: string;
  header: string;
}

function escapeCsvCell(val: unknown): string {
  const s = val === null || val === undefined ? '' : String(val);
  if (/[",\r\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function escapePdfText(text: string): string {
  return text
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

/**
 * Generates a clean, valid PDF 1.4 multi-page tabular report without external native dependencies.
 */
function buildSimplePdfBuffer(title: string, columns: ExportColumn[], rows: Record<string, unknown>[]): Buffer {
  const linesPerPage = 44;
  const headerLine = columns.map((c) => c.header.slice(0, 18).padEnd(18)).join(' | ');
  const sepLine = '-'.repeat(Math.min(115, headerLine.length));

  const dataLines = rows.map((r) =>
    columns
      .map((c) => {
        const raw = r[c.key];
        const str = raw === null || raw === undefined ? '' : String(raw);
        return str.replace(/\s+/g, ' ').slice(0, 18).padEnd(18);
      })
      .join(' | ')
  );

  const pages: string[][] = [];
  for (let i = 0; i < Math.max(1, dataLines.length); i += linesPerPage) {
    const slice = dataLines.slice(i, i + linesPerPage);
    pages.push([
      `${title} (Generated ${new Date().toISOString().slice(0, 10)})`,
      headerLine,
      sepLine,
      ...(slice.length > 0 ? slice : ['No records matched export criteria.']),
    ]);
  }

  // Build PDF objects: 1=Catalog, 2=Pages, 3=Font, then pairs of Page + Content
  const objects: string[] = [];
  const pageObjNums: number[] = [];

  for (let p = 0; p < pages.length; p++) {
    const pageObjNum = 4 + p * 2;
    const contentObjNum = pageObjNum + 1;
    pageObjNums.push(pageObjNum);

    const textOps = pages[p]
      .map((line, idx) => {
        const y = 760 - idx * 15;
        return `BT /F1 8 Tf 36 ${y} Td (${escapePdfText(line.slice(0, 115))}) Tj ET`;
      })
      .join('\n');

    objects.push(
      `${pageObjNum} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R >> >> /Contents ${contentObjNum} 0 R >>\nendobj\n`
    );
    objects.push(
      `${contentObjNum} 0 obj\n<< /Length ${Buffer.byteLength(textOps, 'utf8')} >>\nstream\n${textOps}\nendstream\nendobj\n`
    );
  }

  const header = '%PDF-1.4\n';
  const catalog = '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n';
  const pagesObj = `2 0 obj\n<< /Type /Pages /Kids [${pageObjNums.map((n) => `${n} 0 R`).join(' ')}] /Count ${pageObjNums.length} >>\nendobj\n`;
  const fontObj = '3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>\nendobj\n';

  const allObjs = [catalog, pagesObj, fontObj, ...objects];
  const offsets: number[] = [];
  let body = header;
  for (const obj of allObjs) {
    offsets.push(Buffer.byteLength(body, 'utf8'));
    body += obj;
  }

  const xrefOffset = Buffer.byteLength(body, 'utf8');
  let xref = `xref\n0 ${allObjs.length + 1}\n0000000000 65535 f \n`;
  for (const off of offsets) {
    xref += `${String(off).padStart(10, '0')} 00000 n \n`;
  }
  const trailer = `trailer\n<< /Size ${allObjs.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  return Buffer.from(body + xref + trailer, 'utf8');
}

export function buildExportBuffer(params: {
  title: string;
  format: ExportFormat;
  columns: ExportColumn[];
  rows: Record<string, unknown>[];
}): { buffer: Buffer; contentType: string; extension: string } {
  const { title, format, columns, rows } = params;

  if (format === 'csv') {
    const headerRow = columns.map((c) => escapeCsvCell(c.header)).join(',');
    const bodyRows = rows.map((r) => columns.map((c) => escapeCsvCell(r[c.key])).join(','));
    const csv = `\uFEFF${[headerRow, ...bodyRows].join('\r\n')}`;
    return {
      buffer: Buffer.from(csv, 'utf8'),
      contentType: 'text/csv; charset=utf-8',
      extension: 'csv',
    };
  }

  if (format === 'xlsx') {
    const sheetData = rows.map((r) => {
      const obj: Record<string, unknown> = {};
      for (const c of columns) {
        obj[c.header] = r[c.key] ?? '';
      }
      return obj;
    });
    const ws = XLSX.utils.json_to_sheet(
      sheetData.length > 0 ? sheetData : [Object.fromEntries(columns.map((c) => [c.header, '']))]
    );
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, title.slice(0, 31));
    const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }) as Buffer;
    return {
      buffer: buf,
      contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      extension: 'xlsx',
    };
  }

  return {
    buffer: buildSimplePdfBuffer(title, columns, rows),
    contentType: 'application/pdf',
    extension: 'pdf',
  };
}

export async function buildDocumentsZipBuffer(
  docs: Array<{ fileName: string; contentBase64: string; folder?: string }>
): Promise<Buffer> {
  const zip = new JSZip();
  const usedNames = new Set<string>();

  for (const doc of docs) {
    const safeBase = doc.fileName.replace(/[\\/:*?"<>|\r\n]/g, '_').slice(0, 120) || 'document';
    const prefix = doc.folder ? `${doc.folder.replace(/[\\/:*?"<>|\r\n]/g, '_')}/` : '';
    let candidate = `${prefix}${safeBase}`;
    let counter = 1;
    while (usedNames.has(candidate)) {
      candidate = `${prefix}${counter++}_${safeBase}`;
    }
    usedNames.add(candidate);
    zip.file(candidate, Buffer.from(doc.contentBase64, 'base64'));
  }

  return zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
}
