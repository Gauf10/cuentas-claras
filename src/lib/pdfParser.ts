import * as pdfjsLib from 'pdfjs-dist';
import type { Movimiento, ParsedRow, ImportResult, Fuente } from '../types';
import { categorizarPorDescripcion } from './categorization';

pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`;

interface PdfLine {
  fecha: string;
  descripcion: string;
  importe: number;
  moneda: 'ARS' | 'USD';
  raw: string;
  cuotaActual?: number;
  cuotasTotal?: number;
}

function extractCuota(desc: string): { descripcion: string; cuotaActual?: number; cuotasTotal?: number } {
  // Match XX/YY pattern (e.g., "01/12", "03/06")
  const match = desc.match(/\b(\d{1,2})\/(\d{1,2})\b/);
  if (match) {
    const [, actual, total] = match;
    const a = parseInt(actual);
    const t = parseInt(total);
    if (a > 0 && t > 0 && a <= t) {
      return {
        descripcion: desc.replace(/\s*\d{1,2}\/\d{1,2}\s*/, ' ').replace(/\s+/g, ' ').trim(),
        cuotaActual: a,
        cuotasTotal: t,
      };
    }
  }
  return { descripcion: desc };
}

const MESES: Record<string, string> = {
  enero: '01', febrero: '02', marzo: '03', abril: '04',
  mayo: '05', junio: '06', julio: '07', agosto: '08',
  septiembre: '09', octubre: '10', noviembre: '11', diciembre: '12',
  ene: '01', feb: '02', mar: '03', abr: '04',
  may: '05', jun: '06', jul: '07', ago: '08',
  sep: '09', oct: '10', nov: '11', dic: '12',
};

function normalizeImporte(str: string): number {
  let s = str.replace(/[\$\s\*]/g, '').trim();
  if (!s) return 0;
  const hasArgentineDecimal = /\d{1,3}(\.\d{3})*,\d{1,2}$/.test(s);
  if (hasArgentineDecimal) {
    s = s.replace(/\./g, '').replace(',', '.');
  } else if (s.includes(',')) {
    s = /,\d{2}$/.test(s) ? s.replace(/,/g, '.') : s.replace(/,/g, '');
  }
  const num = parseFloat(s);
  return isNaN(num) ? 0 : Math.abs(num);
}

function normalizeFechaDDMMYY(str: string): string | null {
  const match = str.trim().match(/^(\d{1,2})-(\d{1,2})-(\d{2})$/);
  if (match) {
    const [, d, m, y] = match;
    const year = parseInt(y) > 50 ? 1900 + parseInt(y) : 2000 + parseInt(y);
    return `${year}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  }
  return null;
}

function normalizeFechaYYMonthDD(yearShort: string, monthName: string, day: string): string | null {
  const m = MESES[monthName.toLowerCase()];
  if (!m) return null;
  const year = parseInt(yearShort) > 50 ? 1900 + parseInt(yearShort) : 2000 + parseInt(yearShort);
  return `${year}-${m}-${day.padStart(2, '0')}`;
}

function isIgnoredLine(desc: string): boolean {
  const patterns = [
    /interes/i, /financiac/i, /percepc/i, /iibb/i, /iva/i,
    /total\s+consumo/i, /su\s+pago/i, /pago\s+m/i, /adelanto/i,
    /comision/i, /seguro/i, /cargo/i, /ajuste/i, /saldo\s+anterior/i,
    /dev\.?\s*imp/i, /total\s+a\s+pagar/i, /visa\s*garpa/i,
    /autopi/i, /sueldo/i, /transfer/i, /pago\s+de\s+tarjeta/i,
  ];
  return patterns.some(p => p.test(desc));
}

function extractTextFromPdf(pdf: pdfjsLib.PDFDocumentProxy): Promise<string[]> {
  const allLines: string[] = [];

  const pagePromises = Array.from({ length: pdf.numPages }, (_, i) =>
    pdf.getPage(i + 1).then(page => page.getTextContent())
  );

  return Promise.all(pagePromises).then(contents => {
    for (const content of contents) {
      const items = content.items as Array<{ str: string; transform: number[]; hasEOL?: boolean }>;

      // Sort by y descending (top of page = high y), then x ascending
      const sorted = items
        .filter(item => item.str.trim().length > 0)
        .sort((a, b) => b.transform[5] - a.transform[5] || a.transform[4] - b.transform[4]);

      if (sorted.length === 0) continue;

      const pageLines: string[][] = [];
      let currentLine: typeof sorted = [sorted[0]];

      for (let j = 1; j < sorted.length; j++) {
        const item = sorted[j];
        const prevY = currentLine[0].transform[5];
        const curY = item.transform[5];

        if (Math.abs(curY - prevY) <= 3) {
          // Same visual line - insert by x position
          let inserted = false;
          for (let k = 0; k < currentLine.length; k++) {
            if (item.transform[4] < currentLine[k].transform[4]) {
              currentLine.splice(k, 0, item);
              inserted = true;
              break;
            }
          }
          if (!inserted) currentLine.push(item);
        } else {
          pageLines.push(currentLine.map(it => it.str));
          currentLine = [item];
        }
      }
      pageLines.push(currentLine.map(it => it.str));

      for (const lineItems of pageLines) {
        allLines.push(lineItems.join(' '));
      }
    }

    return allLines;
  });
}

