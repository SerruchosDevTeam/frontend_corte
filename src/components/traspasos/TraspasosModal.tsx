'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import useSWR, { useSWRConfig } from 'swr';
import { toast } from 'sonner';
import {
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  Check,
  Fence,
  LayoutGrid,
  List,
  Loader2,
  MapPin,
  Search,
  Warehouse,
  X,
} from 'lucide-react';
import {
  BODEGA2_STOCK_KEY,
  INVENTORY_KEY,
  bodega2Stock,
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
  planificarArmadoCajas,
  puedeUbicarEnCelda,
  sugerirCeldaLibreCamara,
  traspasosApi,
  type PalletArmadoPreview,
  type PosicionCamaraInput,
  type UbicacionTraspaso,
} from '@/lib/traspasos-api';
import type { Pallet, TipoEnvase } from '@/lib/types';
import { CamaraGrid } from '@/components/camara/CamaraGrid';
import { TraspasoHaciaBodega2 } from './TraspasoHaciaBodega2';
import { TraspasoDesdeBodega2, validarCantidadesBodega2 } from './TraspasoDesdeBodega2';

type PasoWizard = 'ruta' | 'seleccionar' | 'ubicar';

interface RutaTraspaso {
  origen: UbicacionTraspaso;
  destino: UbicacionTraspaso;
  titulo: string;
  subtitulo: string;
}

const RUTAS: RutaTraspaso[] = [
  {
    origen: 'PATIO',
    destino: 'CAMARA_FRIO_1',
    titulo: 'Patio → Cámara de frío',
    subtitulo: 'Ingresa pallets del patio y ubícalos en el mapa 2D',
  },
  {
    origen: 'CAMARA_FRIO_1',
    destino: 'PATIO',
    titulo: 'Cámara de frío → Patio',
    subtitulo: 'Toca pallets directo en el mapa 2D para devolverlos a Patio',
  },
  {
    origen: 'PATIO',
    destino: 'BODEGA_2',
    titulo: 'Patio → Bodega 2',
    subtitulo: 'Desarma pallets de cajas de latas y suma cajas por lote',
  },
  {
    origen: 'CAMARA_FRIO_1',
    destino: 'BODEGA_2',
    titulo: 'Cámara de frío → Bodega 2',
    subtitulo: 'Toca pallets de latas en el mapa 2D para desarmarlos en Bodega 2',
  },
  {
    origen: 'BODEGA_2',
    destino: 'PATIO',
    titulo: 'Bodega 2 → Patio',
    subtitulo: 'Arma pallets automáticos respetando el máximo por pallet hacia Patio',
  },
  {
    origen: 'BODEGA_2',
    destino: 'CAMARA_FRIO_1',
    titulo: 'Bodega 2 → Cámara de frío',
    subtitulo: 'Arma pallets por lote y ubícalos en el mapa 2D de Cámara',
  },
];

const UBICACION_LABEL: Record<UbicacionTraspaso, string> = {
  PATIO: 'Patio',
  CAMARA_FRIO_1: 'Cámara de frío',
  BODEGA_2: 'Bodega 2',
};

