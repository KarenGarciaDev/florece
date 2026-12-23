import { Extraccion } from './DatosSociales';
import { Dinero } from './Dinero';
import { Inventario } from './Inventario';
import { DIAS_AVISO_PAGO, diasHastaVisita, Proveedor } from './Proveedor';

export interface Alerta {
  readonly id: string;
  readonly tipo: 'inventario' | 'finanzas' | 'pago' | 'contenido';
  readonly mensaje: string;
}

function alertaPago(p: Proveedor, ahora: Date): Alerta | null {
  const dias = p.montoPagar.centavos > 0 ? diasHastaVisita(p.diaVisita, ahora) : null;
  if (dias === null || dias > DIAS_AVISO_PAGO) return null;
  const cuando = dias < 0 ? `vencido (${p.diaVisita})` : dias === 0 ? 'hoy' : dias === 1 ? 'mañana' : `en ${dias} días`;
  return { id: `pago-${p.id}`, tipo: 'pago', mensaje: `Pago a ${p.nombre}: ${p.montoPagar.formatear()} ${cuando}` };
}

/** Una novedad por cada captura: su id cambia solo si hay datos nuevos. */
export function avisoDeContenido(negocioId: string, extraccion: Extraccion | null): Alerta | null {
  if (!extraccion) return null;
  return {
    id: `contenido-${negocioId}-${extraccion.datos.capturadoEl.getTime()}`,
    tipo: 'contenido',
    mensaje: extraccion.datos.publicaciones.length
      ? 'Flor tiene 3 ideas nuevas para tu próximo video'
      : 'Tu análisis de TikTok está listo',
  };
}

export function generarAlertas(datos: {
  inventario: readonly Inventario[];
  /** Ventas menos gastos de HOY. */
  gananciaHoy: Dinero;
  proveedores?: readonly Proveedor[];
  ahora?: Date;
}): Alerta[] {
  const ahora = datos.ahora ?? new Date();
  const finanzas: Alerta[] = datos.gananciaHoy.centavos < 0
    ? [{ id: 'ganancia-negativa', tipo: 'finanzas', mensaje: 'Tus gastos de hoy superan a tus ventas' }]
    : [];
  const pagos = (datos.proveedores ?? []).map((p) => alertaPago(p, ahora)).filter((a): a is Alerta => a !== null);
  const existencias: Alerta[] = datos.inventario
    .filter((item) => item.bajoMinimo)
    .map((item) => ({ id: item.id, tipo: 'inventario', mensaje: `Queda poco de ${item.nombre}: ${item.cantidad} ${item.unidad}` }));
  return [...finanzas, ...pagos, ...existencias];
}