function parseGaliciaLines(lines: string[]): PdfLine[] {
  const result: PdfLine[] = [];
  let inDetalle = false;

  for (const raw of lines) {
    const line = raw.trim();

    // Section detection
    if (/DETALLE\s+DEL\s+CONSUMO/i.test(line)) { inDetalle = true; continue; }
    if (inDetalle && /Resumen\s+N/i.test(line)) { inDetalle = false; continue; }
    if (inDetalle && /TARJETA\s+\d+\s+Total/i.test(line)) { inDetalle = false; continue; }
    if (!inDetalle) continue;
    if (/^FECHA\s+REFERENCIA/i.test(line) || /^CUOTA\s+COMPROBANTE/i.test(line)) continue;

    // Match: DD-MM-YY rest
    const match = line.match(/^(\d{2}-\d{2}-\d{2})\s+(.+)/);
    if (!match) continue;

    const [, fechaStr, rest] = match;
    const fecha = normalizeFechaDDMMYY(fechaStr);
    if (!fecha) continue;

    // Check for USD transaction: ... USD 2,30 351007 2,30
    const usdMatch = rest.match(/^(.*?)\s+USD\s+([\d.,]+)\s+(\d+)\s+([\d.,]+)\s*$/);
    if (usdMatch) {
      const [, descPart, _usdAmount, _ref, arsAmountStr] = usdMatch;
      const importe = normalizeImporte(arsAmountStr);
      if (importe === 0) continue;
      const { descripcion, cuotaActual, cuotasTotal } = extractCuota(descPart.replace(/\s+/g, ' ').trim());
      if (!descripcion || descripcion.length < 2 || isIgnoredLine(descripcion)) continue;
      result.push({ fecha, descripcion, importe, moneda: 'USD', raw: line, cuotaActual, cuotasTotal });
      continue;
    }

    // ARS transaction: ... 33.550,00 or ... -3.300,00
    const amountMatches = rest.match(/(-?\d[\d.,]*)/g);
    if (!amountMatches || amountMatches.length === 0) continue;

    const lastAmount = amountMatches[amountMatches.length - 1];
    const importe = normalizeImporte(lastAmount);
    if (importe === 0) continue;

    // Description: everything before ref number (digits with no comma/dot, i.e. not amount)
    let descripcion = '';
    const descMatch = rest.match(/^(.*?)(?:\s+USD|\s+\d{5,}|\s+-?\d[\d.,]+\s*$)/);
    if (descMatch) {
      descripcion = descMatch[1].trim();
    } else {
      descripcion = rest.trim();
    }

    // Clean description
    const rawDesc = descripcion.replace(/\s+/g, ' ').trim();
    const { descripcion: cleanDesc, cuotaActual, cuotasTotal } = extractCuota(rawDesc);
    if (!cleanDesc || cleanDesc.length < 2 || isIgnoredLine(cleanDesc)) continue;

    result.push({ fecha, descripcion: cleanDesc, importe, moneda: 'ARS', raw: line, cuotaActual, cuotasTotal });
  }
  return result;
}

