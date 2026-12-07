'use client';

import { useEffect, useRef, useState } from 'react';
import useSWR from 'swr';
import { toast } from 'sonner';
import { CalendarDays, FileText, Loader2, Package, RefreshCw, X } from 'lucide-react';
import { warehousePalletDetail } from '@/lib/account-inventory-api';
import { api } from '@/lib/api';
import { useColoresCerveza } from '@/hooks/useColoresCerveza';
import { EstadoVencimiento } from '@/components/pallets/EstadoVencimiento';
import { HistorialPallet } from '@/components/pallets/HistorialPallet';

const fecha = (value: string) => new Date(value).toLocaleDateString('es-CL', { timeZone: 'UTC' });
const fechaNota = (value: string) => new Date(value).toLocaleString('es-CL');
const estados: Record<string, string> = { PATIO: 'En patio', EN_CAMARA: 'En cámara', RESERVADO: 'Reservado', EN_CAMION: 'En camión' };

export function DetallePalletPatio({ id, location, onClose }: { id: number; location: 'patio' | 'bodega-2'; onClose: () => void }) {
  const { badge } = useColoresCerveza();
  const closeRef = useRef<HTMLButtonElement>(null);
  const inFlight = useRef(false);
  const [nota, setNota] = useState('');
  const [editandoNota, setEditandoNota] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [errorNota, setErrorNota] = useState('');
  const { data, error, isLoading, mutate } = useSWR(
    ['warehouse-pallet-detail', location, id], () => warehousePalletDetail(location, id),
  );

  useEffect(() => {
    closeRef.current?.focus();
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape' && !inFlight.current) onClose(); };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [onClose]);

  const guardarNota = async () => {
    if (!nota.trim() || inFlight.current) return;
    inFlight.current = true; setGuardando(true); setErrorNota('');
    try { await api.pallets.agregarNota(String(id), nota.trim()); }
    catch (e) { setErrorNota(e instanceof Error ? e.message : 'No se pudo guardar la nota.'); inFlight.current = false; setGuardando(false); return; }
    setNota(''); setEditandoNota(false);
    try { await mutate(); toast.success('Nota de calidad guardada.'); } catch { toast.warning('La nota se guardó. Actualiza los detalles para verla.'); }
    inFlight.current = false; setGuardando(false);
  };

  return <>
    <div className="fixed inset-0 z-40 bg-black/50 lg:hidden" onClick={() => !guardando && onClose()} aria-hidden="true" />
    <aside role="dialog" aria-modal="true" aria-labelledby="detalle-patio-titulo"
      className="fixed z-50 flex flex-col bg-[#1a1a1a] border-[#2a2a2a] shadow-2xl bottom-0 left-0 right-0 max-h-[90vh] rounded-t-2xl border-t border-l border-r lg:bottom-auto lg:left-auto lg:top-0 lg:right-0 lg:h-screen lg:w-[380px] lg:max-h-none lg:rounded-none lg:border-l lg:border-t-0 lg:border-r-0">
      <header className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[#2a2a2a]">
        <div>
          <h2 id="detalle-patio-titulo" className="text-white font-semibold text-lg">Detalles del pallet #{id}</h2>
          <p className="text-gray-400 text-sm">{data ? `Lote ${data.lote}` : location === 'patio' ? 'Patio' : 'Bodega 2'}</p>
        </div>
        <button ref={closeRef} type="button" disabled={guardando} onClick={onClose} aria-label="Cerrar detalles"
          className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-[#2a2a2a]"><X size={20} /></button>
      </header>
      <div className="flex-1 overflow-y-auto p-5 space-y-5">
        {isLoading && <p className="flex items-center gap-2 text-gray-400"><Loader2 className="animate-spin" size={18} />Cargando detalles…</p>}
        {error && <div role="alert" className="space-y-3 text-red-400 text-sm">
          <p>{error instanceof Error ? error.message : 'No se pudieron cargar los detalles.'}</p>
          <button type="button" onClick={() => void mutate()} className="flex items-center gap-2 text-white border border-[#444] rounded-lg px-3 py-2"><RefreshCw size={15} />Reintentar</button>
        </div>}
        {data && !error && <>
          <EstadoVencimiento fechaEnvasado={data.fechaEnvasado} vencimiento={data.vencimiento} />
          <section aria-label="Información del pallet">
            <h3 className="flex items-center gap-2 text-gray-300 font-medium mb-2"><Package size={16} className="text-amber-400" />Información del pallet</h3>
            <div className="bg-[#0f0f0f] rounded-xl p-4 grid grid-cols-2 gap-4 text-sm">
              <Field label="ID pallet" value={`#${data.id}`} />
              <Field label="ID lote" value={data.lote} />
              <div><p className="text-gray-500 text-xs mb-1">Cerveza</p><span style={badge(data.cerveza)} className="inline-block px-2 py-1 rounded-lg border text-xs font-medium">{data.cerveza}</span></div>
              <Field label="Envase" value={data.envase} />
              <Field label="Cantidad" value={`${data.cantidad} ${data.envase.toLowerCase().includes('lata') ? 'cajas' : 'barriles'}`} />
              <Field label="Estado" value={estados[data.estado] ?? data.estado} />
              <div className="col-span-2"><Field label="Ubicación" value={`${data.bodega} · ${data.posicion}`} /></div>
            </div>
          </section>
          <section aria-label="Fechas del pallet">
            <h3 className="flex items-center gap-2 text-gray-300 font-medium mb-2"><CalendarDays size={16} className="text-amber-400" />Fechas</h3>
            <div className="bg-[#0f0f0f] rounded-xl p-4 grid grid-cols-2 gap-4 text-sm">
              <Field label="Envasado" value={fecha(data.fechaEnvasado)} />
              <Field label="Vencimiento" value={fecha(data.vencimiento)} />
            </div>
          </section>
          <section aria-label="Comentarios del pallet">
            <h3 className="flex items-center gap-2 text-gray-300 font-medium mb-2"><FileText size={16} className="text-amber-400" />Comentarios y notas de calidad ({data.notas.length})</h3>
            {data.notas.length === 0 ? <p className="bg-[#0f0f0f] rounded-xl p-4 text-sm text-gray-400">Este pallet no tiene comentarios registrados.</p>
              : <div className="space-y-2">{data.notas.map(nota => <article key={nota.id} className="bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl p-4">
                <p className="text-gray-200 text-sm whitespace-pre-wrap break-words">{nota.contenido}</p>
                <p className="text-gray-500 text-xs mt-2">{nota.autor} · {fechaNota(nota.fecha)}</p>
              </article>)}</div>}
          </section>
          <HistorialPallet idPallet={String(id)} envase={data.envase} />
          {editandoNota && <div>
            <label htmlFor="ubicacion-nota-calidad" className="text-gray-400 text-sm font-medium block mb-2">Nueva nota de calidad</label>
            <textarea id="ubicacion-nota-calidad" autoFocus maxLength={2000} disabled={guardando} value={nota} onChange={e => setNota(e.target.value)} rows={3}
              placeholder="Temperatura, estado etiquetado, observaciones…" className="w-full bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl p-3 text-white resize-none focus:border-amber-500 focus:outline-none text-sm" />
            {errorNota && <p role="alert" className="text-red-400 text-sm mt-2">{errorNota}</p>}
          </div>}
        </>}
      </div>
      <footer className="border-t border-[#2a2a2a] px-5 py-4">
        {editandoNota ? <div className="flex gap-2">
          <button type="button" disabled={guardando} onClick={() => { setNota(''); setErrorNota(''); setEditandoNota(false); }} className="flex-1 py-3 border border-[#363636] text-gray-300 rounded-xl disabled:opacity-40">Cancelar</button>
          <button type="button" disabled={guardando || !nota.trim()} onClick={() => void guardarNota()} className="flex-1 py-3 bg-amber-600 text-white rounded-xl disabled:opacity-40">{guardando ? 'Guardando…' : 'Guardar nueva nota'}</button>
        </div> : <button type="button" disabled={!data || !!error} onClick={() => setEditandoNota(true)} className="w-full py-3 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-medium flex items-center justify-center gap-2 disabled:opacity-40"><FileText size={16} />Agregar nota de calidad</button>}
      </footer>
    </aside>
  </>;
}

function Field({ label, value }: { label: string; value: string }) {
  return <div><p className="text-gray-500 text-xs mb-1">{label}</p><p className="text-white">{value}</p></div>;
}
