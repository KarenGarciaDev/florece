import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useEffect, useState } from 'react';
import { avisar } from '../design-system/dialogo';
import { casosDeUso } from '../../bootstrap/container';
import { PanelNegocio, Periodo } from '../../core/application/dtos';
import { useAvisos } from './useAlertas';
import { useNegocioActivo } from './useNegocio';

/** `silencioso`: para pantallas que solo necesitan la campana; un fallo no interrumpe. */
export function usePanel(periodo: Periodo = 'hoy', silencioso = false) {
  const negocio = useNegocioActivo();
  const [panel, setPanel] = useState<PanelNegocio | null>(null);

  const { publicar } = useAvisos();

  const recargar = useCallback(async () => {
    try {
      const nuevo = await casosDeUso.obtenerPanel.ejecutar(negocio.id, periodo);
      setPanel(nuevo);
      publicar(nuevo.alertas);
    } catch (e) {
      if (silencioso) console.warn('Notificaciones:', (e as Error).message);
      else avisar('No se pudo cargar', (e as Error).message);
    }
  }, [negocio.id, periodo, silencioso, publicar]);

  useFocusEffect(useCallback(() => void recargar(), [recargar]));
  // La campana se actualiza cuando termina un análisis en segundo plano.
  useEffect(() => casosDeUso.analisis.suscribir(() => {
    if (casosDeUso.analisis.estado(negocio.id)?.fase === 'terminado') void recargar();
  }), [negocio.id, recargar]);

  return { negocio, panel, recargar };
}