function parseSantanderLines(lines: string[]): PdfLine[] {
  const result: PdfLine[] = [];

  // Santander format: YY Month DD  REF *  DESCRIPTION  AMOUNT
  // Examples:
  //   26 Julio   05 754255 *  MERPAGO*SHENGZHONGYAN                                     17.880,00
  //   26 Mayo    20 194323 *  TICKETERA ARGENTINA         C.02/03                       39.000,00
  //   26 Julio   05 000001 K  AUTOPISTAS URBAN 000000000844504                           4.431,95
  //   26 Junio   09 323340 *  IVA COMPRAS NET      C.02/03                                416,41

  const txRegex = /^(\d{2})\s+(\w+)\s+(\d{1,2})\s+(\d+)\s+[K*]\s+(.+?)\s{2,}([\d.,*-]+)\s*$/;

  let lastFecha = '';

  for (const raw of lines) {
    const line = raw.trim();
    if (line.length === 0) continue;

    // Skip known non-transaction lines
    if (/Santander\s*R/i.test(line)) continue;
    if (/^Fecha\s+Comprobante/i.test(line)) continue;
    if (/EL\s+PRESENTE\s+ES\s+COPIA/i.test(line)) continue;
    if (/^SALDO\s+ANTERIOR/i.test(line)) continue;
    if (/^PAGO\s+MINIMO/i.test(line)) continue;
    if (/^Le\s+recordamos/i.test(line)) continue;
    if (/^IVA:\s+CONSUMIDOR/i.test(line)) continue;
    if (/^CIERRE\s+/i.test(line)) continue;
    if (/^Prox\.?\s*Cierre/i.test(line)) continue;
    if (/^Los\s+saldos\s+en\s+moneda/i.test(line)) continue;
    if (/^En\s+Santander/i.test(line)) continue;
    if (/^NO\s+RENOVAC/i.test(line)) continue;
    if (/^El\s+pago\s+m/i.test(line)) continue;
    if (/^Usted\s+puede/i.test(line)) continue;
    if (/^Los\s+consumos\s+en\s+d/i.test(line)) continue;
    if (/^Los\s+intereses/i.test(line)) continue;
    if (/^Tasa\s+de\s+financiac/i.test(line)) continue;
    if (/^ADELANTO\s+DE\s+EFECTIVO/i.test(line)) continue;
    if (/^Tarjeta\s+\d+\s+Total/i.test(line)) continue;
    if (/^Resumen\s+N/i.test(line)) continue;
    if (/^SUPERCLUB/i.test(line)) continue;
    if (/^Grupo:/i.test(line)) continue;
    if (/^Cuenta:/i.test(line)) continue;
    if (/^Sucursal:/i.test(line)) continue;
    if (/^AMERICAN\s+EXPRESS/i.test(line)) continue;
    if (/^ATENCION/i.test(line)) continue;
    if (/^Express\s+Plan/i.test(line)) continue;
    if (/^Cuotas\s+a\s+vencer/i.test(line)) continue;
    if (/^Los\s+adelantos/i.test(line)) continue;
    if (/^El\s+monto\s+de\s+IVA/i.test(line)) continue;
    if (/^DEBITAREMOS/i.test(line)) continue;
    if (/USTED\s+DISPONE/i.test(line)) continue;
    if (/Novedades\s+sobre/i.test(line)) continue;
    if (/Respondiendo/i.test(line)) continue;
    if (/exclusivo\s+criterio/i.test(line)) continue;
    if (/A\s+partir\s+de\s+la\s+comunicaci/i.test(line)) continue;
    if (/La\s+comisi/i.test(line)) continue;
    if (/hasta\s+el\s+d/i.test(line)) continue;
    if (/conforme\s+a\s+la\s+tasa/i.test(line)) continue;
    if (/Si\s+Usted\s+es\s+Monotributista/i.test(line)) continue;
    if (/La\s+tasa\s+de\s+Interes/i.test(line)) continue;
    if (/A\s+trav/i.test(line)) continue;
    if (/Composici/i.test(line)) continue;
    if (/Por\s+motivos/i.test(line)) continue;
    if (/SU\s+PAGO/i.test(line)) continue;
    if (/CFTEA/i.test(line)) continue;
    if (/Cierre\s+Ant/i.test(line)) continue;
    if (/SCHINDLER/i.test(line)) continue;
    if (/ELPIDIO/i.test(line)) continue;
    if (/CAPITAL\s+FEDERAL/i.test(line)) continue;
    if (/^_\+/i.test(line)) continue;
    if (/^Tasa\s+Anual\s+Ponderada/i.test(line)) continue;

    // Try matching transaction line
    const match = txRegex.exec(line);
    if (match) {
      const [, yearShort, monthName, day, _ref, descPart, amountStr] = match;
      const fecha = normalizeFechaYYMonthDD(yearShort, monthName, day);
      if (!fecha) continue;

      const importe = normalizeImporte(amountStr);
      if (importe === 0) continue;

      const rawDesc = descPart
        .replace(/\*\s*$/, '')
        .replace(/C\.\d+\/\d+/g, '')
        .replace(/\d+\s+Cuotas?/g, '')
        .replace(/\s+/g, ' ')
        .trim();

      const { descripcion, cuotaActual, cuotasTotal } = extractCuota(rawDesc);
      if (!descripcion || descripcion.length < 2 || isIgnoredLine(descripcion)) continue;

      result.push({ fecha, descripcion, importe, moneda: 'ARS', raw: line, cuotaActual, cuotasTotal });
      lastFecha = fecha;
      continue;
    }

    // Try matching continuation line (no year/month/day, just desc + amount on far right)
    // Example: 05 000001 K  AUTOPISTAS URBAN 000000000844504  4.431,95
    if (lastFecha) {
      const contMatch = line.match(/^\d{1,2}\s+\d+\s+[K*]\s+(.+?)\s{2,}([\d.,*-]+)\s*$/);
      if (contMatch) {
        const [, descPart, amountStr] = contMatch;
        const importe = normalizeImporte(amountStr);
        if (importe === 0) continue;

        const rawDesc = descPart
          .replace(/\*\s*$/, '')
          .replace(/C\.\d+\/\d+/g, '')
          .replace(/\s+/g, ' ')
          .trim();

        const { descripcion, cuotaActual, cuotasTotal } = extractCuota(rawDesc);
        if (!descripcion || descripcion.length < 2 || isIgnoredLine(descripcion)) continue;
        result.push({ fecha: lastFecha, descripcion, importe, moneda: 'ARS', raw: line, cuotaActual, cuotasTotal });
      }
    }
  }

  return result;
}

