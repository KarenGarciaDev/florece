/** A quién compra el negocio. */
export class Proveedor {
  private constructor(
    readonly id: string,
    readonly nombre: string,
    readonly insumo: string,
    readonly telefono: string,
    readonly notas: string,
  ) {}

  static crear(datos: { id: string; nombre: string; insumo: string; telefono?: string; notas?: string }): Proveedor {
    const nombre = datos.nombre.trim();
    const insumo = datos.insumo.trim();
    const telefono = (datos.telefono ?? '').trim();
    if (!nombre) throw new Error('Escribe el nombre del proveedor');
    if (!insumo) throw new Error('Indica qué te provee');
    if (telefono && !/^\+?[\d\s()-]{6,20}$/.test(telefono)) throw new Error('El teléfono no es válido');
    return new Proveedor(datos.id, nombre, insumo, telefono, (datos.notas ?? '').trim());
  }
}
