'use client';

import { Minus, Plus } from 'lucide-react';

interface Props {
  id: string;
  label: string;
  value: number | '';
  onChange: (value: number | '') => void;
  min?: number;
  max: number;
  help?: string;
}

export function IngresoNumeroControl({ id, label, value, onChange, min = 1, max, help }: Props) {
  const invalid = value === '' || !Number.isInteger(value) || value < min || value > max;
  return (
    <div>
      <label htmlFor={id} className="text-gray-400 text-xs mb-1.5 block">{label}</label>
      <div className="flex items-center gap-3">
        <button type="button" aria-label={`Disminuir ${label.toLowerCase()}`}
          onClick={() => onChange(Math.max(min, Number(value) - 1))} disabled={Number(value) <= min}
          className="w-14 h-14 shrink-0 bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl flex items-center justify-center text-white hover:bg-[#252525] disabled:opacity-40 disabled:cursor-not-allowed">
          <Minus size={18} />
        </button>
        <input id={id} type="text" inputMode="numeric" pattern="[0-9]*" value={value}
          onChange={event => {
            const next = event.target.value;
            if (/^\d*$/.test(next) && (next === '' || Number(next) <= max)) onChange(next === '' ? '' : Number(next));
          }}
          aria-invalid={invalid}
          className={`min-w-0 w-full flex-1 text-center text-2xl font-bold bg-[#0f0f0f] border rounded-xl py-3 ${invalid ? 'text-red-400 border-red-500/50' : 'text-white border-[#2a2a2a]'}`} />
        <button type="button" aria-label={`Aumentar ${label.toLowerCase()}`}
          onClick={() => onChange(Math.min(max, Math.max(min, Number(value) + 1)))} disabled={Number(value) >= max}
          className="w-14 h-14 shrink-0 bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl flex items-center justify-center text-white hover:bg-[#252525] disabled:opacity-40 disabled:cursor-not-allowed">
          <Plus size={18} />
        </button>
      </div>
      {help && <p className={`text-xs mt-1.5 ${invalid ? 'text-red-400' : 'text-gray-600'}`}>{help}</p>}
    </div>
  );
}
