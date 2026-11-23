'use client';

import { useRef, useState } from 'react';
import useSWR from 'swr';
import { toast } from 'sonner';
import { Boxes, CheckCircle, Package, X } from 'lucide-react';
import { configApi, type Cerveza } from '@/lib/config-api';
import { createPatioIngreso, type InventoryRow } from '@/lib/account-inventory-api';
import { normalizarCerveza } from '@/lib/colores-cerveza';
import { useColoresCerveza } from '@/hooks/useColoresCerveza';
import { IngresoNumeroControl } from './IngresoNumeroControl';
import { IngresoFotos } from './IngresoFotos';

const CANTIDAD_MAX = 60;
const PALLETS_MAX = 999;
const cantidadesIniciales: Record<string, number> = { lager: 48, ipa: 36, ambar: 40, stout: 32 };

// Extraer la parte del año evita literales como el apóstrofo de «’26» en algunas versiones de Intl.
const anioLote = () => new Intl.DateTimeFormat('en-US', { year: 'numeric', timeZone: 'America/Santiago' })
  .formatToParts(new Date()).find(part => part.type === 'year')!.value.slice(-2);

function generarLote(): string {
  return `${anioLote()}-${String(Math.floor(Math.random() * 999) + 1).padStart(3, '0')}`;
}

function Paso({ numero, children }: { numero: number; children: React.ReactNode }) {
  return <div className="flex items-center gap-2 mb-3">
    <span className="w-6 h-6 rounded-full bg-amber-600 text-white text-xs flex items-center justify-center font-bold">{numero}</span>
    <span className="text-white font-medium text-sm">{children}</span>
  </div>;
}

