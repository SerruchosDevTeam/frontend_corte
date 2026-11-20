import { AlertTriangle } from 'lucide-react';

interface ConfirmarDescarteProps {
  totalCambios: number;
  onCancelar: () => void;
  onDescartar: () => void;
}

// Es una ventana aparte de Guardar para que descartar nunca quede a un clic de Aceptar.
export function ConfirmarDescarte({ totalCambios, onCancelar, onDescartar }: ConfirmarDescarteProps) {
  return (
    <div
      className="fixed inset-0 bg-black/75 z-50 flex items-center justify-center p-4"
      onClick={e => e.target === e.currentTarget && onCancelar()}
    >
      <div role="alertdialog" aria-modal="true" aria-labelledby="discard-moves-title" aria-describedby="discard-moves-description" className="bg-[#1a1a1a] border border-red-500/40 rounded-2xl max-w-sm w-full shadow-2xl p-6">
        <div className="flex items-start gap-3 mb-6">
          <div className="w-10 h-10 shrink-0 rounded-xl flex items-center justify-center bg-red-500/15 text-red-400">
            <AlertTriangle size={20} />
          </div>
          <div>
            <h3 id="discard-moves-title" className="text-white font-semibold text-lg mb-1">¿Descartar los cambios?</h3>
            <p id="discard-moves-description" className="text-gray-400 text-sm">
              Se {totalCambios === 1 ? 'perderá 1 cambio' : `perderán ${totalCambios} cambios`} sin guardar y los pallets volverán a su posición original.
            </p>
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <button autoFocus onClick={onCancelar} className="w-full py-3 bg-[#2a2a2a] hover:bg-[#333] text-white rounded-xl font-semibold transition-colors">Seguir reorganizando</button>
          <button type="button" onClick={onDescartar} className="w-full py-2.5 border border-red-500/50 text-red-400 hover:bg-red-500/10 rounded-xl font-medium transition-colors">Sí, descartar cambios</button>
        </div>
      </div>
    </div>
  );
}
