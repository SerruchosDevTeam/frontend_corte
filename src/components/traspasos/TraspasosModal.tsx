'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import useSWR, { useSWRConfig } from 'swr';
import { toast } from 'sonner';
import { ArrowLeftRight, ArrowRight, Check, Loader2, MapPin, Search, X } from 'lucide-react';
import {
  BODEGA2_STOCK_KEY,
  INVENTORY_KEY,
  locationInventory,
  type InventoryRow,
} from '@/lib/account-inventory-api';
import { PALLETS_KEY, usePallets } from '@/hooks/usePallets';
import { ACTIVIDAD_KEY } from '@/hooks/useActividad';
import { useColoresCerveza } from '@/hooks/useColoresCerveza';
import { envaseIcon } from '@/lib/envase-icon';
import { describirPosicionCamara } from '@/lib/posiciones-camara';
import {
  normalizarEnvasePallet,
  sugerirCeldaLibreCamara,
  traspasosApi,
  type PosicionCamaraInput,
  type UbicacionTraspaso,
} from '@/lib/traspasos-api';
import type { Pallet } from '@/lib/types';
import { SelectorCeldaCamara } from './SelectorCeldaCamara';

const UBICACIONES: { id: UbicacionTraspaso; label: string }[] = [
  { id: 'PATIO', label: 'Patio' },
  { id: 'CAMARA_FRIO_1', label: 'Cámara de frío' },
  { id: 'BODEGA_2', label: 'Bodega 2' },
];

const destinoPorDefecto = (origen: UbicacionTraspaso): UbicacionTraspaso =>
  origen === 'PATIO' ? 'CAMARA_FRIO_1' : origen === 'CAMARA_FRIO_1' ? 'PATIO' : 'PATIO';

export interface TraspasosModalProps {
  origenInicial: UbicacionTraspaso;
  destinoInicial?: UbicacionTraspaso;
  palletInicialId?: number;
  onClose: () => void;
}

