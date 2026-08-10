import type { Movimiento, Categoria, ArchivoImportado } from '../types';

const MOVIMIENTOS_BASE: Movimiento[] = [
  // Junio 2026
  { id: 'demo-1', fecha: '2026-06-01', tipo: 'ingreso', descripcion: 'Sueldo Juan', importe: 850000, categoria: 'Otros', fuente: 'Caja de ahorro', creadoEn: '2026-06-01T10:00:00Z' },
  { id: 'demo-2', fecha: '2026-06-02', tipo: 'ingreso', descripcion: 'Sueldo María', importe: 720000, categoria: 'Otros', fuente: 'Caja de ahorro', creadoEn: '2026-06-02T10:00:00Z' },
  { id: 'demo-3', fecha: '2026-06-05', tipo: 'gasto', descripcion: 'Supermercado Carrefour', importe: 125000, categoria: 'Alimentación', fuente: 'Tarjeta', creadoEn: '2026-06-05T12:00:00Z' },
  { id: 'demo-4', fecha: '2026-06-07', tipo: 'gasto', descripcion: 'Restaurante La Parrilla', importe: 45000, categoria: 'Ocio', fuente: 'Tarjeta', creadoEn: '2026-06-07T21:00:00Z' },
  { id: 'demo-5', fecha: '2026-06-10', tipo: 'gasto', descripcion: 'Electricidad Edenor', importe: 35000, categoria: 'Servicios', fuente: 'Caja de ahorro', creadoEn: '2026-06-10T08:00:00Z' },
  { id: 'demo-6', fecha: '2026-06-12', tipo: 'gasto', descripcion: 'Gas metrogas', importe: 18000, categoria: 'Servicios', fuente: 'Caja de ahorro', creadoEn: '2026-06-12T08:00:00Z' },
  { id: 'demo-7', fecha: '2026-06-14', tipo: 'gasto', descripcion: 'Farmacia Del Sol', importe: 12500, categoria: 'Salud', fuente: 'Efectivo', creadoEn: '2026-06-14T15:00:00Z' },
  { id: 'demo-8', fecha: '2026-06-15', tipo: 'gasto', descripcion: 'Cuota Colegio San Martín', importe: 95000, categoria: 'Educación', fuente: 'Caja de ahorro', creadoEn: '2026-06-15T09:00:00Z' },
  { id: 'demo-9', fecha: '2026-06-17', tipo: 'gasto', descripcion: 'Internet Fibertel', importe: 22000, categoria: 'Servicios', fuente: 'Caja de ahorro', creadoEn: '2026-06-17T08:00:00Z' },
  { id: 'demo-10', fecha: '2026-06-19', tipo: 'gasto', descripcion: 'Cine Village', importe: 8500, categoria: 'Ocio', fuente: 'Tarjeta', creadoEn: '2026-06-19T19:00:00Z' },
  { id: 'demo-11', fecha: '2026-06-20', tipo: 'gasto', descripcion: 'Supermercado Día', importe: 67000, categoria: 'Alimentación', fuente: 'Caja de ahorro', creadoEn: '2026-06-20T12:00:00Z' },
  { id: 'demo-12', fecha: '2026-06-22', tipo: 'gasto', descripcion: 'Taller de pintura', importe: 15000, categoria: 'Talleres', fuente: 'Efectivo', creadoEn: '2026-06-22T18:00:00Z' },
  { id: 'demo-13', fecha: '2026-06-24', tipo: 'gasto', descripcion: 'Limpieza semanal', importe: 12000, categoria: 'Hogar', fuente: 'Efectivo', creadoEn: '2026-06-24T10:00:00Z' },
  { id: 'demo-14', fecha: '2026-06-25', tipo: 'ignorado', descripcion: 'Transferencia a cuenta Mariana', importe: 50000, categoria: 'Otros', fuente: 'Caja de ahorro', creadoEn: '2026-06-25T11:00:00Z' },
  { id: 'demo-15', fecha: '2026-06-28', tipo: 'gasto', descripcion: 'Nautilus Hotel', importe: 180000, categoria: 'Viajes', fuente: 'Tarjeta', archivoOrigen: 'demo-junio.xlsx', creadoEn: '2026-06-28T14:00:00Z' },

  // Julio 2026
  { id: 'demo-16', fecha: '2026-07-01', tipo: 'ingreso', descripcion: 'Sueldo Juan', importe: 850000, categoria: 'Otros', fuente: 'Caja de ahorro', creadoEn: '2026-07-01T10:00:00Z' },
  { id: 'demo-17', fecha: '2026-07-02', tipo: 'ingreso', descripcion: 'Sueldo María', importe: 720000, categoria: 'Otros', fuente: 'Caja de ahorro', creadoEn: '2026-07-02T10:00:00Z' },
  { id: 'demo-18', fecha: '2026-07-03', tipo: 'gasto', descripcion: 'Supermercado Jumbo', importe: 145000, categoria: 'Alimentación', fuente: 'Tarjeta', creadoEn: '2026-07-03T12:00:00Z' },
  { id: 'demo-19', fecha: '2026-07-05', tipo: 'gasto', descripcion: 'Restaurant Sushi Roll', importe: 32000, categoria: 'Ocio', fuente: 'Tarjeta', creadoEn: '2026-07-05T21:00:00Z' },
  { id: 'demo-20', fecha: '2026-07-07', tipo: 'gasto', descripcion: 'Gas metrogas', importe: 15000, categoria: 'Servicios', fuente: 'Caja de ahorro', creadoEn: '2026-07-07T08:00:00Z' },
  { id: 'demo-21', fecha: '2026-07-08', tipo: 'gasto', descripcion: 'Spotify Premium', importe: 1500, categoria: 'Servicios', fuente: 'Tarjeta', creadoEn: '2026-07-08T10:00:00Z' },
  { id: 'demo-22', fecha: '2026-07-09', tipo: 'gasto', descripcion: 'Netflix', importe: 5000, categoria: 'Servicios', fuente: 'Tarjeta', creadoEn: '2026-07-09T10:00:00Z' },
  { id: 'demo-23', fecha: '2026-07-10', tipo: 'gasto', descripcion: 'Electricidad Edenor', importe: 42000, categoria: 'Servicios', fuente: 'Caja de ahorro', creadoEn: '2026-07-10T08:00:00Z' },
  { id: 'demo-24', fecha: '2026-07-12', tipo: 'gasto', descripcion: 'Supermercado Carrefour', importe: 98000, categoria: 'Alimentación', fuente: 'Tarjeta', creadoEn: '2026-07-12T12:00:00Z' },
  { id: 'demo-25', fecha: '2026-07-14', tipo: 'gasto', descripcion: 'Odontólogo Dr. López', importe: 28000, categoria: 'Salud', fuente: 'Efectivo', creadoEn: '2026-07-14T15:00:00Z' },
  { id: 'demo-26', fecha: '2026-07-15', tipo: 'gasto', descripcion: 'Cuota Colegio San Martín', importe: 95000, categoria: 'Educación', fuente: 'Caja de ahorro', creadoEn: '2026-07-15T09:00:00Z' },
  { id: 'demo-27', fecha: '2026-07-16', tipo: 'gasto', descripcion: 'Curso de inglés', importe: 25000, categoria: 'Educación', fuente: 'Caja de ahorro', creadoEn: '2026-07-16T18:00:00Z' },
  { id: 'demo-28', fecha: '2026-07-18', tipo: 'gasto', descripcion: 'Supermercado Día', importe: 72000, categoria: 'Alimentación', fuente: 'Caja de ahorro', creadoEn: '2026-07-18T12:00:00Z' },
  { id: 'demo-29', fecha: '2026-07-19', tipo: 'gasto', descripcion: 'Recital Spinetta', importe: 18000, categoria: 'Ocio', fuente: 'Tarjeta', creadoEn: '2026-07-19T22:00:00Z' },
  { id: 'demo-30', fecha: '2026-07-20', tipo: 'gasto', descripcion: 'Taller de cerámica', importe: 12000, categoria: 'Talleres', fuente: 'Efectivo', creadoEn: '2026-07-20T18:00:00Z' },
  { id: 'demo-31', fecha: '2026-07-21', tipo: 'gasto', descripcion: 'Carnicería El Norte', importe: 28000, categoria: 'Alimentación', fuente: 'Efectivo', creadoEn: '2026-07-21T12:00:00Z' },
  { id: 'demo-32', fecha: '2026-07-22', tipo: 'gasto', descripcion: 'Limpieza semanal', importe: 12000, categoria: 'Hogar', fuente: 'Efectivo', creadoEn: '2026-07-22T10:00:00Z' },
  { id: 'demo-33', fecha: '2026-07-23', tipo: 'gasto', descripcion: 'Seguro del auto', importe: 35000, categoria: 'Servicios', fuente: 'Caja de ahorro', creadoEn: '2026-07-23T08:00:00Z' },
  { id: 'demo-34', fecha: '2026-07-24', tipo: 'gasto', descripcion: 'Panadería La Espiga', importe: 5500, categoria: 'Alimentación', fuente: 'Efectivo', creadoEn: '2026-07-24T08:00:00Z' },
  { id: 'demo-35', fecha: '2026-07-25', tipo: 'gasto', descripcion: 'Muebles Easy', importe: 85000, categoria: 'Hogar', fuente: 'Tarjeta', creadoEn: '2026-07-25T16:00:00Z' },
  { id: 'demo-36', fecha: '2026-07-28', tipo: 'gasto', descripcion: 'Hotel Sheraton Mendoza', importe: 320000, categoria: 'Viajes', fuente: 'Tarjeta', archivoOrigen: 'demo-julio.xlsx', creadoEn: '2026-07-28T14:00:00Z' },
  { id: 'demo-37', fecha: '2026-07-29', tipo: 'gasto', descripcion: 'Aerolíneas Argentinas', importe: 280000, categoria: 'Viajes', fuente: 'Tarjeta', creadoEn: '2026-07-29T14:00:00Z' },

  // Agosto 2026
  { id: 'demo-38', fecha: '2026-08-01', tipo: 'ingreso', descripcion: 'Sueldo Juan', importe: 850000, categoria: 'Otros', fuente: 'Caja de ahorro', creadoEn: '2026-08-01T10:00:00Z' },
  { id: 'demo-39', fecha: '2026-08-02', tipo: 'ingreso', descripcion: 'Sueldo María', importe: 720000, categoria: 'Otros', fuente: 'Caja de ahorro', creadoEn: '2026-08-02T10:00:00Z' },
  { id: 'demo-40', fecha: '2026-08-03', tipo: 'gasto', descripcion: 'Supermercado Carrefour', importe: 132000, categoria: 'Alimentación', fuente: 'Tarjeta', creadoEn: '2026-08-03T12:00:00Z' },
  { id: 'demo-41', fecha: '2026-08-05', tipo: 'gasto', descripcion: 'Restaurant Don Julio', importe: 65000, categoria: 'Ocio', fuente: 'Tarjeta', creadoEn: '2026-08-05T21:00:00Z' },
  { id: 'demo-42', fecha: '2026-08-07', tipo: 'gasto', descripcion: 'Electricidad Edenor', importe: 38000, categoria: 'Servicios', fuente: 'Caja de ahorro', creadoEn: '2026-08-07T08:00:00Z' },
  { id: 'demo-43', fecha: '2026-08-08', tipo: 'gasto', descripcion: 'Farmacia Del Sol', importe: 8500, categoria: 'Salud', fuente: 'Efectivo', creadoEn: '2026-08-08T15:00:00Z' },
  { id: 'demo-44', fecha: '2026-08-09', tipo: 'gasto', descripcion: 'Mercado Libre - auriculares', importe: 45000, categoria: 'Ocio', fuente: 'Tarjeta', creadoEn: '2026-08-09T16:00:00Z' },
  { id: 'demo-45', fecha: '2026-08-10', tipo: 'gasto', descripcion: 'Cuota Colegio San Martín', importe: 95000, categoria: 'Educación', fuente: 'Caja de ahorro', creadoEn: '2026-08-10T09:00:00Z' },
  { id: 'demo-46', fecha: '2026-08-11', tipo: 'gasto', descripcion: 'Internet Fibertel', importe: 22000, categoria: 'Servicios', fuente: 'Caja de ahorro', creadoEn: '2026-08-11T08:00:00Z' },
  { id: 'demo-47', fecha: '2026-08-12', tipo: 'gasto', descripcion: 'Supermercado Día', importe: 55000, categoria: 'Alimentación', fuente: 'Caja de ahorro', creadoEn: '2026-08-12T12:00:00Z' },
  { id: 'demo-48', fecha: '2026-08-14', tipo: 'gasto', descripcion: 'Taller de yoga', importe: 8000, categoria: 'Talleres', fuente: 'Efectivo', creadoEn: '2026-08-14T18:00:00Z' },
  { id: 'demo-49', fecha: '2026-08-15', tipo: 'gasto', descripcion: 'Limpieza semanal', importe: 12000, categoria: 'Hogar', fuente: 'Efectivo', creadoEn: '2026-08-15T10:00:00Z' },
  { id: 'demo-50', fecha: '2026-08-16', tipo: 'gasto', descripcion: 'Gas metrogas', importe: 14000, categoria: 'Servicios', fuente: 'Caja de ahorro', creadoEn: '2026-08-16T08:00:00Z' },
];

