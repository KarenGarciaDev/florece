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
  NegocioMapper, NegocioRow, ProveedorMapper, ProveedorRow, VentaMapper, VentaRow,
} from '../supabase/mappers';
import { CLAVE_ACTIVO, KeyValueStore } from './KeyValueStore';

const CLAVE = 'florece:';

export class LocalNegocioRepository implements NegocioRepository {
  private cola: Promise<unknown> = Promise.resolve();

  constructor(private readonly store: KeyValueStore) {}

  private async filas(): Promise<NegocioRow[]> {
    const raw = await this.store.getItem(CLAVE + 'negocios');
    if (raw) return JSON.parse(raw);
    // Versiones anteriores guardaban un solo negocio.
    const anterior = await this.store.getItem(CLAVE + 'negocio');
    return anterior ? [JSON.parse(anterior)] : [];
  }

  async obtener(): Promise<UsuarioNegocio | null> {
    const activo = await this.store.getItem(CLAVE_ACTIVO);
    if (activo === '') return null;
    const filas = await this.filas();
    // Sin marca: instalación anterior con un único negocio.
    const fila = activo === null ? (await this.store.getItem(CLAVE + 'negocio')) && filas[0] : filas.find((f) => f.id === activo);
    return fila ? NegocioMapper.toDomain(fila) : null;
  }

  async listar(): Promise<UsuarioNegocio[]> {
    return (await this.filas()).map(NegocioMapper.toDomain);
  }

  guardar(negocio: UsuarioNegocio): Promise<void> {
    const tarea = this.cola.then(async () => {
      const fila = NegocioMapper.toPersistence(negocio);
      const filas = await this.filas();
      const nuevas = filas.some((f) => f.id === fila.id) ? filas.map((f) => (f.id === fila.id ? fila : f)) : [...filas, fila];
      await this.store.setItem(CLAVE + 'negocios', JSON.stringify(nuevas));
    });
    this.cola = tarea.catch(() => undefined);
    return tarea;
  }

  activar(negocioId: string) {
    return this.store.setItem(CLAVE_ACTIVO, negocioId);
  }

  desactivar() {
    return this.store.setItem(CLAVE_ACTIVO, '');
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
