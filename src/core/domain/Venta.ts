import { Dinero } from './Dinero';

export class Venta {
  private constructor(
    readonly id: string,
    readonly concepto: string,
    readonly cantidad: number,
    readonly total: Dinero,
    readonly fecha: Date,
  ) {}

  static crear(datos: { id: string; concepto: string; cantidad: number; total: Dinero; fecha: Date }): Venta {
    const concepto = datos.concepto.trim();
    if (!concepto) throw new Error('Indica qué vendiste');
    if (!Number.isSafeInteger(datos.cantidad) || datos.cantidad < 1) throw new Error('La cantidad debe ser un entero mayor que cero');
    if (datos.total.centavos <= 0) throw new Error('El total debe ser mayor que cero');
    return new Venta(datos.id, concepto, datos.cantidad, datos.total, datos.fecha);
  }
}
