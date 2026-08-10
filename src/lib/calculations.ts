import type { Movimiento, Filtros } from '../types';

export function filtrarMovimientos(movimientos: Movimiento[], filtros: Filtros): Movimiento[] {
  return movimientos.filter((m) => {
    // Período: año
    if (filtros.año) {
      const fechaMov = new Date(m.fecha);
      if (fechaMov.getFullYear() !== filtros.año) return false;
    }

    // Período: mes
    if (filtros.mes !== null && filtros.mes !== undefined) {
      const fechaMov = new Date(m.fecha);
      if (fechaMov.getMonth() + 1 !== filtros.mes) return false;
    }

    // Rango de fechas
    if (filtros.fechaDesde) {
      if (m.fecha < filtros.fechaDesde) return false;
    }
    if (filtros.fechaHasta) {
      if (m.fecha > filtros.fechaHasta) return false;
    }

    // Categorías
    if (filtros.categorias.length > 0) {
      if (!filtros.categorias.includes(m.categoria)) return false;
    }

    // Fuentes
    if (filtros.fuentes.length > 0) {
      if (!filtros.fuentes.includes(m.fuente)) return false;
    }

    // Tipo
    if (filtros.tipo) {
      if (m.tipo !== filtros.tipo) return false;
    }

    // Búsqueda por descripción
    if (filtros.busqueda) {
      const search = filtros.busqueda.toLowerCase();
      if (!m.descripcion.toLowerCase().includes(search)) return false;
    }

    return true;
  });
}

export function calcularKPIs(movimientos: Movimiento[]) {
  const gastos = movimientos.filter(m => m.tipo === 'gasto');
  const ingresos = movimientos.filter(m => m.tipo === 'ingreso');

  const totalGastos = gastos.reduce((sum, m) => sum + m.importe, 0);
  const totalIngresos = ingresos.reduce((sum, m) => sum + m.importe, 0);
  const balance = totalIngresos - totalGastos;

  // Calculate months in period
  const fechas = movimientos.map(m => new Date(m.fecha));
  let meses = 1;
  if (fechas.length > 1) {
    const minFecha = new Date(Math.min(...fechas.map(f => f.getTime())));
    const maxFecha = new Date(Math.max(...fechas.map(f => f.getTime())));
    meses = (maxFecha.getFullYear() - minFecha.getFullYear()) * 12 +
            (maxFecha.getMonth() - minFecha.getMonth()) + 1;
  }

  const promedioMensual = meses > 0 ? totalGastos / meses : totalGastos;

  return {
    totalGastos,
    totalIngresos,
    balance,
    promedioMensual,
  };
}

export function agruparPorCategoria(movimientos: Movimiento[]): Array<{
  categoria: string;
  total: number;
  porcentaje: number;
}> {
  const gastos = movimientos.filter(m => m.tipo === 'gasto');
  const totalGastos = gastos.reduce((sum, m) => sum + m.importe, 0);

  const mapa = new Map<string, number>();
  for (const m of gastos) {
    mapa.set(m.categoria, (mapa.get(m.categoria) || 0) + m.importe);
  }

  const resultado = Array.from(mapa.entries()).map(([categoria, total]) => ({
    categoria,
    total,
    porcentaje: totalGastos > 0 ? (total / totalGastos) * 100 : 0,
  }));

  resultado.sort((a, b) => b.total - a.total);
  return resultado;
}

export function agruparPorMes(movimientos: Movimiento[]): Array<{
  mes: string;
  mesLabel: string;
  gastos: number;
  ingresos: number;
  balance: number;
}> {
  const mapa = new Map<string, { gastos: number; ingresos: number }>();

  for (const m of movimientos) {
    const key = m.fecha.substring(0, 7); // YYYY-MM
    if (!mapa.has(key)) {
      mapa.set(key, { gastos: 0, ingresos: 0 });
    }
    const entry = mapa.get(key)!;
    if (m.tipo === 'gasto') entry.gastos += m.importe;
    if (m.tipo === 'ingreso') entry.ingresos += m.importe;
  }

  const MESES = [
    'Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun',
    'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic',
  ];

  const resultado = Array.from(mapa.entries())
    .map(([mes, { gastos, ingresos }]) => ({
      mes,
      mesLabel: (() => {
        const [, m] = mes.split('-');
        return MESES[parseInt(m) - 1] || mes;
      })(),
      gastos,
      ingresos,
      balance: ingresos - gastos,
    }))
    .sort((a, b) => a.mes.localeCompare(b.mes));

  return resultado;
}

export function formatMoney(amount: number): string {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-');
  return `${d}/${m}/${y}`;
}
