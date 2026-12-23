import { ResultadoBenford } from '../domain/AuditorBenfordService';
import { Gasto } from '../domain/Gasto';
import { Inventario } from '../domain/Inventario';
import { Venta } from '../domain/Venta';

export interface MovimientoRepository {
  listarVentas(negocioId: string): Promise<Venta[]>;
  guardarVenta(negocioId: string, venta: Venta): Promise<void>;
  listarGastos(negocioId: string): Promise<Gasto[]>;
  guardarGasto(negocioId: string, gasto: Gasto): Promise<void>;
  listarInventario(negocioId: string): Promise<Inventario[]>;
  /** Inserta o actualiza por id. */
  guardarInventario(negocioId: string, item: Inventario): Promise<void>;
  guardarAuditoria(negocioId: string, resultado: ResultadoBenford): Promise<void>;
  /** La auditoría más reciente de cada fuente. */
  listarAuditorias(negocioId: string): Promise<ResultadoBenford[]>;
}
