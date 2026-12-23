import { useEffect } from 'react';
import { casosDeUso } from '../../bootstrap/container';
import { avisoDeContenido } from '../../core/domain/Alerta';
import { Extraccion } from '../../core/domain/DatosSociales';
import { UsuarioNegocio } from '../../core/domain/UsuarioNegocio';
import { useAvisos } from './useAlertas';

/** Anuncia las ideas al entrar y cada vez que termina un análisis, esté donde esté el usuario. */
export function useNovedadesContenido(negocio: UsuarioNegocio | null) {
  const { anunciar } = useAvisos();
  useEffect(() => {
    if (!negocio?.perfilTikTok) return;
    const avisar = (extraccion: Extraccion | null, repetir = false) => {
      const aviso = avisoDeContenido(negocio.id, extraccion);
      if (aviso) anunciar(aviso, repetir);
    };
    casosDeUso.obtenerUltimaExtraccion.ejecutar(negocio).then((e) => avisar(e), () => undefined);
    // Cada análisis que termina avisa, aunque la caché devuelva la misma captura.
    let anterior = casosDeUso.analisis.estado(negocio.id);
    return casosDeUso.analisis.suscribir(() => {
      const estado = casosDeUso.analisis.estado(negocio.id);
      if (estado === anterior) return;
      anterior = estado;
      if (estado?.fase === 'terminado') avisar(estado.extraccion, true);
    });
  }, [negocio?.id, negocio?.perfilTikTok, anunciar]);
}
