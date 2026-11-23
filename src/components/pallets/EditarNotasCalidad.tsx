'use client';
import type { EditInput, EditOptions } from '@/lib/pallet-edit-api';

export function EditarNotasCalidad({ options, value, onChange }: {
  options: EditOptions; value: EditInput; onChange: (next: EditInput) => void;
}) {
  const notas = options.notas.filter(nota => value.alcance === 'lote' || nota.idPallet === options.pallet.id);
  const editar = (idNota: number, contenido: string) => {
    const original = options.notas.find(nota => nota.idNota === idNota);
    if (!original) return;
    const cambios = value.notas.filter(nota => nota.idNota !== idNota);
    if (contenido !== original.contenido) cambios.push({
      idNota, idPallet: original.idPallet, contenidoOriginal: original.contenido, contenido,
    });
    onChange({ ...value, notas: cambios });
  };
  return <div className="space-y-3">
    {!notas.length && <p className="rounded-xl bg-[#0f0f0f] p-4 text-sm text-gray-400">No hay notas de calidad registradas.</p>}
    {notas.map(nota => <label key={nota.idNota} className="block rounded-xl border border-[#363636] bg-[#0f0f0f] p-3 text-sm text-gray-400">
      <span className="mb-2 flex justify-between gap-2"><span>Nota #{nota.idNota} · pallet #{nota.idPallet}</span><span>{new Date(nota.fecha).toLocaleDateString('es-CL', { timeZone: 'UTC' })}</span></span>
      <textarea required maxLength={2000} rows={3} value={value.notas.find(cambio => cambio.idNota === nota.idNota)?.contenido ?? nota.contenido}
        onChange={event => editar(nota.idNota, event.target.value)} className="block w-full rounded-xl border border-[#363636] bg-[#171717] px-4 py-3 text-white resize-y" />
    </label>)}
    {!!notas.length && <p className="text-xs text-gray-500">Solo se guardarán las notas que modifiques. Las notas existentes no se borran.</p>}
  </div>;
}
