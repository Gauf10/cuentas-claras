import { openDB, type IDBPDatabase } from 'idb';
import type { Movimiento, Categoria, ArchivoImportado } from '../types';

const DB_NAME = 'gastos-familiares';
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase> | null = null;

function getDB() {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('movimientos')) {
          const movStore = db.createObjectStore('movimientos', { keyPath: 'id' });
          movStore.createIndex('fecha', 'fecha');
          movStore.createIndex('tipo', 'tipo');
          movStore.createIndex('categoria', 'categoria');
          movStore.createIndex('fuente', 'fuente');
        }
        if (!db.objectStoreNames.contains('categorias')) {
          db.createObjectStore('categorias', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('archivos')) {
          db.createObjectStore('archivos', { keyPath: 'id' });
        }
      },
    });
  }
  return dbPromise;
}

export async function getAllMovimientos(): Promise<Movimiento[]> {
  const db = await getDB();
  return db.getAll('movimientos');
}

export async function addMovimiento(mov: Movimiento): Promise<void> {
  const db = await getDB();
  await db.put('movimientos', mov);
}

export async function addManyMovimientos(movs: Movimiento[]): Promise<void> {
  const db = await getDB();
  const tx = db.transaction('movimientos', 'readwrite');
  for (const mov of movs) {
    await tx.store.put(mov);
  }
  await tx.done;
}

export async function deleteMovimiento(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('movimientos', id);
}

export async function updateMovimiento(mov: Movimiento): Promise<void> {
  const db = await getDB();
  await db.put('movimientos', mov);
}

export async function clearAllMovimientos(): Promise<void> {
  const db = await getDB();
  await db.clear('movimientos');
}

export async function getAllCategorias(): Promise<Categoria[]> {
  const db = await getDB();
  return db.getAll('categorias');
}

export async function saveCategorias(cats: Categoria[]): Promise<void> {
  const db = await getDB();
  const tx = db.transaction('categorias', 'readwrite');
  await tx.store.clear();
  for (const cat of cats) {
    await tx.store.put(cat);
  }
  await tx.done;
}

export async function addCategoria(cat: Categoria): Promise<void> {
  const db = await getDB();
  await db.put('categorias', cat);
}

export async function getAllArchivos(): Promise<ArchivoImportado[]> {
  const db = await getDB();
  return db.getAll('archivos');
}

export async function addArchivo(archivo: ArchivoImportado): Promise<void> {
  const db = await getDB();
  await db.put('archivos', archivo);
}

export async function deleteArchivo(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('archivos', id);
}

export async function clearAllData(): Promise<void> {
  const db = await getDB();
  const tx = db.transaction(['movimientos', 'categorias', 'archivos'], 'readwrite');
  await Promise.all([
    tx.objectStore('movimientos').clear(),
    tx.objectStore('categorias').clear(),
    tx.objectStore('archivos').clear(),
    tx.done,
  ]);
}

export async function importBackup(data: {
  movimientos: Movimiento[];
  categorias: Categoria[];
  archivos: ArchivoImportado[];
}): Promise<void> {
  const db = await getDB();
  const tx = db.transaction(['movimientos', 'categorias', 'archivos'], 'readwrite');
  await Promise.all([
    tx.objectStore('movimientos').clear(),
    tx.objectStore('categorias').clear(),
    tx.objectStore('archivos').clear(),
    tx.done,
  ]);

  const tx2 = db.transaction(['movimientos', 'categorias', 'archivos'], 'readwrite');
  for (const mov of data.movimientos) {
    await tx2.objectStore('movimientos').put(mov);
  }
  for (const cat of data.categorias) {
    await tx2.objectStore('categorias').put(cat);
  }
  for (const arch of data.archivos) {
    await tx2.objectStore('archivos').put(arch);
  }
  await tx2.done;
}
