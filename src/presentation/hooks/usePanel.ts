import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useState } from 'react';
import { avisar } from '../design-system/dialogo';
import { casosDeUso } from '../../bootstrap/container';
import { PanelNegocio, Periodo } from '../../core/application/dtos';
import { usePublicarAlertas } from './useAlertas';
import { useNegocioActivo } from './useNegocio';

export function usePanel(periodo: Periodo = 'hoy') {
  const negocio = useNegocioActivo();
  const [panel, setPanel] = useState<PanelNegocio | null>(null);

  const publicar = usePublicarAlertas();

  const recargar = useCallback(async () => {
    try {
      const nuevo = await casosDeUso.obtenerPanel.ejecutar(negocio.id, periodo);
      setPanel(nuevo);
      publicar(nuevo.alertas);
    } catch (e) {
      avisar('No se pudo cargar', (e as Error).message);
    }
  }, [negocio.id, periodo, publicar]);

  useFocusEffect(useCallback(() => void recargar(), [recargar]));

  return { negocio, panel, recargar };
}
