import { UsuarioNegocio } from '../domain/UsuarioNegocio';

export interface NegocioRepository {
  obtener(): Promise<UsuarioNegocio | null>;
  guardar(negocio: UsuarioNegocio): Promise<void>;
  /** Olvida el negocio activo en este dispositivo; no borra sus registros. */
  cerrarSesion(): Promise<void>;
}
