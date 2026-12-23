import { Inventario } from './Inventario';
import { ResultadoBenford } from './AuditorBenfordService';

export interface Alerta {
  readonly id: string;
  readonly tipo: 'inventario' | 'auditoria';
  readonly mensaje: string;
}

export function generarAlertas(inventario: readonly Inventario[], auditorias: readonly ResultadoBenford[]): Alerta[] {
  const existencias: Alerta[] = inventario
    .filter((item) => item.bajoMinimo)
    .map((item) => ({ id: item.id, tipo: 'inventario', mensaje: `Queda poco de ${item.nombre}: ${item.cantidad} ${item.unidad}` }));
  const revision: Alerta[] = auditorias
    .filter((a) => a.veredicto === 'revisar' || a.veredicto === 'anomalia')
    .map((a) => ({ id: `benford-${a.fuente}`, tipo: 'auditoria', mensaje: `Revisa tus registros de ${a.fuente}: no siguen el patrón esperado` }));
  return [...existencias, ...revision];
}
