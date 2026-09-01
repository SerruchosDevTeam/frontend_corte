'use client';

import { useCallback, useEffect, useState } from 'react';
import { Search, Plus, Eye, Trash2, X, Loader2, UserRound } from 'lucide-react';

interface User {
  rut: string;
  password: string;
  correo: string;
  nombre: string;
  apellido: string;
  id_tipo_usuario: string;
  telefono: string;
}

const TIPOS_USUARIO = [
  'Jefe de planta',
  'Administrador',
  'Supervisora',
  'Encargado',
  'Operario',
  'Personal de reparto',
];

const TIPO_COLORS: Record<string, string> = {
  'Jefe de planta': 'bg-amber-500/20 text-amber-300 border-amber-500/30',
  'Administrador': 'bg-purple-500/20 text-purple-300 border-purple-500/30',
  'Supervisora': 'bg-blue-500/20 text-blue-300 border-blue-500/30',
  'Encargado': 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
  'Operario': 'bg-green-500/20 text-green-300 border-green-500/30',
  'Personal de reparto': 'bg-violet-500/20 text-violet-300 border-violet-500/30',
};

export function UsuariosView() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const [detailUser, setDetailUser] = useState<User | null>(null);
  const [deleteUser, setDeleteUser] = useState<User | null>(null);
  const [showCreate, setShowCreate] = useState(false);

  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const loadUsers = useCallback(() => {
    setLoading(true);
    fetch('/api/users')
      .then((r) => r.json())
      .then(setUsers)
      .catch(() => setError('No se pudieron cargar los usuarios.'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const filtered = users.filter((u) => {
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

  const confirmDelete = async () => {
    if (!deleteUser) return;
    setError('');
    setMessage('');
    const res = await fetch(`/api/users?rut=${encodeURIComponent(deleteUser.rut)}`, { method: 'DELETE' });
    const data = await res.json();
    if (!res.ok || !data.success) {
      setError(data.error ?? 'No se pudo eliminar el usuario.');
      return;
    }
    setMessage(`Usuario ${deleteUser.nombre} ${deleteUser.apellido} eliminado.`);
    setDeleteUser(null);
    setDetailUser(null);
    loadUsers();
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
          <span className="text-gray-500 text-sm shrink-0 sm:ml-auto">{filtered.length} usuarios</span>
        </div>
      </div>

      {/* Mensajes */}
      {(error || message) && (
        <div className="px-4 sm:px-8 pt-3 flex-shrink-0">
          {error && (
            <p className="text-red-400 text-sm bg-red-500/10 border border-red-500/30 rounded-lg py-2 px-3">
              {error}
            </p>
          )}
          {message && !error && (
            <p className="text-emerald-400 text-sm bg-emerald-500/10 border border-emerald-500/30 rounded-lg py-2 px-3">
              {message}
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
                  {['Nombre', 'Apellido', 'Cargo', 'RUT', ''].map((h) => (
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
                  <tr key={u.rut} className="hover:bg-[#1e1e1e] transition-colors group">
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
                      <span className={`px-2.5 py-1 rounded-lg border text-xs font-medium ${TIPO_COLORS[u.id_tipo_usuario] ?? 'bg-gray-500/20 text-gray-300 border-gray-500/30'}`}>
                        {u.id_tipo_usuario}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-gray-300 text-sm">{u.rut}</td>
                    <td className="px-4 py-3.5 pr-8">
                      <div className="flex items-center gap-2 justify-end">
                        <button
                          onClick={() => setDetailUser(u)}
                          className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-[#2a2a2a] transition-colors"
                          title="Ver detalle"
                        >
                          <Eye size={15} />
                        </button>
                        <button
                          onClick={() => setDeleteUser(u)}
                          className="p-1.5 rounded-lg text-gray-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                          title="Eliminar"
                        >
                          <Trash2 size={15} />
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

      {/* Confirmación eliminar */}
      {deleteUser && (
        <Modal onClose={() => setDeleteUser(null)} title="Confirmar eliminación">
          <p className="text-gray-300 text-sm">
            ¿Está seguro de eliminar el usuario{' '}
            <span className="text-white font-semibold">{deleteUser.nombre} {deleteUser.apellido}</span>{' '}
            ({deleteUser.rut})?
          </p>
          <div className="mt-6 flex gap-3 justify-end">
            <button
              onClick={() => setDeleteUser(null)}
              className="px-4 py-2.5 text-gray-300 border border-[#2a2a2a] rounded-lg hover:bg-[#252525] hover:text-white transition-colors"
            >
              Cancelar
            </button>
            <button
              onClick={confirmDelete}
              className="px-4 py-2.5 bg-red-600 hover:bg-red-500 text-white font-semibold rounded-lg transition-colors flex items-center gap-2"
            >
              <Trash2 size={15} />
              Eliminar
            </button>
          </div>
        </Modal>
      )}

      {/* Crear usuario */}
      {showCreate && (
        <CreateUserModal
          onClose={() => setShowCreate(false)}
          onCreated={() => {
            setShowCreate(false);
            setMessage('Usuario creado correctamente.');
            loadUsers();
          }}
        />
      )}
    </div>
  );
}

/* ── Sub-componentes ──────────────────────────────────────────────────────── */

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <div className="relative bg-[#1a1a1a] border border-[#2a2a2a] rounded-2xl shadow-2xl w-full max-w-md p-6">
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-white text-lg font-semibold">{title}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors">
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

function CreateUserModal({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [form, setForm] = useState({
    rut: '',
    correo: '',
    nombre: '',
    apellido: '',
    id_tipo_usuario: 'Operario',
    telefono: '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const last5 = form.rut.replace(/\D/g, '').slice(-5);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async () => {
    setError('');
    setSaving(true);
    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.error ?? 'No se pudo crear el usuario.');
        return;
      }
      onCreated();
    } catch {
      setError('Error de conexión.');
    } finally {
      setSaving(false);
    }
  };

  const field = 'w-full px-3 py-2 rounded-lg bg-white text-black outline-none';
  return (
    <Modal onClose={onClose} title="Crear usuario">
      <div className="space-y-4">
        <div>
          <label className="text-gray-400 text-sm mb-1.5 block">RUT</label>
          <input type="text" value={form.rut} onChange={set('rut')} placeholder="123456789" className={field} />
          <p className="text-gray-500 text-xs mt-1">
            Contraseña inicial: {last5 ? `últimos 5 dígitos del RUT → ${last5}` : '(se asigna automáticamente)'}
          </p>
        </div>
        <div>
          <label className="text-gray-400 text-sm mb-1.5 block">Correo</label>
          <input type="email" value={form.correo} onChange={set('correo')} placeholder="usuario@cuellonegro.cl" className={field} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-gray-400 text-sm mb-1.5 block">Nombre</label>
            <input type="text" value={form.nombre} onChange={set('nombre')} className={field} />
          </div>
          <div>
            <label className="text-gray-400 text-sm mb-1.5 block">Apellido</label>
            <input type="text" value={form.apellido} onChange={set('apellido')} className={field} />
          </div>
        </div>
        <div>
          <label className="text-gray-400 text-sm mb-1.5 block">Cargo</label>
          <select value={form.id_tipo_usuario} onChange={set('id_tipo_usuario')} className={field}>
            {TIPOS_USUARIO.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-gray-400 text-sm mb-1.5 block">Teléfono</label>
          <input type="tel" value={form.telefono} onChange={set('telefono')} className={field} />
        </div>

        {error && (
          <p className="text-red-400 text-sm text-center bg-red-500/10 border border-red-500/30 rounded-lg py-2">{error}</p>
        )}
      </div>

      <div className="mt-6 flex gap-3 justify-end">
        <button
          onClick={onClose}
          className="px-4 py-2.5 text-gray-300 border border-[#2a2a2a] rounded-lg hover:bg-[#252525] hover:text-white transition-colors"
        >
          Cancelar
        </button>
        <button
          onClick={submit}
          disabled={saving}
          className="px-4 py-2.5 bg-amber-600 hover:bg-amber-500 text-white font-semibold rounded-lg transition-colors flex items-center gap-2 disabled:opacity-60"
        >
          {saving && <Loader2 size={15} className="animate-spin" />}
          <UserRound size={15} />
          Crear
        </button>
      </div>
    </Modal>
  );
}
