import { createContext, ReactNode, useContext, useEffect, useRef, useState } from 'react';
import { casosDeUso } from '../../bootstrap/container';
import { PerfilBigFive } from '../../core/domain/PerfilBigFive';
import { UsuarioNegocio } from '../../core/domain/UsuarioNegocio';

interface Estado {
  negocio: UsuarioNegocio | null;
  setNegocio: (n: UsuarioNegocio) => void;
  cerrarSesion: () => Promise<void>;
  cargando: boolean;
  error: string | null;
  reintentar: () => void;
}

const Contexto = createContext<Estado | null>(null);

export function NegocioProvider({ children }: { children: ReactNode }) {
  const [negocio, setNegocio] = useState<UsuarioNegocio | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [intento, setIntento] = useState(0);
  const aplicados = useRef(new WeakSet<PerfilBigFive>());

  useEffect(() => {
    setCargando(true);
    setError(null);
    casosDeUso.negocios.obtener()
      .then(setNegocio)
      .catch((e: Error) => setError(e.message))
      .finally(() => setCargando(false));
  }, [intento]);

  // El análisis en segundo plano actualiza el perfil esté donde esté el usuario.
  useEffect(() => casosDeUso.analisis.suscribir(() => {
    setNegocio((actual) => {
      const estado = actual && casosDeUso.analisis.estado(actual.id);
      return actual && estado?.fase === 'terminado' && estado.bigFive && !aplicados.current.has(estado.bigFive)
        ? (aplicados.current.add(estado.bigFive), actual.conBigFive(estado.bigFive))
        : actual;
    });
  }), []);

  // Deja en la base la auditoría Benford de los movimientos existentes.
  useEffect(() => {
    if (negocio) casosDeUso.sincronizarAuditorias.ejecutar(negocio.id).catch(() => undefined);
  }, [negocio?.id]);

  const cerrarSesion = async () => {
    await casosDeUso.negocios.cerrarSesion();
    setNegocio(null);
  };

  return (
    <Contexto.Provider value={{ negocio, setNegocio, cerrarSesion, cargando, error, reintentar: () => setIntento((n) => n + 1) }}>
      {children}
    </Contexto.Provider>
  );
}

export function useNegocio() {
  const estado = useContext(Contexto);
  if (!estado) throw new Error('Falta NegocioProvider');
  return estado;
}

/** Para pantallas que solo existen con negocio registrado. */
export function useNegocioActivo(): UsuarioNegocio {
  const { negocio } = useNegocio();
  if (!negocio) throw new Error('No hay un negocio registrado');
  return negocio;
}
