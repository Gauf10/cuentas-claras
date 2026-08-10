import { useState, useRef, useCallback } from 'react';
import { useApp } from './hooks/useApp';
import { useDarkMode } from './hooks/useDarkMode';
import { filtrarMovimientos, calcularKPIs, agruparPorCategoria, agruparPorMes, formatMoney, formatDate } from './lib/calculations';
import { parseExcelFile, movimientosToImport } from './lib/parser';
import { parsePdfFile, pdfMovimientosToImport } from './lib/pdfParser';
import { exportToCSV, exportBackup } from './lib/export';
import { parseBulkText, bulkRowsToMovimientos } from './lib/bulkParser';
import { categorizarPorDescripcion } from './lib/categorization';
import LoginScreen from './components/LoginScreen';
import type { Movimiento, TipoMovimiento, Fuente, ParsedRow, ImportResult, ArchivoImportado } from './types';
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  AreaChart, Area
} from 'recharts';
import {
  Upload, Plus, Download, Trash2, Settings, FileSpreadsheet, Filter,
  Search, X, Check, AlertTriangle, Eye, EyeOff,
  DollarSign, TrendingUp, TrendingDown, BarChart3,
  Database, RefreshCw, Sun, Moon
} from 'lucide-react';

type Page = 'dashboard' | 'import' | 'settings' | 'archivos';

const COLORS = ['#FF8C6B', '#E8543F', '#B06C9A', '#2C2153', '#FFCF9C', '#dc2626', '#16a34a', '#d97706', '#0891b2'];

function AuthenticatedApp() {
  const [loggedIn, setLoggedIn] = useState(() => {
    return localStorage.getItem('cc_session') === 'authenticated';
  });

  const handleLogout = () => {
    localStorage.removeItem('cc_session');
    localStorage.removeItem('cc_user_email');
    localStorage.removeItem('cc_user_name');
    window.location.reload();
  };

  if (!loggedIn) {
    return <LoginScreen onLogin={() => setLoggedIn(true)} />;
  }

  return <App onLogout={handleLogout} />;
}

