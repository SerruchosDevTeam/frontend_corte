import { useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { KPICard } from './components/KPICard';
import { CamaraGrid, Pallet } from './components/CamaraGrid';
import { AlertasList } from './components/AlertasList';
import { PalletDetailPanel } from './components/PalletDetailPanel';
import { NuevoIngresoModal } from './components/NuevoIngresoModal';
import { AlertasView } from './components/AlertasView';
import { InventarioTable } from './components/InventarioTable';
import { RegistroActividad, ActivityEntry } from './components/RegistroActividad';
import { Package, AlertTriangle, Truck, Thermometer, Settings, ChevronRight, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { Toaster } from 'sonner';

const h = (hours: number) => new Date(Date.now() - hours * 3600000).toISOString();
const m = (mins: number) => new Date(Date.now() - mins * 60000).toISOString();

const initialPallets: Pallet[] = [
  { id: '1',  lote: 'L-2406-001', estilo: 'Lager', fechaEnvasado: h(22),   posicion: { row: 0, col: 0 }, estado: 'En Cámara', cantidad: 48, notasCalidad: ['Control temp. OK — 2.1°C al ingreso'] },
  { id: '2',  lote: 'I-2406-012', estilo: 'IPA',   fechaEnvasado: h(19.5), posicion: { row: 0, col: 1 }, estado: 'En Cámara', cantidad: 36 },
  { id: '3',  lote: 'L-2406-002', estilo: 'Lager', fechaEnvasado: h(14),   posicion: { row: 0, col: 2 }, estado: 'En Cámara', cantidad: 48 },
  { id: '4',  lote: 'I-2406-013', estilo: 'IPA',   fechaEnvasado: h(13),   posicion: { row: 1, col: 0 }, estado: 'En Cámara', cantidad: 36 },
  { id: '5',  lote: 'A-2406-008', estilo: 'Ámbar', fechaEnvasado: h(67),   posicion: { row: 0, col: 3 }, estado: 'En Cámara', cantidad: 40 },
  { id: '6',  lote: 'S-2406-003', estilo: 'Stout', fechaEnvasado: h(48),   posicion: { row: 0, col: 4 }, estado: 'En Cámara', cantidad: 32 },
  { id: '7',  lote: 'A-2406-009', estilo: 'Ámbar', fechaEnvasado: h(63),   posicion: { row: 1, col: 1 }, estado: 'En Cámara', cantidad: 40 },
  { id: '8',  lote: 'L-2406-003', estilo: 'Lager', fechaEnvasado: h(4),    posicion: { row: 1, col: 2 }, estado: 'En Camión', cantidad: 48 },
  { id: '9',  lote: 'S-2406-004', estilo: 'Stout', fechaEnvasado: h(62),   posicion: { row: 1, col: 3 }, estado: 'En Cámara', cantidad: 32 },
  { id: '10', lote: 'I-2406-014', estilo: 'IPA',   fechaEnvasado: h(6),    posicion: { row: 2, col: 0 }, estado: 'En Cámara', cantidad: 36 },
  { id: '11', lote: 'A-2406-010', estilo: 'Ámbar', fechaEnvasado: h(15),   posicion: { row: 2, col: 1 }, estado: 'En Cámara', cantidad: 40 },
  { id: '12', lote: 'L-2406-004', estilo: 'Lager', fechaEnvasado: h(3),    posicion: { row: 2, col: 2 }, estado: 'En Cámara', cantidad: 48 },
  { id: '13', lote: 'S-2406-005', estilo: 'Stout', fechaEnvasado: h(28),   posicion: { row: 2, col: 3 }, estado: 'En Cámara', cantidad: 32 },
  { id: '14', lote: 'I-2406-015', estilo: 'IPA',   fechaEnvasado: h(10),   posicion: { row: 3, col: 0 }, estado: 'En Camión', cantidad: 36 },
  { id: '15', lote: 'A-2406-011', estilo: 'Ámbar', fechaEnvasado: h(44),   posicion: { row: 3, col: 1 }, estado: 'En Cámara', cantidad: 40 },
  { id: '16', lote: 'L-2406-005', estilo: 'Lager', fechaEnvasado: h(2),    posicion: { row: 3, col: 2 }, estado: 'En Cámara', cantidad: 48 },
  { id: '17', lote: 'S-2406-006', estilo: 'Stout', fechaEnvasado: h(55),   posicion: { row: 4, col: 0 }, estado: 'En Cámara', cantidad: 32 },
  { id: '18', lote: 'I-2406-016', estilo: 'IPA',   fechaEnvasado: h(5),    posicion: { row: 4, col: 1 }, estado: 'En Cámara', cantidad: 36 },
];

const initialActividad: ActivityEntry[] = [
  { id: 'a1', tipo: 'Ingreso',    lote: 'L-2406-005', estilo: 'Lager', fechaHora: m(120), descripcion: 'Ingreso desde línea de envasado. Posición D3 asignada por sistema FIFO.', usuario: 'Yanet C.',    cantidad: 48 },
  { id: 'a2', tipo: 'Ingreso',    lote: 'I-2406-016', estilo: 'IPA',   fechaHora: m(300), descripcion: 'Ingreso de nuevo lote. Posición E2. Temperatura 2.0°C al ingreso.',      usuario: 'Jefe Planta', cantidad: 36 },
  { id: 'a3', tipo: 'Despacho',   lote: 'L-2406-003', estilo: 'Lager', fechaHora: m(180), descripcion: 'Despacho a Camión Norte. 48 cajas. Pedido Distribuidora Sur.',             usuario: 'Yanet C.',    cantidad: 48 },
  { id: 'a4', tipo: 'Nota',       lote: 'S-2406-003', estilo: 'Stout', fechaHora: m(240), descripcion: 'Control de temperatura: 2.1°C. Etiquetado correcto. Sin anomalías.',      usuario: 'Yanet C.' },
  { id: 'a5', tipo: 'Movimiento', lote: 'A-2406-010', estilo: 'Ámbar', fechaHora: m(360), descripcion: 'Movido de posición C2 a D2 por reorganización FIFO. Sin daños.',          usuario: 'Jefe Planta' },
  { id: 'a6', tipo: 'Ingreso',    lote: 'S-2406-006', estilo: 'Stout', fechaHora: m(420), descripcion: 'Ingreso desde línea 2. Posición E1. Lote con 32 cajas.',                  usuario: 'Jefe Planta', cantidad: 32 },
  { id: 'a7', tipo: 'Despacho',   lote: 'I-2406-015', estilo: 'IPA',   fechaHora: m(480), descripcion: 'Despacho a Camión Este. 36 cajas. Pedido Cliente A (urgente FIFO).',      usuario: 'Yanet C.',    cantidad: 36 },
  { id: 'a8', tipo: 'Ingreso',    lote: 'A-2406-008', estilo: 'Ámbar', fechaHora: m(660), descripcion: 'Ingreso lote Ámbar. Posición A4. Temperatura revisada OK.',               usuario: 'Yanet C.',    cantidad: 40 },
];

export default function App() {
  const [activeView, setActiveView] = useState('dashboard');
  // Colapsar sidebar por defecto en pantallas pequeñas
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => window.innerWidth < 768);
  const [selectedPallet, setSelectedPallet] = useState<Pallet | null>(null);
  const [showNuevoIngreso, setShowNuevoIngreso] = useState(false);
  const [pallets, setPallets] = useState<Pallet[]>(initialPallets);
  const [actividad, setActividad] = useState<ActivityEntry[]>(initialActividad);

  const capacidadPct = Math.round((pallets.filter(p => p.estado === 'En Cámara').length / 25) * 100);
  const alertasCriticas = pallets.filter(p => {
    const horas = (Date.now() - new Date(p.fechaEnvasado).getTime()) / 3600000;
    const limite = ['Lager', 'IPA'].includes(p.estilo) ? 24 : 72;
    return (limite - horas) < 6;
  }).length;
  const stockTransito = pallets.filter(p => p.estado === 'En Camión').length;

  const handleIngreso = (data: Omit<Pallet, 'id'>) => {
    const newPallet: Pallet = { ...data, id: Date.now().toString() };
    setPallets(prev => [...prev, newPallet]);
    setActividad(prev => [{
      id: Date.now().toString(), tipo: 'Ingreso', lote: data.lote, estilo: data.estilo,
      fechaHora: new Date().toISOString(),
      descripcion: `Ingreso a Fila ${data.posicion.row + 1}, Col ${data.posicion.col + 1}. ${data.cantidad} cajas.${data.notasCalidad?.length ? ' Nota: ' + data.notasCalidad[0] : ''}`,
      usuario: 'Yanet C.', cantidad: data.cantidad,
    }, ...prev]);
    toast.success('Ingreso registrado', { description: `Lote ${data.lote} ingresado a la cámara` });
  };

  const handleUpdate = (palletActualizado: Pallet, nota: string) => {
    const oldPallet = pallets.find(p => p.id === palletActualizado.id);
    const notasActualizadas = nota.trim()
      ? [...(palletActualizado.notasCalidad ?? []), nota.trim()]
      : palletActualizado.notasCalidad;
    setPallets(prev => prev.map(p => p.id === palletActualizado.id ? { ...palletActualizado, notasCalidad: notasActualizadas } : p));
    if (nota.trim()) {
      setActividad(prev => [{
        id: Date.now().toString(), tipo: 'Nota', lote: palletActualizado.lote, estilo: palletActualizado.estilo,
        fechaHora: new Date().toISOString(), descripcion: nota.trim(), usuario: 'Yanet C.',
      }, ...prev]);
      toast.success('Nota registrada', { description: `Lote ${palletActualizado.lote}` });
    }
    if (oldPallet && (oldPallet.posicion.row !== palletActualizado.posicion.row || oldPallet.posicion.col !== palletActualizado.posicion.col)) {
      setActividad(prev => [{
        id: Date.now().toString() + '_mov', tipo: 'Movimiento', lote: palletActualizado.lote, estilo: palletActualizado.estilo,
        fechaHora: new Date().toISOString(),
        descripcion: `Movido de Fila ${oldPallet.posicion.row + 1}-Col ${oldPallet.posicion.col + 1} a Fila ${palletActualizado.posicion.row + 1}-Col ${palletActualizado.posicion.col + 1}.`,
        usuario: 'Yanet C.',
      }, ...prev]);
      toast.success('Ubicación actualizada', { description: `Lote ${palletActualizado.lote} movido` });
    }
    setSelectedPallet(null);
  };

  const handleDespacho = (pallet: Pallet) => {
    setPallets(prev => prev.map(p => p.id === pallet.id ? { ...p, estado: 'En Camión' } : p));
    setActividad(prev => [{
      id: Date.now().toString(), tipo: 'Despacho', lote: pallet.lote, estilo: pallet.estilo,
      fechaHora: new Date().toISOString(),
      descripcion: `Despacho desde Fila ${pallet.posicion.row + 1}, Col ${pallet.posicion.col + 1}. ${pallet.cantidad} cajas.`,
      usuario: 'Yanet C.', cantidad: pallet.cantidad,
    }, ...prev]);
    toast.success('Despacho registrado', { description: `Lote ${pallet.lote} marcado como En Camión` });
    setSelectedPallet(null);
  };

  const handleVerEnCamara = (pallet: Pallet) => {
    setSelectedPallet(pallet);
    setActiveView('camara');
  };

  const renderView = () => {
    switch (activeView) {

      case 'dashboard':
        return (
          <div className="p-4 sm:p-8">
            {/* Header — se apila en móvil */}
            <div className="flex flex-col gap-3 mb-6 sm:flex-row sm:items-start sm:justify-between sm:mb-7">
              <div>
                <h2 className="text-white text-xl sm:text-2xl font-semibold mb-1">Dashboard General</h2>
                <p className="text-gray-400 text-sm">Gestión FIFO — Cervecería Cuello Negro</p>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <div className="flex items-center gap-2 px-3 py-2 bg-emerald-500/10 border border-emerald-500/30 rounded-lg">
                  <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <Thermometer size={14} className="text-emerald-400" />
                  <span className="text-emerald-300 text-sm font-medium">2.1°C — Normal</span>
                </div>
                <button
                  onClick={() => setShowNuevoIngreso(true)}
                  className="flex-1 sm:flex-none px-4 py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-semibold text-sm transition-colors flex items-center justify-center gap-2"
                >
                  <Plus size={16} />
                  Nuevo Ingreso
                </button>
              </div>
            </div>

            {/* KPI Cards — 1 col móvil, 3 col desktop */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
              <KPICard
                title="Capacidad de Cámara"
                value={`${capacidadPct}%`}
                icon={Package}
                trend={`${pallets.filter(p => p.estado === 'En Cámara').length}/25 posiciones`}
                status={capacidadPct > 85 ? 'warning' : 'normal'}
              />
              <KPICard
                title="Alertas Críticas FIFO"
                value={alertasCriticas}
                icon={AlertTriangle}
                trend={alertasCriticas > 0 ? 'Requieren atención' : 'Sin alertas activas'}
                status={alertasCriticas > 0 ? 'critical' : 'normal'}
              />
              <KPICard
                title="Stock en Tránsito"
                value={stockTransito}
                icon={Truck}
                trend={`${stockTransito} pallet${stockTransito !== 1 ? 's' : ''} en camión`}
                status="normal"
              />
            </div>

            {/* Grid + Alertas — 1 col móvil, 2 col desktop */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div>
                <CamaraGrid
                  pallets={pallets}
                  onPalletClick={setSelectedPallet}
                  selectedPallet={selectedPallet}
                />
                <button
                  onClick={() => setActiveView('camara')}
                  className="mt-3 w-full py-2.5 text-sm text-gray-400 border border-[#2a2a2a] rounded-xl hover:bg-[#1a1a1a] hover:text-white transition-colors flex items-center justify-center gap-2"
                >
                  Ver vista completa de cámara
                  <ChevronRight size={14} />
                </button>
              </div>
              <AlertasList pallets={pallets} onPalletClick={setSelectedPallet} />
            </div>
          </div>
        );

      case 'camara':
        return (
          <div className="p-4 sm:p-8">
            <div className="flex flex-col gap-3 mb-6 sm:flex-row sm:items-start sm:justify-between sm:mb-7">
              <div>
                <h2 className="text-white text-xl sm:text-2xl font-semibold mb-1">Vista de Cámara</h2>
                <p className="text-gray-400 text-sm">Distribución en tiempo real · Toca un pallet para ver detalles</p>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <div className="flex items-center gap-2 px-3 py-2 bg-emerald-500/10 border border-emerald-500/30 rounded-lg">
                  <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <Thermometer size={14} className="text-emerald-400" />
                  <span className="text-emerald-300 text-sm font-medium">2.1°C — Normal</span>
                </div>
                <button
                  onClick={() => setShowNuevoIngreso(true)}
                  className="flex-1 sm:flex-none px-4 py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-semibold text-sm transition-colors flex items-center justify-center gap-2"
                >
                  <Plus size={16} />
                  Nuevo Ingreso
                </button>
              </div>
            </div>
            <CamaraGrid
              pallets={pallets}
              onPalletClick={setSelectedPallet}
              selectedPallet={selectedPallet}
              showLabels
            />
          </div>
        );

      case 'alertas':
        return (
          <AlertasView
            pallets={pallets}
            onVerEnCamara={handleVerEnCamara}
            onDespacho={handleDespacho}
            onNuevoIngreso={() => setShowNuevoIngreso(true)}
          />
        );

      case 'inventario':
        return (
          <InventarioTable
            pallets={pallets}
            onVerEnCamara={handleVerEnCamara}
            onDespacho={handleDespacho}
            onNuevoIngreso={() => setShowNuevoIngreso(true)}
          />
        );

      case 'registro':
        return (
          <RegistroActividad
            pallets={pallets}
            actividad={actividad}
            onNuevoIngreso={() => setShowNuevoIngreso(true)}
            onDespacho={handleDespacho}
          />
        );

      case 'config':
        return (
          <div className="p-4 sm:p-8 max-w-2xl">
            <div className="mb-6">
              <h2 className="text-white text-xl sm:text-2xl font-semibold mb-1">Configuración</h2>
              <p className="text-gray-400 text-sm">Parámetros del sistema FIFO y la cámara de frío</p>
            </div>
            <div className="space-y-4">
              {[
                { section: 'Temperatura de Cámara', items: [{ label: 'Temperatura mínima', value: '1.0°C' }, { label: 'Temperatura máxima', value: '4.0°C' }, { label: 'Alerta si supera', value: '5.0°C' }] },
                { section: 'Límites FIFO por Estilo', items: [{ label: 'Lager — máx. fuera de cámara', value: '24 horas' }, { label: 'IPA — máx. fuera de cámara', value: '24 horas' }, { label: 'Ámbar — máx. fuera de cámara', value: '72 horas' }, { label: 'Stout — máx. fuera de cámara', value: '72 horas' }] },
                { section: 'Alertas', items: [{ label: 'Umbral alerta crítica', value: '< 6h restantes' }, { label: 'Umbral alerta preventiva', value: '< 12h restantes' }] },
              ].map(({ section, items }) => (
                <div key={section} className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl overflow-hidden">
                  <div className="px-4 py-3 border-b border-[#2a2a2a] flex items-center gap-2">
                    <Settings size={14} className="text-amber-400" />
                    <h3 className="text-white font-medium text-sm">{section}</h3>
                  </div>
                  <div className="divide-y divide-[#2a2a2a]">
                    {items.map(({ label, value }) => (
                      <div key={label} className="flex items-center justify-between px-4 py-3.5 gap-3">
                        <span className="text-gray-400 text-sm">{label}</span>
                        <span className="text-amber-400 font-medium text-sm bg-amber-500/10 px-3 py-1 rounded-lg shrink-0">{value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="flex h-screen bg-[#0f0f0f] text-white overflow-hidden">
      <Toaster position="top-right" theme="dark" richColors />

      <Sidebar
        activeView={activeView}
        onViewChange={(v) => { setActiveView(v); setSelectedPallet(null); }}
        collapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed(c => !c)}
      />

      <main className="flex-1 overflow-auto min-w-0">
        {renderView()}
      </main>

      {selectedPallet && (
        <PalletDetailPanel
          pallet={selectedPallet}
          onClose={() => setSelectedPallet(null)}
          onUpdate={handleUpdate}
          onDespacho={handleDespacho}
        />
      )}

      {showNuevoIngreso && (
        <NuevoIngresoModal
          pallets={pallets}
          onClose={() => setShowNuevoIngreso(false)}
          onConfirm={handleIngreso}
        />
      )}
    </div>
  );
}
