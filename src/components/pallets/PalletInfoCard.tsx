import type { CSSProperties } from 'react';
import { Package } from 'lucide-react';
import { envaseEsAlto, envaseIcon } from '@/lib/envase-icon';

export function PalletInfoCard({ id, lote, cerveza, cervezaStyle, envase, cantidad, estado, estadoStyle, posicionCamara }: {
  id: number; lote: string; cerveza: string; cervezaStyle: CSSProperties; envase: string;
  cantidad: string; estado: string; estadoStyle: string; posicionCamara?: string;
}) {
  return <section aria-label="Información del lote">
    <h3 className="flex items-center gap-2 text-gray-300 font-medium mb-2"><Package size={16} className="text-amber-400" />Información del lote</h3>
    <div className="bg-[#0f0f0f] rounded-xl p-4 grid grid-cols-2 gap-4 text-sm">
      <Field label="ID pallet" value={`#${id}`} />
      <Field label="ID lote" value={lote} />
      <div className="col-span-2"><p className="text-gray-500 text-xs mb-1">Cerveza</p><span style={cervezaStyle} className="inline-block px-2 py-1 rounded-lg border text-xs font-medium">{cerveza}</span></div>
      {posicionCamara && <div className="col-span-2"><Field label="Posición en Cámara" value={posicionCamara} /></div>}
      <Field label="Cantidad" value={cantidad} />
      <div><p className="text-gray-500 text-xs mb-1">Estado</p><span className={`inline-block px-2 py-0.5 rounded text-xs ${estadoStyle}`}>{estado}</span></div>
      <div className="col-span-2 border-t border-[#2a2a2a] pt-3 flex items-center gap-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={envaseIcon(envase)} alt="" aria-hidden="true" className="w-6 h-6 object-contain" />
        <Field label="Envase" value={envase} />
      </div>
    </div>
  </section>;
}

function Field({ label, value }: { label: string; value: string }) {
  return <div><p className="text-gray-500 text-xs mb-1">{label}</p><p className="text-white">{value}</p></div>;
}
