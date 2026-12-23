import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useState } from 'react';
import { avisar } from '../design-system/dialogo';
import { casosDeUso } from '../../bootstrap/container';
import { PanelNegocio, Periodo } from '../../core/application/dtos';
import { useNegocioActivo } from './useNegocio';

export function usePanel(periodo: Periodo = 'hoy') {
  const negocio = useNegocioActivo();
  const [panel, setPanel] = useState<PanelNegocio | null>(null);

  const recargar = useCallback(async () => {
    try {
      setPanel(await casosDeUso.obtenerPanel.ejecutar(negocio.id, periodo));
    } catch (e) {
      avisar('No se pudo cargar', (e as Error).message);
    }
  }, [negocio.id, periodo]);

  useFocusEffect(useCallback(() => void recargar(), [recargar]));

  return { negocio, panel, recargar };
}
