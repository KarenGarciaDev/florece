import { Dinero } from './Dinero';

export type CategoriaInventario = 'materia_prima' | 'producto';

/** Existencia de una materia prima o producto. Solo los productos se venden. */
export class Inventario {
  private constructor(
    readonly id: string,
    readonly nombre: string,
    readonly categoria: CategoriaInventario,
    readonly cantidad: number,
    readonly unidad: string,
    readonly minimo: number,
    readonly precio: Dinero | null,
    /** Fecha del último ingreso; null en registros antiguos. */
    readonly fechaActualizacion: Date | null,
  ) {}

  static crear(datos: {
    id: string; nombre: string; categoria: CategoriaInventario;
    cantidad: number; unidad: string; minimo: number; precio?: Dinero | null; fechaActualizacion?: Date | null;
  }): Inventario {
    const nombre = datos.nombre.trim();
    if (!nombre) throw new Error('Escribe el nombre');
    for (const valor of [datos.cantidad, datos.minimo]) {
      if (!Number.isFinite(valor) || valor < 0) throw new Error('Las cantidades no pueden ser negativas');
    }
    const precio = datos.precio ?? null;
    if (precio && precio.centavos <= 0) throw new Error('El precio debe ser mayor que cero');
    return new Inventario(datos.id, nombre, datos.categoria, datos.cantidad, datos.unidad.trim() || 'u', datos.minimo, precio, datos.fechaActualizacion ?? null);
  }

  /** Dos nombres son el mismo sin importar mayúsculas ni espacios. */
  static claveNombre(nombre: string): string {
    return nombre.toLowerCase().replace(/\s+/g, '');
  }

  get bajoMinimo(): boolean {
    return this.cantidad <= this.minimo;
  }

  /** Unidades enteras que se pueden vender. */
  get disponible(): number {
    return Math.floor(this.cantidad);
  }

  /** Calcula el total y devuelve el producto con el stock ya descontado. */
  vender(cantidad: number): { total: Dinero; restante: Inventario } {
    if (this.categoria !== 'producto') throw new Error('Solo se pueden vender productos');
    if (!this.precio) throw new Error(`Define el precio de ${this.nombre} en Inventario`);
    if (!Number.isSafeInteger(cantidad) || cantidad < 1) throw new Error('La cantidad debe ser un entero mayor que cero');
    if (cantidad > this.disponible) throw new Error(`Solo hay ${this.disponible} de ${this.nombre}`);
    return {
      total: this.precio.multiplicar(cantidad),
      restante: Inventario.crear({ ...this, cantidad: this.cantidad - cantidad }),
    };
  }
}
