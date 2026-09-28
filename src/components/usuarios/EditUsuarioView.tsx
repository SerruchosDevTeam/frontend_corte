'use client';

import { useEffect, useState } from 'react';
import useSWR from 'swr';
import { profileApi } from '@/lib/account-inventory-api';
import { useRouter } from 'next/navigation';
import { Loader2, Pencil } from 'lucide-react';
import { usuariosApi, type Usuario } from '@/lib/usuarios-api';
import { emptyUsuario, UsuarioFields, usuarioFieldClass } from './UsuarioFields';

export function EditUsuarioView({ id }: { id: number }) {
  const router = useRouter();
  const { data: myProfile } = useSWR('mi-perfil', profileApi.get);
  const [user, setUser] = useState<Usuario | null>(null);
  const [form, setForm] = useState(emptyUsuario);
  const [estado, setEstado] = useState(true);
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    setLoading(true); setError('');
    usuariosApi.get(id).then(user => {
      if (!active) return;
      setUser(user); setEstado(user.estado);
      setForm({ rut: user.rut, nombre: user.nombre, apellido: user.apellido_paterno,
        apellido_materno: user.apellido_materno, correo: user.correo, telefono: user.telefono,
        id_tipo_usuario: user.id_tipo_usuario.toLowerCase() === 'jefe de planta' ? 'Jefe de plata' : user.id_tipo_usuario });
    }).catch(error => { if (active) setError(error instanceof Error ? error.message : 'No se pudo cargar el usuario.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id]);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (saving || !user) return;
    setSaving(true); setError('');
    try {
      await usuariosApi.update(id, { ...form, estado, ...(password ? { password } : {}) });
      router.push('/usuarios');
    } catch (error) {
      setError(error instanceof Error ? error.message : 'No se pudo guardar el usuario.');
      setSaving(false);
    }
  };
  return (
    <div className="h-full overflow-y-auto px-4 py-6 sm:px-8 sm:py-8">
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center gap-3 mb-6"><div className="p-3 bg-amber-600/20 rounded-xl"><Pencil size={24} className="text-amber-400" /></div><div><h1 className="text-white text-2xl font-semibold">Editar usuario{user ? ` ${user.nombre} ${user.apellido}` : ''}</h1><p className="text-gray-400 text-sm mt-1">Actualiza los datos y el acceso de la cuenta</p></div></div>
        {loading ? <p className="text-gray-400 flex gap-2"><Loader2 className="animate-spin" />Cargando usuario…</p> : (
          <form onSubmit={submit} className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-2xl shadow-xl overflow-hidden">
            {user && <fieldset disabled={saving} className="p-5 sm:p-6 space-y-5">
              <UsuarioFields value={form} onChange={setForm} />
              {myProfile && myProfile.idUsuario !== id && <div role="group" aria-label="Estado del usuario">
                <p className="text-gray-400 text-xs mb-1.5">Estado</p>
                <div className="grid grid-cols-2 gap-3 sm:max-w-sm">
                  {[{ value: true, label: 'Activo' }, { value: false, label: 'Inactivo' }].map(option => (
                    <button key={option.label} type="button" aria-pressed={estado === option.value} onClick={() => setEstado(option.value)}
                      className={`h-[50px] rounded-xl border text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-500 disabled:opacity-50 ${estado === option.value ? 'bg-amber-600/20 border-amber-500 text-amber-300' : 'bg-[#0f0f0f] border-[#2a2a2a] text-gray-400 hover:border-gray-500 hover:text-white'}`}>
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>}
              <label className="block text-gray-400 text-xs"><span className="block mb-1.5">Nueva contraseña (opcional)</span><input type="password" autoComplete="new-password" minLength={8} maxLength={72} value={password} onChange={event => setPassword(event.target.value)} className={usuarioFieldClass} /><span className="block mt-2">Déjala vacía para conservar la contraseña actual.</span></label>
            </fieldset>}
            {error && <p role="alert" className="px-6 py-4 text-red-400 text-sm">{error}</p>}
            <div className="border-t border-[#2a2a2a] px-5 py-4 flex justify-center gap-3">
              <button type="button" disabled={saving} onClick={() => router.push('/usuarios')} className="px-8 py-3.5 rounded-xl border border-[#2a2a2a] text-gray-300 hover:bg-[#252525] disabled:opacity-40">Cancelar</button>
              {user && <button disabled={saving} className="px-8 py-3.5 bg-amber-600 hover:bg-amber-700 rounded-xl text-white font-semibold flex items-center gap-2 disabled:opacity-40">{saving && <Loader2 size={18} className="animate-spin" />}{saving ? 'Guardando…' : 'Aceptar'}</button>}
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
