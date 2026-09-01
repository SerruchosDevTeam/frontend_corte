'use client';

import { useEffect, useState } from 'react';
import { Check, X, Pencil, Save, Loader2 } from 'lucide-react';
import { useApp } from '@/components/layout/AppProvider';

const TITLE_FONT = "'Playfair Display', Didot, 'Bodoni MT', Georgia, serif";

interface Profile {
  rut: string;
  password: string;
  correo: string;
  nombre: string;
  apellido: string;
  id_tipo_usuario: string;
  telefono: string;
}

interface PassValidation {
  largo: boolean;
  mayuscula: boolean;
  minuscula: boolean;
  numero: boolean;
}

const VALIDATION_LABELS: { key: keyof PassValidation; label: string }[] = [
  { key: 'largo', label: 'Mínimo 12 caracteres' },
  { key: 'mayuscula', label: 'Al menos 1 mayúscula' },
  { key: 'minuscula', label: 'Al menos 1 minúscula' },
  { key: 'numero', label: 'Al menos 1 número' },
];

function validatePassword(pw: string): PassValidation {
  return {
    largo: pw.length >= 12,
    mayuscula: /[A-Z]/.test(pw),
    minuscula: /[a-z]/.test(pw),
    numero: /[0-9]/.test(pw),
  };
}

