import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { avisosVistos } from '../../bootstrap/container';
import { Alerta } from '../../core/domain/Alerta';
import { Aviso } from '../design-system/organisms/Aviso';

const DURACION_MS = 4000;

interface Avisos {
  /** Alertas vigentes de un panel: se muestran las que aparecen por primera vez. */
  publicar: (alertas: readonly Alerta[]) => void;
  /** Una novedad suelta. Con `repetir` vuelve a mostrarse aunque ya se haya visto. */
  anunciar: (alerta: Alerta, repetir?: boolean) => void;
}

const Contexto = createContext<Avisos>({ publicar: () => {}, anunciar: () => {} });

/** Muestra como banner cada alerta que aparece por primera vez; la campana las conserva. */
export function AlertasProvider({ children }: { children: ReactNode }) {
  const vistas = useRef(new Set<string>());
  const [cola, setCola] = useState<Alerta[]>([]);

  const anunciar = useCallback((alerta: Alerta, repetir = false) => {
    avisosVistos.visto(alerta.id).then((visto) => {
      if (visto && !repetir) return;
      void avisosVistos.marcar(alerta.id);
      setCola((c) => (c.some((a) => a.id === alerta.id) ? c : [...c, alerta]));
    }).catch(() => undefined);
  }, []);

  const publicar = useCallback((alertas: readonly Alerta[]) => {
    // Las ideas de contenido se anuncian una sola vez, no en cada panel.
    const vigentes = alertas.filter((a) => a.tipo !== 'contenido');
    const nuevas = vigentes.filter((a) => !vistas.current.has(a.id));
    // Una alerta resuelta puede volver a avisar si reaparece.
    vistas.current = new Set(vigentes.map((a) => a.id));
    setCola((actual) => [...actual.filter((a) => a.tipo === 'contenido' || vistas.current.has(a.id)), ...nuevas]);
  }, []);

  const valor = useMemo(() => ({ publicar, anunciar }), [publicar, anunciar]);

  const actual = cola[0];
  useEffect(() => {
    if (!actual) return;
    const temporizador = setTimeout(() => setCola((c) => c.slice(1)), DURACION_MS);
    return () => clearTimeout(temporizador);
  }, [actual]);

  return (
    <Contexto.Provider value={valor}>
      {children}
      {actual && <Aviso alerta={actual} onCerrar={() => setCola((c) => c.slice(1))} />}
    </Contexto.Provider>
  );
}

export const useAvisos = () => useContext(Contexto);
