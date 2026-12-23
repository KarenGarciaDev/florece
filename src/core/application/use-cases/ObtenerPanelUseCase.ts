import { avisoDeContenido, generarAlertas } from '../../domain/Alerta';
import { AuditorBenfordService } from '../../domain/AuditorBenfordService';
import { Dinero } from '../../domain/Dinero';
import { Venta } from '../../domain/Venta';
import { ExtraccionRepository } from '../../ports/ExtraccionRepository';
import { MovimientoRepository } from '../../ports/MovimientoRepository';
import { ProveedorRepository } from '../../ports/ProveedorRepository';
import { PanelNegocio, Periodo } from '../dtos';

export function inicioDelPeriodo(periodo: Periodo, ahora: Date): Date {
  const inicio = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate());
  if (periodo === 'semana') inicio.setDate(inicio.getDate() - 6);
  if (periodo === 'mes') inicio.setDate(1);
  if (periodo === 'anio') inicio.setMonth(0, 1);
  return inicio;
}

function masVendidos(ventas: Venta[]): PanelNegocio['masVendidos'] {
  const grupos = new Map<string, { concepto: string; unidades: number; total: Dinero }>();
  for (const v of ventas) {
    const clave = v.concepto.toLowerCase();
    const previo = grupos.get(clave) ?? { concepto: v.concepto, unidades: 0, total: Dinero.cero() };
    grupos.set(clave, { concepto: previo.concepto, unidades: previo.unidades + v.cantidad, total: previo.total.sumar(v.total) });
  }
  return [...grupos.values()].sort((a, b) => b.unidades - a.unidades).slice(0, 3);
}

export class ObtenerPanelUseCase {
  constructor(
    private readonly movimientos: MovimientoRepository,
    private readonly auditor: AuditorBenfordService,
    private readonly proveedores?: ProveedorRepository,
    private readonly extracciones?: ExtraccionRepository,
  ) {}

  async ejecutar(negocioId: string, periodo: Periodo, ahora = new Date()): Promise<PanelNegocio> {
    const [todasVentas, todosGastos, inventario, proveedores, extraccion] = await Promise.all([
      this.movimientos.listarVentas(negocioId),
      this.movimientos.listarGastos(negocioId),
      this.movimientos.listarInventario(negocioId),
      // Los avisos de pago no deben impedir ver el panel.
      this.proveedores?.listar(negocioId).catch(() => []) ?? [],
      this.extracciones?.ultima(negocioId).catch(() => null) ?? null,
    ]);
    const desde = inicioDelPeriodo(periodo, ahora);
    const ventas = todasVentas.filter((v) => v.fecha >= desde).sort((a, b) => +b.fecha - +a.fecha);
    const gastos = todosGastos.filter((g) => g.fecha >= desde).sort((a, b) => +b.fecha - +a.fecha);
    const totalVentas = ventas.reduce((s, v) => s.sumar(v.total), Dinero.cero());
    const totalGastos = gastos.reduce((s, g) => s.sumar(g.total), Dinero.cero());
    // La auditoría usa todo el historial: Benford necesita muestra amplia.
    const auditorias = this.auditar(todasVentas.map((v) => v.total.centavos), todosGastos.map((g) => g.total.centavos), inventario.filter((i) => !i.esServicio).map((i) => i.cantidad));
    const hoy = inicioDelPeriodo('hoy', ahora);
    const sumarDesdeHoy = (filas: readonly { fecha: Date; total: Dinero }[]) =>
      filas.filter((f) => f.fecha >= hoy).reduce((s, f) => s.sumar(f.total), Dinero.cero());
    const gananciaHoy = sumarDesdeHoy(todasVentas).restar(sumarDesdeHoy(todosGastos));
    const ranking = masVendidos(ventas);
    const novedad = avisoDeContenido(negocioId, extraccion);
    return {
      ventas, gastos, inventario, totalVentas, totalGastos,
      ganancia: totalVentas.restar(totalGastos),
      topProducto: ranking[0] ?? null,
      masVendidos: ranking,
      auditorias,
      alertas: [...generarAlertas({ inventario, gananciaHoy, proveedores, ahora }), ...(novedad ? [novedad] : [])],
    };
  }

  private auditar(ventas: number[], gastos: number[], inventario: number[]) {
    return [
      this.auditor.auditar('ventas', ventas),
      this.auditor.auditar('gastos', gastos),
      this.auditor.auditar('inventario', inventario),
    ];
  }
}