export function getDemoData(): { movimientos: Movimiento[]; categorias: Categoria[]; archivos: ArchivoImportado[] } {
  return {
    movimientos: MOVIMIENTOS_BASE,
    categorias: [
      { id: 'cat-1', nombre: 'Alimentación', activa: true, orden: 1 },
      { id: 'cat-2', nombre: 'Educación', activa: true, orden: 2 },
      { id: 'cat-3', nombre: 'Hogar', activa: true, orden: 3 },
      { id: 'cat-4', nombre: 'Ocio', activa: true, orden: 4 },
      { id: 'cat-5', nombre: 'Otros', activa: true, orden: 5 },
      { id: 'cat-6', nombre: 'Salud', activa: true, orden: 6 },
      { id: 'cat-7', nombre: 'Servicios', activa: true, orden: 7 },
      { id: 'cat-8', nombre: 'Talleres', activa: true, orden: 8 },
      { id: 'cat-9', nombre: 'Viajes', activa: true, orden: 9 },
    ],
    archivos: [
      { id: 'arch-demo-1', nombre: 'demo-junio.xlsx', fechaImportacion: '2026-06-28', cantidadMovimientos: 15, fuente: 'Tarjeta' },
      { id: 'arch-demo-2', nombre: 'demo-julio.xlsx', fechaImportacion: '2026-07-28', cantidadMovimientos: 22, fuente: 'Tarjeta' },
    ],
  };
}
