import { useRef, useState } from 'react';
import { avisar } from '../design-system/dialogo';

/** Ejecuta un caso de uso, evita toques repetidos y muestra el error. */
export function useAccion() {
  const enCurso = useRef(false);
  const [ocupado, setOcupado] = useState(false);

  const ejecutar = async (accion: () => Promise<unknown>) => {
    if (enCurso.current) return;
    enCurso.current = true;
    setOcupado(true);
    try {
      await accion();
    } catch (e) {
      avisar('Revisa los datos', (e as Error).message);
    } finally {
      enCurso.current = false;
      setOcupado(false);
    }
  };
  return { ocupado, ejecutar };
}
