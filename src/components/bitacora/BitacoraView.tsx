'use client';

import { useEffect, useState, useCallback } from 'react';
import { History, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useRequireRole } from '@/hooks/useRequireRole';
import { api, RegistroBitacora, UsuarioBitacora } from '@/lib/api';

// Etiquetas legibles para las claves que guardamos dentro del detalle (JSON).
const ETIQUETAS_DETALLE: Record<string, string> = {
  lote: 'Lote',
  estilo: 'Estilo',
  envase: 'Envase',
  cantidad: 'Cantidad',
  destino: 'Destino',
  saldo: 'Saldo restante',
  posicion: 'Posición',
  nota: 'Nota',
  antes: 'Antes',
  despues: 'Después',
};

function etiqueta(clave: string) {
  return ETIQUETAS_DETALLE[clave] ?? clave.charAt(0).toUpperCase() + clave.slice(1);
}

// Convierte el detalle (texto JSON) en una lista de pares {etiqueta, valor}.
// Si no es JSON válido, devuelve el texto tal cual como único campo.
function parsearDetalle(detalle: string): { clave: string; valor: string }[] {
  try {
    const obj = JSON.parse(detalle);
    if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
      return Object.entries(obj).map(([clave, valor]) => ({
        clave: etiqueta(clave),
        valor: typeof valor === 'object' ? JSON.stringify(valor) : String(valor),
      }));
    }
  } catch {
    // no era JSON
  }
  return [{ clave: 'Detalle', valor: detalle }];
}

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
  const [idUsuario, setIdUsuario] = useState('');
  const [usuarios, setUsuarios] = useState<UsuarioBitacora[]>([]);

  // Registro cuyo detalle se está viendo en el modal (null = modal cerrado).
  const [detalleActivo, setDetalleActivo] = useState<RegistroBitacora | null>(null);

  const cargar = useCallback(async (p: number) => {
    setLoading(true); setError('');
    try {
      const data = await api.bitacora.list({
        page: p, pageSize: 50,
        idUsuario: idUsuario ? Number(idUsuario) : undefined,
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
  }, [idUsuario, accion, entidad, desde, hasta]);

  useEffect(() => { if (isAllowed) cargar(1); }, [isAllowed, cargar]);

  // Cargar la lista de usuarios para el filtro una sola vez.
  useEffect(() => {
    if (!isAllowed) return;
    api.bitacora.usuarios().then(setUsuarios).catch(() => setUsuarios([]));
  }, [isAllowed]);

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
        <select value={idUsuario} onChange={e => setIdUsuario(e.target.value)} className="px-3 py-2 rounded-lg bg-[#141414] border border-[#2a2a2a] text-white text-sm outline-none">
          <option value="">Todos los usuarios</option>
          {usuarios.map(u => <option key={u.id} value={u.id}>{u.nombre}</option>)}
        </select>
        <input value={accion} onChange={e => setAccion(e.target.value)} placeholder="Acción (ej. EDITAR)" className="px-3 py-2 rounded-lg bg-[#141414] border border-[#2a2a2a] text-white text-sm placeholder-gray-500 outline-none" />
        <input value={entidad} onChange={e => setEntidad(e.target.value)} placeholder="Entidad (ej. pallet)" className="px-3 py-2 rounded-lg bg-[#141414] border border-[#2a2a2a] text-white text-sm placeholder-gray-500 outline-none" />
        <input type="date" value={desde} onChange={e => setDesde(e.target.value)} className="px-3 py-2 rounded-lg bg-[#141414] border border-[#2a2a2a] text-white text-sm outline-none" />
        <input type="date" value={hasta} onChange={e => setHasta(e.target.value)} className="px-3 py-2 rounded-lg bg-[#141414] border border-[#2a2a2a] text-white text-sm outline-none" />
        <button onClick={() => cargar(1)} className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold">Filtrar</button>
        <button onClick={() => { setIdUsuario(''); setAccion(''); setEntidad(''); setDesde(''); setHasta(''); }} className="px-4 py-2 rounded-lg border border-[#2a2a2a] text-gray-300 hover:bg-[#252525] text-sm">Limpiar</button>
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
                <td className="px-4 py-3">
                  {r.detalle ? (
                    <button
                      onClick={() => setDetalleActivo(r)}
                      className="px-3 py-1 rounded-lg border border-[#2a2a2a] text-amber-300 hover:bg-[#252525] text-xs font-medium"
                    >
                      Ver detalle
                    </button>
                  ) : (
                    <span className="text-gray-500">—</span>
                  )}
                </td>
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

      {/* Modal de detalle */}
      {detalleActivo && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={() => setDetalleActivo(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-[#1a1a1a] border border-[#2a2a2a] shadow-xl"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#2a2a2a]">
              <h3 className="text-white font-semibold">Detalle del registro</h3>
              <button onClick={() => setDetalleActivo(null)} className="text-gray-400 hover:text-white">
                <X size={18} />
              </button>
            </div>
            <div className="px-5 py-4 space-y-3 text-sm">
              <div className="grid grid-cols-3 gap-2">
                <span className="text-gray-500">Fecha y hora</span>
                <span className="col-span-2 text-gray-200">{formatFecha(detalleActivo.fechaHora)}</span>
                <span className="text-gray-500">Usuario</span>
                <span className="col-span-2 text-gray-200">{detalleActivo.usuario}</span>
                <span className="text-gray-500">Acción</span>
                <span className="col-span-2"><span className="px-2 py-0.5 rounded bg-[#252525] text-amber-300 text-xs">{detalleActivo.accion}</span></span>
                <span className="text-gray-500">Entidad</span>
                <span className="col-span-2 text-gray-200">{detalleActivo.entidad}{detalleActivo.idEntidad != null ? ` (ID ${detalleActivo.idEntidad})` : ''}</span>
              </div>

              <div className="border-t border-[#2a2a2a] pt-3">
                <p className="text-gray-500 mb-2">Información</p>
                <div className="grid grid-cols-3 gap-2">
                  {parsearDetalle(detalleActivo.detalle ?? '').map((campo, i) => (
                    <div key={i} className="contents">
                      <span className="text-gray-500">{campo.clave}</span>
                      <span className="col-span-2 text-gray-200 break-words">{campo.valor}</span>
                    </div>
                  ))}
                </div>
              </div>

              {detalleActivo.motivo && (
                <div className="border-t border-[#2a2a2a] pt-3 grid grid-cols-3 gap-2">
                  <span className="text-gray-500">Motivo</span>
                  <span className="col-span-2 text-gray-200">{detalleActivo.motivo}</span>
                </div>
              )}
            </div>
            <div className="px-5 py-4 border-t border-[#2a2a2a] flex justify-end">
              <button onClick={() => setDetalleActivo(null)} className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold">Cerrar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}