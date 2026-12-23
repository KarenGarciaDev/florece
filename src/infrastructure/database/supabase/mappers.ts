// Filas tal como se guardan (PostgreSQL y respaldo local comparten formato).
import { FuenteAuditoria, ResultadoBenford, Veredicto } from '../../../core/domain/AuditorBenfordService';
import { Extraccion } from '../../../core/domain/DatosSociales';
import { DistribucionBenford } from '../../../core/domain/DistribucionBenford';
import { Dinero } from '../../../core/domain/Dinero';
import { Gasto } from '../../../core/domain/Gasto';
import { CategoriaInventario, Inventario } from '../../../core/domain/Inventario';
import { Proveedor } from '../../../core/domain/Proveedor';
import { OrigenPerfil, PerfilBigFive, Puntajes } from '../../../core/domain/PerfilBigFive';
import { TipoNegocio, UsuarioNegocio } from '../../../core/domain/UsuarioNegocio';
import { Venta } from '../../../core/domain/Venta';

export interface NegocioRow {
  id: string;
  business_name: string;
  business_type: string;
  accepted_terms: boolean;
  tiktok_username: string | null;
  big_five: { origen: OrigenPerfil; puntajes: Puntajes | null } | null;
  tipo_negocio_otro?: string | null;
}
export interface VentaRow { id: string; negocio_id: string; concepto: string; cantidad: number; total_cents: number; created_at: string }
export interface GastoRow { id: string; negocio_id: string; concepto: string; total_cents: number; created_at: string }
export interface InventarioRow {
  id: string; negocio_id: string; nombre: string; categoria: string;
  cantidad: number; unidad: string; minimo: number; precio_cents?: number | null; updated_at?: string; es_servicio?: boolean;
}

export const NegocioMapper = {
  toDomain: (r: NegocioRow): UsuarioNegocio =>
    UsuarioNegocio.crear({
      id: r.id,
      nombre: r.business_name,
      tipoNegocio: r.business_type as TipoNegocio,
      aceptoTerminos: r.accepted_terms,
      perfilTikTok: r.tiktok_username,
      tipoPersonalizado: r.tipo_negocio_otro,
      bigFive: r.big_five ? PerfilBigFive.reconstruir(r.big_five.origen, r.big_five.puntajes) : undefined,
    }),
  toPersistence: (n: UsuarioNegocio): NegocioRow => ({
    id: n.id,
    business_name: n.nombre,
    business_type: n.tipoNegocio,
    accepted_terms: n.aceptoTerminos,
    tiktok_username: n.perfilTikTok,
    big_five: { origen: n.bigFive.origen, puntajes: n.bigFive.puntajes },
    // Solo cuando aplica: así el resto sigue guardando aunque falte la migración 004.
    ...(n.tipoPersonalizado ? { tipo_negocio_otro: n.tipoPersonalizado } : {}),
  }),
};

export const VentaMapper = {
  toDomain: (r: VentaRow): Venta =>
    Venta.crear({ id: r.id, concepto: r.concepto, cantidad: r.cantidad, total: Dinero.deCentavos(Number(r.total_cents)), fecha: new Date(r.created_at) }),
  toPersistence: (negocioId: string, v: Venta): VentaRow => ({
    id: v.id, negocio_id: negocioId, concepto: v.concepto, cantidad: v.cantidad, total_cents: v.total.centavos, created_at: v.fecha.toISOString(),
  }),
};

export const GastoMapper = {
  toDomain: (r: GastoRow): Gasto =>
    Gasto.crear({ id: r.id, concepto: r.concepto, total: Dinero.deCentavos(Number(r.total_cents)), fecha: new Date(r.created_at) }),
  toPersistence: (negocioId: string, g: Gasto): GastoRow => ({
    id: g.id, negocio_id: negocioId, concepto: g.concepto, total_cents: g.total.centavos, created_at: g.fecha.toISOString(),
  }),
};

export const InventarioMapper = {
  toDomain: (r: InventarioRow): Inventario =>
    Inventario.crear({
      id: r.id, nombre: r.nombre, categoria: r.categoria as CategoriaInventario,
      cantidad: Number(r.cantidad), unidad: r.unidad, minimo: Number(r.minimo),
      precio: r.precio_cents == null ? null : Dinero.deCentavos(Number(r.precio_cents)),
      fechaActualizacion: r.updated_at ? new Date(r.updated_at) : null,
      esServicio: r.es_servicio ?? false,
    }),
  toPersistence: (negocioId: string, i: Inventario): InventarioRow => ({
    id: i.id, negocio_id: negocioId, nombre: i.nombre, categoria: i.categoria, cantidad: i.cantidad, unidad: i.unidad, minimo: i.minimo, precio_cents: i.precio?.centavos ?? null,
    ...(i.fechaActualizacion ? { updated_at: i.fechaActualizacion.toISOString() } : {}),
    ...(i.esServicio ? { es_servicio: true } : {}),
  }),
};