const iconoUbicacion = (u: UbicacionTraspaso) =>
  u === 'PATIO' ? Fence : u === 'CAMARA_FRIO_1' ? LayoutGrid : Warehouse;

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
    destinoInicial && destinoInicial !== origenInicial
      ? destinoInicial
      : origenInicial === 'PATIO'
        ? 'CAMARA_FRIO_1'
        : 'PATIO',
  );
  const [paso, setPaso] = useState<PasoWizard>(palletInicialId ? 'ubicar' : 'ruta');
  const [search, setSearch] = useState('');
  const [filtroEnvase, setFiltroEnvase] = useState<'' | TipoEnvase>('');
  const [vistaCamaraOrigen, setVistaCamaraOrigen] = useState<'mapa' | 'lista'>('mapa');
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [posicionesPorPallet, setPosicionesPorPallet] = useState<Record<number, PosicionCamaraInput>>({});
  const [cantidadesBodega2, setCantidadesBodega2] = useState<Record<number, string>>({});
  const [posicionesArmado, setPosicionesArmado] = useState<Record<number, PosicionCamaraInput>>({});
  const [confirmadosPaso3, setConfirmadosPaso3] = useState<number[]>([]);
  const [activoIndex, setActivoIndex] = useState(0);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const inicialAplicado = useRef(false);

  const { pallets: camaraPallets, isLoading: loadingCamara } = usePallets(true);
  const { data: patioData, isLoading: loadingPatio } = useSWR(
    ['inventario-ubicacion', 'patio'],
    () => locationInventory('patio'),
  );
  const { data: bodega2Data, isLoading: loadingBodega2 } = useSWR(BODEGA2_STOCK_KEY, bodega2Stock, {
    revalidateOnMount: true,
  });

  const palletsEnCamara = useMemo(
    () => camaraPallets.filter(p => p.estado === 'En Cámara'),
    [camaraPallets],
  );
  const palletsEnPatio = useMemo(() => patioData?.rows ?? [], [patioData]);
  const stockBodega2 = useMemo(() => bodega2Data?.rows ?? [], [bodega2Data]);
  const maxCajasPorPallet = bodega2Data?.maxCajasPorPallet ?? 72;

  useEffect(() => {
    dialogRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, saving]);

  const filaPatioToVirtualPallet = useCallback(
    (row: InventoryRow, pos: PosicionCamaraInput): Pallet => ({
      id: `nuevo-${row.id}`,
      lote: row.lote,
      estilo: row.cerveza,
      fechaEnvasado: row.fechaEnvasado,
      posicion: { row: pos.row, col: pos.col, nivel: pos.nivel },
      estado: 'En Cámara',
      cantidad: row.cantidad,
      envase: normalizarEnvasePallet(row.envase),
      envaseNombre: row.envase,
    }),
    [],
  );

  const armadoToVirtualPallet = useCallback(
    (item: PalletArmadoPreview, idx: number, pos: PosicionCamaraInput): Pallet => ({
      id: `armado-${idx}`,
      lote: item.lote,
      estilo: item.cerveza,
      fechaEnvasado: new Date().toISOString(),
      posicion: { row: pos.row, col: pos.col, nivel: 1 },
      estado: 'En Cámara',
      cantidad: item.cantidadCajas,
      envase: 'Lata',
      envaseNombre: bodega2Data?.envaseLatas?.nombreEnvase ?? 'Caja Latas',
    }),
    [bodega2Data],
  );

  // Calcula posiciones sugeridas válidas para todos los pallets seleccionados de Patio → Cámara
  const asignarSugeridasPatio = useCallback(
    (ids: number[], prevPos: Record<number, PosicionCamaraInput>) => {
      const next: Record<number, PosicionCamaraInput> = {};
      const virtuales: Pallet[] = [...palletsEnCamara];

      for (const id of ids) {
        const row = palletsEnPatio.find(p => p.id === id);
        if (!row) continue;
        const envase = normalizarEnvasePallet(row.envase);
        const previa = prevPos[id];
        if (previa) {
          const stack = virtuales.filter(
            p => p.posicion.row === previa.row && p.posicion.col === previa.col,
          );
          if (puedeUbicarEnCelda(stack, envase, previa.row, previa.col)) {
            const ajustada = { row: previa.row, col: previa.col, nivel: stack.length + 1 };
            next[id] = ajustada;
            virtuales.push(filaPatioToVirtualPallet(row, ajustada));
            continue;
          }
        }
        const sugerida = sugerirCeldaLibreCamara(virtuales, envase);
        if (sugerida) {
          next[id] = sugerida;
          virtuales.push(filaPatioToVirtualPallet(row, sugerida));
        }
      }
      return next;
    },
    [palletsEnCamara, palletsEnPatio, filaPatioToVirtualPallet],
  );

  // Calcula posiciones sugeridas válidas de latas para los pallets armados desde Bodega 2 → Cámara
  const asignarSugeridasArmado = useCallback(
    (plan: PalletArmadoPreview[], prevPos: Record<number, PosicionCamaraInput>) => {
      const next: Record<number, PosicionCamaraInput> = {};
      const virtuales: Pallet[] = [...palletsEnCamara];

      for (let i = 0; i < plan.length; i++) {
        const previa = prevPos[i];
        if (previa) {
          const stack = virtuales.filter(
            p => p.posicion.row === previa.row && p.posicion.col === previa.col,
          );
          if (puedeUbicarEnCelda(stack, 'Lata', previa.row, previa.col)) {
            const ajustada = { row: previa.row, col: previa.col, nivel: 1 };
            next[i] = ajustada;
            virtuales.push(armadoToVirtualPallet(plan[i], i, ajustada));
            continue;
          }
        }
        const sugerida = sugerirCeldaLibreCamara(virtuales, 'Lata');
        if (sugerida) {
          next[i] = sugerida;
          virtuales.push(armadoToVirtualPallet(plan[i], i, sugerida));
        }
      }
      return next;
    },
    [palletsEnCamara, armadoToVirtualPallet],
  );

  // Atajo rápido desde botón de fila en Patio: entra directo al mapa 2D con el pallet pre-asignado
  useEffect(() => {
    if (inicialAplicado.current || !palletInicialId || loadingPatio || loadingCamara) return;
    const target = palletsEnPatio.find(p => p.id === palletInicialId);
    if (!target) {
      inicialAplicado.current = true;
      setPaso('seleccionar');
      return;
    }
    inicialAplicado.current = true;
    const ids = [target.id];
    setOrigen('PATIO');
    setDestino('CAMARA_FRIO_1');
    setSelectedIds(ids);
    setPosicionesPorPallet(asignarSugeridasPatio(ids, {}));
    setConfirmadosPaso3([]);
    setActivoIndex(0);
    setPaso('ubicar');
  }, [palletInicialId, loadingPatio, loadingCamara, palletsEnPatio, asignarSugeridasPatio]);

  const elegirRuta = (ruta: RutaTraspaso) => {
    setOrigen(ruta.origen);
    setDestino(ruta.destino);
    setSelectedIds([]);
    setPosicionesPorPallet({});
    setCantidadesBodega2({});
    setPosicionesArmado({});
    setConfirmadosPaso3([]);
    setActivoIndex(0);
    setSearch('');
    setFiltroEnvase('');
    setErrorMsg('');
    setPaso('seleccionar');
  };

  const toggleId = (id: number) => {
    setErrorMsg('');
    setSelectedIds(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]));
  };

  const esPatioACamara = origen === 'PATIO' && destino === 'CAMARA_FRIO_1';
  const esCamaraAPatio = origen === 'CAMARA_FRIO_1' && destino === 'PATIO';
  const esHaciaBodega2 = destino === 'BODEGA_2';
  const esDesdeBodega2 = origen === 'BODEGA_2';
  const esBodega2ACamara = origen === 'BODEGA_2' && destino === 'CAMARA_FRIO_1';
  const esBodega2APatio = origen === 'BODEGA_2' && destino === 'PATIO';
  const requiereMapaDestino = esPatioACamara || esBodega2ACamara;

  const { validos: itemsBodega2Validos, hayErrores: erroresBodega2 } = useMemo(
    () => validarCantidadesBodega2(stockBodega2, cantidadesBodega2),
    [stockBodega2, cantidadesBodega2],
  );

  const planArmado = useMemo(
    () => planificarArmadoCajas(itemsBodega2Validos, maxCajasPorPallet),
    [itemsBodega2Validos, maxCajasPorPallet],
  );

  const irAUbicarEnMapa = () => {
    setErrorMsg('');
    setConfirmadosPaso3([]);
    if (esPatioACamara) {
      if (!selectedIds.length) return;
      setPosicionesPorPallet(prev => asignarSugeridasPatio(selectedIds, prev));
    } else if (esBodega2ACamara) {
      if (!planArmado.length || erroresBodega2) return;
      setPosicionesArmado(prev => asignarSugeridasArmado(planArmado, prev));
    }
    setActivoIndex(0);
    setPaso('ubicar');
  };

  // Datos del pallet activo en Paso 3 (unificado para Patio → Cámara y Bodega 2 → Cámara)
  const totalEnPaso3 = esPatioACamara ? selectedIds.length : planArmado.length;
  const requiereConfirmarPorPallet = totalEnPaso3 > 1;
  const todosConfirmadosPaso3 = !requiereConfirmarPorPallet || confirmadosPaso3.length >= totalEnPaso3;
  const enResumenFinalPaso3 = requiereConfirmarPorPallet && todosConfirmadosPaso3 && activoIndex >= totalEnPaso3;
  const palletActivoId = esPatioACamara ? selectedIds[activoIndex] : activoIndex;
  const palletActivoRow = esPatioACamara && !enResumenFinalPaso3 ? palletsEnPatio.find(p => p.id === palletActivoId) ?? null : null;
  const armadoActivo = esBodega2ACamara && !enResumenFinalPaso3 ? planArmado[activoIndex] ?? null : null;

  const palletActivoEnvase: TipoEnvase = esBodega2ACamara
    ? 'Lata'
    : palletActivoRow
      ? normalizarEnvasePallet(palletActivoRow.envase)
      : 'Lata';

  // Solo muestra en el mapa los pallets ya confirmados (excluyendo el que se está reubicando)
  const palletsMapaPaso3 = useMemo(() => {
    const extras: Pallet[] = [];
    if (esPatioACamara) {
      selectedIds.forEach((id, idx) => {
        if (!confirmadosPaso3.includes(idx) || idx === activoIndex) return;
        const pos = posicionesPorPallet[id];
        const row = palletsEnPatio.find(p => p.id === id);
        if (pos && row) extras.push(filaPatioToVirtualPallet(row, pos));
      });
    } else if (esBodega2ACamara) {
      for (let i = 0; i < planArmado.length; i++) {
        if (!confirmadosPaso3.includes(i) || i === activoIndex) continue;
        const pos = posicionesArmado[i];
        if (pos) extras.push(armadoToVirtualPallet(planArmado[i], i, pos));
      }
    }
    return [...palletsEnCamara, ...extras];
  }, [
    esPatioACamara,
    esBodega2ACamara,
    selectedIds,
    confirmadosPaso3,
    activoIndex,
    posicionesPorPallet,
    palletsEnPatio,
    planArmado,
    posicionesArmado,
    palletsEnCamara,
    filaPatioToVirtualPallet,
    armadoToVirtualPallet,
  ]);

  const palletActivoEnMano: Pallet | null = useMemo(() => {
    if (enResumenFinalPaso3) return null;
    if (esPatioACamara && palletActivoRow) {
      const pos = posicionesPorPallet[palletActivoRow.id] ?? { row: 0, col: 0, nivel: 1 };
      return filaPatioToVirtualPallet(palletActivoRow, pos);
    }
    if (esBodega2ACamara && armadoActivo) {
      const pos = posicionesArmado[activoIndex] ?? { row: 0, col: 0, nivel: 1 };
      return armadoToVirtualPallet(armadoActivo, activoIndex, pos);
    }
    return null;
  }, [
    enResumenFinalPaso3,
    esPatioACamara,
    esBodega2ACamara,
    palletActivoRow,
    posicionesPorPallet,
    armadoActivo,
    posicionesArmado,
    activoIndex,
    filaPatioToVirtualPallet,
    armadoToVirtualPallet,
  ]);

  const asignarCeldaAlActivo = (row: number, col: number) => {
    if (enResumenFinalPaso3) return;
    const stack = palletsMapaPaso3.filter(p => p.posicion.row === row && p.posicion.col === col);
    if (!puedeUbicarEnCelda(stack, palletActivoEnvase, row, col)) {
      const nombre = esBodega2ACamara ? 'cajas de latas' : palletActivoRow?.envase ?? palletActivoEnvase;
      setErrorMsg(`La celda seleccionada no admite ${nombre} o ya está ocupada.`);
      return;
    }
    setErrorMsg('');
    if (esPatioACamara && palletActivoRow) {
      setPosicionesPorPallet(prev => ({
        ...prev,
        [palletActivoRow.id]: { row, col, nivel: stack.length + 1 },
      }));
    } else if (esBodega2ACamara && armadoActivo) {
      setPosicionesArmado(prev => ({
        ...prev,
        [activoIndex]: { row, col, nivel: 1 },
      }));
    }
  };

  const confirmarPosicionActual = () => {
    setErrorMsg('');
    const posActual = esPatioACamara
      ? (palletActivoId !== undefined ? posicionesPorPallet[palletActivoId] : undefined)
      : posicionesArmado[activoIndex];
    if (!posActual) {
      setErrorMsg('Elige una celda disponible en el mapa antes de confirmar esta posición.');
      return;
    }
    const nuevosConfirmados = confirmadosPaso3.includes(activoIndex)
      ? confirmadosPaso3
      : [...confirmadosPaso3, activoIndex];
    setConfirmadosPaso3(nuevosConfirmados);

    // Buscar el siguiente pallet pendiente y asegurar que su sugerencia no choque con lo confirmado
    let siguientePendiente = -1;
    for (let i = 0; i < totalEnPaso3; i++) {
      if (!nuevosConfirmados.includes(i)) {
        siguientePendiente = i;
        break;
      }
    }

    if (siguientePendiente === -1) {
      setActivoIndex(totalEnPaso3);
      return;
    }

    // Revalidar/sugerir celda libre para el siguiente pallet pendiente respecto a los ya confirmados
    const virtualesConfirmados: Pallet[] = [...palletsEnCamara];
    for (const idx of nuevosConfirmados) {
      if (esPatioACamara) {
        const id = selectedIds[idx];
        const pos = posicionesPorPallet[id];
        const row = palletsEnPatio.find(p => p.id === id);
        if (pos && row) virtualesConfirmados.push(filaPatioToVirtualPallet(row, pos));
      } else if (esBodega2ACamara) {
        const pos = posicionesArmado[idx];
        if (pos && planArmado[idx]) virtualesConfirmados.push(armadoToVirtualPallet(planArmado[idx], idx, pos));
      }
    }

    if (esPatioACamara) {
      const nextId = selectedIds[siguientePendiente];
      const nextRow = palletsEnPatio.find(p => p.id === nextId);
      if (nextRow) {
        const nextEnvase = normalizarEnvasePallet(nextRow.envase);
        const previa = posicionesPorPallet[nextId];
        const validaPrevia =
          previa &&
          puedeUbicarEnCelda(
            virtualesConfirmados.filter(p => p.posicion.row === previa.row && p.posicion.col === previa.col),
            nextEnvase,
            previa.row,
            previa.col,
          );
        if (validaPrevia && previa) {
          const stackLen = virtualesConfirmados.filter(
            p => p.posicion.row === previa.row && p.posicion.col === previa.col,
          ).length;
          setPosicionesPorPallet(prev => ({ ...prev, [nextId]: { row: previa.row, col: previa.col, nivel: stackLen + 1 } }));
        } else {
          const sugerida = sugerirCeldaLibreCamara(virtualesConfirmados, nextEnvase);
          setPosicionesPorPallet(prev => {
            const copy = { ...prev };
            if (sugerida) copy[nextId] = sugerida;
            else delete copy[nextId];
            return copy;
          });
        }
      }
    } else if (esBodega2ACamara) {
      const previa = posicionesArmado[siguientePendiente];
      const validaPrevia =
        previa &&
        puedeUbicarEnCelda(
          virtualesConfirmados.filter(p => p.posicion.row === previa.row && p.posicion.col === previa.col),
          'Lata',
          previa.row,
          previa.col,
        );
      if (!validaPrevia) {
        const sugerida = sugerirCeldaLibreCamara(virtualesConfirmados, 'Lata');
        setPosicionesArmado(prev => {
          const copy = { ...prev };
          if (sugerida) copy[siguientePendiente] = sugerida;
          else delete copy[siguientePendiente];
          return copy;
        });
      }
    }

    setActivoIndex(siguientePendiente);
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
    if (selectedIds.some(id => !posicionesPorPallet[id])) {
      setErrorMsg('Todos los pallets seleccionados deben tener una celda disponible asignada.');
      return;
    }
    setSaving(true);
    setErrorMsg('');
    try {
      const res = await traspasosApi.patioACamara(
        selectedIds.map(idPallet => ({ idPallet, posicion: posicionesPorPallet[idPallet] })),
      );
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

  const confirmarHaciaBodega2 = async () => {
    if (!selectedIds.length || saving || origen === 'BODEGA_2') return;
    setSaving(true);
    setErrorMsg('');
    try {
      const res = await traspasosApi.haciaBodega2(origen, selectedIds);
      await revalidarTodo();
      toast.success('Pallets desarmados en Bodega 2', {
        description: `${res.desarmados} pallet${res.desarmados === 1 ? '' : 's'} desarmado${res.desarmados === 1 ? '' : 's'} (+${res.totalCajasSumadas} cajas sumadas).`,
      });
      onClose();
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'No se pudo completar el traspaso hacia Bodega 2.');
    } finally {
      setSaving(false);
    }
  };

  const confirmarDesdeBodega2 = async () => {
    if (!itemsBodega2Validos.length || erroresBodega2 || saving || destino === 'BODEGA_2') return;
    if (destino === 'CAMARA_FRIO_1' && planArmado.some((_, idx) => !posicionesArmado[idx])) {
      setErrorMsg('Todos los pallets generados deben tener una celda libre asignada en Cámara.');
      return;
    }
    setSaving(true);
    setErrorMsg('');
    try {
      const res = await traspasosApi.desdeBodega2({
        destino,
        items: itemsBodega2Validos.map(i => ({ idLote: i.idLote, cantidadCajas: i.cantidadCajas })),
        ...(destino === 'CAMARA_FRIO_1'
          ? { posiciones: planArmado.map((_, idx) => posicionesArmado[idx]) }
          : {}),
      });
      await revalidarTodo();
      toast.success(`Pallets armados hacia ${UBICACION_LABEL[destino]}`, {
        description: `${res.totalPallets} pallet${res.totalPallets === 1 ? '' : 's'} creados (${res.totalCajas} cajas descontadas de Bodega 2).`,
      });
      onClose();
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'No se pudo completar el traspaso desde Bodega 2.');
    } finally {
      setSaving(false);
    }
  };

  const rutasDesdeAqui = RUTAS.filter(r => r.origen === origenInicial);
  const otrasRutas = RUTAS.filter(r => r.origen !== origenInicial);

  const patioFiltrado = palletsEnPatio.filter(row => {
    const tipo = normalizarEnvasePallet(row.envase);
    if (filtroEnvase && tipo !== filtroEnvase) return false;
    return [row.lote, row.cerveza, row.envase, String(row.id)].some(t =>
      t.toLowerCase().includes(search.trim().toLowerCase()),
    );
  });

  const camaraFiltrada = palletsEnCamara.filter(p =>
    [p.lote, p.estilo, p.envaseNombre ?? p.envase, p.id, describirPosicionCamara(p.posicion)].some(t =>
      t.toLowerCase().includes(search.trim().toLowerCase()),
    ),
  );

  const pasosLista: { id: PasoWizard; num: number; label: string }[] = requiereMapaDestino
    ? [
        { id: 'ruta', num: 1, label: 'Ruta' },
        { id: 'seleccionar', num: 2, label: esDesdeBodega2 ? 'Elegir lotes y cajas' : 'Elegir pallets' },
        { id: 'ubicar', num: 3, label: 'Ubicar en mapa 2D' },
      ]
    : [
        { id: 'ruta', num: 1, label: 'Ruta' },
        { id: 'seleccionar', num: 2, label: esDesdeBodega2 ? 'Lotes, cajas y confirmar' : 'Elegir y confirmar' },
      ];

  const indicePaso = pasosLista.findIndex(p => p.id === paso);
  const sinCeldaPaso3 = esPatioACamara
    ? selectedIds.some(id => !posicionesPorPallet[id])
    : planArmado.some((_, idx) => !posicionesArmado[idx]);
  const posActivo = enResumenFinalPaso3
    ? undefined
    : esPatioACamara
      ? (palletActivoId !== undefined ? posicionesPorPallet[palletActivoId] : undefined)
      : posicionesArmado[activoIndex];

  return (
    <div className="fixed inset-0 z-[80] bg-black/80 flex items-end sm:items-center justify-center sm:p-4">
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="wizard-traspasos-titulo"
        className="w-full sm:max-w-5xl max-h-[94vh] bg-[#161616] border border-[#2f2f2f] rounded-t-2xl sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Header + Stepper */}
        <header className="px-5 py-4 border-b border-[#2a2a2a] flex flex-col gap-3 flex-shrink-0 bg-[#1a1a1a]">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center flex-shrink-0">
                <ArrowLeftRight size={20} />
              </div>
              <div className="min-w-0">
                <h2 id="wizard-traspasos-titulo" className="text-white font-semibold text-lg truncate">
                  {paso === 'ruta'
                    ? 'Asistente de Traspasos'
                    : `${UBICACION_LABEL[origen]} → ${UBICACION_LABEL[destino]}`}
                </h2>
                <p className="text-gray-400 text-xs truncate">
                  {paso === 'ruta'
                    ? 'Elige el sentido del traspaso con un toque'
                    : paso === 'seleccionar'
                      ? esDesdeBodega2
                        ? `Indica el lote y las cajas a sacar (armado automático de máx. ${maxCajasPorPallet} cajas/pallet)`
                        : origen === 'CAMARA_FRIO_1'
                          ? 'Toca los pallets directamente en el mapa 2D o cambia a lista'
                          : 'Selecciona uno o varios pallets para trasladar'
                      : 'Toca cualquier celda disponible en el mapa 2D para ubicar cada pallet'}
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              aria-label="Cerrar asistente de traspasos"
              className="w-11 h-11 rounded-xl flex items-center justify-center text-gray-400 hover:text-white hover:bg-[#2a2a2a] flex-shrink-0"
            >
              <X size={20} />
            </button>
          </div>

          <nav aria-label="Pasos del traspaso" className="flex items-center gap-2 overflow-x-auto">
            {pasosLista.map((item, idx) => {
              const completado = idx < indicePaso;
              const actual = idx === indicePaso;
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={!completado || saving}
                  onClick={() => completado && setPaso(item.id)}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                    actual
                      ? 'bg-amber-600 text-white'
                      : completado
                        ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/25 cursor-pointer'
                        : 'bg-[#121212] text-gray-500 border border-[#262626]'
                  }`}
                >
                  <span className="w-5 h-5 rounded-full bg-black/25 flex items-center justify-center text-[11px]">
                    {completado ? <Check size={12} /> : item.num}
                  </span>
                  {item.label}
                </button>
              );
            })}
          </nav>
        </header>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* PASO 1: ELEGIR RUTA */}
          {paso === 'ruta' && (
            <>
              <div>
                <p className="text-xs uppercase tracking-wider text-amber-400 font-semibold mb-2.5">
                  Desde {UBICACION_LABEL[origenInicial]}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {rutasDesdeAqui.map(ruta => {
                    const IconOrigen = iconoUbicacion(ruta.origen);
                    const IconDestino = iconoUbicacion(ruta.destino);
                    return (
                      <button
                        key={`${ruta.origen}-${ruta.destino}`}
                        type="button"
                        onClick={() => elegirRuta(ruta)}
                        className="group text-left p-5 rounded-2xl bg-[#1f1f1f] border-2 border-[#303030] hover:border-amber-500 hover:bg-amber-500/10 transition-all flex flex-col gap-3 min-h-[116px]"
                      >
                        <div className="flex items-center gap-2 text-amber-400">
                          <span className="p-2 rounded-xl bg-amber-500/15"><IconOrigen size={20} /></span>
                          <ArrowRight size={18} className="text-gray-400 group-hover:translate-x-1 transition-transform" />
                          <span className="p-2 rounded-xl bg-blue-500/15 text-blue-400"><IconDestino size={20} /></span>
                        </div>
                        <div>
                          <p className="text-white font-semibold text-base">{ruta.titulo}</p>
                          <p className="text-gray-400 text-xs mt-1">{ruta.subtitulo}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="text-xs uppercase tracking-wider text-gray-500 font-semibold mb-2.5">
                  Otras rutas de traspaso
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {otrasRutas.map(ruta => {
                    const IconOrigen = iconoUbicacion(ruta.origen);
                    const IconDestino = iconoUbicacion(ruta.destino);
                    return (
                      <button
                        key={`${ruta.origen}-${ruta.destino}`}
                        type="button"
                        onClick={() => elegirRuta(ruta)}
                        className="text-left p-4 rounded-xl bg-[#111111] border border-[#2a2a2a] hover:border-[#444] hover:bg-[#1a1a1a] transition-colors flex items-center gap-3 min-h-[76px]"
                      >
                        <div className="flex items-center gap-1.5 text-gray-400 flex-shrink-0">
                          <IconOrigen size={16} />
                          <ArrowRight size={14} />
                          <IconDestino size={16} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-gray-200 font-semibold text-sm truncate">{ruta.titulo}</p>
                          <p className="text-gray-500 text-xs truncate mt-0.5">{ruta.subtitulo}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {/* PASO 2A: PATIO → CÁMARA */}
          {paso === 'seleccionar' && esPatioACamara && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row gap-2.5">
                <div className="relative flex-1">
                  <Search size={15} className="absolute left-3.5 top-3.5 text-gray-500" />
                  <input
                    type="text"
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    placeholder="Buscar lote, estilo, envase o #pallet…"
                    className="w-full bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl pl-10 pr-3 py-3 text-sm text-white focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {(['', 'Lata', 'Barril', 'Petainer'] as const).map(tipo => (
                    <button
                      key={tipo || 'todos'}
                      type="button"
                      onClick={() => setFiltroEnvase(tipo)}
                      className={`px-3 py-2.5 min-h-11 rounded-xl text-xs font-semibold border transition-colors ${
                        filtroEnvase === tipo
                          ? 'bg-amber-600 text-white border-amber-500'
                          : 'bg-[#0f0f0f] text-gray-300 border-[#2a2a2a] hover:border-[#444]'
                      }`}
                    >
                      {tipo || 'Todos'}
                    </button>
                  ))}
                  {patioFiltrado.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        const todosIds = patioFiltrado.map(r => r.id);
                        const yaTodos = todosIds.every(id => selectedIds.includes(id));
                        setSelectedIds(
                          yaTodos
                            ? selectedIds.filter(id => !todosIds.includes(id))
                            : Array.from(new Set([...selectedIds, ...todosIds])),
                        );
                      }}
                      className="px-3 py-2.5 min-h-11 rounded-xl text-xs font-semibold border border-[#363636] text-amber-300 hover:bg-amber-500/10"
                    >
                      {patioFiltrado.every(r => selectedIds.includes(r.id)) ? 'Quitar visibles' : 'Elegir todos'}
                    </button>
                  )}
                </div>
              </div>

              {loadingPatio ? (
                <p className="py-10 flex justify-center gap-2 text-gray-400 text-sm">
                  <Loader2 className="animate-spin" size={18} /> Cargando pallets en Patio…
                </p>
              ) : patioFiltrado.length === 0 ? (
                <p className="py-12 text-center text-gray-500 text-sm">
                  No hay pallets en Patio que coincidan con el filtro.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {patioFiltrado.map(row => {
                    const selected = selectedIds.includes(row.id);
                    const tipo = normalizarEnvasePallet(row.envase);
                    return (
                      <button
                        key={row.id}
                        type="button"
                        onClick={() => toggleId(row.id)}
                        className={`flex items-center gap-3 p-4 rounded-xl border text-left transition-all min-h-[76px] ${
                          selected
                            ? 'bg-amber-500/15 border-amber-500 shadow-[0_0_0_1px_rgba(245,158,11,0.4)]'
                            : 'bg-[#0f0f0f] border-[#2a2a2a] hover:border-[#444]'
                        }`}
                      >
                        <span
                          className={`w-6 h-6 rounded-lg border flex items-center justify-center flex-shrink-0 ${
                            selected ? 'bg-amber-600 border-amber-500 text-white' : 'border-[#444] bg-[#1a1a1a]'
                          }`}
                        >
                          {selected && <Check size={14} />}
                        </span>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={envaseIcon(row.envase)} alt="" className="w-7 h-7 object-contain flex-shrink-0" />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-white font-semibold text-sm">#{row.id} · {row.lote}</span>
                            <span style={badge(row.cerveza)} className="px-2 py-0.5 rounded border text-[11px] font-medium">
                              {row.cerveza}
                            </span>
                          </div>
                          <p className="text-gray-400 text-xs mt-1">
                            {row.envase} · {row.cantidad} {tipo === 'Lata' ? 'cajas' : 'unidades'}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* PASO 2B: CÁMARA → PATIO */}
          {paso === 'seleccionar' && esCamaraAPatio && (
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                <div className="relative flex-1">
                  <Search size={15} className="absolute left-3.5 top-3.5 text-gray-500" />
                  <input
                    type="text"
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    placeholder={vistaCamaraOrigen === 'mapa' ? 'Resaltar lote en el mapa…' : 'Buscar lote, estilo o posición…'}
                    className="w-full bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl pl-10 pr-3 py-3 text-sm text-white focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <div className="flex bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl p-1 gap-1 self-start">
                  <button
                    type="button"
                    onClick={() => setVistaCamaraOrigen('mapa')}
                    className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${
                      vistaCamaraOrigen === 'mapa' ? 'bg-amber-600 text-white' : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    <LayoutGrid size={14} /> Mapa 2D
                  </button>
                  <button
                    type="button"
                    onClick={() => setVistaCamaraOrigen('lista')}
                    className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${
                      vistaCamaraOrigen === 'lista' ? 'bg-amber-600 text-white' : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    <List size={14} /> Lista
                  </button>
                </div>
              </div>

              {selectedIds.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 bg-amber-500/10 border border-amber-500/30 rounded-xl px-3.5 py-2.5">
                  <span className="text-xs font-semibold text-amber-300">Seleccionados ({selectedIds.length}):</span>
                  {selectedIds.map(id => {
                    const p = palletsEnCamara.find(item => Number(item.id) === id);
                    if (!p) return null;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => toggleId(id)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#1a1a1a] border border-amber-500/40 text-xs text-white hover:bg-red-500/20"
                      >
                        #{p.id} · {p.lote} ({describirPosicionCamara(p.posicion)})
                        <X size={12} className="text-gray-400" />
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => setSelectedIds([])}
                    className="ml-auto text-xs text-gray-400 hover:text-white underline"
                  >
                    Limpiar
                  </button>
                </div>
              )}

              {loadingCamara ? (
                <p className="py-10 flex justify-center gap-2 text-gray-400 text-sm">
                  <Loader2 className="animate-spin" size={18} /> Cargando mapa de Cámara…
                </p>
              ) : vistaCamaraOrigen === 'mapa' ? (
                <CamaraGrid
                  pallets={palletsEnCamara}
                  selectedPalletIds={selectedIds.map(String)}
                  loteResaltado={search}
                  onPalletClick={p => toggleId(Number(p.id))}
                  showLabels
                  showZoneNames
                  compacto
                />
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {camaraFiltrada.map(p => {
                    const idNum = Number(p.id);
                    const selected = selectedIds.includes(idNum);
                    const envaseLabel = p.envaseNombre ?? p.envase;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => toggleId(idNum)}
                        className={`flex items-center justify-between gap-3 p-3.5 rounded-xl border text-left min-h-[72px] ${
                          selected
                            ? 'bg-amber-500/15 border-amber-500'
                            : 'bg-[#0f0f0f] border-[#2a2a2a] hover:border-[#444]'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={`w-6 h-6 rounded-lg border flex items-center justify-center flex-shrink-0 ${
                              selected ? 'bg-amber-600 border-amber-500 text-white' : 'border-[#444] bg-[#1a1a1a]'
                            }`}
                          >
                            {selected && <Check size={14} />}
                          </span>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={envaseIcon(envaseLabel)} alt="" className="w-6 h-6 object-contain flex-shrink-0" />
                          <div className="min-w-0">
                            <p className="text-white font-semibold text-sm truncate">#{p.id} · {p.lote}</p>
                            <p className="text-gray-400 text-xs truncate">{p.estilo} · {envaseLabel}</p>
                          </div>
                        </div>
                        <span className="px-2 py-1 rounded bg-[#1a1a1a] border border-[#2f2f2f] text-xs font-mono text-gray-300 whitespace-nowrap">
                          {describirPosicionCamara(p.posicion)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* PASO 2C: PATIO / CÁMARA → BODEGA 2 (Desarmar pallets de latas — CA-06) */}
          {paso === 'seleccionar' && esHaciaBodega2 && origen !== 'BODEGA_2' && (
            <TraspasoHaciaBodega2
              origen={origen}
              patioRows={palletsEnPatio}
              camaraPallets={palletsEnCamara}
              loading={origen === 'PATIO' ? loadingPatio : loadingCamara}
              selectedIds={selectedIds}
              onToggleId={toggleId}
              onSetSelectedIds={ids => {
                setErrorMsg('');
                setSelectedIds(ids);
              }}
              onAviso={setErrorMsg}
            />
          )}

          {/* PASO 2D: BODEGA 2 → PATIO / CÁMARA (Armar pallets — CA-07 a CA-10) */}
          {paso === 'seleccionar' && esDesdeBodega2 && (
            <TraspasoDesdeBodega2
              rows={stockBodega2}
              maxCajasPorPallet={maxCajasPorPallet}
              loading={loadingBodega2}
              cantidades={cantidadesBodega2}
              onChangeCantidad={(idLote, raw) => {
                setErrorMsg('');
                setCantidadesBodega2(prev => ({ ...prev, [idLote]: raw }));
              }}
            />
          )}

          {/* PASO 3: MAPA 2D GRANDE PARA UBICAR PALLETS EN CÁMARA (Patio → Cámara y Bodega 2 → Cámara) */}
          {paso === 'ubicar' && requiereMapaDestino && (
            <div className="space-y-4">
              {/* Barra de pallets a ubicar */}
              <div className="flex flex-wrap items-center gap-2">
                {esPatioACamara
                  ? selectedIds.map((id, idx) => {
                      const row = palletsEnPatio.find(p => p.id === id);
                      const pos = posicionesPorPallet[id];
                      const esActivo = idx === activoIndex;
                      const confirmado = confirmadosPaso3.includes(idx);
                      if (!row) return null;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => { setActivoIndex(idx); setErrorMsg(''); }}
                          className={`px-3.5 py-2.5 min-h-11 rounded-xl border text-xs font-semibold flex items-center gap-2 transition-all ${
                            esActivo
                              ? 'bg-amber-600 text-white border-amber-400 shadow-lg'
                              : confirmado && pos
                                ? 'bg-emerald-500/15 text-emerald-200 border-emerald-500/50 hover:border-emerald-400'
                                : 'bg-[#141414] text-gray-400 border-[#2f2f2f] hover:border-[#4a4a4a]'
                          }`}
                        >
                          {confirmado && !esActivo && <Check size={13} className="text-emerald-400" />}
                          <span>{idx + 1}. #{row.id} ({row.lote})</span>
                          <span className="px-1.5 py-0.5 rounded bg-black/30 font-mono flex items-center gap-1">
                            <MapPin size={11} />
                            {confirmado || esActivo ? (pos ? describirPosicionCamara(pos) : 'Sin celda') : 'Pendiente'}
                          </span>
                        </button>
                      );
                    })
                  : planArmado.map((item, idx) => {
                      const pos = posicionesArmado[idx];
                      const esActivo = idx === activoIndex;
                      const confirmado = confirmadosPaso3.includes(idx);
                      return (
                        <button
                          key={`${item.idLote}-${idx}`}
                          type="button"
                          onClick={() => { setActivoIndex(idx); setErrorMsg(''); }}
                          className={`px-3.5 py-2.5 min-h-11 rounded-xl border text-xs font-semibold flex items-center gap-2 transition-all ${
                            esActivo
                              ? 'bg-amber-600 text-white border-amber-400 shadow-lg'
                              : confirmado && pos
                                ? 'bg-emerald-500/15 text-emerald-200 border-emerald-500/50 hover:border-emerald-400'
                                : 'bg-[#141414] text-gray-400 border-[#2f2f2f] hover:border-[#4a4a4a]'
                          }`}
                        >
                          {confirmado && !esActivo && <Check size={13} className="text-emerald-400" />}
                          <span>{idx + 1}. Lote {item.lote} · {item.cantidadCajas} cajas</span>
                          <span className="px-1.5 py-0.5 rounded bg-black/30 font-mono flex items-center gap-1">
                            <MapPin size={11} />
                            {confirmado || esActivo ? (pos ? describirPosicionCamara(pos) : 'Sin celda') : 'Pendiente'}
                          </span>
                        </button>
                      );
                    })}
              </div>

              {/* Instrucción del pallet en mano o resumen listo para guardar */}
              {enResumenFinalPaso3 ? (
                <div className="flex flex-wrap items-center justify-between gap-3 bg-emerald-500/10 border border-emerald-500/40 rounded-xl px-4 py-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-8 h-8 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center flex-shrink-0">
                      <Check size={18} />
                    </span>
                    <div className="min-w-0">
                      <p className="text-white text-sm font-semibold">
                        Todas las posiciones confirmadas ({totalEnPaso3} de {totalEnPaso3})
                      </p>
                      <p className="text-gray-300 text-xs mt-0.5">
                        Revisa el mapa 2D o toca cualquier pallet arriba si quieres cambiar su celda antes de guardar.
                      </p>
                    </div>
                  </div>
                </div>
              ) : (palletActivoRow || armadoActivo) && (
                <div className="flex flex-wrap items-center justify-between gap-3 bg-[#1f1f1f] border border-amber-500/35 rounded-xl px-4 py-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={envaseIcon(esBodega2ACamara ? 'Caja Latas' : palletActivoRow!.envase)}
                      alt=""
                      className="w-7 h-7 object-contain flex-shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-white text-sm font-semibold">
                        {esPatioACamara && palletActivoRow
                          ? `Ubicando pallet ${activoIndex + 1} de ${totalEnPaso3}: #${palletActivoRow.id} · Lote ${palletActivoRow.lote} (${palletActivoRow.cerveza})`
                          : `Ubicando pallet nuevo ${activoIndex + 1} de ${totalEnPaso3}: Lote ${armadoActivo!.lote} (${armadoActivo!.cerveza}) · ${armadoActivo!.cantidadCajas} cajas`}
                      </p>
                      <p className="text-gray-400 text-xs mt-0.5">
                        {posActivo
                          ? `Celda elegida: ${describirPosicionCamara(posActivo)}. Toca otra celda disponible en el mapa para cambiarla o confirma esta posición.`
                          : 'No hay suficientes celdas libres disponibles en Cámara para este pallet.'}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {loadingCamara ? (
                <p className="py-10 flex justify-center gap-2 text-gray-400 text-sm">
                  <Loader2 className="animate-spin" size={18} /> Cargando mapa de Cámara…
                </p>
              ) : (
                <CamaraGrid
                  pallets={palletsMapaPaso3}
                  selectedPallet={palletActivoEnMano}
                  suggestedPosition={posActivo ? { row: posActivo.row, col: posActivo.col } : null}
                  modoReorganizar={!enResumenFinalPaso3}
                  resaltarDisponibles={!enResumenFinalPaso3}
                  compacto
                  showLabels
                  showZoneNames
                  onEmptyCellClick={(row, col) => asignarCeldaAlActivo(row, col)}
                  onPalletClick={p => asignarCeldaAlActivo(p.posicion.row, p.posicion.col)}
                />
              )}
            </div>
          )}

          {errorMsg && (
            <p role="alert" className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
              {errorMsg}
            </p>
          )}
        </div>

        {/* Footer */}
        <footer className="px-5 py-4 border-t border-[#2a2a2a] bg-[#1a1a1a] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 flex-shrink-0">
          <div>
            {paso !== 'ruta' && (
              <button
                type="button"
                disabled={saving}
                onClick={() => {
                  setErrorMsg('');
                  setPaso(paso === 'ubicar' ? 'seleccionar' : 'ruta');
                }}
                className="px-4 py-2.5 min-h-11 rounded-xl border border-[#363636] text-gray-300 text-sm font-medium hover:bg-[#252525] flex items-center justify-center gap-2"
              >
                <ArrowLeft size={16} />
                {paso === 'ubicar' ? 'Volver a selección' : 'Cambiar ruta'}
              </button>
            )}
          </div>

          <div className="flex items-center gap-2.5 justify-end">
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              className="px-5 py-3 min-h-12 rounded-xl border border-[#363636] text-gray-300 text-sm font-medium hover:bg-[#252525] disabled:opacity-40"
            >
              Cancelar
            </button>

            {paso === 'seleccionar' && esPatioACamara && (
              <button
                type="button"
                disabled={selectedIds.length === 0}
                onClick={irAUbicarEnMapa}
                className="px-6 py-3 min-h-12 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold disabled:opacity-40 flex items-center justify-center gap-2"
              >
                Ubicar en mapa 2D ({selectedIds.length})
                <ArrowRight size={16} />
              </button>
            )}

            {paso === 'seleccionar' && esCamaraAPatio && (
              <button
                type="button"
                disabled={saving || selectedIds.length === 0}
                onClick={() => void confirmarCamaraAPatio()}
                className="px-6 py-3 min-h-12 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold disabled:opacity-40 flex items-center justify-center gap-2"
              >
                {saving && <Loader2 size={16} className="animate-spin" />}
                {saving ? 'Traspasando…' : `Confirmar traspaso (${selectedIds.length})`}
              </button>
            )}

            {paso === 'seleccionar' && esHaciaBodega2 && (
              <button
                type="button"
                disabled={saving || selectedIds.length === 0}
                onClick={() => void confirmarHaciaBodega2()}
                className="px-6 py-3 min-h-12 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold disabled:opacity-40 flex items-center justify-center gap-2"
              >
                {saving && <Loader2 size={16} className="animate-spin" />}
                {saving ? 'Desarmando…' : `Desarmar a Bodega 2 (${selectedIds.length})`}
              </button>
            )}

            {paso === 'seleccionar' && esBodega2APatio && (
              <button
                type="button"
                disabled={saving || planArmado.length === 0 || erroresBodega2}
                onClick={() => void confirmarDesdeBodega2()}
                className="px-6 py-3 min-h-12 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold disabled:opacity-40 flex items-center justify-center gap-2"
              >
                {saving && <Loader2 size={16} className="animate-spin" />}
                {saving
                  ? 'Armando pallets…'
                  : `Armar hacia Patio (${planArmado.length} pallet${planArmado.length === 1 ? '' : 's'})`}
              </button>
            )}

            {paso === 'seleccionar' && esBodega2ACamara && (
              <button
                type="button"
                disabled={planArmado.length === 0 || erroresBodega2}
                onClick={irAUbicarEnMapa}
                className="px-6 py-3 min-h-12 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold disabled:opacity-40 flex items-center justify-center gap-2"
              >
                Ubicar en mapa 2D ({planArmado.length})
                <ArrowRight size={16} />
              </button>
            )}

            {paso === 'ubicar' && requiereMapaDestino && (
              requiereConfirmarPorPallet && !enResumenFinalPaso3 ? (
                <button
                  type="button"
                  disabled={saving || !posActivo}
                  onClick={confirmarPosicionActual}
                  className="px-6 py-3 min-h-12 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold disabled:opacity-40 flex items-center justify-center gap-2"
                >
                  Confirmar posición ({activoIndex + 1} de {totalEnPaso3})
                  <ArrowRight size={16} />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={saving || totalEnPaso3 === 0 || sinCeldaPaso3 || !todosConfirmadosPaso3}
                  onClick={() => void (esPatioACamara ? confirmarPatioACamara() : confirmarDesdeBodega2())}
                  className="px-6 py-3 min-h-12 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold disabled:opacity-40 flex items-center justify-center gap-2"
                >
                  {saving && <Loader2 size={16} className="animate-spin" />}
                  {saving
                    ? 'Guardando en Cámara…'
                    : esPatioACamara
                      ? `Confirmar traspaso (${totalEnPaso3})`
                      : `Confirmar armado en Cámara (${totalEnPaso3})`}
                </button>
              )
            )}
          </div>
        </footer>
      </div>
    </div>
  );
}
