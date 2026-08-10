import type { Movimiento } from '../types';

export function exportToCSV(movimientos: Movimiento[]): void {
  const headers = ['fecha', 'descripcion', 'categoria', 'fuente', 'tipo', 'importe'];
  const rows = movimientos.map(m => [
    m.fecha,
    `"${m.descripcion.replace(/"/g, '""')}"`,
    m.categoria,
    m.fuente,
    m.tipo,
    m.importe.toFixed(2),
  ]);

  const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  downloadBlob(blob, `gastos-familiares-${new Date().toISOString().split('T')[0]}.csv`);
}

export function exportBackup(movimientos: Movimiento[], categorias: unknown[], archivos: unknown[]): void {
  const data = {
    version: 1,
    fecha: new Date().toISOString(),
    movimientos,
    categorias,
    archivos,
  };

  const json = JSON.stringify(data, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  downloadBlob(blob, `gastos-familiares-backup-${new Date().toISOString().split('T')[0]}.json`);
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
