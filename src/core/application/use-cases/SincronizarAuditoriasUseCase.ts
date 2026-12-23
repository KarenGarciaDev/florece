import { AuditorBenfordService, FuenteAuditoria, ResultadoBenford } from '../../domain/AuditorBenfordService';
import { MovimientoRepository } from '../../ports/MovimientoRepository';

/** Recalcula la auditoría Benford y guarda solo lo que cambió. */
export class SincronizarAuditoriasUseCase {
  private cola: Promise<unknown> = Promise.resolve();

  constructor(private readonly movimientos: MovimientoRepository, private readonly auditor: AuditorBenfordService) {}

  /** En cola para no guardar dos veces el mismo resultado. */
  ejecutar(negocioId: string): Promise<ResultadoBenford[]> {
    const tarea = this.cola.then(() => this.sincronizar(negocioId));
    this.cola = tarea.catch(() => undefined);
    return tarea;
  }

  private async sincronizar(negocioId: string): Promise<ResultadoBenford[]> {
    const [ventas, gastos, inventario, guardadas] = await Promise.all([
      this.movimientos.listarVentas(negocioId),
      this.movimientos.listarGastos(negocioId),
      this.movimientos.listarInventario(negocioId),
      this.movimientos.listarAuditorias(negocioId),
    ]);
    const valores: Record<FuenteAuditoria, number[]> = {
      ventas: ventas.map((v) => v.total.centavos),
      gastos: gastos.map((g) => g.total.centavos),
      inventario: inventario.filter((i) => !i.esServicio).map((i) => i.cantidad),
    };
    const resultados: ResultadoBenford[] = [];
    for (const fuente of Object.keys(valores) as FuenteAuditoria[]) {
      const actual = this.auditor.auditar(fuente, valores[fuente]);
      const previa = guardadas.find((a) => a.fuente === fuente);
      const cambio = previa
        ? previa.muestra !== actual.muestra || Math.abs(previa.chiCuadrado - actual.chiCuadrado) > 1e-6
        : actual.muestra > 0;
      if (cambio) await this.movimientos.guardarAuditoria(negocioId, actual);
      resultados.push(actual);
    }
    return resultados;
  }
}
