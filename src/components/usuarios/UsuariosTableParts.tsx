'use client';

import Link from 'next/link';
import { Loader2, Pencil, Search, UserCheck, UserX } from 'lucide-react';
import type { Usuario as User } from '@/lib/usuarios-api';

const TIPO_COLORS: Record<string, string> = {
  'jefe de planta': 'bg-amber-500/20 text-amber-300 border-amber-500/30',
  'administrador': 'bg-purple-500/20 text-purple-300 border-purple-500/30',
  'supervisora': 'bg-blue-500/20 text-blue-300 border-blue-500/30',
  'encargado': 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
  'ayudante': 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30',
  'encargado de calidad': 'bg-rose-500/20 text-rose-300 border-rose-500/30',
  'calidad': 'bg-rose-500/20 text-rose-300 border-rose-500/30',
  'jefe de plata': 'bg-amber-500/20 text-amber-300 border-amber-500/30',
  'operario': 'bg-green-500/20 text-green-300 border-green-500/30',
  'personal de reparto': 'bg-violet-500/20 text-violet-300 border-violet-500/30',
};

const DEFAULT_TIPO_COLOR = 'bg-gray-500/20 text-gray-300 border-gray-500/30';
const TABLE_HEADERS = ['Nombre', 'Apellido', 'Cargo', 'RUT', 'Correo', 'Teléfono', 'Editar', 'Estado'];

export interface UserFilterCriteria {
  search: string;
  estadoFilter: string;
}

const matchesUserSearch = (user: User, query: string): boolean => {
  if (!query) return true;
  const haystacks = [user.nombre, user.apellido, user.id_tipo_usuario, user.correo];
  if (user.rut.includes(query)) return true;
  return haystacks.some(field => field.toLowerCase().includes(query));
};

export const filterUsersList = (users: User[], criteria: UserFilterCriteria): User[] => {
  const query = criteria.search.toLowerCase();
  return users.filter(user => {
    if (criteria.estadoFilter !== 'cualquiera' && user.estado !== (criteria.estadoFilter === 'activo')) {
      return false;
    }
    return matchesUserSearch(user, query);
  });
};

const getTipoColorClass = (user: User): string =>
  TIPO_COLORS[user.id_tipo_usuario.trim().toLowerCase()] ?? DEFAULT_TIPO_COLOR;

interface UserRowProps {
  user: User;
  canToggleStatus: boolean;
  savingStatus: boolean;
  onRequestStatusToggle: (user: User) => void;
}

