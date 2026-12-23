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
  tipoPersonalizado?: string | null;
}
export interface VentaDTO { productoId: string; cantidad: number }
export interface GastoDTO { concepto: string; total: string }
export interface InventarioDTO {
  nombre: string;
  categoria: CategoriaInventario;
  cantidad: number;
  unidad: string;
  /** Sin indicar, se conserva el anterior (0 si es nuevo). */
  minimo?: number;
  /** Precio unitario en texto; obligatorio para un producto nuevo. */
  precio?: string;
  /** true: servicio sin stock (solo con categoría «producto»). */
  esServicio?: boolean;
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
  /** Hasta 3 productos o servicios del período, por unidades. */
  masVendidos: { concepto: string; unidades: number; total: Dinero }[];
  auditorias: ResultadoBenford[];
  alertas: Alerta[];
}
export interface ProveedorDTO { id?: string; nombre: string; insumo: string; telefono: string; diaVisita?: string; montoPagar?: string; notas: string }
