import { ResultadoBenford } from '../domain/AuditorBenfordService';
import { PerfilBigFive } from '../domain/PerfilBigFive';
import { TipoNegocio } from '../domain/UsuarioNegocio';

export interface ContextoAsistente {
  readonly nombreNegocio: string;
  readonly tipoNegocio: TipoNegocio;
  /** Nombre del rubro tal como lo ve el usuario. */
  readonly rubro: string;
  readonly ventasHoy: string;
  readonly gastosHoy: string;
  readonly gananciaHoy: string;
  /** Del mes en curso; ausente sin ventas. */
  readonly masVendido?: { readonly concepto: string; readonly unidades: number };
  readonly porReponer: readonly string[];
  readonly proveedores: readonly string[];
  readonly auditorias: readonly ResultadoBenford[];
  /** Solo presente si existe un perfil estimado. */
  readonly bigFive?: PerfilBigFive;
}

export interface AsistenteIAPort {
  responder(pregunta: string, contexto: ContextoAsistente): Promise<string>;
}
