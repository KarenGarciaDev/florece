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
    await this.movimientos.guardarInventario(negocioId, restante);
    try {
      await this.movimientos.guardarVenta(negocioId, venta);
    } catch (e) {
      await this.movimientos.guardarInventario(negocioId, producto).catch(() => undefined);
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
    const gasto = Gasto.crear({
      id: this.generarId(), concepto: dto.concepto, total: Dinero.desdeTexto(dto.total), fecha: new Date(),
    });
    await this.movimientos.guardarGasto(negocioId, gasto);
    await auditar(this.auditorias, negocioId);
    return gasto;
  }
}

export class GuardarInventarioUseCase {
  constructor(
    private readonly movimientos: MovimientoRepository,
    private readonly generarId: GenerarId,
    private readonly auditorias?: SincronizarAuditoriasUseCase,
  ) {}

  async ejecutar(negocioId: string, dto: InventarioDTO): Promise<Inventario> {
    const existentes = await this.movimientos.listarInventario(negocioId);
    const previo = existentes.find(
      (i) => i.categoria === dto.categoria && i.nombre.toLowerCase() === dto.nombre.trim().toLowerCase(),
    );
    if (dto.categoria === 'producto' && !dto.precio?.trim()) throw new Error('Escribe el precio unitario del producto');
    const item = Inventario.crear({
      ...dto,
      id: previo?.id ?? this.generarId(),
      precio: dto.categoria === 'producto' ? Dinero.desdeTexto(dto.precio!) : null,
    });
    await this.movimientos.guardarInventario(negocioId, item);
    await auditar(this.auditorias, negocioId);
    return item;
  }
}
