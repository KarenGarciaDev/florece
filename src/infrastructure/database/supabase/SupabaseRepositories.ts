import { ResultadoBenford } from '../../../core/domain/AuditorBenfordService';
import { Extraccion } from '../../../core/domain/DatosSociales';
import { Proveedor } from '../../../core/domain/Proveedor';
import { ProveedorRepository } from '../../../core/ports/ProveedorRepository';
import { Gasto } from '../../../core/domain/Gasto';
import { Inventario } from '../../../core/domain/Inventario';
import { UsuarioNegocio } from '../../../core/domain/UsuarioNegocio';
import { Venta } from '../../../core/domain/Venta';
import { ExtraccionRepository } from '../../../core/ports/ExtraccionRepository';
import { MovimientoRepository } from '../../../core/ports/MovimientoRepository';
import { NegocioRepository } from '../../../core/ports/NegocioRepository';
import { RecuperacionPort } from '../../../core/ports/RecuperacionPort';
import { CLAVE_ACTIVO, KeyValueStore } from '../local/KeyValueStore';
import { ConSesion } from './client';
import { AuditoriaMapper, ExtraccionMapper, GastoMapper, InventarioMapper, NegocioMapper, ProveedorMapper, VentaMapper } from './mappers';

function verificar(error: { message: string } | null) {
  if (error) throw new Error(`Supabase: ${error.message}`);
}

export class SupabaseNegocioRepository implements NegocioRepository {
  // Cuál está activo es una preferencia del dispositivo; la sesión anónima no se cierra,
  // porque sin usuario y contraseña no habría forma de recuperar los datos.
  constructor(private readonly db: ConSesion, private readonly store: KeyValueStore) {}

  async obtener(): Promise<UsuarioNegocio | null> {
    const activo = await this.store.getItem(CLAVE_ACTIVO);
    if (activo === '') return null;
    const negocios = await this.listar();
    return negocios.find((n) => n.id === activo) ?? negocios[0] ?? null;
  }

  async listar(): Promise<UsuarioNegocio[]> {
    const { data, error } = await (await this.db()).from('negocios').select('*').order('created_at', { ascending: false });
    verificar(error);
    return (data ?? []).map(NegocioMapper.toDomain);
  }

  async guardar(negocio: UsuarioNegocio): Promise<void> {
    const { error } = await (await this.db()).from('negocios').upsert(NegocioMapper.toPersistence(negocio));
    verificar(error);
  }

  activar(negocioId: string) {
    return this.store.setItem(CLAVE_ACTIVO, negocioId);
  }

  desactivar() {
    return this.store.setItem(CLAVE_ACTIVO, '');
  }
}

export class SupabaseMovimientoRepository implements MovimientoRepository, ProveedorRepository {
  constructor(private readonly db: ConSesion) {}

  private async listarTabla(tabla: string, negocioId: string) {
    const { data, error } = await (await this.db()).from(tabla).select('*').eq('negocio_id', negocioId);
    verificar(error);
    return data ?? [];
  }

  private async upsert(tabla: string, fila: object) {
    const { error } = await (await this.db()).from(tabla).upsert(fila);
    verificar(error);
  }

  async listar(negocioId: string): Promise<Proveedor[]> {
    return (await this.listarTabla('proveedores', negocioId)).map(ProveedorMapper.toDomain);
  }
  guardar(negocioId: string, proveedor: Proveedor) {
    return this.upsert('proveedores', ProveedorMapper.toPersistence(negocioId, proveedor));
  }

  async listarVentas(negocioId: string): Promise<Venta[]> {
    return (await this.listarTabla('ventas', negocioId)).map(VentaMapper.toDomain);
  }
  guardarVenta(negocioId: string, venta: Venta) {
    return this.upsert('ventas', VentaMapper.toPersistence(negocioId, venta));
  }
  async listarGastos(negocioId: string): Promise<Gasto[]> {
    return (await this.listarTabla('gastos', negocioId)).map(GastoMapper.toDomain);
  }
  guardarGasto(negocioId: string, gasto: Gasto) {
    return this.upsert('gastos', GastoMapper.toPersistence(negocioId, gasto));
  }
  async listarInventario(negocioId: string): Promise<Inventario[]> {
    return (await this.listarTabla('inventario', negocioId)).map(InventarioMapper.toDomain);
  }
  guardarInventario(negocioId: string, item: Inventario) {
    return this.upsert('inventario', InventarioMapper.toPersistence(negocioId, item));
  }
  async listarAuditorias(negocioId: string): Promise<ResultadoBenford[]> {
    const filas = await Promise.all(['ventas', 'gastos', 'inventario'].map(async (fuente) => {
      const { data, error } = await (await this.db()).from('auditorias_benford').select('*')
        .eq('negocio_id', negocioId).eq('fuente', fuente).order('created_at', { ascending: false }).limit(1);
      verificar(error);
      return data ?? [];
    }));
    return filas.flat().map(AuditoriaMapper.toDomain);
  }
  guardarAuditoria(negocioId: string, resultado: ResultadoBenford) {
    return this.upsert('auditorias_benford', AuditoriaMapper.toPersistence(negocioId, resultado));
  }
}

export class SupabaseExtraccionRepository implements ExtraccionRepository {
  constructor(private readonly db: ConSesion) {}

  async ultima(negocioId: string): Promise<Extraccion | null> {
    const db = await this.db();
    const { data, error } = await db.from('tiktok_extracciones').select('*')
      .eq('negocio_id', negocioId).neq('modo', 'ninguno')
      .order('created_at', { ascending: false }).limit(1).maybeSingle();
    verificar(error);
    if (!data) return null;
    const videos = await db.from('tiktok_videos').select('*').eq('extraccion_id', data.id);
    verificar(videos.error);
    return ExtraccionMapper.toDomain(data, videos.data ?? []);
  }

  async guardar(negocioId: string, extraccion: Extraccion, yaPersistida: boolean): Promise<void> {
    if (yaPersistida) return;
    const { error } = await (await this.db()).rpc('guardar_extraccion_tiktok', {
      p: ExtraccionMapper.toPersistence(negocioId, extraccion),
    });
    verificar(error);
  }
}

/** Funciones SQL de la migración 006; el detalle técnico no llega al usuario. */
export class SupabaseRecuperacion implements RecuperacionPort {
  constructor(private readonly db: ConSesion) {}

  private async llamar(funcion: string, parametros: object): Promise<string | null> {
    const { data, error } = await (await this.db()).rpc(funcion, parametros);
    if (error) {
      console.warn('Recuperación:', error.message);
      throw new Error('No pudimos completar la recuperación en este momento, inténtalo más tarde.');
    }
    return data as string | null;
  }

  async crearCodigo(negocioId: string): Promise<string> {
    return (await this.llamar('crear_codigo_recuperacion', { p_negocio: negocioId }))!;
  }

  recuperar(nombre: string, codigo: string) {
    return this.llamar('recuperar_negocio', { p_nombre: nombre, p_codigo: codigo });
  }
}
