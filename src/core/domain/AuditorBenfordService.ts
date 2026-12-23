import { DistribucionBenford } from './DistribucionBenford';

export type FuenteAuditoria = 'ventas' | 'gastos' | 'inventario';
export type Veredicto = 'muestra_insuficiente' | 'conforme' | 'revisar' | 'anomalia';

export interface ResultadoBenford {
  readonly fuente: FuenteAuditoria;
  readonly muestra: number;
  readonly observada: readonly number[];
  readonly esperada: readonly number[];
  readonly chiCuadrado: number;
  readonly desviacionMedia: number;
  readonly veredicto: Veredicto;
}

export const MUESTRA_MINIMA = 30;
// Valores críticos chi-cuadrado con 8 grados de libertad (p = 0,05 y p = 0,01).
const CRITICO_05 = 15.507;
const CRITICO_01 = 20.09;

/**
 * Señala registros para revisar; no prueba fraude. Precios fijos o montos
 * redondeados pueden alejarse de Benford de forma legítima.
 */
export class AuditorBenfordService {
  auditar(fuente: FuenteAuditoria, valores: readonly number[]): ResultadoBenford {
    const distribucion = DistribucionBenford.desdeValores(valores);
    const muestra = distribucion.total;
    const observada = distribucion.observada;
    const esperada = DistribucionBenford.ESPERADA;
    const chiCuadrado = muestra
      ? esperada.reduce((suma, p, i) => suma + (distribucion.conteos[i] - muestra * p) ** 2 / (muestra * p), 0)
      : 0;
    const desviacionMedia = muestra
      ? esperada.reduce((suma, p, i) => suma + Math.abs(observada[i] - p), 0) / 9
      : 0;
    const veredicto: Veredicto =
      muestra < MUESTRA_MINIMA ? 'muestra_insuficiente'
        : chiCuadrado <= CRITICO_05 ? 'conforme'
          : chiCuadrado <= CRITICO_01 ? 'revisar'
            : 'anomalia';
    return { fuente, muestra, observada, esperada, chiCuadrado, desviacionMedia, veredicto };
  }
}
