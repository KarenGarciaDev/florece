export interface PublicacionSocial {
  readonly videoId: string;
  readonly descripcion: string;
  readonly url: string;
  readonly vistas: number | null;
  readonly meGusta: number | null;
  readonly comentarios: number | null;
  readonly guardados: number | null;
  readonly compartidos: number | null;
  readonly hashtags: readonly string[];
  readonly textosComentarios: readonly string[];
}

export interface DatosSociales {
  readonly usuario: string;
  /** Nombre y foto públicos; null o ausentes en capturas antiguas. */
  readonly nombre?: string | null;
  readonly avatarUrl?: string | null;
  readonly seguidores: number | null;
  readonly seguidos: number | null;
  readonly meGustaPerfil: number | null;
  readonly totalPublicaciones: number | null;
  readonly publicaciones: readonly PublicacionSocial[];
  readonly estado: 'completed' | 'partial' | 'verification_required' | 'unavailable';
  readonly fuente: string;
  readonly capturadoEl: Date;
}

/** Captura guardada: lo que se muestra en Posición tras reiniciar la app. */
export interface Extraccion {
  readonly datos: DatosSociales;
  readonly modo: 'en_vivo' | 'respaldo_csv';
  readonly analizadoEl: Date;
}