export function NuevoIngresoPatioModal({ onClose, onSaved }: { onClose: () => void; onSaved: (rows: InventoryRow[]) => void }) {
  const { color, rgb } = useColoresCerveza();
  const catalogo = useSWR('config/cervezas-activas', configApi.cervezasActivas, { refreshInterval: 30000 });
  const cervezasActivas = (catalogo.data ?? []).filter(cerveza => cerveza.activo);
  const [tipoIngreso, setTipoIngreso] = useState<'uno' | 'varios' | null>(null);
  const [estilo, setEstilo] = useState<string | null>(null);
  const [envase, setEnvase] = useState<'Barril' | 'Lata' | null>(null);
  const [lote, setLote] = useState('');
  const [cantidad, setCantidad] = useState<number | ''>(48);
  const [pallets, setPallets] = useState<number | ''>(2);
  const [nota, setNota] = useState('');
  const [fotos, setFotos] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const pointerStartedOnBackdrop = useRef(false);
  const pointerEndedOnBackdrop = useRef(false);
  const cervezaSeleccionada = cervezasActivas.find(cerveza => cerveza.nombreCerveza === estilo);
  const pasoEstilo = tipoIngreso === 'varios' ? 3 : 2;
  const prefijoLote = `${anioLote()}-`;
  const sufijoLote = lote.startsWith(prefijoLote) ? lote.slice(3) : '';
  const loteValido = /^[0-9]{3}$/.test(sufijoLote) && Number(sufijoLote) >= 1;

  const seleccionarTipoIngreso = (tipo: 'uno' | 'varios') => {
    setTipoIngreso(tipo);
  };

  const seleccionarEstilo = (cerveza: Cerveza) => {
    if (estilo === cerveza.nombreCerveza) return;
    if (estilo) {
      setEnvase(null);
      setLote(generarLote());
      setNota('');
      setFotos([]);
    } else if (!lote) {
      setLote(generarLote());
    }
    setCantidad(cantidadesIniciales[normalizarCerveza(cerveza.nombreCerveza)] ?? 48);
    setEstilo(cerveza.nombreCerveza);
  };

  const confirmar = async () => {
    if (!valido || !cervezaSeleccionada || !envase || submitting) return;
    setSubmitting(true);
    setSubmitError('');
    try {
      const result = await createPatioIngreso({
        codigoLote: lote.trim(), idCerveza: cervezaSeleccionada.idCerveza,
        envase, cantidad: Number(cantidad), numeroPallets: tipoIngreso === 'uno' ? 1 : Number(pallets),
        fechaEnvasado: new Date().toISOString(), notaCalidad: nota.trim(),
      });
      onSaved(result.rows);
      onClose();
      toast.success(`${result.rows.length} pallet${result.rows.length === 1 ? '' : 's'} registrado${result.rows.length === 1 ? '' : 's'} en Patio.`);
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'No se pudo registrar el ingreso.');
    } finally {
      setSubmitting(false);
    }
  };

  const valido = !!tipoIngreso && !!cervezaSeleccionada && !!envase && loteValido && nota.trim().length <= 2000 &&
    cantidad !== '' && Number.isInteger(cantidad) && cantidad >= 1 && cantidad <= CANTIDAD_MAX &&
    (tipoIngreso === 'uno' || (pallets !== '' && Number.isInteger(pallets) && pallets >= 2 && pallets <= PALLETS_MAX));

  return <div className="fixed inset-0 bg-black/75 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
    onPointerDown={event => {
      pointerStartedOnBackdrop.current = event.target === event.currentTarget;
      pointerEndedOnBackdrop.current = false;
    }}
    onPointerUp={event => {
      pointerEndedOnBackdrop.current = event.target === event.currentTarget;
    }}
    onPointerCancel={() => {
      pointerStartedOnBackdrop.current = false;
      pointerEndedOnBackdrop.current = false;
    }}
    onClick={event => {
      if (pointerStartedOnBackdrop.current && pointerEndedOnBackdrop.current && event.target === event.currentTarget && !submitting) onClose();
      pointerStartedOnBackdrop.current = false;
      pointerEndedOnBackdrop.current = false;
    }}>
    <div role="dialog" aria-modal="true" aria-labelledby="patio-ingreso-title"
      className="bg-[#1a1a1a] border border-[#2a2a2a] w-full sm:max-w-[640px] shadow-2xl flex flex-col max-h-[92vh] rounded-t-2xl sm:rounded-2xl border-t sm:border">
      <div className="flex justify-center pt-3 pb-1 sm:hidden"><div className="w-10 h-1 bg-[#3a3a3a] rounded-full" /></div>
      <div className="flex items-center justify-between px-5 py-4 border-b border-[#2a2a2a] flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-amber-600/20 rounded-xl flex items-center justify-center"><Package className="text-amber-400" size={18} /></div>
          <div><h2 id="patio-ingreso-title" className="text-white font-semibold">Registrar Ingreso</h2>
            <p className="text-gray-400 text-xs">Nuevo lotes en Patio</p></div>
        </div>
        <button type="button" onClick={onClose} disabled={submitting} aria-label="Cerrar" className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 hover:text-white hover:bg-[#2a2a2a] disabled:opacity-40"><X size={18} /></button>
      </div>

      <div className="overflow-y-auto flex-1 px-5 py-5 space-y-5">
        <div>
          <Paso numero={1}>¿Se ingresará un pallet o varios pallets de un lote?</Paso>
          <div className="grid grid-cols-2 gap-3">
            {(['uno', 'varios'] as const).map(tipo => <button key={tipo} type="button" aria-pressed={tipoIngreso === tipo}
              onClick={() => seleccionarTipoIngreso(tipo)}
              className={`border-2 rounded-xl py-4 flex flex-col items-center justify-center gap-2 transition-all duration-200 ease-out ${tipoIngreso === tipo ? 'border-white bg-amber-500/15 ring-1 ring-amber-400 scale-[1.05] -translate-y-1 shadow-lg shadow-black/30' : 'border-[#2a2a2a] bg-[#0f0f0f] hover:border-[#3a3a3a] hover:scale-[1.01]'}`}>
              {tipo === 'uno' ? <Package size={28} className="text-gray-300" /> : <Boxes size={28} className="text-gray-300" />}
              <span className={`text-sm font-medium ${tipoIngreso === tipo ? 'text-amber-300' : 'text-gray-300'}`}>{tipo === 'uno' ? 'Un pallet' : 'Varios pallets'}</span>
            </button>)}
          </div>
        </div>
        {tipoIngreso === 'varios' && <div>
          <Paso numero={2}>Cantidad de pallets en el lote</Paso>
          <IngresoNumeroControl id="patio-ingreso-pallets" label="Número de pallets" value={pallets} onChange={setPallets} min={2} max={PALLETS_MAX}
            help={`Ingresa entre 2 y ${PALLETS_MAX} pallets.`} />
        </div>}
        {tipoIngreso && <>
        <div>
          <Paso numero={pasoEstilo}>¿Qué estilo vas a ingresar?</Paso>
          <div className="grid grid-cols-2 gap-3">
            {cervezasActivas.map((cerveza, index) => {
              const nombre = cerveza.nombreCerveza;
              const selected = estilo === nombre;
              return <button key={cerveza.idCerveza} type="button" onClick={() => seleccionarEstilo(cerveza)}
                style={{ backgroundColor: rgb(nombre).bg, borderColor: selected ? '#ffffff' : color(nombre) }}
                className={`${cervezasActivas.length % 2 === 1 && index === cervezasActivas.length - 1 ? 'col-span-2 w-[calc(50%_-_0.375rem)] justify-self-center' : ''} border-2 rounded-xl p-3.5 text-left transition-all duration-200 ease-out ${selected ? 'border-white ring-2 ring-white ring-offset-2 ring-offset-[#1a1a1a] scale-[1.03] -translate-y-1 shadow-lg shadow-white/10' : 'hover:brightness-110 hover:scale-[1.01]'}`}>
                <div className="flex items-center justify-between mb-1"><span className="text-white font-semibold text-sm">{nombre}</span>{selected && <CheckCircle size={14} className="text-white" />}</div>
                <p className="text-gray-400 text-xs leading-tight">Máx. {cerveza.horasMaxFueraACamara}h fuera de cámara desde el envasado</p>
              </button>;
            })}
          </div>
        </div>
        {catalogo.isLoading && <p className="text-gray-400 text-sm">Cargando cervezas activas…</p>}
        {catalogo.error && <p role="alert" className="text-red-400 text-sm">No se pudieron cargar las cervezas activas. <button type="button" onClick={() => void catalogo.mutate()} className="underline">Reintentar</button></p>}
        {!catalogo.isLoading && !catalogo.error && cervezasActivas.length === 0 && <p className="text-gray-400 text-sm">No hay cervezas activas. Activa una en Configuración para registrar el ingreso.</p>}

        {cervezaSeleccionada && <div>
          <Paso numero={pasoEstilo + 1}>¿Qué tipo de envase vas a ingresar?</Paso>
          <div className="grid grid-cols-2 gap-3">
            {(['Lata', 'Barril'] as const).map(tipo => <button key={tipo} type="button" onClick={() => setEnvase(tipo)}
              className={`border-2 rounded-xl py-4 flex flex-col items-center justify-center gap-2 transition-all duration-200 ease-out ${envase === tipo ? 'border-white bg-amber-500/15 ring-1 ring-amber-400 scale-[1.05] -translate-y-1 shadow-lg shadow-black/30' : 'border-[#2a2a2a] bg-[#0f0f0f] hover:border-[#3a3a3a] hover:scale-[1.01]'}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={tipo === 'Barril' ? '/barril.webp' : '/lata.webp'} alt={tipo} className={`object-contain ${tipo === 'Barril' ? 'w-12 h-12' : 'w-9 h-9'}`} />
              <span className={`text-sm font-medium ${envase === tipo ? 'text-amber-300' : 'text-gray-300'}`}>{tipo}</span>
            </button>)}
          </div>
        </div>}

        {envase && <>
          <div>
            <Paso numero={pasoEstilo + 2}>Datos del lote</Paso>
            <div className="space-y-3">
              <div><label htmlFor="patio-ingreso-lote" className="text-gray-400 text-xs mb-1.5 block">ID de Lote</label>
                <div className="flex items-center w-full bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl focus-within:border-amber-500">
                  <span aria-hidden="true" className="pl-4 py-3.5 text-white text-sm select-none">{prefijoLote}</span>
                  <input id="patio-ingreso-lote" inputMode="numeric" autoComplete="off" pattern="[0-9]{3}"
                    aria-describedby="patio-ingreso-lote-ayuda" value={sufijoLote}
                    onChange={event => {
                      const raw = event.target.value;
                      if (/^[0-9]{2}-/.test(raw) && !raw.startsWith(prefijoLote)) return;
                      const sufijo = raw.startsWith(prefijoLote) ? raw.slice(3) : raw;
                      setLote(`${prefijoLote}${sufijo.replace(/\D/g, '').slice(0, 3)}`);
                    }}
                    className="min-w-0 flex-1 bg-transparent py-3.5 pr-4 text-white focus:outline-none text-sm" />
                </div>
                <p id="patio-ingreso-lote-ayuda" className="mt-1.5 text-xs text-gray-500">Formato: {prefijoLote}001 a {prefijoLote}999. Puedes reutilizar un lote de este año que ya esté en Patio o Cámara si tiene la misma cerveza; el envase puede ser distinto y se conservará la fecha de envasado.</p></div>
              <IngresoNumeroControl id="patio-ingreso-cantidad" label={envase === 'Barril' ? 'Número de barriles' : 'Cantidad (cajas)'}
                value={cantidad} onChange={setCantidad} max={CANTIDAD_MAX}
                help={`La cantidad debe estar entre 1 y ${CANTIDAD_MAX} ${envase === 'Barril' ? 'barriles' : 'cajas'} por pallet.`} />
            </div>
          </div>
          <IngresoFotos fotos={fotos} onChange={setFotos} paso={pasoEstilo + 3} />
          <div><Paso numero={pasoEstilo + 4}>Nota de calidad</Paso>
            <label htmlFor="patio-ingreso-nota" className="text-gray-400 text-xs block mb-2">Observaciones <span className="text-gray-600">(opcional)</span></label>
            <textarea id="patio-ingreso-nota" maxLength={2000} value={nota} onChange={event => setNota(event.target.value)}
              placeholder="Temperatura al ingreso, observaciones del lote…"
              className="w-full h-20 bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl p-3 text-white placeholder-gray-600 resize-none focus:border-amber-500 focus:outline-none text-sm" />
          </div>
        </>}
        </>}
      </div>

      {submitError && <p role="alert" className="px-5 pb-2 text-sm text-red-400">{submitError}</p>}
      <div className="px-5 py-4 border-t border-[#2a2a2a] flex gap-3 flex-shrink-0">
        <button type="button" onClick={onClose} disabled={submitting} className="flex-1 py-3.5 border border-[#2a2a2a] text-gray-400 rounded-xl hover:bg-[#252525] hover:text-white font-medium disabled:opacity-40">Cancelar</button>
        <button type="button" onClick={() => void confirmar()} disabled={!valido || submitting}
          className="flex-[2] py-3.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-semibold disabled:opacity-40 disabled:cursor-not-allowed">{submitting ? 'Guardando…' : 'Confirmar ingresos'}</button>
      </div>
    </div>
  </div>;
}
