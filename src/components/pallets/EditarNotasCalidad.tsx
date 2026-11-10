'use client';
import type { EditInput, EditOptions } from '@/lib/pallet-edit-api';

export function EditarNotasCalidad({ options, value, onChange }: {
  options: EditOptions; value: EditInput; onChange: (next: EditInput) => void;
}) {
  const visibles = options.notas.filter(nota => value.alcance === 'lote' || nota.idPallet === options.pallet.id);
  const actualizar = (idNota: number, contenido: string) => {
    const original = options.notas.find(nota => nota.idNota === idNota);
    if (!original) return;
    const cambios = value.notas.filter(nota => nota.idNota !== idNota);
    if (contenido !== original.contenido) cambios.push({
      idNota, idPallet: original.idPallet, contenidoOriginal: original.contenido, contenido,
    });
    onChange({ ...value, notas: cambios });
  };

  return <div className="space-y-3">
    {!visibles.length && <p className="rounded-xl border border-[#363636] bg-[#0f0f0f] p-4 text-sm text-gray-400">
      {value.alcance === 'lote' ? 'Este lote no tiene notas de calidad registradas.' : 'Este pallet no tiene notas de calidad registradas.'}
    </p>}
    {visibles.map(nota => {
      const contenido = value.notas.find(cambio => cambio.idNota === nota.idNota)?.contenido ?? nota.contenido;
      return <label key={nota.idNota} className="block rounded-xl border border-[#363636] bg-[#0f0f0f] p-3 text-sm text-gray-400">
        <span className="mb-2 flex justify-between gap-2">
          <span>Nota #{nota.idNota} · pallet #{nota.idPallet}</span>
          <span>{new Date(nota.fecha).toLocaleDateString('es-CL', { timeZone: 'UTC' })}</span>
        </span>
        <textarea required maxLength={2000} rows={3} value={contenido} onChange={event => actualizar(nota.idNota, event.target.value)}
          className="block w-full rounded-xl border border-[#363636] bg-[#171717] px-4 py-3 text-white focus:border-amber-500 focus:outline-none resize-y" />
      </label>;
    })}
    {!!visibles.length && <p className="text-xs text-gray-500">Solo se guardarán las notas que modifiques. Las notas existentes no se borran.</p>}
  </div>;
}
