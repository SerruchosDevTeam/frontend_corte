'use client';

import { useCallback, useEffect, useState } from 'react';
import useSWR from 'swr';
import { Plus, Search, Users } from 'lucide-react';
import { profileApi } from '@/lib/account-inventory-api';
import { notify } from '@/lib/notifications';
import { usuariosApi, type Usuario as User } from '@/lib/usuarios-api';
import { CreateUserModal } from './CreateUserModal';
import {
  UserStatusConfirmModal,
  UsuariosTable,
  filterUsersList,
} from './UsuariosTableParts';

interface UsuariosHeaderProps {
  search: string;
  estadoFilter: string;
  filteredCount: number;
  onSearchChange: (value: string) => void;
  onEstadoChange: (value: string) => void;
  onOpenCreate: () => void;
}

function UsuariosHeader({
  search,
  estadoFilter,
  filteredCount,
  onSearchChange,
  onEstadoChange,
  onOpenCreate,
}: UsuariosHeaderProps) {
  return (
    <div className="px-4 sm:px-8 pt-5 sm:pt-8 pb-4 border-b border-[#2a2a2a] flex-shrink-0">
      <div className="flex flex-col gap-3 mb-5 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5 mb-1">
            <div className="w-9 h-9 rounded-lg bg-amber-600/20 border border-amber-500/40 flex items-center justify-center flex-shrink-0">
              <Users size={20} className="text-amber-400" aria-hidden="true" />
            </div>
            <h2
              className="text-white text-xl sm:text-2xl font-semibold uppercase tracking-wider"
              style={{ fontFamily: "'Playfair Display', Didot, 'Bodoni MT', Georgia, serif" }}
            >
              Usuarios
            </h2>
          </div>
          <p className="text-gray-400 text-sm">Administración de usuarios del sistema</p>
        </div>
        <button
          onClick={onOpenCreate}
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
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Buscar por nombre, cargo o RUT…"
            className="w-full bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl pl-9 pr-3 py-3 text-white placeholder-gray-500 focus:border-amber-500 focus:outline-none text-sm"
          />
        </div>
        <div className="flex items-center gap-1.5 bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl px-3 py-2.5 w-full sm:w-[160px] min-w-[130px] focus-within:border-amber-500">
          <select
            aria-label="Filtrar por estado"
            value={estadoFilter}
            onChange={e => onEstadoChange(e.target.value)}
            className="bg-transparent text-white text-sm focus:outline-none w-full"
          >
            <option value="cualquiera">Cualquiera</option>
            <option value="activo">Activo</option>
            <option value="inactivo">Inactivo</option>
          </select>
        </div>
        <span className="text-gray-500 text-sm shrink-0 sm:ml-auto">{filteredCount} usuarios</span>
      </div>
    </div>
  );
}

interface UsuariosModalsProps {
  statusUser: User | null;
  savingStatus: boolean;
  statusError: string;
  showCreate: boolean;
  onCloseStatus: () => void;
  onConfirmStatus: () => void;
  onCloseCreate: () => void;
  onCreated: () => void;
}

function UsuariosModals({
  statusUser,
  savingStatus,
  statusError,
  showCreate,
  onCloseStatus,
  onConfirmStatus,
  onCloseCreate,
  onCreated,
}: UsuariosModalsProps) {
  return (
    <>
      {statusUser && (
        <UserStatusConfirmModal
          user={statusUser}
          saving={savingStatus}
          error={statusError}
          onClose={onCloseStatus}
          onConfirm={onConfirmStatus}
        />
      )}
      {showCreate && <CreateUserModal onClose={onCloseCreate} onCreated={onCreated} />}
    </>
  );
}

const formatErrorMessage = (err: unknown, fallback: string): string =>
  (err instanceof Error ? err.message : fallback);

export function UsuariosView() {
  const { data: myProfile } = useSWR('mi-perfil', profileApi.get);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [estadoFilter, setEstadoFilter] = useState('cualquiera');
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
      .catch(err => setError(formatErrorMessage(err, 'No se pudieron cargar los usuarios.')))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const filtered = filterUsersList(users, { search, estadoFilter });

  const confirmStatusChange = async () => {
    if (!statusUser || savingStatus) return;
    setSavingStatus(true);
    setStatusError('');
    try {
      const updated = await usuariosApi.setEstado(statusUser.id, !statusUser.estado);
      setUsers(current => current.map(u => (u.id === updated.id ? updated : u)));
      setError('');
      notify.usuarioEstado(`${updated.nombre} ${updated.apellido}`, updated.estado);
      setStatusUser(null);
    } catch (err) {
      setStatusError(formatErrorMessage(err, 'No se pudo cambiar el estado.'));
    } finally {
      setSavingStatus(false);
    }
  };

  const handleRequestStatusToggle = (user: User) => {
    setStatusError('');
    setStatusUser(user);
  };

  const handleUserCreated = () => {
    setShowCreate(false);
    notify.usuarioCreado();
    loadUsers();
  };

  return (
    <div className="h-full flex flex-col">
      <UsuariosHeader
        search={search}
        estadoFilter={estadoFilter}
        filteredCount={filtered.length}
        onSearchChange={setSearch}
        onEstadoChange={setEstadoFilter}
        onOpenCreate={() => setShowCreate(true)}
      />

      {error && (
        <div className="px-4 sm:px-8 pt-3 flex-shrink-0">
          <p className="text-red-400 text-sm bg-red-500/10 border border-red-500/30 rounded-lg py-2 px-3">
            {error}
          </p>
        </div>
      )}

      <div className="flex-1 overflow-y-auto">
        <UsuariosTable
          users={filtered}
          loading={loading}
          currentUserId={myProfile?.idUsuario}
          savingStatus={savingStatus}
          onRequestStatusToggle={handleRequestStatusToggle}
        />
      </div>

      <UsuariosModals
        statusUser={statusUser}
        savingStatus={savingStatus}
        statusError={statusError}
        showCreate={showCreate}
        onCloseStatus={() => setStatusUser(null)}
        onConfirmStatus={confirmStatusChange}
        onCloseCreate={() => setShowCreate(false)}
        onCreated={handleUserCreated}
      />
    </div>
  );
}
