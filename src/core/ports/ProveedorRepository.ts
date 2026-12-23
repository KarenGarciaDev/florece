import { Proveedor } from '../domain/Proveedor';

export interface ProveedorRepository {
  listar(negocioId: string): Promise<Proveedor[]>;
  /** Inserta o actualiza por id. */
  guardar(negocioId: string, proveedor: Proveedor): Promise<void>;
}
