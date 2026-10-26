import { ArrowRight, Move } from 'lucide-react';

interface ConfirmarReorganizacionProps {
  movementSummary: { id: string; lote: string; origen: string; destino: string }[];
  saveError: string;
  saving: boolean;
  onCancelar: () => void;
  onDescartar: () => void;
  onAceptar: () => void;
}

export function ConfirmarReorganizacion({
  movementSummary, saveError, saving, onCancelar, onDescartar, onAceptar,
}: ConfirmarReorganizacionProps) {
  return (
    <div
      className="fixed inset-0 bg-black/75 z-50 flex items-center justify-center p-4"
      onClick={e => e.target === e.currentTarget && onCancelar()}
    >
      <div role="dialog" aria-modal="true" aria-labelledby="save-moves-title" className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-2xl max-w-lg w-full shadow-2xl p-6 max-h-[85vh] overflow-y-auto">
        <div className="w-14 h-14 mx-auto mb-4 rounded-2xl flex items-center justify-center bg-amber-500/15 text-amber-400">
          <Move size={28} />
        </div>
        <h3 id="save-moves-title" className="text-white font-semibold text-lg text-center mb-5">¿Seguro que quieres guardar estos cambios?</h3>
        <ul className="space-y-2 mb-5 max-h-64 overflow-y-auto" aria-label="Movimientos realizados">
          {movementSummary.map((movement, index) => (
            <li key={`${movement.id}-${index}`} className="flex items-center gap-2 rounded-xl border border-[#2a2a2a] bg-[#141414] px-3 py-3 text-sm">
              <span className="min-w-0 flex-1">
                <span className="block text-white font-medium">{movement.lote}</span>
                <span className="text-gray-400">{movement.origen}</span>
              </span>
              <ArrowRight size={16} className="shrink-0 text-amber-400" />
              <span className="min-w-0 flex-1 text-right text-amber-300">{movement.destino}</span>
            </li>
          ))}
        </ul>
        {saveError && <p role="alert" className="text-red-400 text-sm mb-4">{saveError}</p>}
        <div className="flex flex-col sm:flex-row gap-3">
          <button disabled={saving} onClick={onCancelar} className="flex-1 py-3 border border-[#2a2a2a] text-gray-400 rounded-xl hover:bg-[#252525] hover:text-white transition-colors font-medium">Cancelar</button>
          <button type="button" disabled={saving} onClick={onDescartar} className="flex-1 py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl font-semibold transition-colors disabled:opacity-50">Descartar cambios</button>
          <button disabled={saving} onClick={onAceptar} className="flex-[2] py-3 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-semibold transition-colors">{saving ? 'Guardando…' : 'Aceptar'}</button>
        </div>
      </div>
    </div>
  );
}