function detectBank(lines: string[]): 'galicia' | 'santander' | 'unknown' {
  // Check all lines joined - bank identifier might span multiple items
  const allText = lines.join(' ');
  if (/DETALLE\s+DEL\s+CONSUMO/i.test(allText)) return 'galicia';
  if (/Santander/i.test(allText)) return 'santander';
  // Check individual lines too
  for (const line of lines) {
    if (/Santander/i.test(line)) return 'santander';
  }
  return 'unknown';
}

export async function parsePdfFile(file: File): Promise<ImportResult> {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;

  const lines = await extractTextFromPdf(pdf);
  const bank = detectBank(lines);

  console.log(`[PDF] Bank detected: ${bank}`);
  console.log(`[PDF] Total lines extracted: ${lines.length}`);
  console.log(`[PDF] First 20 lines:`, lines.slice(0, 20));

  let parsed: PdfLine[];
  if (bank === 'galicia') {
    parsed = parseGaliciaLines(lines);
  } else if (bank === 'santander') {
    parsed = parseSantanderLines(lines);
  } else {
    // Try both
    parsed = parseGaliciaLines(lines);
    if (parsed.length === 0) {
      parsed = parseSantanderLines(lines);
    }
  }

  const rows: ParsedRow[] = parsed.map(line => ({
    fecha: line.fecha,
    descripcion: line.descripcion,
    importe: line.importe,
    tipo: 'gasto' as const,
    categoria: categorizarPorDescripcion(line.descripcion),
    fuente: 'Tarjeta' as Fuente,
    raw: { original: line.raw, bank, moneda: line.moneda },
    cuotaActual: line.cuotaActual,
    cuotasTotal: line.cuotasTotal,
  }));

  const gastos = rows.filter(r => r.tipo === 'gasto').length;

  const possibleDuplicates: ParsedRow[] = [];
  const seen = new Map<string, number>();
  for (const row of rows) {
    const key = `${row.fecha}-${row.importe}-${row.descripcion.toLowerCase().substring(0, 20)}`;
    if (seen.has(key)) possibleDuplicates.push(row);
    else seen.set(key, 1);
  }

  return {
    rows,
    totalRows: rows.length,
    gastos,
    ingresos: 0,
    ignorados: 0,
    duplicados: possibleDuplicates.length,
    possibleDuplicates,
  };
}

export function pdfMovimientosToImport(rows: ParsedRow[], fileName: string): Movimiento[] {
  return rows.map((row, i) => ({
    id: `pdf-${Date.now()}-${i}-${Math.random().toString(36).substring(2, 9)}`,
    fecha: row.fecha,
    tipo: row.tipo,
    descripcion: row.descripcion,
    importe: row.importe,
    categoria: row.categoria,
    fuente: row.fuente,
    archivoOrigen: fileName,
    creadoEn: new Date().toISOString(),
    cuotaActual: row.cuotaActual,
    cuotasTotal: row.cuotasTotal,
    moneda: (row.raw as any)?.moneda || 'ARS',
  }));
}
