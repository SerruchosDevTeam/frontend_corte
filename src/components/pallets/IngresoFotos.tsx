'use client';

import { useEffect, useRef, useState } from 'react';
import { Camera, ImagePlus, Trash2 } from 'lucide-react';

const FOTOS_MAX = 1;
const FOTO_BYTES_MAX = 2_000_000;
const TIPOS_ACEPTADOS = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];

export function IngresoFotos({ fotos, onChange, paso = 4 }: { fotos: File[]; onChange: (fotos: File[]) => void; paso?: number }) {
  const [dragging, setDragging] = useState(false);
  const [previews, setPreviews] = useState<string[]>([]);
  const [error, setError] = useState('');
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const urls = fotos.map(foto => URL.createObjectURL(foto));
    setPreviews(urls);
    return () => urls.forEach(url => URL.revokeObjectURL(url));
  }, [fotos]);

  const agregar = (files: FileList | File[]) => {
    const selected = Array.from(files);
    const images = selected.filter(file => TIPOS_ACEPTADOS.includes(file.type) && file.size <= FOTO_BYTES_MAX);
    setError(images.length < selected.length ? 'Usa una imagen PNG, JPG, WebP o GIF de hasta 2 MB.'
      : selected.length > FOTOS_MAX - fotos.length ? 'Solo puedes seleccionar una imagen.' : '');
    onChange([...fotos, ...images.slice(0, FOTOS_MAX - fotos.length)]);
  };

  return (
    <div>
      <div className="flex items-center gap-2 mb-3">
        <span className="w-6 h-6 rounded-full bg-amber-600 text-white text-xs flex items-center justify-center font-bold">{paso}</span>
        <span className="text-white font-medium text-sm">Foto del pallet</span>
        <span className="text-gray-600 text-xs">(opcional)</span>
        {fotos.length > 0 && <span className="ml-auto text-gray-400 text-xs">{fotos.length}/{FOTOS_MAX}</span>}
      </div>
      {fotos.length > 0 && <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 mb-3">
        {fotos.map((foto, index) => <div key={`${foto.name}-${index}`} className="relative aspect-square rounded-xl overflow-hidden border border-[#2a2a2a]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {previews[index] && <img src={previews[index]} alt={`Foto ${index + 1}`} className="w-full h-full object-cover" />}
          <button type="button" aria-label={`Quitar foto ${index + 1}`} onClick={() => onChange(fotos.filter((_, i) => i !== index))}
            className="absolute top-1 right-1 w-6 h-6 bg-black/70 rounded-full flex items-center justify-center text-red-400 hover:text-red-300">
            <Trash2 size={12} />
          </button>
          <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/60 to-transparent p-1">
            <p className="text-white text-[8px] truncate text-center">{foto.name}</p>
          </div>
        </div>)}
      </div>}
      {fotos.length < FOTOS_MAX && <div
        onDrop={event => { event.preventDefault(); setDragging(false); agregar(event.dataTransfer.files); }}
        onDragOver={event => { event.preventDefault(); setDragging(true); }}
        onDragLeave={event => { event.preventDefault(); setDragging(false); }}
        onClick={() => fileInput.current?.click()}
        className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all ${dragging ? 'border-amber-400 bg-amber-500/10' : 'border-[#2a2a2a] hover:border-amber-600/50 hover:bg-[#0f0f0f]'}`}>
        <input ref={fileInput} type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="hidden" onChange={event => {
          if (event.target.files) agregar(event.target.files);
          event.target.value = '';
        }} />
        <div className="flex flex-col items-center gap-2">
          <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-[#252525]">
            {dragging ? <ImagePlus size={22} className="text-amber-400" /> : <Camera size={22} className="text-gray-400" />}
          </div>
          <div><p className="text-gray-300 text-sm font-medium">{dragging ? 'Soltar imagen aquí' : 'Adjuntar imagen'}</p>
            <p className="text-gray-600 text-xs mt-0.5">Arrastrá o tocá para seleccionar una imagen · Máx. 2 MB</p></div>
        </div>
      </div>}
      <p className="text-gray-400 text-xs mt-2">Vista previa temporal: la imagen no se guardará con el ingreso.</p>
      {error && <p role="alert" className="text-red-400 text-xs mt-2">{error}</p>}
    </div>
  );
}
