/** Deja solo dígitos y, si hay decimales, un único separador (coma o punto). */
export function limpiarNumero(texto: string, decimales: number): string {
  const limpio = texto.replace(/[^\d.,]/g, '');
  const [entero, ...resto] = limpio.split(/[.,]/);
  if (!resto.length || decimales === 0) return entero;
  const separador = limpio[entero.length];
  return `${entero}${separador}${resto.join('').slice(0, decimales)}`;
}
