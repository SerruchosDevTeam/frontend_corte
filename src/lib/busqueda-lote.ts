const normalizar = (texto: string) => texto.trim().toLowerCase();

// Búsqueda parcial y sin distinguir mayúsculas. Si el texto es un código completo,
// solo cuenta ese lote: elegir «26-245» no debe resaltar también «26-2450».
export function lotesCoincidentes(lotes: string[], busqueda: string): string[] {
  const texto = normalizar(busqueda);
  if (!texto) return [];
  const unicos = Array.from(new Set(lotes));
  const exactos = unicos.filter(lote => normalizar(lote) === texto);
  return exactos.length ? exactos : unicos.filter(lote => normalizar(lote).includes(texto));
}
