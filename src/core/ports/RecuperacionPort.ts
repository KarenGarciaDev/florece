/** Trasladar un negocio a otro dispositivo sin usuario ni contraseña. */
export interface RecuperacionPort {
  /** Código nuevo para un negocio propio; invalida el anterior. */
  crearCodigo(negocioId: string): Promise<string>;
  /** Id del negocio recuperado, o null si el nombre y el código no coinciden. */
  recuperar(nombre: string, codigo: string): Promise<string | null>;
}
