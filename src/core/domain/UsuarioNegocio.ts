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

interface EjemplosCatalogo { materiaPrima: string; producto: string; servicio: string }

/** Ejemplos para los formularios de inventario, según el rubro. */
export function ejemplosDeCatalogo(tipo: TipoNegocio, tipoPersonalizado: string | null): EjemplosCatalogo {
  const belleza = { materiaPrima: 'Ej. Tinte', producto: 'Ej. Shampoo nutritivo', servicio: 'Ej. Corte de cabello' };
  const horno = { materiaPrima: 'Ej. Harina', producto: 'Ej. Croissant', servicio: 'Ej. Desayuno a domicilio' };
  const tienda = { materiaPrima: 'Ej. Tela o empaques', producto: 'Ej. Camiseta básica', servicio: 'Ej. Ajuste de prenda o envío' };
  switch (tipo) {
    case 'belleza': return belleza;
    case 'panaderia': return horno;
    case 'cafeteria': return { ...horno, materiaPrima: 'Ej. Café en grano' };
    case 'comida': return { materiaPrima: 'Ej. Arroz', producto: 'Ej. Almuerzo del día', servicio: 'Ej. Catering para eventos' };
    case 'ropa': case 'comercio': return tienda;
    default: return esRubroDeServicios(tipo, tipoPersonalizado)
      ? belleza
      : { materiaPrima: 'Ej. Insumo principal', producto: 'Ej. Tu producto más vendido', servicio: 'Ej. Instalación o envío' };
  }
}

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
