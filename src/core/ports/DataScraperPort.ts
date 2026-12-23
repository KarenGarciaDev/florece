import { DatosSociales } from '../domain/DatosSociales';
import { PerfilBigFive } from '../domain/PerfilBigFive';

export interface AnalisisRemoto {
  readonly datos: DatosSociales;
  /** null si no hubo textos suficientes para estimar. */
  readonly bigFive: PerfilBigFive | null;
  readonly modo: 'en_vivo' | 'respaldo_csv' | 'ninguno';
  readonly mensaje: string;
  /** true si el servidor ya guardó todo en la base de datos. */
  readonly persistido: boolean;
}

export interface DataScraperPort {
  readonly disponible: boolean;
  analizar(negocioId: string, usuario: string, maxPublicaciones: number): Promise<AnalisisRemoto>;
}
