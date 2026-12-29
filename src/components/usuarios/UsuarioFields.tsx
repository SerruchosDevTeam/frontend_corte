'use client';

import useSWR from 'swr';
import { usuariosApi } from '@/lib/usuarios-api';

export const TIPOS_USUARIO = ['Jefe de planta', 'Ayudante', 'Encargado de calidad', 'Personal de reparto'];
export const usuarioFieldClass = 'w-full h-[50px] bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl px-4 py-3.5 text-white focus:border-amber-500 focus:outline-none text-sm disabled:opacity-50';
export interface UsuarioForm {
  rut: string; nombre: string; apellido: string; apellido_materno: string;
  correo: string; telefono: string; id_tipo_usuario: string;
}
export const emptyUsuario: UsuarioForm = { rut: '', nombre: '', apellido: '', apellido_materno: '', correo: '', telefono: '', id_tipo_usuario: 'Ayudante' };

export function UsuarioFields({ value, onChange }: { value: UsuarioForm; onChange: (value: UsuarioForm) => void }) {
  const { data: cargosDb } = useSWR('usuarios/cargos', usuariosApi.cargos);
  const opcionesCargo = cargosDb && cargosDb.length > 0
    ? cargosDb.map(c => c.nombreTipo)
    : TIPOS_USUARIO;

  const fields = [
    ['rut', 'RUT', 'text', true, 20], ['nombre', 'Nombre', 'text', true, 100],
    ['apellido', 'Apellido paterno', 'text', true, 100], ['apellido_materno', 'Apellido materno', 'text', false, 100],
    ['correo', 'Correo electrónico', 'email', true, 150], ['telefono', 'Teléfono', 'tel', false, 30],
  ] as const;
  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2"><span className="w-6 h-6 rounded-full bg-amber-600 text-white text-xs flex items-center justify-center font-bold">1</span><h3 className="text-white font-medium text-sm">Datos del usuario</h3></div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {fields.map(([key, label, type, required, maxLength]) => (
          <label key={key} className="block text-gray-400 text-xs">
            <span className="block mb-1.5">{label}{required ? ' *' : ''}</span>
            <input name={key} type={type} required={required} maxLength={maxLength} value={value[key]} onChange={e => onChange({ ...value, [key]: e.target.value })} className={usuarioFieldClass} />
          </label>
        ))}
      </div>
      <div className="flex items-center gap-2"><span className="w-6 h-6 rounded-full bg-amber-600 text-white text-xs flex items-center justify-center font-bold">2</span><h3 className="text-white font-medium text-sm">Cargo y acceso</h3></div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <label className="block text-gray-400 text-xs"><span className="block mb-1.5">Tipo de usuario *</span>
        <select required value={value.id_tipo_usuario} onChange={e => onChange({ ...value, id_tipo_usuario: e.target.value })} className={usuarioFieldClass}>
          {value.id_tipo_usuario && !opcionesCargo.includes(value.id_tipo_usuario) && (
            <option value={value.id_tipo_usuario}>{value.id_tipo_usuario}</option>
          )}
          {opcionesCargo.map(tipo => <option key={tipo} value={tipo}>{tipo}</option>)}
        </select>
      </label>
      </div>
    </div>
  );
}
