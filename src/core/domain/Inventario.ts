import { Dinero } from './Dinero';

export type CategoriaInventario = 'materia_prima' | 'producto';

/** Materia prima, producto o servicio. Solo productos y servicios se venden. */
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
    /** Un servicio se vende pero no tiene stock. */
    readonly esServicio: boolean,
  ) {}

  static crear(datos: {
    id: string; nombre: string; categoria: CategoriaInventario;
    cantidad: number; unidad: string; minimo: number; precio?: Dinero | null; fechaActualizacion?: Date | null; esServicio?: boolean;
  }): Inventario {
    const nombre = datos.nombre.trim();
    if (!nombre) throw new Error('Escribe el nombre');
    const esServicio = datos.esServicio ?? false;
    if (esServicio && datos.categoria !== 'producto') throw new Error('Un servicio no puede ser materia prima');
    const cantidad = esServicio ? 0 : datos.cantidad;
    const minimo = esServicio ? 0 : datos.minimo;
    for (const valor of [cantidad, minimo]) {
      if (!Number.isFinite(valor) || valor < 0) throw new Error('Las cantidades no pueden ser negativas');
    }
    const precio = datos.precio ?? null;
    if (precio && precio.centavos <= 0) throw new Error('El precio debe ser mayor que cero');
    return new Inventario(datos.id, nombre, datos.categoria, cantidad, datos.unidad.trim() || 'u', minimo, precio, datos.fechaActualizacion ?? null, esServicio);
  }

  /** Dos nombres son el mismo sin importar mayúsculas ni espacios. */
  static claveNombre(nombre: string): string {
    return nombre.toLowerCase().replace(/\s+/g, '');
  }

  get bajoMinimo(): boolean {
    return !this.esServicio && this.cantidad <= this.minimo;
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
    const total = this.precio.multiplicar(cantidad);
    if (this.esServicio) return { total, restante: this };
    if (cantidad > this.disponible) throw new Error(`Solo hay ${this.disponible} de ${this.nombre}`);
    return { total, restante: Inventario.crear({ ...this, cantidad: this.cantidad - cantidad }) };
  }
}
