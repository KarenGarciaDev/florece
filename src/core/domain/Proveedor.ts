import { Dinero } from './Dinero';

const DIAS = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];
/** Con cuántos días de anticipación se avisa un pago. */
export const DIAS_AVISO_PAGO = 2;

const sinTildes = (texto: string) => texto.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/**
 * Días que faltan para la visita: un día de la semana (se repite) o una fecha
 * dd/mm o dd/mm/aaaa (negativo si ya pasó). null si no se reconoce.
 */
export function diasHastaVisita(diaVisita: string, ahora: Date): number | null {
  const texto = sinTildes(diaVisita);
  const semana = DIAS.indexOf(texto);
  if (semana >= 0) return (semana - ahora.getDay() + 7) % 7;
  const fecha = /^(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?$/.exec(texto);
  if (!fecha) return null;
  const [dia, mes] = [Number(fecha[1]), Number(fecha[2])];
  const hoy = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate());
  let destino = new Date(fecha[3] ? Number(fecha[3]) : ahora.getFullYear(), mes - 1, dia);
  if (destino.getDate() !== dia || destino.getMonth() !== mes - 1) return null;
  // Sin año, una fecha ya pasada se entiende como la del año siguiente.
  if (!fecha[3] && destino < hoy) destino = new Date(ahora.getFullYear() + 1, mes - 1, dia);
  return Math.round((+destino - +hoy) / 86_400_000);
}

/** A quién compra el negocio. */
export class Proveedor {
  private constructor(
    readonly id: string,
    readonly nombre: string,
    readonly insumo: string,
    readonly telefono: string,
    readonly diaVisita: string,
    readonly montoPagar: Dinero,
    readonly notas: string,
  ) {}

  static crear(datos: {
    id: string; nombre: string; insumo: string; telefono?: string;
    diaVisita?: string; montoPagar?: Dinero; notas?: string;
  }): Proveedor {
    const nombre = datos.nombre.trim();
    const insumo = datos.insumo.trim();
    const telefono = (datos.telefono ?? '').trim();
    const diaVisita = (datos.diaVisita ?? '').trim();
    const montoPagar = datos.montoPagar ?? Dinero.cero();
    if (!nombre) throw new Error('Escribe el nombre del proveedor');
    if (!insumo) throw new Error('Indica qué te provee');
    if (telefono && !/^\+?[\d\s()-]{6,20}$/.test(telefono)) throw new Error('El teléfono no es válido');
    if (diaVisita && diasHastaVisita(diaVisita, new Date()) === null) {
      throw new Error('Día de visita: escribe un día (Lunes) o una fecha (15/01/2027)');
    }
    if (montoPagar.centavos < 0) throw new Error('El monto a pagar no puede ser negativo');
    return new Proveedor(datos.id, nombre, insumo, telefono, diaVisita, montoPagar, (datos.notas ?? '').trim());
  }
}
