import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useState, useSyncExternalStore } from 'react';
import { casosDeUso } from '../../bootstrap/container';
import { MENSAJE_FALLO } from '../../core/application/AnalisisEnSegundoPlano';
import { analizarContenido } from '../../core/domain/InteligenciaContenido';
import { Extraccion } from '../../core/domain/DatosSociales';
import { useNegocioActivo } from './useNegocio';

const { analisis } = casosDeUso;

export function usePosicionamiento() {
  const negocio = useNegocioActivo();
  const [guardada, setGuardada] = useState<Extraccion | null>(null);
  const [errorLectura, setErrorLectura] = useState(false);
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
        setErrorLectura(false);
        if (!extraccion && !analisis.estado(negocio.id)) analisis.iniciar(negocio);
      },
      (e: Error) => {
        console.warn('Datos guardados:', e.message);
        setErrorLectura(true);
      },
    );
  }, [negocio.id]));

  const reciente = estado?.fase === 'terminado' ? estado.extraccion : null;
  const extraccion = reciente ?? guardada;
  const fallo = estado?.fase === 'fallido' || (!estado && errorLectura);

  return {
    negocio,
    extraccion,
    inteligencia: extraccion ? analizarContenido(extraccion.datos, negocio) : null,
    mensaje: fallo ? MENSAJE_FALLO : null,
    disponible: analisis.disponible,
    analizando: estado?.fase === 'en_curso',
    analizar: () => analisis.iniciar(negocio),
  };
}
