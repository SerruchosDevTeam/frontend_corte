'use client';

import { useEffect, useState, useCallback } from 'react';
import { History, ChevronLeft, ChevronRight } from 'lucide-react';
import { useRequireRole } from '@/hooks/useRequireRole';
import { api, RegistroBitacora } from '@/lib/api';

export function BitacoraView() {
  const { isAllowed } = useRequireRole(['JEFE_PLANTA', 'ENCARGADO_CALIDAD']);

  const [registros, setRegistros] = useState<RegistroBitacora[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [accion, setAccion] = useState('');
  const [entidad, setEntidad] = useState('');
  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');

  const cargar = useCallback(async (p: number) => {
    setLoading(true); setError('');
    try {
      const data = await api.bitacora.list({
        page: p, pageSize: 50,
        accion: accion.trim() || undefined,
        entidad: entidad.trim() || undefined,
        desde: desde || undefined,
        hasta: hasta || undefined,
      });
      setRegistros(data.registros);
      setTotalPages(data.totalPages);
      setTotal(data.total);
      setPage(data.page);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo cargar la bitácora.');
    } finally {
      setLoading(false);
    }
  }, [accion, entidad, desde, hasta]);

  useEffect(() => { if (isAllowed) cargar(1); }, [isAllowed, cargar]);

  if (!isAllowed) return null;

  const formatFecha = (iso: string) =>
    new Date(iso).toLocaleString('es-CL', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

  return (
    <div className="p-4 sm:p-8">
      <div className="mb-6">
        <h2 className="text-white text-xl sm:text-2xl font-semibold mb-1 uppercase tracking-wider flex items-center gap-2" style={{ fontFamily: "'Playfair Display', Didot, 'Bodoni MT', Georgia, serif" }}>
          <History size={22} /> Bitácora
        </h2>
        <p className="text-gray-400 text-sm">Registro de auditoría — acciones de los usuarios. Solo lectura.</p>
      </div>

      <div className="flex flex-wrap gap-3 mb-4">
        <input value={accion} onChange={e => setAccion(e.target.value)} placeholder="Acción (ej. EDITAR)" className="px-3 py-2 rounded-lg bg-[#141414] border border-[#2a2a2a] text-white text-sm placeholder-gray-500 outline-none" />
        <input value={entidad} onChange={e => setEntidad(e.target.value)} placeholder="Entidad (ej. pallet)" className="px-3 py-2 rounded-lg bg-[#141414] border border-[#2a2a2a] text-white text-sm placeholder-gray-500 outline-none" />
        <input type="date" value={desde} onChange={e => setDesde(e.target.value)} className="px-3 py-2 rounded-lg bg-[#141414] border border-[#2a2a2a] text-white text-sm outline-none" />
        <input type="date" value={hasta} onChange={e => setHasta(e.target.value)} className="px-3 py-2 rounded-lg bg-[#141414] border border-[#2a2a2a] text-white text-sm outline-none" />
        <button onClick={() => cargar(1)} className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold">Filtrar</button>
        <button onClick={() => { setAccion(''); setEntidad(''); setDesde(''); setHasta(''); }} className="px-4 py-2 rounded-lg border border-[#2a2a2a] text-gray-300 hover:bg-[#252525] text-sm">Limpiar</button>
      </div>

      {error && <p className="text-red-400 text-sm mb-4">{error}</p>}

      <div className="overflow-x-auto rounded-xl border border-[#2a2a2a]">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-gray-400 bg-[#141414]">
              <th className="px-4 py-3">Fecha y hora</th>
              <th className="px-4 py-3">Usuario</th>
              <th className="px-4 py-3">Acción</th>
              <th className="px-4 py-3">Entidad</th>
              <th className="px-4 py-3">ID</th>
              <th className="px-4 py-3">Detalle</th>
              <th className="px-4 py-3">Motivo</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} className="px-4 py-6 text-center text-gray-500">Cargando…</td></tr>
            ) : registros.length === 0 ? (
              <tr><td colSpan={7} className="px-4 py-6 text-center text-gray-500">Sin registros.</td></tr>
            ) : registros.map(r => (
              <tr key={r.id} className="border-t border-[#1e1e1e] text-gray-200">
                <td className="px-4 py-3 whitespace-nowrap">{formatFecha(r.fechaHora)}</td>
                <td className="px-4 py-3 whitespace-nowrap">{r.usuario}</td>
                <td className="px-4 py-3"><span className="px-2 py-0.5 rounded bg-[#252525] text-amber-300 text-xs">{r.accion}</span></td>
                <td className="px-4 py-3">{r.entidad}</td>
                <td className="px-4 py-3">{r.idEntidad ?? '—'}</td>
                <td className="px-4 py-3 max-w-xs truncate text-gray-400" title={r.detalle ?? ''}>{r.detalle ?? '—'}</td>
                <td className="px-4 py-3 text-gray-400">{r.motivo ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between mt-4 text-sm text-gray-400">
        <span>{total} registro{total !== 1 ? 's' : ''}</span>
        <div className="flex items-center gap-2">
          <button disabled={page <= 1 || loading} onClick={() => cargar(page - 1)} className="p-2 rounded-lg border border-[#2a2a2a] disabled:opacity-40 hover:bg-[#252525]"><ChevronLeft size={16} /></button>
          <span>Página {page} de {totalPages}</span>
          <button disabled={page >= totalPages || loading} onClick={() => cargar(page + 1)} className="p-2 rounded-lg border border-[#2a2a2a] disabled:opacity-40 hover:bg-[#252525]"><ChevronRight size={16} /></button>
        </div>
      </div>
    </div>
  );
}
