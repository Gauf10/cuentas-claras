export type TipoMovimiento = 'gasto' | 'ingreso' | 'ignorado';

export type Fuente = 'Tarjeta' | 'Caja de ahorro' | 'Efectivo' | 'Manual';

export interface Movimiento {
  id: string;
  fecha: string; // ISO date string YYYY-MM-DD
  tipo: TipoMovimiento;
  descripcion: string;
  importe: number;
  categoria: string;
  fuente: Fuente;
  archivoOrigen?: string;
  creadoEn: string; // ISO datetime
  cuotaActual?: number;
  cuotasTotal?: number;
  moneda?: 'ARS' | 'USD';
}

export interface Categoria {
  id: string;
  nombre: string;
  activa: boolean;
  orden: number;
}

export interface ArchivoImportado {
  id: string;
  nombre: string;
  fechaImportacion: string;
  cantidadMovimientos: number;
  fuente: string;
}

export interface Filtros {
  año: number | null;
  mes: number | null;
  fechaDesde: string | null;
  fechaHasta: string | null;
  categorias: string[];
  fuentes: string[];
  tipo: TipoMovimiento | null;
  busqueda: string;
}

export interface ParsedRow {
  fecha: string;
  descripcion: string;
  importe: number;
  tipo: TipoMovimiento;
  categoria: string;
  fuente: Fuente;
  raw: Record<string, unknown>;
  cuotaActual?: number;
  cuotasTotal?: number;
}

export interface ImportResult {
  rows: ParsedRow[];
  totalRows: number;
  gastos: number;
  ingresos: number;
  ignorados: number;
  duplicados: number;
  possibleDuplicates: ParsedRow[];
}
