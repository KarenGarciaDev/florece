import { useWindowDimensions } from 'react-native';

/** Desde este ancho (tablet y escritorio) cambia la disposición. */
export const ANCHO_TABLET = 768;
export const ANCHO_CONTENIDO = 1120;
export const ANCHO_FORMULARIO = 640;

export function useEsAncho(): boolean {
  return useWindowDimensions().width >= ANCHO_TABLET;
}