export default function MiPerfilPage() {
  const { currentRut } = useApp();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  const [editCorreo, setEditCorreo] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [repeatPassword, setRepeatPassword] = useState('');
  const [editTelefono, setEditTelefono] = useState('');

  const [passValid, setPassValid] = useState<PassValidation>({
    largo: false,
    mayuscula: false,
    minuscula: false,
    numero: false,
  });

  useEffect(() => {
    if (!currentRut) {
      setLoading(false);
      return;
    }
    fetch(`/api/profile?rut=${encodeURIComponent(currentRut)}`)
      .then((r) => r.json())
      .then((data) => {
        setProfile(data);
        setEditCorreo(data.correo ?? '');
        setEditTelefono(data.telefono ?? '');
      })
      .catch(() => setError('No se pudo cargar el perfil.'))
      .finally(() => setLoading(false));
  }, [currentRut]);

  const passwordsCoinciden = newPassword === repeatPassword;
  const allPassRulesOk = Object.values(passValid).every(Boolean);

  const startEdit = () => setEditing(true);

  const cancelEdit = () => {
    setEditing(false);
    setNewPassword('');
    setRepeatPassword('');
    setPassValid({ largo: false, mayuscula: false, minuscula: false, numero: false });
    setError('');
  };

  const save = async () => {
    setError('');
    if (!currentRut) return;

    const body: { correo?: string; password?: string; telefono?: string } = {
      correo: editCorreo,
      telefono: editTelefono,
    };
    if (newPassword) {
      if (!passwordsCoinciden) {
        setError('Las contraseñas no coinciden.');
        return;
      }
      if (!allPassRulesOk) {
        setError('La contraseña no cumple los requisitos.');
        return;
      }
      body.password = newPassword;
    }

    setSaving(true);
    try {
      const res = await fetch(`/api/profile?rut=${encodeURIComponent(currentRut)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.error ?? 'No se pudieron guardar los cambios.');
        return;
      }
      setProfile(data.profile);
      setEditing(false);
      setNewPassword('');
      setRepeatPassword('');
      setPassValid({ largo: false, mayuscula: false, minuscula: false, numero: false });
    } catch {
      setError('Error de conexión.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-4 sm:p-8">
      {/* Encabezado — mismo estilo que "PANEL PRINCIPAL" */}
      <div className="mb-6 sm:mb-7">
        <h2
          className="text-white text-xl sm:text-2xl font-semibold mb-1 uppercase tracking-wider"
          style={{ fontFamily: TITLE_FONT }}
        >
          Mi perfil
        </h2>
        <p className="text-gray-400 text-sm">Datos de tu cuenta</p>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16 text-gray-400">
          <Loader2 size={20} className="animate-spin mr-2" /> Cargando perfil…
        </div>
      ) : profile ? (
        <div className="max-w-2xl">
          <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-2xl p-6 sm:p-8 space-y-5">
            {/* Datos de solo lectura */}
            <Field label="RUT" value={profile.rut} />
            <Field label="Nombre" value={profile.nombre ? `${profile.nombre} ${profile.apellido ?? ''}` : ''} />
            <Field label="Tipo de usuario" value={profile.id_tipo_usuario} />

            {/* Campo editable: Correo */}
            <div>
              <Label>Correo</Label>
              <input
                type="email"
                disabled={!editing}
                value={editCorreo}
                onChange={(e) => setEditCorreo(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-white text-black outline-none disabled:opacity-60"
              />
            </div>

            {/* Campo editable: Teléfono */}
            <div>
              <Label>Teléfono</Label>
              <input
                type="tel"
                disabled={!editing}
                value={editTelefono}
                onChange={(e) => setEditTelefono(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-white text-black outline-none disabled:opacity-60"
              />
            </div>

            {/* Contraseña: inicio solo muestra la actual; al editar se ven
                actual / nueva / repetir. */}
            <div>
              <Label>Contraseña actual</Label>
              <div className="w-full px-3 py-2 rounded-lg bg-white/10 text-gray-200">
                {profile.password}
              </div>

              {editing && (
                <>
                  <Label>Nueva contraseña</Label>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => {
                      setNewPassword(e.target.value);
                      setPassValid(validatePassword(e.target.value));
                    }}
                    placeholder="Nueva contraseña"
                    className="w-full px-3 py-2 rounded-lg bg-white text-black outline-none"
                  />
                  <Label>Repetir contraseña</Label>
                  <input
                    type="password"
                    value={repeatPassword}
                    onChange={(e) => setRepeatPassword(e.target.value)}
                    placeholder="Repite la contraseña"
                    className="w-full px-3 py-2 rounded-lg bg-white text-black outline-none"
                  />

                  <div className="mt-3 space-y-1">
                    {VALIDATION_LABELS.map(({ key, label }) => (
                      <div key={key} className="flex items-center gap-2 text-sm">
                        {passValid[key] ? (
                          <Check size={16} className="text-emerald-400 flex-shrink-0" />
                        ) : (
                          <X size={16} className="text-red-400 flex-shrink-0" />
                        )}
                        <span className={passValid[key] ? 'text-emerald-300' : 'text-gray-300'}>
                          {label}
                        </span>
                      </div>
                    ))}
                    <div className="flex items-center gap-2 text-sm">
                      {newPassword && passwordsCoinciden ? (
                        <Check size={16} className="text-emerald-400 flex-shrink-0" />
                      ) : (
                        <X size={16} className="text-red-400 flex-shrink-0" />
                      )}
                      <span className={passwordsCoinciden ? 'text-emerald-300' : 'text-gray-300'}>
                        Las contraseñas coinciden
                      </span>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>

          {error && (
            <p className="mt-4 text-red-400 text-sm text-center bg-red-500/10 border border-red-500/30 rounded-lg py-2">
              {error}
            </p>
          )}

          {/* Botón rojo debajo de todo */}
          <div className="mt-6">
            {editing ? (
              <div className="flex gap-3">
                <button
                  onClick={save}
                  disabled={saving}
                  className="flex-1 flex items-center justify-center gap-2 bg-red-600 hover:bg-red-500 text-white font-semibold py-2.5 px-4 rounded-lg transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {saving && <Loader2 size={18} className="animate-spin" />}
                  <Save size={18} />
                  Guardar
                </button>
                <button
                  onClick={cancelEdit}
                  className="px-4 py-2.5 text-gray-300 border border-[#2a2a2a] rounded-lg hover:bg-[#252525] hover:text-white transition-colors"
                >
                  Cancelar
                </button>
              </div>
            ) : (
              <button
                onClick={startEdit}
                className="w-full flex items-center justify-center gap-2 bg-red-600 hover:bg-red-500 text-white font-semibold py-2.5 px-4 rounded-lg transition-colors"
              >
                <Pencil size={18} />
                Editar
              </button>
            )}
          </div>
        </div>
      ) : (
        <p className="text-gray-400">No hay una sesión activa para mostrar el perfil.</p>
      )}
    </div>
  );
}

function Label({ children }: { children: React.ReactNode }) {
  return <p className="text-gray-400 text-sm mt-4 mb-1.5">{children}</p>;
}

function Field({ label, value }: { label: string; value?: string }) {
  return (
    <div>
      <p className="text-gray-400 text-sm mb-1.5">{label}</p>
      <div className="w-full px-3 py-2 rounded-lg bg-white/10 text-gray-200">{value || '—'}</div>
    </div>
  );
}
