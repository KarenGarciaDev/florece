import { etiquetaNegocio, UsuarioNegocio } from '../../domain/UsuarioNegocio';
import { ProveedorRepository } from '../../ports/ProveedorRepository';
import { AsistenteIAPort } from '../../ports/AsistenteIAPort';
import { ObtenerPanelUseCase } from './ObtenerPanelUseCase';
import { SincronizarAuditoriasUseCase } from './SincronizarAuditoriasUseCase';

export class ConsultarAsistenteUseCase {
  constructor(
    private readonly asistente: AsistenteIAPort,
    private readonly panel: ObtenerPanelUseCase,
    private readonly auditorias: SincronizarAuditoriasUseCase,
    private readonly proveedores?: ProveedorRepository,
  ) {}

  async ejecutar(negocio: UsuarioNegocio, pregunta: string): Promise<string> {
    if (!pregunta.trim()) throw new Error('Escribe tu pregunta');
    const panel = await this.panel.ejecutar(negocio.id, 'hoy');
    const masVendido = (await this.panel.ejecutar(negocio.id, 'mes')).topProducto;
    // Contexto Benford tal como queda en la base; si falla, el calculado al momento.
    const auditorias = await this.auditorias.ejecutar(negocio.id).catch(() => panel.auditorias);
    const proveedores = (await this.proveedores?.listar(negocio.id).catch(() => [])) ?? [];
    return this.asistente.responder(pregunta.trim(), {
      nombreNegocio: negocio.nombre,
      tipoNegocio: negocio.tipoNegocio,
      rubro: etiquetaNegocio(negocio),
      ventasHoy: panel.totalVentas.formatear(),
      gastosHoy: panel.totalGastos.formatear(),
      gananciaHoy: panel.ganancia.formatear(),
      ...(masVendido ? { masVendido: { concepto: masVendido.concepto, unidades: masVendido.unidades } } : {}),
      porReponer: panel.inventario.filter((i) => i.bajoMinimo).map((i) => i.nombre),
      auditorias,
      proveedores: proveedores.map((p) => `${p.nombre} (${p.insumo})`),
      ...(negocio.bigFive.puntajes ? { bigFive: negocio.bigFive } : {}),
    });
  }
}
