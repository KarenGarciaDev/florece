import { Extraccion } from '../../core/domain/DatosSociales';
import { ExtraccionRepository } from '../../core/ports/ExtraccionRepository';

/** Base remota con copia en el teléfono por si falla la red o la migración. */
export class ExtraccionConRespaldo implements ExtraccionRepository {
  constructor(private readonly remoto: ExtraccionRepository, private readonly local: ExtraccionRepository) {}

  async ultima(negocioId: string): Promise<Extraccion | null> {
    const [remota, local] = await Promise.all([
      this.remoto.ultima(negocioId).catch(() => null),
      this.local.ultima(negocioId),
    ]);
    if (!remota || !local) return remota ?? local;
    // Misma captura: preferir la remota; si no, la capturada más tarde.
    return local.datos.capturadoEl > remota.datos.capturadoEl ? local : remota;
  }

  async guardar(negocioId: string, extraccion: Extraccion, yaPersistida: boolean): Promise<void> {
    await this.local.guardar(negocioId, extraccion, yaPersistida);
    await this.remoto.guardar(negocioId, extraccion, yaPersistida);
  }
}
