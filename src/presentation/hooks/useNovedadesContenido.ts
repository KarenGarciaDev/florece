import { useEffect } from 'react';
import { casosDeUso } from '../../bootstrap/container';
import { avisoDeContenido } from '../../core/domain/Alerta';
import { Extraccion } from '../../core/domain/DatosSociales';
import { UsuarioNegocio } from '../../core/domain/UsuarioNegocio';
import { useAvisos } from './useAlertas';

/** Anuncia las ideas nuevas al entrar y cuando termina el análisis, esté donde esté el usuario. */
export function useNovedadesContenido(negocio: UsuarioNegocio | null) {
  const { anunciar } = useAvisos();
  useEffect(() => {
    if (!negocio?.perfilTikTok) return;
    const avisar = (extraccion: Extraccion | null) => {
      const aviso = avisoDeContenido(negocio.id, extraccion);
      if (aviso) anunciar(aviso);
    };
    casosDeUso.obtenerUltimaExtraccion.ejecutar(negocio).then(avisar, () => undefined);
    return casosDeUso.analisis.suscribir(() => {
      const estado = casosDeUso.analisis.estado(negocio.id);
      if (estado?.fase === 'terminado') avisar(estado.extraccion);
    });
  }, [negocio?.id, negocio?.perfilTikTok, anunciar]);
}
