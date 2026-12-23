import { Alerta } from '../domain/Alerta';
import { ResultadoBenford } from '../domain/AuditorBenfordService';
import { Dinero } from '../domain/Dinero';
import { Gasto } from '../domain/Gasto';
import { CategoriaInventario, Inventario } from '../domain/Inventario';
import { TipoNegocio } from '../domain/UsuarioNegocio';
import { Venta } from '../domain/Venta';

export interface RegistroNegocioDTO {
  nombre: string;
  tipoNegocio: TipoNegocio;
  aceptoTerminos: boolean;
  perfilTikTok: string | null;
}
export interface VentaDTO { productoId: string; cantidad: number }
export interface GastoDTO { concepto: string; total: string }
export interface InventarioDTO {
  nombre: string;
  categoria: CategoriaInventario;
  cantidad: number;
  unidad: string;
  minimo: number;
  /** Precio unitario en texto; obligatorio para productos. */
  precio?: string;
}

export type Periodo = 'hoy' | 'semana' | 'mes' | 'anio';

export interface PanelNegocio {
  ventas: Venta[];
  gastos: Gasto[];
  inventario: Inventario[];
  totalVentas: Dinero;
  totalGastos: Dinero;
  ganancia: Dinero;
  topProducto: { concepto: string; unidades: number; total: Dinero } | null;
  auditorias: ResultadoBenford[];
  alertas: Alerta[];
}
export interface ProveedorDTO { id?: string; nombre: string; insumo: string; telefono: string; notas: string }
