import type { Movimiento, TipoMovimiento, Fuente, ParsedRow } from '../types';
import { categorizarPorDescripcion } from './categorization';

interface BulkParsedRow extends ParsedRow {
  sugerida: boolean;
  error?: string;
  moneda?: 'ARS' | 'USD';
}

const HEADER_KEYWORDS = {
  fecha: ['fecha', 'date', 'día', 'dia'],
  descripcion: ['descripcion', 'descripción', 'concepto', 'detalle', 'comercio', 'merchant'],
  importe: ['importe', 'monto', 'precio', 'total', 'amount'],
  categoria: ['categoría', 'categoria', 'rubro', 'tipo'],
};

function detectSeparator(line: string): string {
  const counts: Record<string, number> = { '|': 0, '│': 0, ';': 0, '\t': 0 };
  for (const ch of line) {
    if (ch === '|') counts['|']++;
    if (ch === '│') counts['│']++;
    if (ch === ';') counts[';']++;
    if (ch === '\t') counts['\t']++;
  }
  const pipe = counts['|'] + counts['│'];
  if (pipe >= counts[';'] && pipe >= counts['\t'] && pipe > 0) return '│';
  if (counts[';'] >= pipe && counts[';'] >= counts['\t'] && counts[';'] > 0) return ';';
  if (counts['\t'] > 0) return '\t';
  return '│';
}

function isHeaderRow(parts: string[]): boolean {
  const joined = parts.join(' ').toLowerCase();
  const hasFecha = HEADER_KEYWORDS.fecha.some(k => joined.includes(k));
  const hasDesc = HEADER_KEYWORDS.descripcion.some(k => joined.includes(k));
  const hasImporte = HEADER_KEYWORDS.importe.some(k => joined.includes(k));
  return (hasFecha || hasDesc || hasImporte) && parts.length >= 2;
}

function normalizeImporte(str: string): { amount: number; moneda: 'ARS' | 'USD' } | null {
  let s = str.replace(/[\$\s]/g, '').trim();
  if (!s) return null;

  // Detect USD amounts: "USD1,9" or "USD 1,9"
  let moneda: 'ARS' | 'USD' = 'ARS';
  const usdMatch = s.match(/^USD\s*([\d.,]+)$/i);
  if (usdMatch) {
    moneda = 'USD';
    s = usdMatch[1];
  }

  // If it's a plain integer with no separators and < 1000, treat as miles (only ARS)
  if (moneda === 'ARS' && /^\d{1,3}$/.test(s)) {
    const n = parseInt(s);
    if (n < 1000) return { amount: n * 1000, moneda };
    return { amount: n, moneda };
  }

  const hasArgentineDecimal = /\d{1,3}(\.\d{3})*,\d{1,2}$/.test(s);
  if (hasArgentineDecimal) {
    s = s.replace(/\./g, '').replace(',', '.');
  } else if (s.includes(',')) {
    if (/,\d{2}$/.test(s)) {
      s = s.replace(/,/g, '.');
    } else {
      s = s.replace(/,/g, '');
    }
  }

  const num = parseFloat(s);
  if (isNaN(num) || num <= 0) return null;
  return { amount: num, moneda };
}

