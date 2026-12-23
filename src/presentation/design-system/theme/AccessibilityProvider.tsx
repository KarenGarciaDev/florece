import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import { TextStyle } from 'react-native';

export const ESCALAS = [
  { valor: 1, titulo: 'Normal 100%' },
  { valor: 1.15, titulo: 'Grande 115%' },
  { valor: 1.3, titulo: 'Extra grande 130%' },
] as const;

const CLAVE = 'florece:escalaTexto'; // preferencia del dispositivo: sobrevive al cerrar sesión

const Contexto = createContext<{ escala: number; cambiarEscala: (v: number) => void }>({ escala: 1, cambiarEscala: () => {} });

export function AccessibilityProvider({ children }: { children: ReactNode }) {
  const [escala, setEscala] = useState(1);

  useEffect(() => {
    AsyncStorage.getItem(CLAVE).then((v) => {
      if (ESCALAS.some((e) => e.valor === Number(v))) setEscala(Number(v));
    }).catch(() => undefined);
  }, []);

  const cambiarEscala = (valor: number) => {
    setEscala(valor);
    AsyncStorage.setItem(CLAVE, String(valor)).catch(() => undefined);
  };

  return <Contexto.Provider value={{ escala, cambiarEscala }}>{children}</Contexto.Provider>;
}

export const useAccesibilidad = () => useContext(Contexto);

/** Multiplica tamaño e interlineado de un estilo de texto ya aplanado. */
export function escalar(estilo: TextStyle | null | undefined, escala: number): TextStyle {
  return {
    ...estilo,
    ...(estilo?.fontSize ? { fontSize: estilo.fontSize * escala } : {}),
    ...(estilo?.lineHeight ? { lineHeight: estilo.lineHeight * escala } : {}),
  };
}