export interface AuditoriaRow {
  fuente: string; muestra: number; observada: number[]; chi_cuadrado: number; desviacion_media: number; veredicto: string;
}

export const AuditoriaMapper = {
  toDomain: (r: AuditoriaRow): ResultadoBenford => ({
    fuente: r.fuente as FuenteAuditoria, muestra: r.muestra, observada: r.observada,
    esperada: DistribucionBenford.ESPERADA, chiCuadrado: Number(r.chi_cuadrado),
    desviacionMedia: Number(r.desviacion_media), veredicto: r.veredicto as Veredicto,
  }),
  toPersistence: (negocioId: string, a: ResultadoBenford) => ({
    negocio_id: negocioId, fuente: a.fuente, muestra: a.muestra, observada: a.observada,
    chi_cuadrado: a.chiCuadrado, desviacion_media: a.desviacionMedia, veredicto: a.veredicto,
  }),
};

export interface VideoRow {
  video_id: string; url: string; descripcion: string; vistas: number | null; me_gusta: number | null;
  comentarios: number | null; guardados: number | null; compartidos: number | null;
  hashtags: string[]; textos_comentarios: string[];
}
export interface ExtraccionRow {
  username: string; estado: string; modo: string; fuente: string; seguidores: number | null; seguidos: number | null;
  me_gusta_perfil: number | null; publicaciones_totales: number | null; capturado_el: string | null; created_at: string;
  nombre_mostrado?: string | null; avatar_url?: string | null;
}

export const ExtraccionMapper = {
  toDomain: (r: ExtraccionRow, videos: VideoRow[]): Extraccion => ({
    modo: r.modo as Extraccion['modo'],
    analizadoEl: new Date(r.created_at),
    datos: {
      usuario: r.username,
      nombre: r.nombre_mostrado ?? null,
      avatarUrl: r.avatar_url ?? null,
      seguidores: r.seguidores,
      seguidos: r.seguidos,
      meGustaPerfil: r.me_gusta_perfil,
      totalPublicaciones: r.publicaciones_totales,
      estado: r.estado as Extraccion['datos']['estado'],
      fuente: r.fuente,
      capturadoEl: new Date(r.capturado_el ?? r.created_at),
      publicaciones: videos.map((v) => ({
        videoId: v.video_id, url: v.url, descripcion: v.descripcion, vistas: v.vistas, meGusta: v.me_gusta,
        comentarios: v.comentarios, guardados: v.guardados, compartidos: v.compartidos,
        hashtags: v.hashtags, textosComentarios: v.textos_comentarios,
      })),
    },
  }),
  /** Parámetro de la función SQL guardar_extraccion_tiktok. */
  toPersistence: (negocioId: string, { datos, modo }: Extraccion) => ({
    negocio_id: negocioId,
    username: datos.usuario,
    estado: datos.estado,
    modo,
    motivo: null,
    fuente: datos.fuente,
    capturado_el: datos.capturadoEl.toISOString(),
    big_five: null, // la app guarda el perfil en `negocios`
    datos_crudos: {},
    perfil: {
      nombre: datos.nombre ?? null, avatar_url: datos.avatarUrl ?? null,
      seguidores: datos.seguidores, seguidos: datos.seguidos,
      me_gusta: datos.meGustaPerfil, publicaciones: datos.totalPublicaciones,
    },
    metricas_3v: {
      videos: datos.publicaciones.length,
      comentarios: datos.publicaciones.reduce((s, p) => s + p.textosComentarios.length, 0),
      duracion_ms: 0,
      tipos_de_dato: ['perfil', ...(datos.publicaciones.length ? ['metricas'] : [])],
    },
    videos: datos.publicaciones.map((p): VideoRow => ({
      video_id: p.videoId, url: p.url, descripcion: p.descripcion, vistas: p.vistas, me_gusta: p.meGusta,
      comentarios: p.comentarios, guardados: p.guardados, compartidos: p.compartidos,
      hashtags: [...p.hashtags], textos_comentarios: [...p.textosComentarios],
    })),
  }),
};

export interface ProveedorRow { id: string; negocio_id: string; nombre: string; insumo: string; telefono: string; notas: string; dia_visita?: string; monto_pagar_cents?: number }

export const ProveedorMapper = {
  toDomain: (r: ProveedorRow): Proveedor => Proveedor.crear({
    ...r, diaVisita: r.dia_visita, montoPagar: Dinero.deCentavos(Number(r.monto_pagar_cents ?? 0)),
  }),
  toPersistence: (negocioId: string, p: Proveedor): ProveedorRow => ({
    id: p.id, negocio_id: negocioId, nombre: p.nombre, insumo: p.insumo, telefono: p.telefono, notas: p.notas,
    dia_visita: p.diaVisita, monto_pagar_cents: p.montoPagar.centavos,
  }),
};
