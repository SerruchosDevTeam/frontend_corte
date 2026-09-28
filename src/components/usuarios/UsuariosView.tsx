'use client';

import Link from 'next/link';
import { notify } from '@/lib/notifications';
import { useCallback, useEffect, useState } from 'react';
import { Search, Plus, Eye, X, Loader2, Pencil, UserCheck, UserX } from 'lucide-react';
import { usuariosApi, type Usuario as User } from '@/lib/usuarios-api';
import { CreateUserModal } from './CreateUserModal';

const TIPO_COLORS: Record<string, string> = {
  'jefe de planta': 'bg-amber-500/20 text-amber-300 border-amber-500/30',
  'administrador': 'bg-purple-500/20 text-purple-300 border-purple-500/30',
  'supervisora': 'bg-blue-500/20 text-blue-300 border-blue-500/30',
  'encargado': 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
  'ayudante': 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30',
  'calidad': 'bg-rose-500/20 text-rose-300 border-rose-500/30',
  'jefe de plata': 'bg-amber-500/20 text-amber-300 border-amber-500/30',
  'operario': 'bg-green-500/20 text-green-300 border-green-500/30',
  'personal de reparto': 'bg-violet-500/20 text-violet-300 border-violet-500/30',
};

export function UsuariosView() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [estadoFilter, setEstadoFilter] = useState('cualquiera');

  const [detailUser, setDetailUser] = useState<User | null>(null);
  const [statusUser, setStatusUser] = useState<User | null>(null);
  const [savingStatus, setSavingStatus] = useState(false);
  const [statusError, setStatusError] = useState('');
  const [showCreate, setShowCreate] = useState(false);

  const [error, setError] = useState('');

  const loadUsers = useCallback(() => {
    setLoading(true);
    setError('');
    usuariosApi.list()
      .then(setUsers)
      .catch((error) => setError(error instanceof Error ? error.message : 'No se pudieron cargar los usuarios.'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const filtered = users.filter((u) => {
    if (estadoFilter !== 'cualquiera' && u.estado !== (estadoFilter === 'activo')) return false;
    const q = search.toLowerCase();
    return (
      q === '' ||
      u.nombre.toLowerCase().includes(q) ||
      u.apellido.toLowerCase().includes(q) ||
      u.id_tipo_usuario.toLowerCase().includes(q) ||
      u.rut.includes(q) ||
      u.correo.toLowerCase().includes(q)
    );
  });

  const confirmStatusChange = async () => {
    if (!statusUser || savingStatus) return;
    setSavingStatus(true);
    setStatusError('');
    try {
      const updated = await usuariosApi.setEstado(statusUser.id, !statusUser.estado);
      setUsers((current) => current.map((user) => user.id === updated.id ? updated : user));
      setDetailUser((current) => current?.id === updated.id ? updated : current);
      setError('');
      notify.usuarioEstado(`${updated.nombre} ${updated.apellido}`, updated.estado);
      setStatusUser(null);
    } catch (error) {
      setStatusError(error instanceof Error ? error.message : 'No se pudo cambiar el estado.');
    } finally {
      setSavingStatus(false);
    }
  };

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="px-4 sm:px-8 pt-5 sm:pt-8 pb-4 border-b border-[#2a2a2a] flex-shrink-0">
        <div className="flex flex-col gap-3 mb-5 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2
              className="text-white text-xl sm:text-2xl font-semibold mb-1 uppercase tracking-wider"
              style={{ fontFamily: "'Playfair Display', Didot, 'Bodoni MT', Georgia, serif" }}
            >
              Usuarios
            </h2>
            <p className="text-gray-400 text-sm">Administración de usuarios del sistema</p>
          </div>
          <button
            onClick={() => setShowCreate(true)}
            className="flex items-center justify-center gap-2 px-4 py-2.5 text-white rounded-xl font-semibold text-sm transition-colors btn-golden"
          >
            <Plus size={16} />
            Crear usuario
          </button>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
          <div className="relative flex-1 sm:max-w-xs">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por nombre, cargo o RUT…"
              className="w-full bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl pl-9 pr-3 py-3 text-white placeholder-gray-500 focus:border-amber-500 focus:outline-none text-sm"
            />
          </div>
          <div className="flex items-center gap-1.5 bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl px-3 py-2.5 w-full sm:w-[160px] min-w-[130px] focus-within:border-amber-500">
          <select aria-label="Filtrar por estado" value={estadoFilter} onChange={e => setEstadoFilter(e.target.value)} className="bg-transparent text-white text-sm focus:outline-none w-full">
            <option value="cualquiera">Cualquiera</option>
            <option value="activo">Activo</option>
            <option value="inactivo">Inactivo</option>
          </select>
          </div>
          <span className="text-gray-500 text-sm shrink-0 sm:ml-auto">{filtered.length} usuarios</span>
        </div>
      </div>

      {/* Mensajes */}
      {error && (
        <div className="px-4 sm:px-8 pt-3 flex-shrink-0">
          {error && (
            <p className="text-red-400 text-sm bg-red-500/10 border border-red-500/30 rounded-lg py-2 px-3">
              {error}
            </p>
          )}

        </div>
      )}

      {/* Tabla */}
      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="flex items-center justify-center py-16 text-gray-400">
            <Loader2 size={20} className="animate-spin mr-2" /> Cargando…
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="sticky top-0 bg-[#141414] border-b border-[#2a2a2a] z-10">
                <tr>
                  {['Nombre', 'Apellido', 'Cargo', 'RUT', 'Editar', 'Estado', ''].map((h) => (
                    <th
                      key={h}
                      className="px-4 py-3 text-left text-xs text-gray-500 font-medium uppercase tracking-wider first:pl-8 last:pr-8"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1e1e1e]">
                {filtered.map((u) => (
                  <tr key={u.id} className="hover:bg-[#1e1e1e] transition-colors group">
                    <td className="px-4 py-3.5 pl-8">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-amber-600 rounded-full flex items-center justify-center flex-shrink-0">
                          <span className="text-white text-xs font-bold">
                            {u.nombre[0]}{u.apellido[0]}
                          </span>
                        </div>
                        <span className="text-white font-semibold text-sm">{u.nombre}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-gray-300 text-sm">{u.apellido}</td>
                    <td className="px-4 py-3.5">
                      <span className={`px-2.5 py-1 rounded-lg border text-xs font-medium ${TIPO_COLORS[u.id_tipo_usuario.trim().toLowerCase()] ?? 'bg-gray-500/20 text-gray-300 border-gray-500/30'}`}>
                        {u.id_tipo_usuario}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-gray-300 text-sm">{u.rut}</td>
                    <td className="px-4 py-3.5">
                      <Link href={`/usuarios/${u.id}/editar`} aria-label={`Editar usuario ${u.nombre} ${u.apellido}`} title="Editar usuario" className="inline-flex p-2 rounded-lg text-amber-400 hover:text-amber-300 hover:bg-amber-500/10 transition-colors"><Pencil size={18} /></Link>
                    </td>
                    <td className="px-4 py-3.5 text-sm">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          role="switch"
                          aria-checked={u.estado}
                          aria-label={`Estado de ${u.nombre} ${u.apellido}`}
                          disabled={savingStatus}
                          onClick={() => { setStatusError(''); setStatusUser(u); }}
                          className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 disabled:opacity-50 ${u.estado ? 'bg-amber-600' : 'bg-gray-600'}`}
                        >
                          <span className={`inline-block h-4 w-4 rounded-full bg-white transition-transform ${u.estado ? 'translate-x-6' : 'translate-x-1'}`} />
                        </button>
                        <span className={u.estado ? 'text-emerald-400' : 'text-gray-400'}>
                          {u.estado ? 'Activo' : 'Inactivo'}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 pr-8">
                      <div className="flex items-center gap-2 justify-end">
                        <button
                          onClick={() => setDetailUser(u)}
                          className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-[#2a2a2a] transition-colors"
                          title="Ver detalle"
                        >
                          <Eye size={15} />
                        </button>

                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filtered.length === 0 && (
              <div className="text-center py-16 text-gray-500">
                <Search size={40} className="mx-auto mb-3 text-gray-600" />
                <p>Sin resultados</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Modal detalle */}
      {detailUser && (
        <Modal onClose={() => setDetailUser(null)} title="Detalle de usuario">
          <div className="space-y-4">
            <Avatar nombre={detailUser.nombre} apellido={detailUser.apellido} />
            <DetalleRow label="Nombre" value={`${detailUser.nombre} ${detailUser.apellido}`} />
            <DetalleRow label="Cargo" value={detailUser.id_tipo_usuario} />
            <DetalleRow label="RUT" value={detailUser.rut} />
            <DetalleRow label="Correo" value={detailUser.correo} />
            <DetalleRow label="Teléfono" value={detailUser.telefono} />
          </div>
          <div className="mt-6 flex justify-end">
            <button
              onClick={() => setDetailUser(null)}
              className="px-4 py-2.5 text-gray-300 border border-[#2a2a2a] rounded-lg hover:bg-[#252525] hover:text-white transition-colors"
            >
              Cerrar
            </button>
          </div>
        </Modal>
      )}

      {/* Confirmación de cambio de estado */}
      {statusUser && (
        <div className="fixed inset-0 bg-black/75 z-50 flex items-center justify-center p-4">
          <div role="dialog" aria-modal="true" aria-labelledby="status-question" aria-busy={savingStatus} className="w-full max-w-lg bg-[#1a1a1a] border border-[#2a2a2a] rounded-2xl shadow-2xl overflow-hidden">
            <div className="px-6 pt-8 pb-6 text-center">
              <div className={`w-20 h-20 mx-auto mb-6 rounded-2xl flex items-center justify-center ${statusUser.estado ? 'bg-amber-600/20 text-amber-400' : 'bg-emerald-600/20 text-emerald-400'}`}>
                {statusUser.estado ? <UserX size={40} /> : <UserCheck size={40} />}
              </div>
              <h2 id="status-question" className="text-white text-2xl sm:text-3xl font-semibold leading-snug">
                ¿Seguro de {statusUser.estado ? 'desactivar' : 'activar'} el usuario {statusUser.nombre} {statusUser.apellido}?
              </h2>
              {statusError && <p role="alert" className="mt-4 text-red-400 text-sm">{statusError}</p>}
            </div>
            <div className="px-6 py-5 border-t border-[#2a2a2a] flex gap-3 justify-center">
              <button autoFocus onClick={() => setStatusUser(null)} disabled={savingStatus} className="px-7 py-3.5 text-gray-300 border border-[#2a2a2a] rounded-xl hover:bg-[#252525] hover:text-white disabled:opacity-50">Cancelar</button>
              <button onClick={confirmStatusChange} disabled={savingStatus} className="px-7 py-3.5 bg-amber-600 hover:bg-amber-700 text-white font-semibold rounded-xl flex items-center gap-2 disabled:opacity-50">
                {savingStatus && <Loader2 size={15} className="animate-spin" />}{savingStatus ? 'Guardando…' : 'Aceptar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Crear usuario */}
      {showCreate && (
        <CreateUserModal
          onClose={() => setShowCreate(false)}
          onCreated={() => {
            setShowCreate(false);
            notify.usuarioCreado();
            loadUsers();
          }}
        />
      )}
    </div>
  );
}

/* ── Sub-componentes ──────────────────────────────────────────────────────── */

function Modal({ title, onClose, children, busy = false }: { title: string; onClose: () => void; children: React.ReactNode; busy?: boolean }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <div role="dialog" aria-modal="true" aria-label={title} aria-busy={busy} className="relative bg-[#1a1a1a] border border-[#2a2a2a] rounded-2xl shadow-2xl w-full max-w-md p-6">
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-white text-lg font-semibold">{title}</h3>
          <button onClick={onClose} disabled={busy} aria-label="Cerrar" className="text-gray-400 hover:text-white transition-colors">
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function Avatar({ nombre, apellido }: { nombre: string; apellido: string }) {
  return (
    <div className="flex flex-col items-center mb-2">
      <div className="w-16 h-16 bg-amber-600 rounded-full flex items-center justify-center">
        <span className="text-white text-xl font-bold">{nombre[0]}{apellido[0]}</span>
      </div>
    </div>
  );
}

function DetalleRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-gray-500 text-xs uppercase tracking-wider mb-0.5">{label}</p>
      <p className="text-white">{value}</p>
    </div>
  );
}