export function TraspasosModal({
  origenInicial,
  destinoInicial,
  palletInicialId,
  onClose,
}: TraspasosModalProps) {
  const { mutate: globalMutate } = useSWRConfig();
  const { badge } = useColoresCerveza();
  const dialogRef = useRef<HTMLDivElement>(null);

  const [origen, setOrigen] = useState<UbicacionTraspaso>(origenInicial);
  const [destino, setDestino] = useState<UbicacionTraspaso>(
    destinoInicial && destinoInicial !== origenInicial ? destinoInicial : destinoPorDefecto(origenInicial),
  );
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [posicionesPorPallet, setPosicionesPorPallet] = useState<Record<number, PosicionCamaraInput>>({});
  const [editandoCeldaId, setEditandoCeldaId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const inicialAplicado = useRef(false);

  const { pallets: camaraPallets, isLoading: loadingCamara } = usePallets(true);
  const { data: patioData, isLoading: loadingPatio } = useSWR(
    ['inventario-ubicacion', 'patio'],
    () => locationInventory('patio'),
  );

  const palletsEnCamara = useMemo(
    () => camaraPallets.filter(p => p.estado === 'En Cámara'),
    [camaraPallets],
  );
  const palletsEnPatio = useMemo(() => patioData?.rows ?? [], [patioData]);

  useEffect(() => {
    dialogRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, saving]);

  const cambiarOrigen = (nuevoOrigen: UbicacionTraspaso) => {
    setOrigen(nuevoOrigen);
    if (destino === nuevoOrigen) setDestino(destinoPorDefecto(nuevoOrigen));
    setSelectedIds([]);
    setPosicionesPorPallet({});
    setEditandoCeldaId(null);
    setErrorMsg('');
    setSearch('');
  };

  const cambiarDestino = (nuevoDestino: UbicacionTraspaso) => {
    if (nuevoDestino === origen) return;
    setDestino(nuevoDestino);
    setSelectedIds([]);
    setPosicionesPorPallet({});
    setEditandoCeldaId(null);
    setErrorMsg('');
  };

  const construirVirtuales = useCallback(
    (excluirId?: number): Pallet[] => {
      const extras: Pallet[] = [];
      for (const id of selectedIds) {
        if (id === excluirId) continue;
        const pos = posicionesPorPallet[id];
        const row = palletsEnPatio.find(p => p.id === id);
        if (!pos || !row) continue;
        extras.push({
          id: `virtual-${id}`,
          lote: row.lote,
          estilo: row.cerveza,
          fechaEnvasado: row.fechaEnvasado,
          posicion: { row: pos.row, col: pos.col, nivel: pos.nivel },
          estado: 'En Cámara',
          cantidad: row.cantidad,
          envase: normalizarEnvasePallet(row.envase),
        });
      }
      return [...palletsEnCamara, ...extras];
    },
    [selectedIds, posicionesPorPallet, palletsEnPatio, palletsEnCamara],
  );

  const togglePatioPallet = useCallback(
    (row: InventoryRow) => {
      setErrorMsg('');
      if (selectedIds.includes(row.id)) {
        setSelectedIds(prev => prev.filter(id => id !== row.id));
        setPosicionesPorPallet(prev => {
          const next = { ...prev };
          delete next[row.id];
          return next;
        });
        if (editandoCeldaId === row.id) setEditandoCeldaId(null);
        return;
      }
      const envase = normalizarEnvasePallet(row.envase);
      const sugerida = sugerirCeldaLibreCamara(construirVirtuales(), envase);
      setSelectedIds(prev => [...prev, row.id]);
      if (sugerida) {
        setPosicionesPorPallet(prev => ({ ...prev, [row.id]: sugerida }));
      }
    },
    [selectedIds, editandoCeldaId, construirVirtuales],
  );

  // Preseleccionar pallet si se abrió desde el botón de fila en Patio
  useEffect(() => {
    if (
      inicialAplicado.current ||
      !palletInicialId ||
      origen !== 'PATIO' ||
      destino !== 'CAMARA_FRIO_1' ||
      loadingPatio ||
      loadingCamara
    ) {
      return;
    }
    const target = palletsEnPatio.find(p => p.id === palletInicialId);
    if (target) {
      inicialAplicado.current = true;
      togglePatioPallet(target);
    }
  }, [palletInicialId, origen, destino, loadingPatio, loadingCamara, palletsEnPatio, togglePatioPallet]);

  const toggleCamaraPallet = (id: number) => {
    setErrorMsg('');
    setSelectedIds(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]));
  };

  const revalidarTodo = async () => {
    await Promise.allSettled([
      globalMutate(PALLETS_KEY),
      globalMutate(BODEGA2_STOCK_KEY),
      globalMutate(INVENTORY_KEY),
      globalMutate(ACTIVIDAD_KEY),
      globalMutate('/pallets/lista'),
      globalMutate(key => Array.isArray(key) && key[0] === 'inventario-ubicacion'),
    ]);
  };

  const confirmarPatioACamara = async () => {
    if (!selectedIds.length || saving) return;
    const faltantes = selectedIds.filter(id => !posicionesPorPallet[id]);
    if (faltantes.length) {
      setErrorMsg('Asigna una celda disponible en Cámara a cada pallet seleccionado antes de confirmar.');
      return;
    }
    setSaving(true);
    setErrorMsg('');
    try {
      const items = selectedIds.map(idPallet => ({
        idPallet,
        posicion: posicionesPorPallet[idPallet],
      }));
      const res = await traspasosApi.patioACamara(items);
      await revalidarTodo();
      toast.success('Traspaso a Cámara completado', {
        description: `${res.traspasados} pallet${res.traspasados === 1 ? '' : 's'} ubicado${res.traspasados === 1 ? '' : 's'} en Cámara de frío.`,
      });
      onClose();
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'No se pudo completar el traspaso a Cámara.');
    } finally {
      setSaving(false);
    }
  };

  const confirmarCamaraAPatio = async () => {
    if (!selectedIds.length || saving) return;
    setSaving(true);
    setErrorMsg('');
    try {
      const res = await traspasosApi.camaraAPatio(selectedIds);
      await revalidarTodo();
      toast.success('Traspaso a Patio completado', {
        description: `${res.traspasados} pallet${res.traspasados === 1 ? '' : 's'} trasladado${res.traspasados === 1 ? '' : 's'} a Patio conservando sus notas.`,
      });
      onClose();
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'No se pudo completar el traspaso a Patio.');
    } finally {
      setSaving(false);
    }
  };

  const esPatioACamara = origen === 'PATIO' && destino === 'CAMARA_FRIO_1';
  const esCamaraAPatio = origen === 'CAMARA_FRIO_1' && destino === 'PATIO';
  const esFlujoBodega2 = origen === 'BODEGA_2' || destino === 'BODEGA_2';

  const patioFiltrado = palletsEnPatio.filter(row =>
    [row.lote, row.cerveza, row.envase, String(row.id)].some(t =>
      t.toLowerCase().includes(search.trim().toLowerCase()),
    ),
  );

  const camaraFiltrada = palletsEnCamara.filter(p =>
    [p.lote, p.estilo, p.envaseNombre ?? p.envase, p.id, describirPosicionCamara(p.posicion)].some(t =>
      t.toLowerCase().includes(search.trim().toLowerCase()),
    ),
  );

  const sinCeldaAsignada = esPatioACamara && selectedIds.some(id => !posicionesPorPallet[id]);

  return (
    <div className="fixed inset-0 z-[80] bg-black/75 flex items-end sm:items-center justify-center sm:p-4">
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-traspasos-titulo"
        className="w-full sm:max-w-3xl max-h-[92vh] bg-[#1a1a1a] border border-[#2f2f2f] rounded-t-2xl sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <header className="px-5 py-4 border-b border-[#2a2a2a] flex items-center justify-between gap-3 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center">
              <ArrowLeftRight size={20} />
            </div>
            <div>
              <h2 id="modal-traspasos-titulo" className="text-white font-semibold text-lg">
                Traspasos entre ubicaciones
              </h2>
              <p className="text-gray-400 text-xs">
                Mueve stock en ambos sentidos entre Patio, Cámara de frío y Bodega 2
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            aria-label="Cerrar ventana de traspasos"
            className="w-11 h-11 rounded-xl flex items-center justify-center text-gray-400 hover:text-white hover:bg-[#2a2a2a]"
          >
            <X size={20} />
          </button>
        </header>

        {/* Selector Origen → Destino */}
        <div className="px-5 py-4 bg-[#141414] border-b border-[#2a2a2a] grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] gap-3 items-center flex-shrink-0">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-gray-500 mb-1.5 font-semibold">Origen</p>
            <div className="grid grid-cols-3 gap-1.5">
              {UBICACIONES.map(u => (
                <button
                  key={u.id}
                  type="button"
                  disabled={saving}
                  onClick={() => cambiarOrigen(u.id)}
                  className={`min-h-11 px-2.5 py-2 rounded-xl text-xs font-semibold transition-colors border ${
                    origen === u.id
                      ? 'bg-amber-600 text-white border-amber-500'
                      : 'bg-[#1a1a1a] text-gray-300 border-[#2a2a2a] hover:border-[#3f3f3f]'
                  }`}
                >
                  {u.label}
                </button>
              ))}
            </div>
          </div>

          <div className="hidden sm:flex items-center justify-center pt-5 text-amber-400">
            <ArrowRight size={20} />
          </div>

          <div>
            <p className="text-[11px] uppercase tracking-wider text-gray-500 mb-1.5 font-semibold">Destino</p>
            <div className="grid grid-cols-2 gap-1.5">
              {UBICACIONES.filter(u => u.id !== origen).map(u => (
                <button
                  key={u.id}
                  type="button"
                  disabled={saving}
                  onClick={() => cambiarDestino(u.id)}
                  className={`min-h-11 px-2.5 py-2 rounded-xl text-xs font-semibold transition-colors border ${
                    destino === u.id
                      ? 'bg-blue-600 text-white border-blue-500'
                      : 'bg-[#1a1a1a] text-gray-300 border-[#2a2a2a] hover:border-[#3f3f3f]'
                  }`}
                >
                  {u.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {esFlujoBodega2 && (
            <div className="bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl p-6 text-center text-gray-400 text-sm">
              Los flujos con <strong>Bodega 2</strong> (desarmar hacia Bodega 2 y armar pallets desde Bodega 2) se conectan en la Etapa 6.
            </div>
          )}

          {(esPatioACamara || esCamaraAPatio) && (
            <>
              <div className="relative">
                <Search size={15} className="absolute left-3.5 top-3.5 text-gray-500" />
                <input
                  type="text"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Buscar por lote, estilo, envase o #pallet…"
                  className="w-full bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl pl-10 pr-3 py-3 text-sm text-white focus:border-amber-500 focus:outline-none"
                />
              </div>

              {esPatioACamara && (
                loadingPatio || loadingCamara ? (
                  <p className="py-8 flex justify-center gap-2 text-gray-400 text-sm">
                    <Loader2 className="animate-spin" size={18} /> Cargando pallets de Patio y disponibilidad de Cámara…
                  </p>
                ) : patioFiltrado.length === 0 ? (
                  <p className="py-10 text-center text-gray-500 text-sm">
                    No hay pallets disponibles en Patio para traspasar.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {patioFiltrado.map(row => {
                      const selected = selectedIds.includes(row.id);
                      const pos = posicionesPorPallet[row.id];
                      const envase = normalizarEnvasePallet(row.envase);
                      return (
                        <div
                          key={row.id}
                          className={`rounded-xl border transition-colors p-3.5 ${
                            selected
                              ? 'bg-amber-500/10 border-amber-500/50'
                              : 'bg-[#0f0f0f] border-[#2a2a2a] hover:border-[#3a3a3a]'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <button
                              type="button"
                              onClick={() => togglePatioPallet(row)}
                              className="flex items-center gap-3 text-left flex-1 min-w-[200px] min-h-11"
                            >
                              <span
                                className={`w-6 h-6 rounded-lg border flex items-center justify-center flex-shrink-0 ${
                                  selected
                                    ? 'bg-amber-600 border-amber-500 text-white'
                                    : 'border-[#444] bg-[#1a1a1a]'
                                }`}
                              >
                                {selected && <Check size={14} />}
                              </span>
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src={envaseIcon(row.envase)} alt="" className="w-6 h-6 object-contain flex-shrink-0" />
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-white font-semibold text-sm">
                                    #{row.id} · Lote {row.lote}
                                  </span>
                                  <span
                                    style={badge(row.cerveza)}
                                    className="px-2 py-0.5 rounded border text-xs font-medium"
                                  >
                                    {row.cerveza}
                                  </span>
                                </div>
                                <p className="text-gray-400 text-xs mt-0.5">
                                  {row.envase} · {row.cantidad} {envase === 'Lata' ? 'cajas' : 'unidades'}
                                </p>
                              </div>
                            </button>

                            {selected && (
                              <div className="flex items-center gap-2">
                                {pos ? (
                                  <span className="px-2.5 py-1 rounded-lg bg-blue-500/20 border border-blue-500/30 text-blue-300 text-xs font-semibold flex items-center gap-1">
                                    <MapPin size={12} />
                                    {describirPosicionCamara(pos)}
                                  </span>
                                ) : (
                                  <span className="px-2.5 py-1 rounded-lg bg-red-500/20 border border-red-500/30 text-red-300 text-xs font-semibold">
                                    Sin espacio libre
                                  </span>
                                )}
                                <button
                                  type="button"
                                  onClick={() => setEditandoCeldaId(prev => (prev === row.id ? null : row.id))}
                                  className="px-3 py-2 min-h-10 rounded-lg border border-[#3a3a3a] text-xs text-gray-200 hover:bg-[#252525]"
                                >
                                  {editandoCeldaId === row.id ? 'Ocultar grilla' : 'Cambiar celda'}
                                </button>
                              </div>
                            )}
                          </div>

                          {selected && editandoCeldaId === row.id && (
                            <SelectorCeldaCamara
                              palletsEnCamara={construirVirtuales(row.id)}
                              envase={envase}
                              posicion={pos ?? { row: 0, col: envase === 'Lata' ? 0 : 4, nivel: 1 }}
                              onChange={next => {
                                setPosicionesPorPallet(prev => ({ ...prev, [row.id]: next }));
                                setEditandoCeldaId(null);
                              }}
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>
                )
              )}

              {esCamaraAPatio && (
                loadingCamara ? (
                  <p className="py-8 flex justify-center gap-2 text-gray-400 text-sm">
                    <Loader2 className="animate-spin" size={18} /> Cargando pallets en Cámara…
                  </p>
                ) : camaraFiltrada.length === 0 ? (
                  <p className="py-10 text-center text-gray-500 text-sm">
                    No hay pallets en Cámara de frío disponibles para traspasar.
                  </p>
                ) : (
                  <div className="space-y-2">
                    <p className="text-xs text-gray-400">
                      Los pallets volverán a Patio sin eliminarse, conservarán sus notas de calidad y las torres afectadas en Cámara se ordenarán automáticamente.
                    </p>
                    {camaraFiltrada.map(p => {
                      const idNum = Number(p.id);
                      const selected = selectedIds.includes(idNum);
                      const envaseLabel = p.envaseNombre ?? p.envase;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => toggleCamaraPallet(idNum)}
                          className={`w-full flex items-center justify-between gap-3 rounded-xl border p-3.5 text-left transition-colors min-h-14 ${
                            selected
                              ? 'bg-blue-500/10 border-blue-500/50'
                              : 'bg-[#0f0f0f] border-[#2a2a2a] hover:border-[#3a3a3a]'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className={`w-6 h-6 rounded-lg border flex items-center justify-center flex-shrink-0 ${
                                selected
                                  ? 'bg-blue-600 border-blue-500 text-white'
                                  : 'border-[#444] bg-[#1a1a1a]'
                              }`}
                            >
                              {selected && <Check size={14} />}
                            </span>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={envaseIcon(envaseLabel)} alt="" className="w-6 h-6 object-contain flex-shrink-0" />
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-white font-semibold text-sm">
                                  #{p.id} · Lote {p.lote}
                                </span>
                                <span
                                  style={badge(p.estilo)}
                                  className="px-2 py-0.5 rounded border text-xs font-medium"
                                >
                                  {p.estilo}
                                </span>
                              </div>
                              <p className="text-gray-400 text-xs mt-0.5">
                                {envaseLabel} · {p.cantidad} {p.envase === 'Lata' ? 'cajas' : 'unidades'}
                              </p>
                            </div>
                          </div>
                          <span className="px-2.5 py-1 rounded-lg bg-[#1a1a1a] border border-[#2f2f2f] text-xs text-gray-300 font-mono whitespace-nowrap">
                            {describirPosicionCamara(p.posicion)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )
              )}
            </>
          )}

          {errorMsg && (
            <p role="alert" className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
              {errorMsg}
            </p>
          )}
        </div>

        {/* Footer */}
        {(esPatioACamara || esCamaraAPatio) && (
          <footer className="px-5 py-4 border-t border-[#2a2a2a] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 flex-shrink-0">
            <p className="text-xs text-gray-400">
              {selectedIds.length === 0
                ? 'Selecciona uno o más pallets para continuar.'
                : `${selectedIds.length} pallet${selectedIds.length === 1 ? '' : 's'} seleccionado${selectedIds.length === 1 ? '' : 's'}.`}
            </p>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                disabled={saving}
                onClick={onClose}
                className="flex-1 sm:flex-none px-5 py-3 min-h-12 rounded-xl border border-[#363636] text-gray-300 text-sm font-medium hover:bg-[#252525] disabled:opacity-40"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={saving || selectedIds.length === 0 || sinCeldaAsignada}
                onClick={() => void (esPatioACamara ? confirmarPatioACamara() : confirmarCamaraAPatio())}
                className="flex-1 sm:flex-none px-6 py-3 min-h-12 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold disabled:opacity-40 flex items-center justify-center gap-2"
              >
                {saving && <Loader2 size={16} className="animate-spin" />}
                {saving ? 'Traspasando…' : 'Confirmar traspaso'}
              </button>
            </div>
          </footer>
        )}
      </div>
    </div>
  );
}
