import { useState, useEffect, useCallback } from 'react';
import type { Movimiento, Categoria, ArchivoImportado, Filtros } from '../types';
import * as db from '../services/db';
import { DEFAULT_CATEGORIAS } from '../data/defaultCategories';
import { getDemoData } from '../data/demoData';

export function useApp() {
  const [movimientos, setMovimientos] = useState<Movimiento[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [archivos, setArchivos] = useState<ArchivoImportado[]>([]);
  const [loading, setLoading] = useState(true);
  const [filtros, setFiltros] = useState<Filtros>({
    año: null,
    mes: null,
    fechaDesde: null,
    fechaHasta: null,
    categorias: [],
    fuentes: [],
    tipo: null,
    busqueda: '',
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [movs, cats, archs] = await Promise.all([
        db.getAllMovimientos(),
        db.getAllCategorias(),
        db.getAllArchivos(),
      ]);
      setMovimientos(movs);
      setCategorias(cats.length > 0 ? cats : DEFAULT_CATEGORIAS);
      setArchivos(archs);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const addMovimientos = useCallback(async (nuevos: Movimiento[]) => {
    await db.addManyMovimientos(nuevos);
    setMovimientos(prev => [...prev, ...nuevos]);
  }, []);

  const addMovimiento = useCallback(async (mov: Movimiento) => {
    await db.addMovimiento(mov);
    setMovimientos(prev => [...prev, mov]);
  }, []);

  const updateMovimiento = useCallback(async (mov: Movimiento) => {
    await db.updateMovimiento(mov);
    setMovimientos(prev => prev.map(m => m.id === mov.id ? mov : m));
  }, []);

  const deleteMovimiento = useCallback(async (id: string) => {
    await db.deleteMovimiento(id);
    setMovimientos(prev => prev.filter(m => m.id !== id));
  }, []);

  const addArchivo = useCallback(async (archivo: ArchivoImportado) => {
    await db.addArchivo(archivo);
    setArchivos(prev => [...prev, archivo]);
  }, []);

  const saveCategorias = useCallback(async (cats: Categoria[]) => {
    await db.saveCategorias(cats);
    setCategorias(cats);
  }, []);

  const loadDemoData = useCallback(async () => {
    const demo = getDemoData();
    await db.addManyMovimientos(demo.movimientos);
    await db.saveCategorias(demo.categorias);
    for (const arch of demo.archivos) {
      await db.addArchivo(arch);
    }
    setMovimientos(demo.movimientos);
    setCategorias(demo.categorias);
    setArchivos(demo.archivos);
  }, []);

  const clearAllData = useCallback(async () => {
    await db.clearAllData();
    setMovimientos([]);
    setCategorias(DEFAULT_CATEGORIAS);
    setArchivos([]);
  }, []);

  const importBackup = useCallback(async (data: { movimientos: Movimiento[]; categorias: Categoria[]; archivos: ArchivoImportado[] }) => {
    await db.importBackup(data);
    setMovimientos(data.movimientos);
    setCategorias(data.categorias);
    setArchivos(data.archivos);
  }, []);

  return {
    movimientos,
    categorias,
    archivos,
    loading,
    filtros,
    setFiltros,
    addMovimientos,
    addMovimiento,
    updateMovimiento,
    deleteMovimiento,
    addArchivo,
    saveCategorias,
    loadDemoData,
    clearAllData,
    importBackup,
    loadData,
  };
}
