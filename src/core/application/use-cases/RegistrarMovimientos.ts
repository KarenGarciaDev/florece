import { Dinero } from '../../domain/Dinero';
import { Gasto } from '../../domain/Gasto';
import { Inventario } from '../../domain/Inventario';
import { Venta } from '../../domain/Venta';
import { MovimientoRepository } from '../../ports/MovimientoRepository';
import { GastoDTO, InventarioDTO, VentaDTO } from '../dtos';
import { GenerarId } from '../id';
import { SincronizarAuditoriasUseCase } from './SincronizarAuditoriasUseCase';

/** El movimiento ya está guardado: un fallo aquí no debe hacer que se registre dos veces. */
async function auditar(auditorias: SincronizarAuditoriasUseCase | undefined, negocioId: string) {
  await auditorias?.ejecutar(negocioId).catch(() => undefined);
}

export class RegistrarVentaUseCase {
  // En cola: dos ventas seguidas no deben leer el mismo stock.
  private cola: Promise<unknown> = Promise.resolve();

  constructor(
    private readonly movimientos: MovimientoRepository,
    private readonly generarId: GenerarId,
    private readonly auditorias?: SincronizarAuditoriasUseCase,
  ) {}

  ejecutar(negocioId: string, dto: VentaDTO): Promise<Venta> {
    const tarea = this.cola.then(() => this.registrar(negocioId, dto));
    this.cola = tarea.catch(() => undefined);
    return tarea;
  }

  private async registrar(negocioId: string, dto: VentaDTO): Promise<Venta> {
    const producto = (await this.movimientos.listarInventario(negocioId)).find((i) => i.id === dto.productoId);
    if (!producto) throw new Error('Selecciona un producto registrado en Inventario');
    const { total, restante } = producto.vender(dto.cantidad);
    const venta = Venta.crear({
      id: this.generarId(), concepto: producto.nombre, cantidad: dto.cantidad, total, fecha: new Date(),
    });
    // Primero el stock: si la venta no se guarda, se repone y puede reintentarse sin duplicar.
    const llevaStock = !producto.esServicio;
    if (llevaStock) await this.movimientos.guardarInventario(negocioId, restante);
    try {
      await this.movimientos.guardarVenta(negocioId, venta);
    } catch (e) {
      if (llevaStock) await this.movimientos.guardarInventario(negocioId, producto).catch(() => undefined);
      throw e;
    }
    await auditar(this.auditorias, negocioId);
    return venta;
  }
}

export class RegistrarGastoUseCase {
  constructor(
    private readonly movimientos: MovimientoRepository,
    private readonly generarId: GenerarId,
    private readonly auditorias?: SincronizarAuditoriasUseCase,
  ) {}

  async ejecutar(negocioId: string, dto: GastoDTO): Promise<Gasto> {
    Gasto.validarConcepto(dto.concepto);
    const gasto = Gasto.crear({
      id: this.generarId(), concepto: dto.concepto, total: Dinero.desdeTexto(dto.total), fecha: new Date(),
    });
    await this.movimientos.guardarGasto(negocioId, gasto);
    await auditar(this.auditorias, negocioId);
    return gasto;
  }
}

/** Registra un ingreso: si el nombre ya existe, suma al stock en lugar de crear otra fila. */
export class GuardarInventarioUseCase {
  // En cola: dos ingresos seguidos no deben leer el mismo stock.
  private cola: Promise<unknown> = Promise.resolve();

  constructor(
    private readonly movimientos: MovimientoRepository,
    private readonly generarId: GenerarId,
    private readonly auditorias?: SincronizarAuditoriasUseCase,
  ) {}

  ejecutar(negocioId: string, dto: InventarioDTO): Promise<Inventario> {
    const tarea = this.cola.then(() => this.ingresar(negocioId, dto));
    this.cola = tarea.catch(() => undefined);
    return tarea;
  }

  private async ingresar(negocioId: string, dto: InventarioDTO): Promise<Inventario> {
    const clave = Inventario.claveNombre(dto.nombre);
    const previo = (await this.movimientos.listarInventario(negocioId)).find(
      (i) => i.categoria === dto.categoria && Inventario.claveNombre(i.nombre) === clave,
    );
    const esServicio = dto.categoria === 'producto' && !!dto.esServicio;
    if (previo && previo.esServicio !== esServicio) {
      throw new Error(`${previo.nombre} ya está registrado como ${previo.esServicio ? 'servicio' : 'producto físico'}`);
    }
    const unidad = esServicio ? '' : dto.unidad.trim();
    if (previo && unidad && unidad.toLowerCase() !== previo.unidad.toLowerCase()) {
      throw new Error(`${previo.nombre} se registra en ${previo.unidad}: usa esa unidad o deja el campo vacío`);
    }
    let precio: Dinero | null = null;
    if (dto.categoria === 'producto') {
      precio = dto.precio?.trim() ? Dinero.desdeTexto(dto.precio) : previo?.precio ?? null;
      if (!precio) throw new Error(`Escribe el precio unitario del ${esServicio ? 'servicio' : 'producto'}`);
    }
    // Se valida lo ingresado antes de sumarlo: un ingreso nunca resta.
    if (!esServicio && (!Number.isFinite(dto.cantidad) || dto.cantidad < 0)) throw new Error('Escribe la cantidad que ingresa');
    const item = Inventario.crear({
      id: previo?.id ?? this.generarId(),
      nombre: previo?.nombre ?? dto.nombre,
      categoria: dto.categoria,
      cantidad: esServicio ? 0 : Math.round(((previo?.cantidad ?? 0) + dto.cantidad) * 1000) / 1000,
      unidad: previo?.unidad ?? unidad,
      minimo: dto.minimo ?? previo?.minimo ?? 0,
      precio,
      esServicio,
      fechaActualizacion: new Date(),
    });
    await this.movimientos.guardarInventario(negocioId, item);
    await auditar(this.auditorias, negocioId);
    return item;
  }
}