function App({ onLogout: _onLogout }: { onLogout: () => void }) {
  const app = useApp();
  const { dark, toggle } = useDarkMode();
  const [page, setPage] = useState<Page>('dashboard');
  const [showManualForm, setShowManualForm] = useState(false);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [importFileName, setImportFileName] = useState('');
  const [importError, setImportError] = useState('');
  const [showBulkEntry, setShowBulkEntry] = useState(false);
  const [bulkStep, setBulkStep] = useState<'input' | 'review' | 'done'>('input');
  const [bulkText, setBulkText] = useState('');
  const [bulkRows, setBulkRows] = useState<any[]>([]);
  const [bulkFecha, setBulkFecha] = useState(new Date().toISOString().split('T')[0]);
  const [bulkFuente, setBulkFuente] = useState<Fuente>('Manual');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const filtered = filtrarMovimientos(app.movimientos, app.filtros);
  const kpis = calcularKPIs(filtered);
  const porCategoria = agruparPorCategoria(filtered);
  const porMes = agruparPorMes(filtered);

  const handleFileImport = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError('');
    try {
      let result: ImportResult;
      if (file.name.toLowerCase().endsWith('.pdf')) {
        result = await parsePdfFile(file);
      } else {
        result = await parseExcelFile(file);
      }
      setImportResult(result);
      setImportFileName(file.name);
      setPage('import');
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'Error al procesar archivo');
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  }, []);

  const handleConfirmImport = useCallback(async () => {
    if (!importResult) return;
    let movimientos: Movimiento[];
    if (importFileName.toLowerCase().endsWith('.pdf')) {
      movimientos = pdfMovimientosToImport(importResult.rows.filter(r => r.tipo !== 'ignorado'), importFileName);
    } else {
      movimientos = movimientosToImport(importResult.rows.filter(r => r.tipo !== 'ignorado'), importFileName);
    }
    await app.addMovimientos(movimientos);
    await app.addArchivo({
      id: `arch-${Date.now()}`,
      nombre: importFileName,
      fechaImportacion: new Date().toISOString().split('T')[0],
      cantidadMovimientos: movimientos.length,
      fuente: movimientos[0]?.fuente || 'Manual',
    });
    setImportResult(null);
    setPage('dashboard');
  }, [importResult, importFileName, app]);

  const handleLoadDemo = useCallback(async () => {
    await app.loadDemoData();
  }, [app]);

  const handleClearData = useCallback(async () => {
    if (confirm('¿Estás seguro? Se eliminarán todos los datos.')) {
      await app.clearAllData();
    }
  }, [app]);

  const handleExportBackup = useCallback(() => {
    exportBackup(app.movimientos, app.categorias, app.archivos);
  }, [app]);

  const handleImportBackup = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      if (data.movimientos && data.categorias) {
        await app.importBackup(data);
      }
    } catch {
      alert('Error al importar el respaldo.');
    }
    if (e.target) e.target.value = '';
  }, [app]);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors">
      {/* Header */}
      <header className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 sticky top-0 z-30 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-14">
            <div className="flex items-center gap-3">
              <img src="/favicon.png" alt="Cuentas Claras" className="w-8 h-8 rounded-lg" />
              <div>
                <h1 className="text-lg font-semibold text-gray-900 dark:text-gray-100 leading-tight">Cuentas Claras</h1>
                <p className="text-xs text-gray-500 dark:text-gray-400 leading-tight">Gastos Familiares</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={toggle}
                className="p-2 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                title={dark ? 'Modo claro' : 'Modo oscuro'}
              >
                {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv,.pdf"
                onChange={handleFileImport}
                className="hidden"
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-[#FF8C6B] text-white text-sm font-medium rounded-lg hover:bg-[#E8543F] transition-colors"
              >
                <Upload className="w-4 h-4" />
                <span className="hidden sm:inline">Importar</span>
              </button>
              <button
                onClick={() => setShowManualForm(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 text-sm font-medium rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span className="hidden sm:inline">Agregar</span>
              </button>
              <button
                onClick={() => { setShowBulkEntry(true); setBulkStep('input'); setBulkText(''); setBulkRows([]); }}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-[#2C2153] text-white text-sm font-medium rounded-lg hover:bg-[#7C3F82] transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span className="hidden sm:inline">Cargar gastos</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Navigation tabs */}
        <div className="flex gap-1 mb-6 bg-gray-100 dark:bg-gray-800 p-1 rounded-lg w-fit transition-colors">
          {[
            { key: 'dashboard' as Page, label: 'Dashboard', icon: BarChart3 },
            { key: 'archivos' as Page, label: 'Archivos', icon: FileSpreadsheet },
            { key: 'settings' as Page, label: 'Configuración', icon: Settings },
          ].map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setPage(key)}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
                page === key
                  ? 'bg-white dark:bg-gray-600 text-gray-900 dark:text-gray-100 shadow-sm'
                  : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </div>

        {/* Filters */}
        {(page === 'dashboard' || page === 'archivos') && (
          <FiltersBar filtros={app.filtros} setFiltros={app.setFiltros} categorias={app.categorias} />
        )}

        {/* Loading */}
        {app.loading && (
          <div className="flex items-center justify-center py-20">
            <RefreshCw className="w-6 h-6 animate-spin text-gray-400 dark:text-gray-500" />
          </div>
        )}

        {/* Empty State */}
        {!app.loading && app.movimientos.length === 0 && page === 'dashboard' && (
          <EmptyState
            onLoadDemo={handleLoadDemo}
            onImport={() => fileInputRef.current?.click()}
            onManual={() => setShowManualForm(true)}
          />
        )}

        {/* Dashboard */}
        {!app.loading && app.movimientos.length > 0 && page === 'dashboard' && (
          <Dashboard
            kpis={kpis}
            porCategoria={porCategoria}
            porMes={porMes}
            filtered={filtered}
            setFiltros={app.setFiltros}
            filtros={app.filtros}
          />
        )}

        {/* Import Review */}
        {page === 'import' && importResult && (
          <ImportReview
            result={importResult}
            fileName={importFileName}
            onConfirm={handleConfirmImport}
            onCancel={() => { setImportResult(null); setPage('dashboard'); }}
            onUpdateRows={(rows) => setImportResult(prev => prev ? { ...prev, rows } : null)}
          />
        )}

        {/* Archivos */}
        {page === 'archivos' && (
          <ArchivosPage archivos={app.archivos} />
        )}

        {/* Settings */}
        {page === 'settings' && (
          <SettingsPage
            categorias={app.categorias}
            onSaveCategorias={app.saveCategorias}
            onExportBackup={handleExportBackup}
            onImportBackup={handleImportBackup}
            onClearData={handleClearData}
            movimientos={app.movimientos}
          />
        )}
      </div>

      {/* Manual Form Modal */}
      {showManualForm && (
        <ManualForm
          categorias={app.categorias}
          onSave={async (mov) => {
            await app.addMovimiento(mov);
            setShowManualForm(false);
          }}
          onCancel={() => setShowManualForm(false)}
        />
      )}

      {/* Error toast */}
      {importError && (
        <div className="fixed bottom-4 right-4 bg-red-50 dark:bg-red-900/50 border border-red-200 dark:border-red-700 text-red-700 dark:text-red-300 px-4 py-3 rounded-lg shadow-lg max-w-md z-50">
          <div className="flex items-start gap-2">
            <AlertTriangle className="w-5 h-5 mt-0.5 shrink-0" />
            <div>
              <p className="font-medium text-sm">Error en la importación</p>
              <p className="text-sm mt-1">{importError}</p>
            </div>
            <button onClick={() => setImportError('')} className="ml-2 shrink-0">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Bulk entry screen */}
      {showBulkEntry && (
        <BulkEntryScreen
          categorias={app.categorias}
          movimientos={app.movimientos}
          fecha={bulkFecha}
          setFecha={setBulkFecha}
          fuente={bulkFuente}
          setFuente={setBulkFuente}
          text={bulkText}
          setText={setBulkText}
          rows={bulkRows}
          setRows={setBulkRows}
          step={bulkStep}
          setStep={setBulkStep}
          onConfirm={async (movimientos) => {
            await app.addMovimientos(movimientos);
            setShowBulkEntry(false);
            setBulkStep('input');
            setBulkText('');
            setBulkRows([]);
          }}
          onCancel={() => { setShowBulkEntry(false); setBulkStep('input'); setBulkText(''); setBulkRows([]); }}
        />
      )}
    </div>
  );
}

// ==================== EMPTY STATE ====================

function EmptyState({ onLoadDemo, onImport, onManual }: {
  onLoadDemo: () => void;
  onImport: () => void;
  onManual: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-20">
      <div className="bg-gray-100 dark:bg-gray-800 rounded-full p-6 mb-6">
        <FileSpreadsheet className="w-12 h-12 text-gray-400 dark:text-gray-500" />
      </div>
      <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-2">Todavía no hay movimientos</h2>
      <p className="text-gray-500 dark:text-gray-400 text-center max-w-md mb-8">
        Cargá un resumen de tarjeta, movimientos de tu cuenta o agregá un gasto manualmente para empezar.
      </p>
      <div className="flex flex-wrap gap-3 justify-center">
        <button
          onClick={onImport}
          className="flex items-center gap-2 px-4 py-2.5 bg-[#FF8C6B] text-white rounded-lg hover:bg-[#E8543F] transition-colors"
        >
          <Upload className="w-4 h-4" />
          Importar archivo
        </button>
        <button
          onClick={onManual}
          className="flex items-center gap-2 px-4 py-2.5 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
        >
          <Plus className="w-4 h-4" />
          Agregar movimiento
        </button>
        <button
          onClick={onLoadDemo}
          className="flex items-center gap-2 px-4 py-2.5 border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-400 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
        >
          <Database className="w-4 h-4" />
          Ver datos de ejemplo
        </button>
      </div>
    </div>
  );
}

// ==================== FILTERS ====================

function FiltersBar({ filtros, setFiltros, categorias }: {
  filtros: any;
  setFiltros: (f: any) => void;
  categorias: any[];
}) {
  const [open, setOpen] = useState(false);
  const añoActual = new Date().getFullYear();
  const años = Array.from({ length: 5 }, (_, i) => añoActual - i);
  const meses = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
  const fuentes: Fuente[] = ['Tarjeta', 'Caja de ahorro', 'Efectivo', 'Manual'];

  const hasFilters = filtros.año || filtros.mes !== null || filtros.categorias.length > 0 || filtros.fuentes.length > 0 || filtros.tipo;

  return (
    <div className="mb-6">
      <div className="flex items-center gap-3 flex-wrap">
        <button
          onClick={() => setOpen(!open)}
          className={`flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-lg transition-colors ${
            open || hasFilters ? 'bg-[#FFCF9C]/20 dark:bg-[#7C3F82]/20 text-[#E8543F] dark:text-[#FF8C6B] border border-[#FFCF9C] dark:border-[#7C3F82]/50' : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-400 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700'
          }`}
        >
          <Filter className="w-4 h-4" />
          Filtros
          {hasFilters && (
            <span className="bg-[#FF8C6B] text-white text-xs rounded-full px-1.5 py-0.5 ml-1">
              {[filtros.año, filtros.mes !== null, filtros.categorias.length > 0, filtros.fuentes.length > 0, filtros.tipo].filter(Boolean).length}
            </span>
          )}
        </button>

        {/* Quick year/month buttons */}
        <div className="flex gap-1">
          {años.slice(0, 3).map(a => (
            <button
              key={a}
              onClick={() => setFiltros({ ...filtros, año: filtros.año === a ? null : a, mes: null })}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                filtros.año === a ? 'bg-[#FF8C6B] text-white' : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-400 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700'
              }`}
            >
              {a}
            </button>
          ))}
        </div>

        {hasFilters && (
          <button
            onClick={() => setFiltros({ año: null, mes: null, fechaDesde: null, fechaHasta: null, categorias: [], fuentes: [], tipo: null, busqueda: '' })}
            className="text-xs text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 underline"
          >
            Limpiar filtros
          </button>
        )}

        <div className="relative ml-auto">
          <Search className="w-4 h-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500" />
          <input
            type="text"
            placeholder="Buscar..."
            value={filtros.busqueda}
            onChange={(e) => setFiltros({ ...filtros, busqueda: e.target.value })}
            className="pl-8 pr-3 py-1.5 text-sm border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 w-48 focus:outline-none focus:ring-2 focus:ring-[#FF8C6B] focus:border-transparent placeholder-gray-400 dark:placeholder-gray-500"
          />
        </div>
      </div>

      {open && (
        <div className="mt-3 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4 space-y-4 transition-colors">
          {/* Month filter */}
          <div>
            <label className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">Mes</label>
            <div className="flex gap-1 mt-1.5 flex-wrap">
              {meses.map((m, i) => (
                <button
                  key={i}
                  onClick={() => setFiltros({ ...filtros, mes: filtros.mes === i ? null : i })}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                    filtros.mes === i ? 'bg-[#FF8C6B] text-white' : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-600'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          {/* Categories filter */}
          <div>
            <label className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">Categorías</label>
            <div className="flex gap-1 mt-1.5 flex-wrap">
              {categorias.filter(c => c.activa).map(cat => (
                <button
                  key={cat.id}
                  onClick={() => {
                    const newCats = filtros.categorias.includes(cat.nombre)
                      ? filtros.categorias.filter((c: string) => c !== cat.nombre)
                      : [...filtros.categorias, cat.nombre];
                    setFiltros({ ...filtros, categorias: newCats });
                  }}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                    filtros.categorias.includes(cat.nombre) ? 'bg-[#FF8C6B] text-white' : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-600'
                  }`}
                >
                  {cat.nombre}
                </button>
              ))}
            </div>
          </div>

          {/* Source filter */}
          <div>
            <label className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">Fuente</label>
            <div className="flex gap-1 mt-1.5 flex-wrap">
              {fuentes.map(f => (
                <button
                  key={f}
                  onClick={() => {
                    const newFuentes = filtros.fuentes.includes(f)
                      ? filtros.fuentes.filter((x: string) => x !== f)
                      : [...filtros.fuentes, f];
                    setFiltros({ ...filtros, fuentes: newFuentes });
                  }}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                    filtros.fuentes.includes(f) ? 'bg-[#FF8C6B] text-white' : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-600'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          {/* Type filter */}
          <div>
            <label className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">Tipo</label>
            <div className="flex gap-1 mt-1.5">
              {(['gasto', 'ingreso'] as TipoMovimiento[]).map(t => (
                <button
                  key={t}
                  onClick={() => setFiltros({ ...filtros, tipo: filtros.tipo === t ? null : t })}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors capitalize ${
                    filtros.tipo === t ? 'bg-[#FF8C6B] text-white' : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-600'
                  }`}
                >
                  {t === 'gasto' ? 'Gastos' : 'Ingresos'}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ==================== DASHBOARD ====================

function Dashboard({ kpis, porCategoria, porMes, filtered, setFiltros, filtros }: {
  kpis: ReturnType<typeof calcularKPIs>;
  porCategoria: ReturnType<typeof agruparPorCategoria>;
  porMes: ReturnType<typeof agruparPorMes>;
  filtered: Movimiento[];
  setFiltros: (f: any) => void;
  filtros: any;
}) {
  const [tablePage, setTablePage] = useState(0);
  const pageSize = 15;

  const sortedFiltered = [...filtered].sort((a, b) => b.fecha.localeCompare(a.fecha));
  const paged = sortedFiltered.slice(tablePage * pageSize, (tablePage + 1) * pageSize);
  const totalPages = Math.ceil(sortedFiltered.length / pageSize);

  const toggleView = () => {
    if (filtros.tipo === 'ingreso') {
      setFiltros({ ...filtros, tipo: null });
    } else if (filtros.tipo === null) {
      setFiltros({ ...filtros, tipo: 'gasto' });
    } else {
      setFiltros({ ...filtros, tipo: 'ingreso' });
    }
  };

  return (
    <div className="space-y-6">
      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard
          label="Gastos"
          value={formatMoney(kpis.totalGastos)}
          icon={<TrendingDown className="w-5 h-5" />}
          color="text-red-600 dark:text-red-400"
          bg="bg-red-50 dark:bg-red-900/30"
        />
        <KPICard
          label="Ingresos"
          value={formatMoney(kpis.totalIngresos)}
          icon={<TrendingUp className="w-5 h-5" />}
          color="text-green-600 dark:text-green-400"
          bg="bg-green-50 dark:bg-green-900/30"
        />
        <KPICard
          label="Balance"
          value={formatMoney(kpis.balance)}
          icon={<DollarSign className="w-5 h-5" />}
          color={kpis.balance >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}
          bg={kpis.balance >= 0 ? 'bg-green-50 dark:bg-green-900/30' : 'bg-red-50 dark:bg-red-900/30'}
        />
        <KPICard
          label="Promedio mensual"
          value={formatMoney(kpis.promedioMensual)}
          icon={<BarChart3 className="w-5 h-5" />}
          color="text-[#FF8C6B] dark:text-[#FF8C6B]"
          bg="bg-blue-50 dark:bg-blue-900/30"
        />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pie chart */}
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5 transition-colors">
          <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-4">Gastos por categoría</h3>
          {porCategoria.length > 0 ? (
            <div className="flex items-center gap-6">
              <div className="w-48 h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={porCategoria}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={80}
                      dataKey="total"
                      nameKey="categoria"
                      paddingAngle={2}
                    >
                      {porCategoria.map((_, index) => (
                        <Cell key={index} fill={COLORS[index % COLORS.length]} stroke="none" />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value) => formatMoney(Number(value))}
contentStyle={{ fontSize: 12, backgroundColor: '#1f2937', border: '1px solid #374151', borderRadius: 8, color: '#f3f4f6' }}
                      labelStyle={{ color: '#d1d5db' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex-1 space-y-2">
                {porCategoria.slice(0, 6).map((cat, i) => (
                  <button
                    key={cat.categoria}
                    onClick={() => setFiltros({ ...filtros, categorias: [cat.categoria] })}
                    className="flex items-center gap-2 w-full text-left hover:bg-gray-50 dark:hover:bg-gray-700/50 rounded px-1 py-0.5 transition-colors"
                  >
                    <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                    <span className="text-xs text-gray-600 dark:text-gray-400 flex-1 truncate">{cat.categoria}</span>
                    <span className="text-xs font-medium text-gray-900 dark:text-gray-100">{formatMoney(cat.total)}</span>
                    <span className="text-xs text-gray-400 dark:text-gray-500 w-10 text-right">{cat.porcentaje.toFixed(0)}%</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-sm text-gray-400 dark:text-gray-500 text-center py-8">No hay gastos en el período</p>
          )}
        </div>

        {/* Bar chart */}
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5 transition-colors">
          <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-4">Gastos por categoría</h3>
          {porCategoria.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={porCategoria.slice(0, 8)} layout="vertical" margin={{ left: 0, right: 10 }}>
                <XAxis type="number" hide />
                <YAxis
                  type="category"
                  dataKey="categoria"
                  width={85}
                  tick={{ fontSize: 11, fill: '#6b7280' }}
                />
                <Tooltip
                  cursor={{ fill: 'transparent' }}
                  formatter={(value) => formatMoney(Number(value))}
                  contentStyle={{ fontSize: 12, backgroundColor: '#1f2937', border: '1px solid #374151', borderRadius: 8, color: '#f3f4f6' }}
                  labelStyle={{ color: '#d1d5db' }}
                />
                <Bar dataKey="total" radius={[0, 4, 4, 0]}>
                  {porCategoria.slice(0, 8).map((_, index) => (
                    <Cell key={index} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-sm text-gray-400 dark:text-gray-500 text-center py-8">No hay gastos en el período</p>
          )}
        </div>
      </div>

      {/* Evolution chart */}
      {porMes.length > 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5 transition-colors">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">Evolución mensual</h3>
            <div className="flex gap-1 bg-gray-100 dark:bg-gray-700 p-0.5 rounded-md">
              {['gasto', 'ingreso', 'balance'].map(v => (
                <button
                  key={v}
                  onClick={toggleView}
                  className={`px-2 py-0.5 text-xs font-medium rounded transition-colors capitalize ${
                    (v === 'gasto' && filtros.tipo === 'gasto') ||
                    (v === 'ingreso' && filtros.tipo === 'ingreso') ||
                    (v === 'balance' && filtros.tipo === null)
                      ? 'bg-white dark:bg-gray-600 text-gray-900 dark:text-gray-100 shadow-sm'
                      : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'
                  }`}
                >
                  {v === 'gasto' ? 'Gastos' : v === 'ingreso' ? 'Ingresos' : 'Balance'}
                </button>
              ))}
            </div>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={porMes} margin={{ left: 0, right: 10 }}>
              <XAxis dataKey="mesLabel" tick={{ fontSize: 11, fill: '#6b7280' }} />
              <YAxis hide />
              <Tooltip
                formatter={(value) => formatMoney(Number(value))}
                contentStyle={{ fontSize: 12, backgroundColor: '#1f2937', border: '1px solid #374151', borderRadius: 8, color: '#f3f4f6' }}
                labelStyle={{ color: '#d1d5db' }}
              />
              <Area
                type="monotone"
                dataKey={filtros.tipo === 'ingreso' ? 'ingresos' : 'gastos'}
                stroke={filtros.tipo === 'ingreso' ? '#16a34a' : '#2563eb'}
                fill={filtros.tipo === 'ingreso' ? '#dcfce7' : '#dbeafe'}
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Table */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 transition-colors">
        <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100 dark:border-gray-700">
          <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">Movimientos ({filtered.length})</h3>
          <div className="flex gap-2">
            <button
              onClick={() => exportToCSV(filtered)}
              className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-gray-600 dark:text-gray-400 bg-gray-100 dark:bg-gray-700 rounded-md hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              CSV
            </button>
          </div>
        </div>

        {paged.length > 0 ? (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                    <th className="px-5 py-2.5 font-medium">Fecha</th>
                    <th className="px-5 py-2.5 font-medium">Descripción</th>
                    <th className="px-5 py-2.5 font-medium">Moneda</th>
                    <th className="px-5 py-2.5 font-medium">Cuota</th>
                    <th className="px-5 py-2.5 font-medium">Categoría</th>
                    <th className="px-5 py-2.5 font-medium">Fuente</th>
                    <th className="px-5 py-2.5 font-medium">Tipo</th>
                    <th className="px-5 py-2.5 font-medium text-right">Importe</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 dark:divide-gray-700/50">
                  {paged.map(m => (
                    <tr key={m.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors">
                      <td className="px-5 py-2.5 text-gray-600 dark:text-gray-400 whitespace-nowrap">{formatDate(m.fecha)}</td>
                      <td className="px-5 py-2.5 text-gray-900 dark:text-gray-100 max-w-[200px] truncate">{m.descripcion}</td>
                      <td className="px-5 py-2.5 text-xs text-gray-500 dark:text-gray-400 whitespace-nowrap">
                        {m.moneda === 'USD' ? 'USD' : 'ARS'}
                      </td>
                      <td className="px-5 py-2.5 text-xs text-gray-500 dark:text-gray-400 whitespace-nowrap">
                        {m.cuotaActual && m.cuotasTotal ? `${m.cuotaActual}/${m.cuotasTotal}` : '—'}
                      </td>
                      <td className="px-5 py-2.5">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300">
                          {m.categoria}
                        </span>
                      </td>
                      <td className="px-5 py-2.5 text-gray-500 dark:text-gray-400 text-xs">{m.fuente}</td>
                      <td className="px-5 py-2.5">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                          m.tipo === 'gasto' ? 'bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-400' :
                          m.tipo === 'ingreso' ? 'bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-400' :
                          'bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400'
                        }`}>
                          {m.tipo === 'gasto' ? 'Gasto' : m.tipo === 'ingreso' ? 'Ingreso' : 'Ignorado'}
                        </span>
                      </td>
                      <td className={`px-5 py-2.5 text-right font-medium whitespace-nowrap ${
                        m.tipo === 'ingreso' ? 'text-green-600 dark:text-green-400' : m.tipo === 'gasto' ? 'text-red-600 dark:text-red-400' : 'text-gray-400 dark:text-gray-500'
                      }`}>
                        {m.tipo === 'ingreso' ? '+' : m.tipo === 'gasto' ? '' : ''} {formatMoney(m.importe)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-between px-5 py-3 border-t border-gray-100 dark:border-gray-700">
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  Página {tablePage + 1} de {totalPages}
                </span>
                <div className="flex gap-1">
                  <button
                    onClick={() => setTablePage(Math.max(0, tablePage - 1))}
                    disabled={tablePage === 0}
                    className="px-2.5 py-1 text-xs font-medium text-gray-600 dark:text-gray-400 bg-gray-100 dark:bg-gray-700 rounded-md hover:bg-gray-200 dark:hover:bg-gray-600 disabled:opacity-40 transition-colors"
                  >
                    Anterior
                  </button>
                  <button
                    onClick={() => setTablePage(Math.min(totalPages - 1, tablePage + 1))}
                    disabled={tablePage >= totalPages - 1}
                    className="px-2.5 py-1 text-xs font-medium text-gray-600 dark:text-gray-400 bg-gray-100 dark:bg-gray-700 rounded-md hover:bg-gray-200 dark:hover:bg-gray-600 disabled:opacity-40 transition-colors"
                  >
                    Siguiente
                  </button>
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-12">
            <p className="text-sm text-gray-400 dark:text-gray-500">No hay movimientos en el período seleccionado</p>
          </div>
        )}
      </div>
    </div>
  );
}

function KPICard({ label, value, icon, color, bg }: {
  label: string;
  value: string;
  icon: React.ReactNode;
  color: string;
  bg: string;
}) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4 transition-colors">
      <div className="flex items-center gap-2 mb-2">
        <div className={`p-1.5 rounded-lg ${bg} ${color}`}>{icon}</div>
        <span className="text-xs font-medium text-gray-500 dark:text-gray-400">{label}</span>
      </div>
      <p className="text-xl font-bold text-gray-900 dark:text-gray-100">{value}</p>
    </div>
  );
}

// ==================== IMPORT REVIEW ====================

function ImportReview({ result, fileName, onConfirm, onCancel, onUpdateRows }: {
  result: ImportResult;
  fileName: string;
  onConfirm: () => void;
  onCancel: () => void;
  onUpdateRows: (rows: ParsedRow[]) => void;
}) {
  const [selectAll, setSelectAll] = useState(true);
  const [selectedRows, setSelectedRows] = useState<Set<number>>(
    new Set(result.rows.map((_, i) => i))
  );

  const toggleRow = (idx: number) => {
    const next = new Set(selectedRows);
    if (next.has(idx)) next.delete(idx);
    else next.add(idx);
    setSelectedRows(next);
  };

  const toggleAll = () => {
    if (selectAll) {
      setSelectedRows(new Set());
    } else {
      setSelectedRows(new Set(result.rows.map((_, i) => i)));
    }
    setSelectAll(!selectAll);
  };

  const updateRowType = (idx: number, tipo: TipoMovimiento) => {
    const newRows = [...result.rows];
    newRows[idx] = { ...newRows[idx], tipo };
    onUpdateRows(newRows);
  };

  const updateRowCategoria = (idx: number, categoria: string) => {
    const newRows = [...result.rows];
    newRows[idx] = { ...newRows[idx], categoria };
    onUpdateRows(newRows);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Revisar importación</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{fileName}</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={onCancel}
            className="px-3 py-1.5 text-sm font-medium text-gray-600 dark:text-gray-400 bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
          >
            Cancelar
          </button>
          <button
            onClick={onConfirm}
            disabled={selectedRows.size === 0}
            className="flex items-center gap-1.5 px-4 py-1.5 text-sm font-medium text-white bg-[#FF8C6B] rounded-lg hover:bg-[#E8543F] disabled:opacity-40 transition-colors"
          >
            <Check className="w-4 h-4" />
            Importar ({selectedRows.size})
          </button>
        </div>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-4 gap-3">
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-3 text-center">
          <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{result.totalRows}</p>
          <p className="text-xs text-gray-500 dark:text-gray-400">Total</p>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-3 text-center">
          <p className="text-2xl font-bold text-red-600 dark:text-red-400">{result.gastos}</p>
          <p className="text-xs text-gray-500 dark:text-gray-400">Gastos</p>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-3 text-center">
          <p className="text-2xl font-bold text-green-600 dark:text-green-400">{result.ingresos}</p>
          <p className="text-xs text-gray-500 dark:text-gray-400">Ingresos</p>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-3 text-center">
          <p className="text-2xl font-bold text-gray-400 dark:text-gray-500">{result.ignorados}</p>
          <p className="text-xs text-gray-500 dark:text-gray-400">Ignorados</p>
        </div>
      </div>

      {/* Duplicates warning */}
      {result.possibleDuplicates.length > 0 && (
        <div className="bg-yellow-50 dark:bg-yellow-900/30 border border-yellow-200 dark:border-yellow-700 rounded-lg p-3 flex items-start gap-2">
          <AlertTriangle className="w-5 h-5 text-yellow-600 dark:text-yellow-400 mt-0.5 shrink-0" />
          <p className="text-sm text-yellow-700 dark:text-yellow-300">
            {result.possibleDuplicates.length} posibles duplicados encontrados.
          </p>
        </div>
      )}

      {/* Table */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
        <div className="px-4 py-2.5 border-b border-gray-100 dark:border-gray-700 flex items-center gap-2">
          <button onClick={toggleAll} className="flex items-center gap-1.5 text-xs font-medium text-gray-600 dark:text-gray-400">
            <div className={`w-4 h-4 rounded border flex items-center justify-center ${selectAll ? 'bg-[#FF8C6B] border-blue-600' : 'border-gray-300'}`}>
              {selectAll && <Check className="w-3 h-3 text-white" />}
            </div>
            {selectAll ? 'Deseleccionar todos' : 'Seleccionar todos'}
          </button>
        </div>
        <div className="overflow-x-auto max-h-[500px] overflow-y-auto">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-white dark:bg-gray-800">
              <tr className="text-left text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                <th className="px-4 py-2 font-medium w-8"></th>
                <th className="px-4 py-2 font-medium">Fecha</th>
                <th className="px-4 py-2 font-medium">Descripción</th>
                <th className="px-4 py-2 font-medium">Moneda</th>
                <th className="px-4 py-2 font-medium">Cuota</th>
                <th className="px-4 py-2 font-medium">Importe</th>
                <th className="px-4 py-2 font-medium">Tipo</th>
                <th className="px-4 py-2 font-medium">Categoría</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 dark:divide-gray-700/50">
              {result.rows.map((row, idx) => (
                <tr key={idx} className={`hover:bg-gray-50 dark:hover:bg-gray-700/30 ${selectedRows.has(idx) ? '' : 'opacity-50'}`}>
                  <td className="px-4 py-2">
                    <button onClick={() => toggleRow(idx)}>
                      <div className={`w-4 h-4 rounded border flex items-center justify-center ${selectedRows.has(idx) ? 'bg-[#FF8C6B] border-blue-600' : 'border-gray-300 dark:border-gray-600'}`}>
                        {selectedRows.has(idx) && <Check className="w-3 h-3 text-white" />}
                      </div>
                    </button>
                  </td>
                  <td className="px-4 py-2 text-gray-600 dark:text-gray-400 whitespace-nowrap">{formatDate(row.fecha)}</td>
                  <td className="px-4 py-2 text-gray-900 dark:text-gray-100 max-w-[200px] truncate">{row.descripcion}</td>
                  <td className="px-4 py-2 text-xs text-gray-500 dark:text-gray-400 whitespace-nowrap">
                    {(row.raw as any)?.moneda === 'USD' ? 'USD' : 'ARS'}
                  </td>
                  <td className="px-4 py-2 text-xs text-gray-500 dark:text-gray-400 whitespace-nowrap">
                    {row.cuotaActual && row.cuotasTotal ? `${row.cuotaActual}/${row.cuotasTotal}` : '—'}
                  </td>
                  <td className="px-4 py-2 text-right font-medium">{formatMoney(row.importe)}</td>
                  <td className="px-4 py-2">
                    <select
                      value={row.tipo}
                      onChange={(e) => updateRowType(idx, e.target.value as TipoMovimiento)}
                      className="text-xs border border-gray-200 dark:border-gray-600 rounded px-1.5 py-0.5 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                    >
                      <option value="gasto">Gasto</option>
                      <option value="ingreso">Ingreso</option>
                      <option value="ignorado">Ignorado</option>
                    </select>
                  </td>
                  <td className="px-4 py-2">
                    <select
                      value={row.categoria}
                      onChange={(e) => updateRowCategoria(idx, e.target.value)}
                      className="text-xs border border-gray-200 dark:border-gray-600 rounded px-1.5 py-0.5 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                    >
                      {['Alimentación', 'Educación', 'Hogar', 'Ocio', 'Otros', 'Salud', 'Servicios', 'Talleres', 'Viajes'].map(c => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ==================== MANUAL FORM ====================

function ManualForm({ categorias, onSave, onCancel }: {
  categorias: any[];
  onSave: (mov: Movimiento) => void;
  onCancel: () => void;
}) {
  const [form, setForm] = useState({
    tipo: 'gasto' as TipoMovimiento,
    fecha: new Date().toISOString().split('T')[0],
    descripcion: '',
    importe: '',
    categoria: 'Otros',
    fuente: 'Manual' as Fuente,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.descripcion || !form.importe) return;
    onSave({
      id: `mov-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
      fecha: form.fecha,
      tipo: form.tipo,
      descripcion: form.descripcion,
      importe: parseFloat(form.importe),
      categoria: form.categoria,
      fuente: form.fuente,
      creadoEn: new Date().toISOString(),
    });
  };

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4" onClick={() => { if (window.confirm('¿Cerrar sin guardar?')) onCancel(); }}>
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl w-full max-w-md" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 dark:border-gray-700">
          <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">Agregar movimiento</h3>
          <button onClick={onCancel} className="text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300">
            <X className="w-5 h-5" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Tipo</label>
            <div className="flex gap-2">
              {(['gasto', 'ingreso'] as TipoMovimiento[]).map(t => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setForm({ ...form, tipo: t })}
                  className={`flex-1 py-2 text-sm font-medium rounded-lg border transition-colors capitalize ${
                    form.tipo === t
                      ? t === 'gasto' ? 'bg-red-50 dark:bg-red-900/30 border-red-300 dark:border-red-700 text-red-700 dark:text-red-300' : 'bg-green-50 dark:bg-green-900/30 border-green-300 dark:border-green-700 text-green-700 dark:text-green-300'
                      : 'border-gray-200 dark:border-gray-600 text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700'
                  }`}
                >
                  {t === 'gasto' ? 'Gasto' : 'Ingreso'}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Fecha</label>
              <input
                type="date"
                value={form.fecha}
                onChange={e => setForm({ ...form, fecha: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-gray-200 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-[#FF8C6B]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Importe</label>
              <input
                type="number"
                step="0.01"
                value={form.importe}
                onChange={e => setForm({ ...form, importe: e.target.value })}
                placeholder="0"
                className="w-full px-3 py-2 text-sm border border-gray-200 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-[#FF8C6B] placeholder-gray-400 dark:placeholder-gray-500"
              />
            </div>
          </div>

          <div>
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Descripción</label>
              <input
                type="text"
                value={form.descripcion}
                onChange={e => setForm({ ...form, descripcion: e.target.value })}
                placeholder="Ej: Supermercado Carrefour"
                className="w-full px-3 py-2 text-sm border border-gray-200 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-[#FF8C6B] placeholder-gray-400 dark:placeholder-gray-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Categoría</label>
              <select
                value={form.categoria}
                onChange={e => setForm({ ...form, categoria: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-gray-200 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-[#FF8C6B]"
              >
                {categorias.filter(c => c.activa).map(c => (
                  <option key={c.id} value={c.nombre}>{c.nombre}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Fuente</label>
              <select
                value={form.fuente}
                onChange={e => setForm({ ...form, fuente: e.target.value as Fuente })}
                className="w-full px-3 py-2 text-sm border border-gray-200 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-[#FF8C6B]"
              >
                {['Tarjeta', 'Caja de ahorro', 'Efectivo', 'Manual'].map(f => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={onCancel}
              className="flex-1 py-2.5 text-sm font-medium text-gray-600 dark:text-gray-400 bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={!form.descripcion || !form.importe}
              className="flex-1 py-2.5 text-sm font-medium text-white bg-[#FF8C6B] rounded-lg hover:bg-[#E8543F] disabled:opacity-40 transition-colors"
            >
              Guardar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ==================== ARCHIVOS PAGE ====================

function ArchivosPage({ archivos }: { archivos: ArchivoImportado[] }) {
  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Archivos importados</h2>
      {archivos.length > 0 ? (
        <div className="space-y-2">
          {archivos.map(arch => (
            <div key={arch.id} className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 px-4 py-3 flex items-center gap-4 transition-colors">
              <div className="bg-blue-50 dark:bg-blue-900/30 p-2 rounded-lg">
                <FileSpreadsheet className="w-5 h-5 text-[#FF8C6B] dark:text-[#FF8C6B]" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{arch.nombre}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {arch.cantidadMovimientos} movimientos · {arch.fuente} · {formatDate(arch.fechaImportacion)}
                </p>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-12 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 transition-colors">
          <FileSpreadsheet className="w-10 h-10 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
          <p className="text-sm text-gray-400 dark:text-gray-500">No hay archivos importados</p>
        </div>
      )}
    </div>
  );
}

// ==================== SETTINGS PAGE ====================

function SettingsPage({ categorias, onSaveCategorias, onExportBackup, onImportBackup, onClearData, movimientos }: {
  categorias: any[];
  onSaveCategorias: (cats: any[]) => void;
  onExportBackup: () => void;
  onImportBackup: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onClearData: () => void;
  movimientos: Movimiento[];
}) {
  const [editingCats, setEditingCats] = useState([...categorias]);
  const [newCatName, setNewCatName] = useState('');
  const backupInputRef = useRef<HTMLInputElement>(null);

  const addCategory = () => {
    if (!newCatName.trim()) return;
    const newCat = {
      id: `cat-${Date.now()}`,
      nombre: newCatName.trim(),
      activa: true,
      orden: editingCats.length + 1,
    };
    setEditingCats([...editingCats, newCat]);
    setNewCatName('');
  };

  const toggleActive = (id: string) => {
    setEditingCats(editingCats.map(c => c.id === id ? { ...c, activa: !c.activa } : c));
  };

  const renameCategory = (id: string, newName: string) => {
    setEditingCats(editingCats.map(c => c.id === id ? { ...c, nombre: newName } : c));
  };

  const handleSave = () => {
    onSaveCategorias(editingCats);
  };

  return (
    <div className="space-y-8 max-w-2xl">
      {/* Categories */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5 transition-colors">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">Categorías</h3>
          <button
            onClick={handleSave}
            className="px-3 py-1.5 text-sm font-medium text-white bg-[#FF8C6B] rounded-lg hover:bg-[#E8543F] transition-colors"
          >
            Guardar cambios
          </button>
        </div>

        <div className="flex gap-2 mb-4">
          <input
            type="text"
            value={newCatName}
            onChange={e => setNewCatName(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && addCategory()}
            placeholder="Nueva categoría..."
            className="flex-1 px-3 py-2 text-sm border border-gray-200 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-[#FF8C6B] placeholder-gray-400 dark:placeholder-gray-500"
          />
          <button
            onClick={addCategory}
            disabled={!newCatName.trim()}
            className="px-3 py-2 text-sm font-medium text-white bg-green-600 rounded-lg hover:bg-green-700 disabled:opacity-40 transition-colors"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2">
          {editingCats.sort((a, b) => a.orden - b.orden).map(cat => {
            const hasMovements = movimientos.some(m => m.categoria === cat.nombre);
            return (
              <div key={cat.id} className={`flex items-center gap-3 px-3 py-2 rounded-lg border ${cat.activa ? 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-700/50' : 'border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50 opacity-60'}`}>
                <input
                  type="text"
                  value={cat.nombre}
                  onChange={e => renameCategory(cat.id, e.target.value)}
                  disabled={hasMovements}
                  className="flex-1 text-sm border-0 bg-transparent focus:outline-none focus:ring-0 disabled:text-gray-400 dark:disabled:text-gray-500 text-gray-900 dark:text-gray-100"
                />
                {hasMovements && <span className="text-xs text-gray-400 dark:text-gray-500">con datos</span>}
                <button
                  onClick={() => toggleActive(cat.id)}
                  className={`p-1 rounded transition-colors ${cat.activa ? 'text-green-600 hover:bg-green-50' : 'text-gray-400 hover:bg-gray-100'}`}
                  title={cat.activa ? 'Desactivar' : 'Reactivar'}
                >
                  {cat.activa ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Data management */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5 transition-colors">
        <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100 mb-4">Datos</h3>
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <button
              onClick={onExportBackup}
              className="flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
            >
              <Download className="w-4 h-4" />
              Exportar todos mis datos (JSON)
            </button>
          </div>

          <div className="flex items-center gap-3">
            <input
              ref={backupInputRef}
              type="file"
              accept=".json"
              onChange={onImportBackup}
              className="hidden"
            />
            <button
              onClick={() => backupInputRef.current?.click()}
              className="flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
            >
              <Upload className="w-4 h-4" />
              Importar respaldo
            </button>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={onClearData}
              className="flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-700 rounded-lg hover:bg-red-100 dark:hover:bg-red-900/50 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
              Eliminar todos los datos
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ==================== BULK ENTRY SCREEN ====================

type BulkStep = 'input' | 'review' | 'done';

interface BulkEntryScreenProps {
  categorias: any[];
  movimientos: Movimiento[];
  fecha: string;
  setFecha: (f: string) => void;
  fuente: Fuente;
  setFuente: (f: Fuente) => void;
  text: string;
  setText: (t: string) => void;
  rows: any[];
  setRows: (r: any[]) => void;
  step: BulkStep;
  setStep: (s: BulkStep) => void;
  onConfirm: (movimientos: Movimiento[]) => void;
  onCancel: () => void;
}

function BulkEntryScreen({ categorias, movimientos, fecha, setFecha, fuente, setFuente, text, setText, rows, setRows, step, setStep, onConfirm, onCancel }: BulkEntryScreenProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [totalCount, setTotalCount] = useState(0);

  const handleParse = useCallback(() => {
    if (!text.trim()) return;
    const result = parseBulkText(text, fecha, fuente);

    // Check for duplicates
    const existing = movimientos;
    for (const row of result.rows) {
      if (row.error) continue;
      const isDup = existing.some(m =>
        m.fecha === row.fecha &&
        Math.abs(m.importe - row.importe) < 1 &&
        m.descripcion.toLowerCase().substring(0, 15) === row.descripcion.toLowerCase().substring(0, 15)
      );
      if (isDup) row.error = 'Posible duplicado';
    }

    const valid = result.rows.filter(r => !r.error);
    setTotalCount(valid.length);
    setRows(result.rows);
    setStep('review');
  }, [text, fecha, fuente, movimientos, setRows, setStep]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      if (step === 'input') handleParse();
      else if (step === 'review') handleConfirmImport();
    }
  }, [step, handleParse]);

  const handleConfirmImport = useCallback(() => {
    const valid = rows.filter((r: any) => !r.error);
    const movimientos = bulkRowsToMovimientos(valid, 'Carga masiva');
    onConfirm(movimientos);
    setStep('done');
  }, [rows, onConfirm, setStep]);

  const handleDeleteRow = (idx: number) => {
    setRows(rows.filter((_: any, i: number) => i !== idx));
  };

  const handleUpdateRow = (idx: number, field: string, value: any) => {
    const newRows = [...rows];
    newRows[idx] = { ...newRows[idx], [field]: value };
    if (field === 'descripcion') {
      newRows[idx].categoria = categorizarPorDescripcion(value);
      newRows[idx].sugerida = true;
    }
    if (field === 'importe') {
      const num = parseFloat(value);
      newRows[idx].importe = isNaN(num) ? 0 : num;
      newRows[idx].error = isNaN(num) || num <= 0 ? 'Importe inválido' : undefined;
    }
    setRows(newRows);
  };

  const validRows = rows.filter((r: any) => !r.error);
  const errorRows = rows.filter((r: any) => r.error);
  const total = validRows.reduce((sum: number, r: any) => sum + r.importe, 0);

  const catTotals = validRows.reduce((acc: Record<string, number>, r: any) => {
    acc[r.categoria] = (acc[r.categoria] || 0) + r.importe;
    return acc;
  }, {} as Record<string, number>);

  if (step === 'done') {
    return (
      <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4" onClick={onCancel}>
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl w-full max-w-md p-6 text-center" onClick={e => e.stopPropagation()}>
          <div className="bg-green-50 dark:bg-green-900/30 rounded-full p-4 w-fit mx-auto mb-4">
            <Check className="w-8 h-8 text-green-600 dark:text-green-400" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-1">{totalCount} gastos agregados</h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">Total: {formatMoney(total)}</p>
          <div className="flex gap-2">
            <button
              onClick={() => { setStep('input'); setText(''); setRows([]); }}
              className="flex-1 py-2.5 text-sm font-medium text-gray-600 dark:text-gray-400 bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
            >
              Volver al dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4" onClick={() => { if (window.confirm('¿Cerrar sin guardar los cambios?')) onCancel(); }}>
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col" onClick={e => e.stopPropagation()} onKeyDown={handleKeyDown}>
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 dark:border-gray-700">
          <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">
            {step === 'input' ? 'Cargar gastos' : `Revisar ${validRows.length} gastos`}
          </h3>
          <button onClick={onCancel} className="text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300">
            <X className="w-5 h-5" />
          </button>
        </div>

        {step === 'input' ? (
          /* INPUT STEP */
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Pegá una lista de gastos. Formato: <code className="bg-gray-100 dark:bg-gray-700 px-1 rounded text-xs">Fecha | Descripción | Importe | Categoría</code>
            </p>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Fecha por defecto</label>
                <input
                  type="date"
                  value={fecha}
                  onChange={e => setFecha(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-gray-200 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-[#FF8C6B]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Fuente</label>
                <select
                  value={fuente}
                  onChange={e => setFuente(e.target.value as Fuente)}
                  className="w-full px-3 py-2 text-sm border border-gray-200 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-[#FF8C6B]"
                >
                  {['Manual', 'Tarjeta', 'Caja de ahorro', 'Efectivo'].map(f => (
                    <option key={f} value={f}>{f}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                Pegá tus gastos acá
              </label>
              <textarea
                ref={textareaRef}
                value={text}
                onChange={e => setText(e.target.value)}
                placeholder={`Ejemplo:\nCoto 85400\nRestaurante 32500\nFarmacia 12800\nLimpieza 18500\nNetflix 8999\n\nO con formato completo:\n08/08/2026 | Supermercado Coto | 85400 | Alimentación`}
                className="w-full h-64 px-3 py-2 text-sm border border-gray-200 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-[#FF8C6B] resize-none font-mono placeholder-gray-400 dark:placeholder-gray-500"
                autoFocus
              />
            </div>

            <div className="flex items-center justify-between pt-2">
              <p className="text-xs text-gray-400 dark:text-gray-500">Ctrl+Enter para procesar</p>
              <div className="flex gap-2">
                <button
                  onClick={onCancel}
                  className="px-4 py-2 text-sm font-medium text-gray-600 dark:text-gray-400 bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleParse}
                  disabled={!text.trim()}
                  className="px-4 py-2 text-sm font-medium text-white bg-[#FF8C6B] rounded-lg hover:bg-[#E8543F] disabled:opacity-40 transition-colors"
                >
                  Procesar
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* REVIEW STEP */
          <div className="flex-1 overflow-y-auto flex flex-col">
            {/* Summary bar */}
            <div className="px-5 py-3 border-b border-gray-100 dark:border-gray-700 flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-4">
                <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                  {validRows.length} gastos
                </span>
                <span className="text-sm font-semibold text-[#FF8C6B] dark:text-[#FF8C6B]">
                  Total: {formatMoney(total)}
                </span>
                {errorRows.length > 0 && (
                  <span className="text-xs text-yellow-600 dark:text-yellow-400">
                    {errorRows.length} con errores
                  </span>
                )}
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setStep('input')}
                  className="px-3 py-1.5 text-xs font-medium text-gray-600 dark:text-gray-400 bg-gray-100 dark:bg-gray-700 rounded-md hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                >
                  Editar texto
                </button>
                <button
                  onClick={handleConfirmImport}
                  disabled={validRows.length === 0}
                  className="flex items-center gap-1.5 px-4 py-1.5 text-sm font-medium text-white bg-green-600 rounded-lg hover:bg-green-700 disabled:opacity-40 transition-colors"
                >
                  <Check className="w-4 h-4" />
                  Agregar {validRows.length} gastos
                </button>
              </div>
            </div>

            {/* Category summary */}
            {Object.keys(catTotals).length > 0 && (
              <div className="px-5 py-3 border-b border-gray-100 dark:border-gray-700 flex gap-3 flex-wrap">
                {Object.entries(catTotals)
                  .sort(([, a], [, b]) => b - a)
                  .map(([cat, total]) => (
                    <span key={cat} className="text-xs bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 px-2 py-0.5 rounded-full">
                      {cat} {formatMoney(total)}
                    </span>
                  ))}
              </div>
            )}

            {/* Editable table */}
            <div className="flex-1 overflow-auto">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-gray-50 dark:bg-gray-800">
                  <tr className="text-left text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                    <th className="px-4 py-2 font-medium w-8"></th>
                    <th className="px-4 py-2 font-medium">Fecha</th>
                    <th className="px-4 py-2 font-medium">Descripción</th>
                    <th className="px-4 py-2 font-medium">Importe</th>
                    <th className="px-4 py-2 font-medium">Categoría</th>
                    <th className="px-4 py-2 font-medium">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 dark:divide-gray-700/50">
                  {rows.map((row: any, idx: number) => (
                    <tr
                      key={idx}
                      className={`transition-colors ${
                        row.error
                          ? 'bg-red-50 dark:bg-red-900/20'
                          : 'hover:bg-gray-50 dark:hover:bg-gray-700/30'
                      }`}
                    >
                      <td className="px-4 py-1.5">
                        <button
                          onClick={() => handleDeleteRow(idx)}
                          className="text-gray-400 hover:text-red-500 transition-colors"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </td>
                      <td className="px-4 py-1.5">
                        <input
                          type="date"
                          value={row.fecha}
                          onChange={e => handleUpdateRow(idx, 'fecha', e.target.value)}
                          className="w-full px-2 py-1 text-xs border border-gray-200 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-1 focus:ring-[#FF8C6B]"
                        />
                      </td>
                      <td className="px-4 py-1.5">
                        <input
                          type="text"
                          value={row.descripcion}
                          onChange={e => handleUpdateRow(idx, 'descripcion', e.target.value)}
                          className="w-full px-2 py-1 text-xs border border-gray-200 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-1 focus:ring-[#FF8C6B]"
                        />
                      </td>
                      <td className="px-4 py-1.5">
                        <input
                          type="text"
                          value={row.importe}
                          onChange={e => handleUpdateRow(idx, 'importe', e.target.value)}
                          className={`w-24 px-2 py-1 text-xs border rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-1 focus:ring-[#FF8C6B] ${
                            row.error ? 'border-red-300 dark:border-red-700' : 'border-gray-200 dark:border-gray-600'
                          }`}
                        />
                      </td>
                      <td className="px-4 py-1.5">
                        <select
                          value={row.categoria}
                          onChange={e => handleUpdateRow(idx, 'categoria', e.target.value)}
                          className="w-full px-2 py-1 text-xs border border-gray-200 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-1 focus:ring-[#FF8C6B]"
                        >
                          {categorias.filter((c: any) => c.activa).map((c: any) => (
                            <option key={c.id} value={c.nombre}>{c.nombre}</option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-1.5">
                        {row.error ? (
                          <span className="text-xs text-red-600 dark:text-red-400">{row.error}</span>
                        ) : row.sugerida ? (
                          <span className="text-xs text-yellow-600 dark:text-yellow-400">sugerida</span>
                        ) : (
                          <span className="text-xs text-green-600 dark:text-green-400">OK</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Footer */}
            <div className="px-5 py-3 border-t border-gray-100 dark:border-gray-700 flex items-center justify-between">
              <p className="text-xs text-gray-400 dark:text-gray-500">Ctrl+Enter para confirmar</p>
              <div className="flex gap-2">
                <button
                  onClick={() => setStep('input')}
                  className="px-3 py-1.5 text-xs font-medium text-gray-600 dark:text-gray-400 bg-gray-100 dark:bg-gray-700 rounded-md hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                >
                  Volver
                </button>
                <button
                  onClick={handleConfirmImport}
                  disabled={validRows.length === 0}
                  className="flex items-center gap-1.5 px-4 py-1.5 text-sm font-medium text-white bg-green-600 rounded-lg hover:bg-green-700 disabled:opacity-40 transition-colors"
                >
                  <Check className="w-4 h-4" />
                  Agregar {validRows.length} gastos
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default AuthenticatedApp;
