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

/** Nombre del rubro que se muestra: el escrito por el usuario si eligió «Otro». */
export function etiquetaNegocio(negocio: { tipoNegocio: TipoNegocio; tipoPersonalizado: string | null }): string {
  return negocio.tipoPersonalizado ?? ETIQUETAS_NEGOCIO[negocio.tipoNegocio];
}

/** Rubros que suelen vender servicios: se les sugiere «Servicio» al agregar al catálogo. */
export function esRubroDeServicios(tipo: TipoNegocio, tipoPersonalizado: string | null): boolean {
  return tipo === 'belleza' || /servicio|peluquer|barber|sal[oó]n|spa\b|est[eé]tic|u[ñn]as|belleza/i.test(tipoPersonalizado ?? '');
}

interface EjemplosFormulario {
  negocio: string; materiaPrima: string; producto: string; servicio: string;
  proveedor: string; insumo: string; gasto: string;
}

const HORNO = {
  negocio: 'Ej. Panadería Luna', materiaPrima: 'Ej. Harina',
  producto: 'Ej. Croissant de mantequilla', servicio: 'Ej. Pastel personalizado por encargo',
  proveedor: 'Ej. Molinos del Valle (harina)', insumo: 'Ej. Harina', gasto: 'Ej. Saco de harina y levadura',
};
const COCINA = {
  negocio: 'Ej. Café Sol', materiaPrima: 'Ej. Café en grano',
  producto: 'Ej. Café molido 250g', servicio: 'Ej. Catering o entrega a domicilio',
  proveedor: 'Ej. Tostadora de café', insumo: 'Ej. Café en grano', gasto: 'Ej. Leche, azúcar y vasos',
};
const BELLEZA = {
  negocio: 'Ej. Salón Bella', materiaPrima: 'Ej. Tinte',
  producto: 'Ej. Shampoo nutritivo o perfume', servicio: 'Ej. Corte de cabello o manicure',
  proveedor: 'Ej. Distribuidora cosmética', insumo: 'Ej. Productos de belleza', gasto: 'Ej. Tintes y esmaltes',
};
const TIENDA = {
  negocio: 'Ej. Moda Andina', materiaPrima: 'Ej. Tela o empaques',
  producto: 'Ej. Camiseta básica', servicio: 'Ej. Ajuste de prenda o envío',
  proveedor: 'Ej. Textilera / Mayorista', insumo: 'Ej. Telas o mercadería', gasto: 'Ej. Bolsas y etiquetas',
};
const NEUTRO = {
  negocio: 'Ej. Mi negocio', materiaPrima: 'Ej. Insumo principal',
  producto: 'Ej. Artículo principal', servicio: 'Ej. Servicio bajo pedido',
  proveedor: 'Ej. Proveedor principal', insumo: 'Ej. Insumo principal', gasto: 'Ej. Compra de insumos',
};

/** Textos de ejemplo de los formularios según el rubro; nunca crean registros. */
export const EJEMPLOS: Record<TipoNegocio, EjemplosFormulario> = {
  panaderia: HORNO, cafeteria: COCINA, comida: COCINA, belleza: BELLEZA, ropa: TIENDA, comercio: TIENDA, otro: NEUTRO,
};

export interface DatosUsuarioNegocio {
  id: string;
  nombre: string;
  tipoNegocio: TipoNegocio;
  aceptoTerminos: boolean;
  perfilTikTok: string | null;
  bigFive?: PerfilBigFive;
  /** Solo para el tipo «otro». */
  tipoPersonalizado?: string | null;
}

export class UsuarioNegocio {
  private constructor(
    readonly id: string,
    readonly nombre: string,
    readonly tipoNegocio: TipoNegocio,
    readonly aceptoTerminos: true,
    readonly perfilTikTok: string | null,
    readonly bigFive: PerfilBigFive,
    readonly tipoPersonalizado: string | null,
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
      datos.tipoNegocio === 'otro' ? datos.tipoPersonalizado?.trim() || null : null,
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
    return new UsuarioNegocio(this.id, this.nombre, this.tipoNegocio, true, perfilTikTok, PerfilBigFive.pendiente(), this.tipoPersonalizado);
  }

  conBigFive(bigFive: PerfilBigFive): UsuarioNegocio {
    return new UsuarioNegocio(this.id, this.nombre, this.tipoNegocio, true, this.perfilTikTok, bigFive, this.tipoPersonalizado);
  }
}
