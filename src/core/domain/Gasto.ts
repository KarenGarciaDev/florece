import { Dinero } from './Dinero';

export class Gasto {
  private constructor(
    readonly id: string,
    readonly concepto: string,
    readonly total: Dinero,
    readonly fecha: Date,
  ) {}

  /** Regla para gastos nuevos; los ya guardados se siguen leyendo. */
  static validarConcepto(concepto: string): void {
    if ((concepto.match(/[a-záéíóúüñ]/gi)?.length ?? 0) < 3) {
      throw new Error('Describe el gasto con al menos 3 letras');
    }
  }

  static crear(datos: { id: string; concepto: string; total: Dinero; fecha: Date }): Gasto {
    const concepto = datos.concepto.trim();
    if (!concepto) throw new Error('Indica en qué gastaste');
    if (datos.total.centavos <= 0) throw new Error('El total debe ser mayor que cero');
    return new Gasto(datos.id, concepto, datos.total, datos.fecha);
  }
}
