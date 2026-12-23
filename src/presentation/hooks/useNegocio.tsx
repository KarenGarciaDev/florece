import { createContext, ReactNode, useContext, useEffect, useRef, useState } from 'react';
import { casosDeUso } from '../../bootstrap/container';
import { PerfilBigFive } from '../../core/domain/PerfilBigFive';
import { UsuarioNegocio } from '../../core/domain/UsuarioNegocio';

interface Estado {
  negocio: UsuarioNegocio | null;
  /** Todos los guardados, para cambiar entre ellos. */
  negocios: UsuarioNegocio[];
  setNegocio: (n: UsuarioNegocio) => void;
  cambiarNegocio: (id: string) => Promise<void>;
  /** Vuelve a la bienvenida sin borrar nada. */
  nuevoNegocio: () => Promise<void>;
  vincularTikTok: (usuario: string) => Promise<void>;
  cargando: boolean;
  error: string | null;
  reintentar: () => void;
}

const Contexto = createContext<Estado | null>(null);

export function NegocioProvider({ children }: { children: ReactNode }) {
  const [negocio, setNegocio] = useState<UsuarioNegocio | null>(null);
  const [negocios, setNegocios] = useState<UsuarioNegocio[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [intento, setIntento] = useState(0);
  const aplicados = useRef(new WeakSet<PerfilBigFive>());

  useEffect(() => {
    setCargando(true);
    setError(null);
    Promise.all([casosDeUso.negocios.obtener(), casosDeUso.negocios.listar()])
      .then(([activo, todos]) => {
        setNegocio(activo);
        setNegocios(todos);
      })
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

  // La lista siempre incluye la versión actual del activo.
  useEffect(() => {
    if (negocio) setNegocios((todos) => [negocio, ...todos.filter((n) => n.id !== negocio.id)]);
  }, [negocio]);

  const cambiarNegocio = async (id: string) => {
    await casosDeUso.negocios.activar(id);
    const elegido = (await casosDeUso.negocios.listar()).find((n) => n.id === id);
    if (elegido) setNegocio(elegido);
  };

  const nuevoNegocio = async () => {
    await casosDeUso.negocios.desactivar();
    setNegocio(null);
  };

  const vincularTikTok = async (usuario: string) => {
    if (negocio) setNegocio(await casosDeUso.vincularTikTok.ejecutar(negocio, usuario));
  };

  return (
    <Contexto.Provider value={{ negocio, negocios, setNegocio, cambiarNegocio, nuevoNegocio, vincularTikTok, cargando, error, reintentar: () => setIntento((n) => n + 1) }}>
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
