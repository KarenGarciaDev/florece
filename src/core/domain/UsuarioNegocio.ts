import { PerfilBigFive } from './PerfilBigFive';

export const TIPOS_NEGOCIO = [
  'belleza', 'comercio', 'comida', 'ropa', 'panaderia', 'cafeteria', 'otro',
] as const;
export type TipoNegocio = (typeof TIPOS_NEGOCIO)[number];

export const ETIQUETAS_NEGOCIO: Record<TipoNegocio, string> = {
  belleza: 'Belleza',
  comercio: 'Comercio',
  comida: 'Comida',
  ropa: 'Ropa',
  panaderia: 'Panadería',
  cafeteria: 'Cafetería',
  otro: 'Otro',
};

export interface DatosUsuarioNegocio {
  id: string;
  nombre: string;
  tipoNegocio: TipoNegocio;
  aceptoTerminos: boolean;
  perfilTikTok: string | null;
  bigFive?: PerfilBigFive;
}

export class UsuarioNegocio {
  private constructor(
    readonly id: string,
    readonly nombre: string,
    readonly tipoNegocio: TipoNegocio,
    readonly aceptoTerminos: true,
    readonly perfilTikTok: string | null,
    readonly bigFive: PerfilBigFive,
  ) {}

  static crear(datos: DatosUsuarioNegocio): UsuarioNegocio {
    const nombre = datos.nombre.trim();
    if (!nombre) throw new Error('Escribe el nombre de tu negocio');
    if (!TIPOS_NEGOCIO.includes(datos.tipoNegocio)) throw new Error('Selecciona el tipo de negocio');
    if (datos.aceptoTerminos !== true) throw new Error('Debes aceptar los términos y condiciones');
    return new UsuarioNegocio(
      datos.id,
      nombre,
      datos.tipoNegocio,
      true,
      UsuarioNegocio.normalizarTikTok(datos.perfilTikTok),
      datos.bigFive ?? PerfilBigFive.pendiente(),
    );
  }

  /** TikTok es opcional: vacío equivale a null. */
  static normalizarTikTok(valor: string | null): string | null {
    const usuario = (valor ?? '').trim().replace(/^@/, '');
    if (!usuario) return null;
    if (!/^[a-zA-Z0-9_.]{1,24}$/.test(usuario) || usuario.endsWith('.')) {
      throw new Error('Usuario de TikTok inválido');
    }
    return usuario;
  }

  /** Vincula (o cambia) la cuenta después del registro; el perfil vuelve a pendiente. */
  conTikTok(usuario: string): UsuarioNegocio {
    const perfilTikTok = UsuarioNegocio.normalizarTikTok(usuario);
    if (!perfilTikTok) throw new Error('Escribe tu usuario de TikTok');
    return new UsuarioNegocio(this.id, this.nombre, this.tipoNegocio, true, perfilTikTok, PerfilBigFive.pendiente());
  }

  conBigFive(bigFive: PerfilBigFive): UsuarioNegocio {
    return new UsuarioNegocio(this.id, this.nombre, this.tipoNegocio, true, this.perfilTikTok, bigFive);
  }
}
