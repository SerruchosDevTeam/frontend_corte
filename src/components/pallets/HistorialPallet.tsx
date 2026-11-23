'use client';
import { History, Boxes } from 'lucide-react';
import { useTrazabilidadPallet } from '@/hooks/useTrazabilidadPallet';
import { usePalletPermissions } from '@/hooks/usePalletPermissions';
import { ApiError } from '@/lib/api';

interface Props {
  idPallet: string;
  envase: string;                          // para decir "cajas" o "barriles"
  onSelectPallet?: (id: string) => void;   // opcional: abrir otro pallet del lote
}

const unidad = (envase: string) => /barril/i.test(envase) ? 'barriles' : 'cajas';

export function HistorialPallet({ idPallet, envase, onSelectPallet }: Props) {
  const { historial } = usePalletPermissions();
  // Los hooks no pueden ir dentro de un if: se llama siempre, con id undefined si no hay permiso.
  const { trazabilidad, error, isLoading, mutate } = useTrazabilidadPallet(historial ? idPallet : undefined);
  if (!historial) return null;
  if (error instanceof ApiError && error.status === 403) return null;

  return <>
    <section>
      <h3 className="flex items-center gap-2 mb-2 text-gray-400 text-sm font-medium">
        <Boxes className="text-amber-400" size={15} />Pallets del lote{trazabilidad ? ` (${trazabilidad.palletsLote.length})` : ''}
      </h3>
      {trazabilidad && (
             <div className="space-y-2">
               {trazabilidad.palletsLote.map(p => {
                 const esActual = p.id === idPallet;
                 const texto = <>
                   <p className="text-white font-medium">Pallet {p.id}{esActual && <span className="text-amber-400"> · este pallet</span>}</p>
                   <p className="text-gray-400">
                     {p.estado}{p.posicion && ` · ${p.posicion}`} · {p.cantidad} {unidad(envase)}
                   </p>
                 </>;
                 const estilo = 'w-full text-left bg-[#0f0f0f] border border-[#2a2a2a] rounded-lg p-3 text-sm';
                 return onSelectPallet && !esActual
                   ? <button key={p.id} type="button" onClick={() => onSelectPallet(p.id)} className={`${estilo} min-h-11 hover:border-amber-500`}>{texto}</button>
                   : <div key={p.id} className={estilo}>{texto}</div>;
               })}
             </div>
           )}
    </section>

    <section>
      <h3 className="flex items-center gap-2 mb-2 text-gray-400 text-sm font-medium">
        <History className="text-amber-400" size={15} />Historial de movimientos
      </h3>
      {error && !trazabilidad ? (
        <div role="alert" className="text-sm text-red-400">
          <p>{error.message}</p>
          <button type="button" onClick={() => void mutate()} className="mt-2 min-h-11 px-3 rounded-lg border border-[#2a2a2a] text-white">Reintentar</button>
        </div>
      ) : isLoading ? <p className="text-gray-500 text-sm">Cargando…</p>
        : !trazabilidad?.movimientos.length ? <p className="text-gray-500 text-sm">Sin movimientos registrados.</p>
        :(<ol className="space-y-2">
                    {trazabilidad.movimientos.map(m => (
                      <li key={m.id} className="bg-[#0f0f0f] border border-[#2a2a2a] rounded-lg p-3 text-sm">
                        <p className="text-white">{m.descripcion}</p>
                        <p className="text-gray-400 mt-1">
                          {new Date(m.fechaHora).toLocaleString('es-CL')} · {m.usuario}
                          {m.cantidad != null && ` · ${m.cantidad} ${m.unidad ?? unidad(envase)}`}
                        </p>
                      </li>
                    ))}
                  </ol>
                )}
    </section>
  </>;
}
