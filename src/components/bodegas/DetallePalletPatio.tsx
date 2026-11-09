'use client';

import { useEffect, useRef } from 'react';
import useSWR from 'swr';
import { CalendarDays, FileText, Loader2, Package, RefreshCw, X } from 'lucide-react';
import { patioPalletDetail } from '@/lib/account-inventory-api';
import { useColoresCerveza } from '@/hooks/useColoresCerveza';

const fecha = (value: string) => new Date(value).toLocaleDateString('es-CL', { timeZone: 'UTC' });
const fechaNota = (value: string) => new Date(value).toLocaleString('es-CL');
const estados: Record<string, string> = { PATIO: 'En patio', EN_CAMARA: 'En cámara', RESERVADO: 'Reservado', EN_CAMION: 'En camión' };

export function DetallePalletPatio({ id, onClose }: { id: number; onClose: () => void }) {
  const { badge } = useColoresCerveza();
  const closeRef = useRef<HTMLButtonElement>(null);
  const { data, error, isLoading, mutate } = useSWR(
    ['patio-pallet-detail', id], () => patioPalletDetail(id),
  );

  useEffect(() => {
    closeRef.current?.focus();
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [onClose]);

  return <>
    <div className="fixed inset-0 z-40 bg-black/60" onClick={onClose} aria-hidden="true" />
    <aside role="dialog" aria-modal="true" aria-labelledby="detalle-patio-titulo"
      className="fixed z-50 inset-y-0 right-0 w-full max-w-md flex flex-col bg-[#1a1a1a] border-l border-[#2a2a2a] shadow-2xl">
      <header className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[#2a2a2a]">
        <div>
          <h2 id="detalle-patio-titulo" className="text-white font-semibold text-lg">Detalles del pallet #{id}</h2>
          <p className="text-gray-400 text-sm">{data ? `Lote ${data.lote}` : 'Patio'}</p>
        </div>
        <button ref={closeRef} type="button" onClick={onClose} aria-label="Cerrar detalles"
          className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-[#2a2a2a]"><X size={20} /></button>
      </header>
      <div className="flex-1 overflow-y-auto p-5 space-y-5">
        {isLoading && <p className="flex items-center gap-2 text-gray-400"><Loader2 className="animate-spin" size={18} />Cargando detalles…</p>}
        {error && <div role="alert" className="space-y-3 text-red-400 text-sm">
          <p>{error instanceof Error ? error.message : 'No se pudieron cargar los detalles.'}</p>
          <button type="button" onClick={() => void mutate()} className="flex items-center gap-2 text-white border border-[#444] rounded-lg px-3 py-2"><RefreshCw size={15} />Reintentar</button>
        </div>}
        {data && !error && <>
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
              <Field label="Ingreso" value={fecha(data.fechaIngreso)} />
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
        </>}
      </div>
      <footer className="border-t border-[#2a2a2a] px-5 py-4">
        <button type="button" onClick={onClose} className="w-full rounded-xl border border-[#363636] py-3 text-gray-200 hover:bg-[#2a2a2a]">Cerrar</button>
      </footer>
    </aside>
  </>;
}

function Field({ label, value }: { label: string; value: string }) {
  return <div><p className="text-gray-500 text-xs mb-1">{label}</p><p className="text-white">{value}</p></div>;
}
