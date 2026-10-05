import { toast } from 'sonner';

// US-R14 — Notificaciones de dominio: único punto para mensajes y estilos.
// Wrapper fino sobre sonner; los toasts se renderizan con <Toaster /> en AppShell.
export const notify = {
  configuracion: (titulo: string, nombre: string) => toast.success(titulo, { description: nombre, duration: 3000 }),

  ingreso: (lote: string, enPatio = false) =>
    toast.success('Ingreso registrado', { description: enPatio ? `Lote ${lote} en el patio, pendiente de ubicar` : `Lote ${lote} ingresado a la cámara` }),

  ubicacion: (lote: string, posicion: string, excedioFueraDeFrio: boolean) => excedioFueraDeFrio
    ? toast.warning('Pallet ubicado fuera de plazo', { description: `Lote ${lote} en ${posicion}. Superó su plazo fuera de frío y quedó registrado.` })
    : toast.success('Pallet ubicado', { description: `Lote ${lote} en ${posicion}` }),

  usuarioEstado: (nombre: string, activo: boolean) =>
    toast.success(`Usuario ${activo ? 'activado' : 'desactivado'}`, { description: nombre, duration: 3000 }),

  usuarioCreado: () => toast.success('Usuario creado correctamente', { duration: 3000 }),

  despacho: (lote: string, destino?: string) =>
    toast.success('Despacho registrado', {
      description: `Lote ${lote} marcado como En Camión${destino ? ` · Destino: ${destino}` : ''}`,
    }),

  despachoVarios: (cantidad: number, destino: string) =>
    toast.success(`${cantidad} pallets despachados`, { description: destino, duration: 3000 }),

  movimiento: (lote: string, destino?: string) =>
    toast.success('Ubicación actualizada', {
      description: `Lote ${lote} movido${destino ? ` a ${destino}` : ''}`,
    }),

  nota: (lote: string) =>
    toast.success('Nota registrada', { description: `Lote ${lote}` }),

  advertencia: (titulo: string, descripcion?: string) =>
    toast.warning(titulo, { description: descripcion }),

  error: (mensaje: string) => toast.error(mensaje),
};