function UserRow({ user, canToggleStatus, savingStatus, onRequestStatusToggle }: UserRowProps) {
  const fullName = `${user.nombre} ${user.apellido}`;
  return (
    <tr className="hover:bg-[#1e1e1e] transition-colors group">
      <td className="px-4 py-3.5 pl-8">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-amber-600 rounded-full flex items-center justify-center flex-shrink-0">
            <span className="text-white text-xs font-bold">
              {user.nombre[0]}{user.apellido[0]}
            </span>
          </div>
          <span className="text-white font-semibold text-sm">{user.nombre}</span>
        </div>
      </td>
      <td className="px-4 py-3.5 text-gray-300 text-sm">{user.apellido}</td>
      <td className="px-4 py-3.5">
        <span className={`px-2.5 py-1 rounded-lg border text-xs font-medium ${getTipoColorClass(user)}`}>
          {user.id_tipo_usuario}
        </span>
      </td>
      <td className="px-4 py-3.5 text-gray-300 text-sm">{user.rut}</td>
      <td className="px-4 py-3.5 text-gray-300 text-sm">{user.correo || '—'}</td>
      <td className="px-4 py-3.5 text-gray-300 text-sm whitespace-nowrap">{user.telefono || '—'}</td>
      <td className="px-4 py-3.5">
        <Link
          href={`/usuarios/${user.id}/editar`}
          aria-label={`Editar usuario ${fullName}`}
          title="Editar usuario"
          className="inline-flex p-2 rounded-lg text-amber-400 hover:text-amber-300 hover:bg-amber-500/10 transition-colors"
        >
          <Pencil size={18} />
        </Link>
      </td>
      <td className="px-4 py-3.5 text-sm">
        <div className="flex items-center gap-2">
          {canToggleStatus && (
            <button
              type="button"
              role="switch"
              aria-checked={user.estado}
              aria-label={`Estado de ${fullName}`}
              disabled={savingStatus}
              onClick={() => onRequestStatusToggle(user)}
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 disabled:opacity-50 ${user.estado ? 'bg-amber-600' : 'bg-gray-600'}`}
            >
              <span className={`inline-block h-4 w-4 rounded-full bg-white transition-transform ${user.estado ? 'translate-x-6' : 'translate-x-1'}`} />
            </button>
          )}
          <span className={user.estado ? 'text-emerald-400' : 'text-gray-400'}>
            {user.estado ? 'Activo' : 'Inactivo'}
          </span>
        </div>
      </td>
    </tr>
  );
}

export interface UsuariosTableProps {
  users: User[];
  loading: boolean;
  currentUserId?: number;
  savingStatus: boolean;
  onRequestStatusToggle: (user: User) => void;
}

export function UsuariosTable({
  users,
  loading,
  currentUserId,
  savingStatus,
  onRequestStatusToggle,
}: UsuariosTableProps) {
  if (loading) {
    return (
      <div className="flex items-center justify-center py-16 text-gray-400">
        <Loader2 size={20} className="animate-spin mr-2" /> Cargando…
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead className="sticky top-0 bg-[#141414] border-b border-[#2a2a2a] z-10">
          <tr>
            {TABLE_HEADERS.map(header => (
              <th
                key={header}
                className="px-4 py-3 text-left text-xs text-gray-500 font-medium uppercase tracking-wider first:pl-8 last:pr-8"
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#1e1e1e]">
          {users.map(user => (
            <UserRow
              key={user.id}
              user={user}
              canToggleStatus={currentUserId !== undefined && currentUserId !== user.id}
              savingStatus={savingStatus}
              onRequestStatusToggle={onRequestStatusToggle}
            />
          ))}
        </tbody>
      </table>
      {users.length === 0 && (
        <div className="text-center py-16 text-gray-500">
          <Search size={40} className="mx-auto mb-3 text-gray-600" />
          <p>Sin resultados</p>
        </div>
      )}
    </div>
  );
}

export interface UserStatusModalProps {
  user: User;
  saving: boolean;
  error: string;
  onClose: () => void;
  onConfirm: () => void;
}

export function UserStatusConfirmModal({ user, saving, error, onClose, onConfirm }: UserStatusModalProps) {
  const iconTone = user.estado ? 'bg-amber-600/20 text-amber-400' : 'bg-emerald-600/20 text-emerald-400';
  const verb = user.estado ? 'desactivar' : 'activar';
  const description = user.estado
    ? 'Al desactivar esta cuenta, el usuario no podrá iniciar sesión. Sus datos y registros se conservarán y podrás volver a activarlo cuando lo necesites.'
    : 'Al activar esta cuenta, el usuario podrá volver a iniciar sesión con sus credenciales y acceder a las funciones de su cargo.';

  return (
    <div className="fixed inset-0 bg-black/75 z-50 flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="status-question"
        aria-describedby="status-description"
        aria-busy={saving}
        className="w-full max-w-lg bg-[#1a1a1a] border border-[#2a2a2a] rounded-2xl shadow-2xl overflow-hidden"
      >
        <div className="px-6 pt-8 pb-6 text-center">
          <div className={`w-20 h-20 mx-auto mb-6 rounded-2xl flex items-center justify-center ${iconTone}`}>
            {user.estado ? <UserX size={40} /> : <UserCheck size={40} />}
          </div>
          <h2 id="status-question" className="text-white text-2xl sm:text-3xl font-semibold leading-snug">
            ¿Seguro de {verb} el usuario {user.nombre} {user.apellido}?
          </h2>
          <p id="status-description" className="mt-4 text-gray-400 text-sm leading-relaxed">
            {description}
          </p>
          {error && <p role="alert" className="mt-4 text-red-400 text-sm">{error}</p>}
        </div>
        <div className="px-6 py-5 border-t border-[#2a2a2a] flex gap-3 justify-center">
          <button
            autoFocus
            onClick={onClose}
            disabled={saving}
            className="px-7 py-3.5 text-gray-300 border border-[#2a2a2a] rounded-xl hover:bg-[#252525] hover:text-white disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            onClick={onConfirm}
            disabled={saving}
            className="px-7 py-3.5 bg-amber-600 hover:bg-amber-700 text-white font-semibold rounded-xl flex items-center gap-2 disabled:opacity-50"
          >
            {saving && <Loader2 size={15} className="animate-spin" />}
            {saving ? 'Guardando…' : 'Aceptar'}
          </button>
        </div>
      </div>
    </div>
  );
}
