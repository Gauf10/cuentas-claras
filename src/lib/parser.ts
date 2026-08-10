import type { Movimiento, TipoMovimiento, Fuente, ParsedRow, ImportResult } from '../types';
import * as XLSX from 'xlsx';
import { categorizarPorDescripcion } from './categorization';

function normalizarFecha(fecha: string | number | Date): string {
  if (fecha instanceof Date) {
    return fecha.toISOString().split('T')[0];
  }

  if (typeof fecha === 'number') {
    const excelEpoch = new Date(1899, 11, 30);
    const date = new Date(excelEpoch.getTime() + fecha * 86400000);
    return date.toISOString().split('T')[0];
  }

  const str = String(fecha).trim();

  // ISO format: YYYY-MM-DD
  const isoMatch = str.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (isoMatch) {
    const [, y, m, d] = isoMatch;
    return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  }

  // DD/MM/YYYY or DD-MM-YYYY (Argentine format)
  const argMatch = str.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
  if (argMatch) {
    const [, d, m, y] = argMatch;
    return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  }

  // DD/MM/YY
  const shortMatch = str.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2})$/);
  if (shortMatch) {
    const [, d, m, y] = shortMatch;
    const year = parseInt(y) > 50 ? 1900 + parseInt(y) : 2000 + parseInt(y);
    return `${year}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  }

  // Try JS date parse as fallback
  const parsed = new Date(str);
  if (!isNaN(parsed.getTime())) {
    return parsed.toISOString().split('T')[0];
  }

  return str;
}

function normalizarImporte(valor: string | number): number {
  if (typeof valor === 'number') return Math.abs(valor);

  let str = String(valor).trim();

  // Remove currency symbols and spaces
  str = str.replace(/[\$\s]/g, '');

  // Detect Argentine format: 125.450,50 or -125.450,50
  // If has comma after digits with dots before, it's likely Argentine
  const hasArgentineDecimal = /\d{1,3}(\.\d{3})*,\d{1,2}$/.test(str);

  if (hasArgentineDecimal) {
    str = str.replace(/\./g, '').replace(',', '.');
  } else if (str.includes(',')) {
    // Could be 125,450.50 or just 125,50
    // If comma is followed by exactly 2 digits at end, it's decimal
    if (/,\d{2}$/.test(str)) {
      str = str.replace(/,/g, '.');
    } else {
      // It's a thousands separator
      str = str.replace(/,/g, '');
    }
  }

  const num = parseFloat(str);
  return isNaN(num) ? 0 : Math.abs(num);
}

function detectarTipoMovimiento(
  descripcion: string,
  _importe: number,
  headerHint?: string
): TipoMovimiento {
  const desc = descripcion.toLowerCase();
  const hint = (headerHint || '').toLowerCase();

  // Ignorado patterns
  const ignoradoPatrons = [
    /pago\s*de?\s*tarjeta/i,
    /transferencia\s*propia/i,
    /transferencia\s*entre\s*cuentas/i,
    /saldo\s*anterior/i,
    /ajuste/i,
    /anulaci[oó]n/i,
    /devoluci[oó]n/i,
    /transferencia\s*enviada\s*a/i,
  ];

  for (const p of ignoradoPatrons) {
    if (p.test(desc)) return 'ignorado';
  }

  // Check column header hint
  if (/egreso|débito|debito|salida/i.test(hint)) {
    return 'gasto';
  }
  if (/ingreso|cr[eé]dito|credito|acreditaci[oó]n/i.test(hint)) {
    return 'ingreso';
  }

  // Income patterns
  const ingresoPatrons = [
    /sueldo/i,
    /salario/i,
    /dep[oó]sito/i,
    /acreditaci[oó]n/i,
    /transferencia\s*recibida/i,
    /honorarios/i,
    /cr[eé]dito/i,
  ];

  for (const p of ingresoPatrons) {
    if (p.test(desc)) return 'ingreso';
  }

  // Default to gasto for debits
  const gastoPatrons = [
    /compra/i,
    /supermercado/i,
    /restaurant/i,
    /restaurante/i,
    /farmacia/i,
    /colegio/i,
    /débito/i,
    /debito/i,
    /pago/i,
  ];

  for (const p of gastoPatrons) {
    if (p.test(desc)) return 'gasto';
  }

  return 'gasto';
}

function detectarColumnas(headers: string[]): {
  fechaIdx: number;
  descripcionIdx: number;
  importeIdx: number;
  categoriaIdx: number;
  tipoIdx: number;
} {
  const fechaTerms = ['fecha', 'date', 'día', 'dia', 'periodo', 'period'];
  const importeTerms = ['monto', 'importe', 'cantidad', 'amount', 'egreso', 'total', 'débito', 'debito', 'crédito', 'credito', 'movimiento'];
  const descTerms = ['descripción', 'descripcion', 'concepto', 'detalle', 'comercio', 'merchant'];
  const catTerms = ['categoría', 'categoria', 'rubro', 'tipo', 'clase'];
  const tipoTerms = ['tipo'];

  const lowerHeaders = headers.map(h => h.toLowerCase().trim());

  let fechaIdx = -1;
  let descripcionIdx = -1;
  let importeIdx = -1;
  let categoriaIdx = -1;
  let tipoIdx = -1;

  for (let i = 0; i < lowerHeaders.length; i++) {
    const h = lowerHeaders[i];
    if (fechaIdx === -1 && fechaTerms.some(t => h.includes(t))) fechaIdx = i;
    if (descripcionIdx === -1 && descTerms.some(t => h.includes(t))) descripcionIdx = i;
    if (importeIdx === -1 && importeTerms.some(t => h.includes(t))) importeIdx = i;
    if (categoriaIdx === -1 && catTerms.some(t => h.includes(t))) categoriaIdx = i;
    if (tipoIdx === -1 && tipoTerms.some(t => h === t)) tipoIdx = i;
  }

  // Fallbacks
  if (fechaIdx === -1) fechaIdx = 0;
  if (descripcionIdx === -1) {
    for (let i = 0; i < lowerHeaders.length; i++) {
      if (i !== fechaIdx && i !== importeIdx) {
        descripcionIdx = i;
        break;
      }
    }
  }
  if (importeIdx === -1) {
    for (let i = lowerHeaders.length - 1; i >= 0; i--) {
      if (i !== fechaIdx && i !== descripcionIdx) {
        importeIdx = i;
        break;
      }
    }
  }

  return { fechaIdx, descripcionIdx, importeIdx, categoriaIdx, tipoIdx };
}

export function parseExcelFile(file: File): Promise<ImportResult> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1 });

        if (jsonData.length < 2) {
          reject(new Error('El archivo no contiene suficientes datos.'));
          return;
        }

        // Find header row (look for row with most non-empty cells in first 25 rows)
        let headerRowIdx = 0;
        let maxCells = 0;
        for (let i = 0; i < Math.min(25, jsonData.length); i++) {
          const row = jsonData[i];
          if (!Array.isArray(row)) continue;
          const cellCount = row.filter((c: unknown) => c !== null && c !== undefined && c !== '').length;
          if (cellCount > maxCells) {
            maxCells = cellCount;
            headerRowIdx = i;
          }
        }

        const headerRow = jsonData[headerRowIdx];
        if (!Array.isArray(headerRow)) {
          reject(new Error('No se pudo detectar la fila de encabezados.'));
          return;
        }
        const headers = headerRow.map((h: unknown) => String(h || ''));
        const cols = detectarColumnas(headers);

        const rows: ParsedRow[] = [];
        for (let i = headerRowIdx + 1; i < jsonData.length; i++) {
          const row = jsonData[i];
          if (!Array.isArray(row)) continue;
          if (row.every((c: unknown) => c === null || c === undefined || c === '')) continue;

          const fechaRaw = row[cols.fechaIdx];
          const descRaw = row[cols.descripcionIdx];
          const importeRaw = row[cols.importeIdx];
          const catRaw = cols.categoriaIdx >= 0 ? row[cols.categoriaIdx] : undefined;
          const tipoRaw = cols.tipoIdx >= 0 ? row[cols.tipoIdx] : undefined;

          if (importeRaw === null || importeRaw === undefined || importeRaw === '') continue;

          const fecha = normalizarFecha(fechaRaw as string | number | Date);
          const descripcion = String(descRaw || '').trim();
          const importe = normalizarImporte(importeRaw as string | number);

          if (importe === 0) continue;

          const tipoFromHint = tipoRaw ? String(tipoRaw) : '';
          const tipo = detectarTipoMovimiento(descripcion, importe, tipoFromHint);

          const categoria = catRaw
            ? String(catRaw).trim()
            : categorizarPorDescripcion(descripcion);

          // Determine source from filename hint or description
          let fuente: Fuente = 'Manual';
          const desc = descripcion.toLowerCase();
          if (/tarjeta|visa|master|amex|naranja|cabal/i.test(desc)) {
            fuente = 'Tarjeta';
          } else if (/caja|ahorro|cbu/i.test(desc)) {
            fuente = 'Caja de ahorro';
          } else if (/efectivo|cash/i.test(desc)) {
            fuente = 'Efectivo';
          }

          rows.push({
            fecha,
            descripcion,
            importe,
            tipo,
            categoria,
            fuente,
            raw: row as unknown as Record<string, unknown>,
          });
        }

        const gastos = rows.filter(r => r.tipo === 'gasto').length;
        const ingresos = rows.filter(r => r.tipo === 'ingreso').length;
        const ignorados = rows.filter(r => r.tipo === 'ignorado').length;

        // Detect duplicates
        const { duplicates, possibleDuplicates } = detectarDuplicados(rows);

        resolve({
          rows,
          totalRows: rows.length,
          gastos,
          ingresos,
          ignorados,
          duplicados: duplicates,
          possibleDuplicates,
        });
      } catch (err) {
        reject(new Error(`Error al procesar el archivo: ${err instanceof Error ? err.message : String(err)}`));
      }
    };
    reader.onerror = () => reject(new Error('No se pudo leer el archivo.'));
    reader.readAsArrayBuffer(file);
  });
}

function detectarDuplicados(rows: ParsedRow[]): {
  duplicates: number;
  possibleDuplicates: ParsedRow[];
} {
  const possibleDuplicates: ParsedRow[] = [];
  const seen = new Map<string, number>();

  for (const row of rows) {
    const key = `${row.fecha}-${row.importe}-${row.descripcion.toLowerCase().substring(0, 20)}`;
    if (seen.has(key)) {
      possibleDuplicates.push(row);
    } else {
      seen.set(key, 1);
    }
  }

  return {
    duplicates: possibleDuplicates.length,
    possibleDuplicates,
  };
}

export function movimientosToImport(rows: ParsedRow[], fileName: string): Movimiento[] {
  return rows.map((row, i) => ({
    id: `mov-${Date.now()}-${i}-${Math.random().toString(36).substring(2, 9)}`,
    fecha: row.fecha,
    tipo: row.tipo,
    descripcion: row.descripcion,
    importe: row.importe,
    categoria: row.categoria,
    fuente: row.fuente,
    archivoOrigen: fileName,
    creadoEn: new Date().toISOString(),
  }));
}
