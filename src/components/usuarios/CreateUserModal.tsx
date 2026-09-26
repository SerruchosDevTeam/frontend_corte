'use client';

import { useState } from 'react';
import { Loader2, UserPlus, X } from 'lucide-react';
import { usuariosApi } from '@/lib/usuarios-api';
import { emptyUsuario, UsuarioFields } from './UsuarioFields';

export function CreateUserModal({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [form, setForm] = useState(emptyUsuario);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (saving) return;
    setError(''); setSaving(true);
    try { await usuariosApi.create(form); onCreated(); }
    catch (error) { setError(error instanceof Error ? error.message : 'No se pudo crear el usuario.'); }
    finally { setSaving(false); }
  };
  return (
    <div className="fixed inset-0 bg-black/75 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <form onSubmit={submit} role="dialog" aria-modal="true" aria-labelledby="crear-usuario-title" aria-busy={saving} className="bg-[#1a1a1a] border border-[#2a2a2a] w-full sm:max-w-[640px] shadow-2xl flex flex-col max-h-[92vh] rounded-t-2xl sm:rounded-2xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#2a2a2a]">
          <div className="flex items-center gap-3"><div className="w-9 h-9 bg-amber-600/20 rounded-xl flex items-center justify-center"><UserPlus className="text-amber-400" size={18} /></div><div><h2 id="crear-usuario-title" className="text-white font-semibold">Crear usuario</h2><p className="text-gray-400 text-xs">Registrar una nueva cuenta en el sistema</p></div></div>
          <button type="button" onClick={onClose} disabled={saving} aria-label="Cerrar" className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 hover:text-white hover:bg-[#2a2a2a] disabled:opacity-40"><X size={18} /></button>
        </div>
        <div className="overflow-y-auto flex-1 px-5 py-5 space-y-5">
          <fieldset disabled={saving}><UsuarioFields value={form} onChange={setForm} /></fieldset>
          <p className="text-gray-400 text-xs bg-amber-600/10 border border-amber-600/20 rounded-xl p-3">La contraseña inicial corresponde a los últimos 5 dígitos numéricos del RUT.</p>
          {error && <p role="alert" className="text-red-400 text-sm">{error}</p>}
        </div>
        <div className="px-5 py-4 border-t border-[#2a2a2a] flex gap-3">
          <button type="button" onClick={onClose} disabled={saving} className="flex-1 py-3.5 border border-[#2a2a2a] text-gray-400 rounded-xl hover:bg-[#252525] hover:text-white disabled:opacity-40">Cancelar</button>
          <button disabled={saving} className="flex-[2] py-3.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-semibold disabled:opacity-40 flex items-center justify-center gap-2">{saving && <Loader2 size={18} className="animate-spin" />}{saving ? 'Guardando…' : 'Crear usuario'}</button>
        </div>
      </form>
    </div>
  );
}
