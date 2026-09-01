import { readFileSync, writeFileSync } from 'fs';
import { join } from 'path';

// Ruta al archivo de credenciales (fuera de public para no servirse estáticamente).
export const CREDENTIALS_PATH = join(process.cwd(), 'src', 'data', 'credentials.json');

// Mismo conjunto de roles que AppProvider (duplicado aquí para no depender de un
// componente 'use client' desde rutas de servidor).
export type AppRole = 'JEFE_PLANTA' | 'PERSONAL_REPARTO' | 'OPERARIO' | 'ENCARGADO';

export interface User {
  rut: string;
  password: string;
  correo: string;
  nombre: string;
  apellido: string;
  id_tipo_usuario: string;
  telefono: string;
}

export type UserRole = AppRole;

// Mapeo entre el tipo de usuario del archivo y el rol interno de la app.
const TIPO_A_ROL: Record<string, AppRole> = {
  'Jefe de planta': 'JEFE_PLANTA',
  'Personal de reparto': 'PERSONAL_REPARTO',
  'Operario': 'OPERARIO',
  'Encargado': 'ENCARGADO',
  'Administrador': 'JEFE_PLANTA',
  'Supervisora': 'JEFE_PLANTA',
};

export function rolDeTipoUsuario(tipo: string): AppRole {
  return TIPO_A_ROL[tipo] ?? 'OPERARIO';
}

export function getUsers(): User[] {
  const raw = readFileSync(CREDENTIALS_PATH, 'utf-8');
  return JSON.parse(raw) as User[];
}

export function findUserByRut(rut: string): User | null {
  return getUsers().find((u) => String(u.rut).trim() === String(rut).trim()) ?? null;
}

// Autentica rut/contraseña contra la lista de usuarios.
export function autenticar(rut: string, password: string): User | null {
  const user = findUserByRut(rut);
  if (user && user.password === password) return user;
  return null;
}

// Actualiza los campos permitidos de un usuario por su RUT.
export function updateUser(
  rut: string,
  fields: Partial<Pick<User, 'correo' | 'password' | 'telefono'>>
): User | null {
  const users = getUsers();
  const idx = users.findIndex((u) => String(u.rut).trim() === String(rut).trim());
  if (idx === -1) return null;

  const updated: User = { ...users[idx] };
  if (fields.correo !== undefined) updated.correo = fields.correo;
  if (fields.password !== undefined) updated.password = fields.password;
  if (fields.telefono !== undefined) updated.telefono = fields.telefono;
  users[idx] = updated;

  writeFileSync(CREDENTIALS_PATH, JSON.stringify(users, null, 2), 'utf-8');
  return updated;
}

// Crea un nuevo usuario. El password se deriva de los últimos 5 dígitos del RUT
// (o se usa el proporcionado si existe).
export function createUser(
  data: Omit<User, 'password'> & { password?: string }
): User {
  const users = getUsers();
  const last5 = data.rut.replace(/\D/g, '').slice(-5);
  const user: User = {
    rut: data.rut,
    password: data.password ?? last5,
    correo: data.correo,
    nombre: data.nombre,
    apellido: data.apellido,
    id_tipo_usuario: data.id_tipo_usuario,
    telefono: data.telefono,
  };
  users.push(user);
  writeFileSync(CREDENTIALS_PATH, JSON.stringify(users, null, 2), 'utf-8');
  return user;
}

// Elimina un usuario por su RUT.
export function deleteUser(rut: string): boolean {
  const users = getUsers();
  const next = users.filter((u) => String(u.rut).trim() !== String(rut).trim());
  if (next.length === users.length) return false;
  writeFileSync(CREDENTIALS_PATH, JSON.stringify(next, null, 2), 'utf-8');
  return true;
}

// Reglas de contraseña: mínimo 12, al menos 1 mayúscula, 1 minúscula y 1 número.
export function validarPassword(pw: string) {
  return {
    largo: pw.length >= 12,
    mayuscula: /[A-Z]/.test(pw),
    minuscula: /[a-z]/.test(pw),
    numero: /[0-9]/.test(pw),
  };
}

export function passwordOk(pw: string) {
  const v = validarPassword(pw);
  return v.largo && v.mayuscula && v.minuscula && v.numero;
}
