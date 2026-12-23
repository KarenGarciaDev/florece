import { UsuarioNegocio } from '../domain/UsuarioNegocio';

export interface NegocioRepository {
  /** El negocio activo en este dispositivo, o null. */
  obtener(): Promise<UsuarioNegocio | null>;
  /** Todos los negocios guardados. */
  listar(): Promise<UsuarioNegocio[]>;
  /** Inserta o actualiza por id; no cambia cuál está activo. */
  guardar(negocio: UsuarioNegocio): Promise<void>;
  activar(negocioId: string): Promise<void>;
  /** Deja el dispositivo sin negocio activo; no borra nada. */
  desactivar(): Promise<void>;
}
