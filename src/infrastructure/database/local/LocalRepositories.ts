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
import {
  AuditoriaMapper, AuditoriaRow, GastoMapper, GastoRow, InventarioMapper, InventarioRow,
  NegocioMapper, ProveedorMapper, ProveedorRow, VentaMapper, VentaRow,
} from '../supabase/mappers';
import { KeyValueStore } from './KeyValueStore';

const CLAVE = 'florece:';

export class LocalNegocioRepository implements NegocioRepository {
  constructor(private readonly store: KeyValueStore) {}

  async obtener(): Promise<UsuarioNegocio | null> {
    const raw = await this.store.getItem(CLAVE + 'negocio');
    return raw ? NegocioMapper.toDomain(JSON.parse(raw)) : null;
  }

  async guardar(negocio: UsuarioNegocio): Promise<void> {
    await this.store.setItem(CLAVE + 'negocio', JSON.stringify(NegocioMapper.toPersistence(negocio)));
  }

  async cerrarSesion(): Promise<void> {
    await this.store.removeItem(CLAVE + 'negocio');
  }
}

export class LocalMovimientoRepository implements MovimientoRepository, ProveedorRepository {
  // Encadena las escrituras para que dos guardados seguidos no se pisen.
  private cola: Promise<unknown> = Promise.resolve();

  constructor(private readonly store: KeyValueStore) {}

  private async filas<T>(tabla: string): Promise<T[]> {
    const raw = await this.store.getItem(CLAVE + tabla);
    return raw ? (JSON.parse(raw) as T[]) : [];
  }

  private upsert<T extends { id: string }>(tabla: string, fila: T): Promise<void> {
    const tarea = this.cola.then(async () => {
      const filas = (await this.filas<T>(tabla)).filter((f) => f.id !== fila.id);
      await this.store.setItem(CLAVE + tabla, JSON.stringify([...filas, fila]));
    });
    this.cola = tarea.catch(() => undefined);
    return tarea;
  }

  async listar(negocioId: string): Promise<Proveedor[]> {
    return (await this.filas<ProveedorRow>('proveedores')).filter((f) => f.negocio_id === negocioId).map(ProveedorMapper.toDomain);
  }
  guardar(negocioId: string, proveedor: Proveedor) {
    return this.upsert('proveedores', ProveedorMapper.toPersistence(negocioId, proveedor));
  }

  async listarVentas(negocioId: string): Promise<Venta[]> {
    return (await this.filas<VentaRow>('ventas')).filter((f) => f.negocio_id === negocioId).map(VentaMapper.toDomain);
  }
  guardarVenta(negocioId: string, venta: Venta) {
    return this.upsert('ventas', VentaMapper.toPersistence(negocioId, venta));
  }
  async listarGastos(negocioId: string): Promise<Gasto[]> {
    return (await this.filas<GastoRow>('gastos')).filter((f) => f.negocio_id === negocioId).map(GastoMapper.toDomain);
  }
  guardarGasto(negocioId: string, gasto: Gasto) {
    return this.upsert('gastos', GastoMapper.toPersistence(negocioId, gasto));
  }
  async listarInventario(negocioId: string): Promise<Inventario[]> {
    return (await this.filas<InventarioRow>('inventario')).filter((f) => f.negocio_id === negocioId).map(InventarioMapper.toDomain);
  }
  guardarInventario(negocioId: string, item: Inventario) {
    return this.upsert('inventario', InventarioMapper.toPersistence(negocioId, item));
  }
  async listarAuditorias(negocioId: string): Promise<ResultadoBenford[]> {
    return (await this.filas<AuditoriaRow & { id: string; negocio_id: string }>('auditorias'))
      .filter((f) => f.negocio_id === negocioId)
      .map(AuditoriaMapper.toDomain);
  }
  guardarAuditoria(negocioId: string, resultado: ResultadoBenford) {
    return this.upsert('auditorias', { id: `${negocioId}:${resultado.fuente}`, ...AuditoriaMapper.toPersistence(negocioId, resultado) });
  }
}

export class LocalExtraccionRepository implements ExtraccionRepository {
  constructor(private readonly store: KeyValueStore) {}

  async ultima(negocioId: string): Promise<Extraccion | null> {
    const raw = await this.store.getItem(`${CLAVE}extraccion:${negocioId}`);
    if (!raw) return null;
    const e = JSON.parse(raw);
    return { ...e, analizadoEl: new Date(e.analizadoEl), datos: { ...e.datos, capturadoEl: new Date(e.datos.capturadoEl) } };
  }

  async guardar(negocioId: string, extraccion: Extraccion): Promise<void> {
    await this.store.setItem(`${CLAVE}extraccion:${negocioId}`, JSON.stringify(extraccion));
  }
}
