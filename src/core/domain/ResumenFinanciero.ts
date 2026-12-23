import { Alerta } from './Alerta';
import { Dinero } from './Dinero';

/** Lectura sencilla del período para el dueño del negocio. */
export function resumirFinanzas(datos: {
  totalVentas: Dinero; totalGastos: Dinero; ganancia: Dinero; alertas: readonly Alerta[];
}): { margen: number | null; explicacionMargen: string; avisos: string[] } {
  const { totalVentas, totalGastos, ganancia } = datos;
  const margen = totalVentas.centavos > 0 ? Math.round((ganancia.centavos * 100) / totalVentas.centavos) : null;
  const explicacionMargen = margen === null ? ''
    : margen > 0 ? `De cada $100 que vendes, te quedan $${margen} después de los gastos.`
      : 'En este período las ventas no alcanzan a dejar ganancia.';

  const avisos: string[] = [];
  if (ganancia.centavos < 0) {
    avisos.push(`En este período gastaste ${totalGastos.restar(totalVentas).formatear()} más de lo que vendiste.`);
  }
  // La alerta de ganancia es de hoy y ya se explica arriba con el período elegido.
  avisos.push(...datos.alertas.filter((a) => a.tipo === 'pago' || a.tipo === 'inventario').map((a) => a.mensaje));
  if (!avisos.length) avisos.push('Todo en orden por ahora.');
  return { margen, explicacionMargen, avisos };
}