function normalizeFecha(str: string): string | null {
  const s = str.trim();

  const isoMatch = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (isoMatch) {
    const [, y, m, d] = isoMatch;
    return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  }

  const argMatch = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
  if (argMatch) {
    const [, d, m, y] = argMatch;
    return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  }

  const shortMatch = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2})$/);
  if (shortMatch) {
    const [, d, m, y] = shortMatch;
    const year = parseInt(y) > 50 ? 1900 + parseInt(y) : 2000 + parseInt(y);
    return `${year}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  }

  return null;
}

export function parseBulkText(
  text: string,
  defaultFecha: string,
  defaultFuente: Fuente
): { rows: BulkParsedRow[]; errors: string[] } {
  // Normalize: replace │ with |, then split concatenated entries by inserting newlines before dates
  let normalized = text.replace(/│/g, '|');
  normalized = normalized.replace(/(\d{2}\/\d{2}\/\d{4})/g, '\n$1');
  const lines = normalized.split('\n').map(l => l.trim()).filter(l => l.length > 0);
  const rows: BulkParsedRow[] = [];
  const errors: string[] = [];

  if (lines.length === 0) return { rows, errors };

  const separator = detectSeparator(lines[0]) === '│' ? '|' : detectSeparator(lines[0]);
  let startIdx = 0;

  if (lines.length > 0) {
    const firstParts = lines[0].split(separator).map(p => p.trim());
    if (isHeaderRow(firstParts)) {
      startIdx = 1;
    }
  }

  for (let i = startIdx; i < lines.length; i++) {
    const line = lines[i];
    const parts = line.split(separator).map(p => p.trim()).filter(p => p.length > 0);

    if (parts.length < 2) {
      errors.push(`Línea ${i + 1}: formato no reconocido`);
      continue;
    }

    let fecha: string | null = null;
    let descripcion = '';
    let importe: number | null = null;
    let moneda: 'ARS' | 'USD' = 'ARS';
    let categoria = '';
    let sugerida = false;

    // Try to detect structure
    if (parts.length === 2) {
      // Simple: "Coto 85400"
      descripcion = parts[0];
      const r = normalizeImporte(parts[1]);
      importe = r?.amount ?? null;
      moneda = r?.moneda ?? 'ARS';
      fecha = defaultFecha;
      categoria = categorizarPorDescripcion(descripcion);
      sugerida = true;
    } else if (parts.length === 3) {
      // Could be: fecha | desc | importe  OR  desc | importe | categoria
      const firstIsDate = normalizeFecha(parts[0]) !== null;
      if (firstIsDate) {
        fecha = normalizeFecha(parts[0]);
        descripcion = parts[1];
        const r = normalizeImporte(parts[2]);
        importe = r?.amount ?? null;
        moneda = r?.moneda ?? 'ARS';
        categoria = categorizarPorDescripcion(descripcion);
        sugerida = true;
      } else {
        descripcion = parts[0];
        const r = normalizeImporte(parts[1]);
        importe = r?.amount ?? null;
        moneda = r?.moneda ?? 'ARS';
        categoria = parts[2];
        fecha = defaultFecha;
      }
    } else if (parts.length >= 4) {
      // fecha | desc | importe | categoria
      fecha = normalizeFecha(parts[0]) || defaultFecha;
      descripcion = parts[1];
      const r = normalizeImporte(parts[2]);
      importe = r?.amount ?? null;
      moneda = r?.moneda ?? 'ARS';
      const catCandidate = parts[3];
      const knownCategories = [
        'Alimentación', 'Educación', 'Hogar', 'Ocio', 'Otros',
        'Salud', 'Servicios', 'Talleres', 'Viajes',
      ];
      if (knownCategories.some(c => c.toLowerCase() === catCandidate.toLowerCase())) {
        categoria = knownCategories.find(c => c.toLowerCase() === catCandidate.toLowerCase())!;
      } else {
        categoria = categorizarPorDescripcion(descripcion);
        sugerida = true;
      }
    }

    if (!fecha) fecha = defaultFecha;

    // Clean description: remove C.XX/XX patterns and extra spaces
    if (descripcion) {
      descripcion = descripcion
        .replace(/C\.\d+\/\d+/g, '')
        .replace(/\s+/g, ' ')
        .trim();
    }

    let error: string | undefined;
    if (!descripcion) error = 'Descripción faltante';
    if (!importe || importe <= 0) error = 'Importe inválido';

    rows.push({
      fecha: fecha || defaultFecha,
      descripcion,
      importe: importe || 0,
      tipo: 'gasto',
      categoria: categoria || 'Otros',
      fuente: defaultFuente,
      sugerida,
      raw: {},
      error,
      moneda,
    });
  }

  return { rows, errors };
}

export function bulkRowsToMovimientos(rows: BulkParsedRow[], source: string): Movimiento[] {
  return rows
    .filter(r => !r.error)
    .map((row, i) => ({
      id: `bulk-${Date.now()}-${i}-${Math.random().toString(36).substring(2, 9)}`,
      fecha: row.fecha,
      tipo: row.tipo as TipoMovimiento,
      descripcion: row.descripcion,
      importe: row.importe,
      categoria: row.categoria,
      fuente: row.fuente,
      archivoOrigen: source,
      creadoEn: new Date().toISOString(),
      moneda: row.moneda || 'ARS',
    }));
}
