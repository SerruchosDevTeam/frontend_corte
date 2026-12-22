import { toast } from 'sonner';

// US-R14 — Notificaciones de dominio: único punto para mensajes y estilos.
// Wrapper fino sobre sonner; los toasts se renderizan con <Toaster /> en AppShell.
export const notify = {
  configuracion: (titulo: string, nombre: string) => toast.success(titulo, { description: nombre, duration: 3000 }),

  ingreso: (lote: string) =>
    toast.success('Ingreso registrado', { description: `Lote ${lote} ingresado a la cámara` }),

  usuarioEstado: (nombre: string, activo: boolean) =>
    toast.success(`Usuario ${activo ? 'activado' : 'desactivado'}`, { description: nombre, duration: 3000 }),

  usuarioCreado: () => toast.success('Usuario creado correctamente', { duration: 3000 }),

  despacho: (lote: string, destino?: string) =>
    toast.success('Despacho registrado', {
      description: `Lote ${lote} marcado como En Camión${destino ? ` · Destino: ${destino}` : ''}`,
    }),

  movimiento: (lote: string, destino?: string) =>
    toast.success('Ubicación actualizada', {
      description: `Lote ${lote} movido${destino ? ` a ${destino}` : ''}`,
    }),

  devueltoAPatio: (lote: string) =>
    toast.success('Pallet devuelto a Patio', {
      description: `Lote ${lote} trasladado a Patio conservando sus notas`,
    }),

  reorganizacion: (pallets: number) =>
    toast.success('Movimientos guardados', {
      description: `${pallets} pallet${pallets === 1 ? '' : 's'} cambiado${pallets === 1 ? '' : 's'} de posición`,
    }),

  nota: (lote: string) =>
    toast.success('Nota registrada', { description: `Lote ${lote}` }),

  advertencia: (titulo: string, descripcion?: string) =>
    toast.warning(titulo, { description: descripcion }),

  error: (mensaje: string) => toast.error(mensaje),
};
