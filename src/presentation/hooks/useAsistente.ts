import { useState } from 'react';
import { casosDeUso } from '../../bootstrap/container';
import { useAccion } from './useAccion';
import { useNegocioActivo } from './useNegocio';

export function useAsistente() {
  const negocio = useNegocioActivo();
  const { ocupado, ejecutar } = useAccion();
  const [conversacion, setConversacion] = useState<{ pregunta: string; respuesta: string }[]>([]);

  const preguntar = (pregunta: string) => ejecutar(async () => {
    const respuesta = await casosDeUso.consultarAsistente.ejecutar(negocio, pregunta);
    setConversacion((c) => [{ pregunta, respuesta }, ...c]);
  });

  return { negocio, conversacion, ocupado, preguntar };
}
