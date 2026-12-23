import { Extraccion } from '../domain/DatosSociales';

export interface ExtraccionRepository {
  ultima(negocioId: string): Promise<Extraccion | null>;
  /** `yaPersistida`: el servidor ya la escribió en la base de datos remota. */
  guardar(negocioId: string, extraccion: Extraccion, yaPersistida: boolean): Promise<void>;
}
