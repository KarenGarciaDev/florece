import { createContext, ReactNode, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Alerta } from '../../core/domain/Alerta';
import { Aviso } from '../design-system/organisms/Aviso';

const DURACION_MS = 4000;

const Contexto = createContext<(alertas: readonly Alerta[]) => void>(() => {});

/** Muestra como banner cada alerta que aparece por primera vez; la campana las conserva. */
export function AlertasProvider({ children }: { children: ReactNode }) {
  const vistas = useRef(new Set<string>());
  const [cola, setCola] = useState<Alerta[]>([]);

  const publicar = useCallback((alertas: readonly Alerta[]) => {
    const nuevas = alertas.filter((a) => !vistas.current.has(a.id));
    // Una alerta resuelta puede volver a avisar si reaparece.
    vistas.current = new Set(alertas.map((a) => a.id));
    setCola((actual) => [...actual.filter((a) => vistas.current.has(a.id)), ...nuevas]);
  }, []);

  const actual = cola[0];
  useEffect(() => {
    if (!actual) return;
    const temporizador = setTimeout(() => setCola((c) => c.slice(1)), DURACION_MS);
    return () => clearTimeout(temporizador);
  }, [actual]);

  return (
    <Contexto.Provider value={publicar}>
      {children}
      {actual && <Aviso alerta={actual} onCerrar={() => setCola((c) => c.slice(1))} />}
    </Contexto.Provider>
  );
}

export const usePublicarAlertas = () => useContext(Contexto);
