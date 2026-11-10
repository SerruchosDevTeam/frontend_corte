'use client';
import { useEffect, useRef } from 'react';
import { PackageX } from 'lucide-react';

export function ConfirmarRechazoEdicion({ onKeep, onDiscard }: {
  onKeep: () => void; onDiscard: () => void;
}) {
  const dialog = useRef<HTMLDivElement>(null);
  useEffect(() => { dialog.current?.focus(); }, []);

  return <div className="fixed inset-0 z-[90] bg-black/75 flex items-center justify-center p-3">
    <div ref={dialog} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="rechazar-edicion-title"
      onKeyDown={event => {
        if (event.key === 'Escape') { event.stopPropagation(); onKeep(); }
        if (event.key === 'Tab') {
          const buttons = Array.from(dialog.current?.querySelectorAll<HTMLButtonElement>('button') ?? []);
          if (event.shiftKey && (document.activeElement === buttons[0] || document.activeElement === dialog.current)) {
            event.preventDefault(); buttons.at(-1)?.focus();
          } else if (!event.shiftKey && document.activeElement === buttons.at(-1)) {
            event.preventDefault(); buttons[0]?.focus();
          }
        }
      }} className="bg-[#1a1a1a] border border-[#363636] rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden">
      <div className="p-6 text-center">
        <div className="w-16 h-16 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center mx-auto mb-5">
          <PackageX size={34} />
        </div>
        <h2 id="rechazar-edicion-title" className="text-2xl font-bold text-white">¿Seguro que quieres rechazar los cambios?</h2>
        <p className="text-gray-400 mt-4">Los cambios que hiciste en este formulario no se guardarán.</p>
      </div>
      <div className="border-t border-[#303030] p-5 flex justify-center gap-3">
        <button type="button" onClick={onKeep} className="px-5 py-3 border border-[#363636] rounded-xl text-gray-300 transition-colors hover:bg-[#292929] hover:text-white">Seguir editando</button>
        <button type="button" onClick={onDiscard} className="px-5 py-3 bg-[#e87500] rounded-xl text-white font-semibold transition-colors hover:bg-amber-600">Rechazar cambios</button>
      </div>
    </div>
  </div>;
}
