'use client';

import { useEffect, useState } from 'react';
import { Loader2, Pencil, Save, User, UserRound } from 'lucide-react';
import { toast } from 'sonner';
import { profileApi, type Profile } from '@/lib/account-inventory-api';

const field = 'w-full h-[50px] bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl px-4 text-white text-sm focus:border-amber-500 focus:outline-none disabled:text-gray-500 disabled:bg-[#242424] disabled:border-[#333333] disabled:cursor-not-allowed';
const telefonoLocal = (value: string | null) => {
  const digits = (value ?? '').replace(/\D/g, '');
  if (digits.startsWith('569')) return digits.slice(3, 11);
  if (digits.length === 9 && digits.startsWith('9')) return digits.slice(1);
  return digits.slice(0, 8);
};

export function MiPerfilView() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [correo, setCorreo] = useState('');
  const [telefono, setTelefono] = useState('');
  const [telefonoTouched, setTelefonoTouched] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  useEffect(() => {
    let active = true;
    profileApi.get().then(data => { if (active) { setProfile(data); setCorreo(data.correo); setTelefono(telefonoLocal(data.telefono)); } })
      .catch(error => { if (active) setError(error instanceof Error ? error.message : 'No se pudo cargar el perfil.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  const cancel = () => {
    setCorreo(profile?.correo ?? ''); setTelefono(telefonoLocal(profile?.telefono ?? null)); setTelefonoTouched(false);
    setPassword(''); setRepeat(''); setCurrentPassword(''); setError(''); setEditing(false);
  };
  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!editing || saving) return;
    if (telefono && telefono.length !== 8) { setError('El teléfono debe tener 8 dígitos después de +569.'); return; }
    if (password !== repeat) { setError('Las contraseñas no coinciden.'); return; }
    setSaving(true); setError('');
    try {
      const updated = await profileApi.update({ correo, telefono: telefonoTouched ? (telefono ? `+569${telefono}` : '') : (profile?.telefono ?? ''), ...(password ? { password, currentPassword } : {}) });
      setProfile(updated); setCorreo(updated.correo); setTelefono(telefonoLocal(updated.telefono)); setTelefonoTouched(false);
      setPassword(''); setRepeat(''); setCurrentPassword(''); setEditing(false);
      toast.success('Perfil actualizado', { duration: 3000 });
    } catch (error) { setError(error instanceof Error ? error.message : 'No se pudo guardar el perfil.'); }
    finally { setSaving(false); }
  };
  return (
    <div className="min-h-full flex flex-col p-4 sm:p-8">
      <div className="flex items-center gap-2.5">
        <div className="w-9 h-9 rounded-lg bg-amber-600/20 border border-amber-500/40 flex items-center justify-center flex-shrink-0">
          <User size={20} className="text-amber-400" aria-hidden="true" />
        </div>
        <h1 className="text-white text-xl sm:text-2xl font-semibold uppercase tracking-wider" style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>Mi perfil</h1>
      </div>
      <p className="text-gray-400 text-sm mt-1 mb-6">Datos de tu cuenta</p>
      {loading ? <p className="text-gray-400 flex gap-2"><Loader2 className="animate-spin" />Cargando perfil…</p> : profile && (
        <form onSubmit={save} aria-busy={saving} className="w-full flex-1 flex flex-col bg-[#1a1a1a] border border-[#2a2a2a] rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#2a2a2a] flex items-center gap-3"><div className="p-3 rounded-xl bg-amber-600/20 text-amber-400"><UserRound size={22} /></div><div><h2 className="text-white font-semibold">{profile.nombre} {profile.apellidoPaterno} {profile.apellidoMaterno}</h2><p className="text-gray-400 text-xs">{profile.tipoUsuario.nombreTipo}</p></div></div>
          <div className="flex-1 p-5 sm:p-8 space-y-8">
            <section aria-labelledby="personal-heading">
              <h3 id="personal-heading" className="text-white text-base font-semibold mb-4">Datos personales</h3>
              <p className="text-gray-500 text-xs mb-4">Solo lectura: estos datos no se pueden modificar desde tu perfil.</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
              {[['RUT', profile.rut], ['Nombre', profile.nombre], ['Apellido paterno', profile.apellidoPaterno], ['Apellido materno', profile.apellidoMaterno], ['Tipo de usuario', profile.tipoUsuario.nombreTipo], ['Estado', profile.estado ? 'Activo' : 'Inactivo']].map(([label, value]) => <div key={label}><p className="text-gray-400 text-xs mb-1.5">{label}</p><div className="w-full min-h-[50px] bg-[#242424] border border-[#333333] rounded-xl px-4 text-gray-500 text-sm flex items-center cursor-not-allowed" title="Dato de solo lectura">{value || '—'}</div></div>)}
            </div>
            </section>
            <section aria-labelledby="contact-heading" className="border-t border-[#2a2a2a] pt-6">
              <h3 id="contact-heading" className="text-white text-base font-semibold">Información de contacto</h3>
              <p className="text-gray-400 text-sm mt-1 mb-4">{editing ? 'Actualiza tu correo y teléfono, y pulsa Guardar cambios.' : 'Pulsa Editar perfil para cambiar tu correo electrónico y teléfono.'}</p>
            <fieldset disabled={!editing || saving} className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <label className="text-gray-400 text-xs">Correo electrónico<input required type="email" autoComplete="email" name="correo" maxLength={150} value={correo} onChange={e => setCorreo(e.target.value)} className={`${field} mt-1.5`} /></label>
              <label className="text-gray-400 text-xs">Teléfono
                <span className="mt-1.5 flex h-[50px] overflow-hidden rounded-xl border border-[#2a2a2a] bg-[#0f0f0f] focus-within:border-amber-500 has-[:disabled]:border-[#333333] has-[:disabled]:bg-[#242424]">
                  <span className="flex items-center pl-4 pr-2 text-white text-sm select-none" aria-hidden="true">+569</span>
                  <input type="tel" inputMode="numeric" autoComplete="tel-national" name="telefono" maxLength={8} pattern="[0-9]{8}" value={telefono}
                    onChange={e => { setTelefono(telefonoLocal(e.target.value)); setTelefonoTouched(true); }}
                    aria-label="Teléfono, 8 dígitos después de +569"
                    className="min-w-0 flex-1 bg-transparent pr-4 text-white text-sm focus:outline-none disabled:text-gray-500 disabled:cursor-not-allowed" />
                </span>
              </label>
            </fieldset>
            </section>
            {editing && <fieldset disabled={saving} className="space-y-4 border-t border-[#2a2a2a] pt-5">
              <h3 className="text-white text-sm font-medium">Cambiar contraseña (opcional)</h3>
              <label className="block text-gray-400 text-xs">Contraseña actual<input type="password" autoComplete="current-password" required={!!password} value={currentPassword} onChange={e => setCurrentPassword(e.target.value)} className={`${field} mt-1.5`} /></label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="text-gray-400 text-xs">Nueva contraseña<input type="password" autoComplete="new-password" minLength={12} maxLength={72} pattern="(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9]).{12,72}" title="Mínimo 12 caracteres, una mayúscula, una minúscula y un número" value={password} onChange={e => setPassword(e.target.value)} className={`${field} mt-1.5`} /></label>
                <label className="text-gray-400 text-xs">Repetir contraseña<input type="password" autoComplete="new-password" required={!!password} value={repeat} onChange={e => setRepeat(e.target.value)} className={`${field} mt-1.5`} /></label>
              </div><p className="text-gray-500 text-xs">Mínimo 12 caracteres, una mayúscula, una minúscula y un número. Deja estos campos vacíos para conservar tu contraseña.</p>
            </fieldset>}
            {error && <p role="alert" className="text-red-400 text-sm">{error}</p>}
          </div>
          <div className="px-5 py-4 border-t border-[#2a2a2a] flex flex-wrap justify-end gap-3">
            {editing ? <><button type="button" disabled={saving} onClick={cancel} className="px-6 py-3 rounded-xl border border-[#2a2a2a] text-gray-300 hover:bg-[#252525] disabled:opacity-40">Cancelar</button><button disabled={saving} className="px-6 py-3 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold flex gap-2 items-center disabled:opacity-40">{saving ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}{saving ? 'Guardando…' : 'Guardar cambios'}</button></> : <button type="button" onClick={() => setEditing(true)} className="px-6 py-3 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold flex gap-2 items-center"><Pencil size={18} />Editar perfil</button>}
          </div>
        </form>
      )}
      {!profile && error && <p role="alert" className="text-red-400 text-sm">{error}</p>}
    </div>
  );
}
