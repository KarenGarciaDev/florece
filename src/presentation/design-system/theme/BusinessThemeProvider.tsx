import { createContext, ReactNode, useContext, useMemo } from 'react';
import { TipoNegocio } from '../../../core/domain/UsuarioNegocio';
import { colors } from '../tokens';

export interface TemaNegocio {
  primario: string; // botones y acciones
  acento: string; // encabezados, Flor, indicadores
  suave: string; // fondos de selección
}

// Todos los primarios y acentos admiten texto blanco con contraste AA.
export const TEMAS: Record<TipoNegocio, TemaNegocio> = {
  panaderia: { primario: colors.accion, acento: colors.acento, suave: colors.lavanda },
  comida: { primario: '#b3261e', acento: '#8a4b00', suave: colors.suaveNaranja },
  cafeteria: { primario: '#7a4a2b', acento: '#5d4037', suave: '#f3e5d8' },
  belleza: { primario: colors.rosa, acento: colors.violeta, suave: colors.suaveRosa },
  ropa: { primario: colors.violeta, acento: colors.rosa, suave: colors.lavanda },
  comercio: { primario: colors.azul, acento: colors.verde, suave: colors.suaveAzul },
  otro: { primario: colors.accion, acento: colors.acento, suave: colors.lavanda },
};

const Contexto = createContext<TemaNegocio>(TEMAS.otro);

export function BusinessThemeProvider({ tipoNegocio, children }: { tipoNegocio?: TipoNegocio; children: ReactNode }) {
  const tema = useMemo(() => TEMAS[tipoNegocio ?? 'otro'], [tipoNegocio]);
  return <Contexto.Provider value={tema}>{children}</Contexto.Provider>;
}

export const useTema = () => useContext(Contexto);
