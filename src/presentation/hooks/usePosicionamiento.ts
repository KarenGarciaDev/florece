import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useState, useSyncExternalStore } from 'react';
import { casosDeUso } from '../../bootstrap/container';
import { Extraccion } from '../../core/domain/DatosSociales';
import { useNegocioActivo } from './useNegocio';

const { analisis } = casosDeUso;

export function usePosicionamiento() {
  const negocio = useNegocioActivo();
  const [guardada, setGuardada] = useState<Extraccion | null>(null);
  const [errorLectura, setErrorLectura] = useState<string | null>(null);
  const estado = useSyncExternalStore(
    useCallback((avisar: () => void) => analisis.suscribir(avisar), []),
    () => analisis.estado(negocio.id),
  );

  // Cada vez que se entra: leer lo guardado; si nunca se analizó, hacerlo en segundo plano.
  useFocusEffect(useCallback(() => {
    if (!negocio.perfilTikTok) return;
    casosDeUso.obtenerUltimaExtraccion.ejecutar(negocio).then(
      (extraccion) => {
        setGuardada(extraccion);
        setErrorLectura(null);
        if (!extraccion && !analisis.estado(negocio.id)) analisis.iniciar(negocio);
      },
      (e: Error) => setErrorLectura(`No se pudieron leer los datos guardados: ${e.message}`),
    );
  }, [negocio.id]));

  const reciente = estado?.fase === 'terminado' ? estado.extraccion : null;
  const extraccion = reciente ?? guardada;
  let mensaje = estado?.fase === 'terminado' || estado?.fase === 'fallido' ? estado.mensaje : errorLectura;
  if (estado?.fase === 'fallido' && extraccion) {
    mensaje += ` Se muestran tus datos guardados del ${extraccion.datos.capturadoEl.toLocaleDateString('es-EC')}.`;
  }

  return {
    negocio,
    extraccion,
    mensaje,
    disponible: analisis.disponible,
    analizando: estado?.fase === 'en_curso',
    analizar: () => analisis.iniciar(negocio),
  };
}
