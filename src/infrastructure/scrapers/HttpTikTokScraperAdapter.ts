import { PerfilBigFive, Puntajes } from '../../core/domain/PerfilBigFive';
import { DatosSociales } from '../../core/domain/DatosSociales';
import { AnalisisRemoto, DataScraperPort } from '../../core/ports/DataScraperPort';

/** Respuesta de POST /analisis (services/intelligence/src/serve_tiktok.py). */
export interface AnalisisJson {
  estado: DatosSociales['estado'];
  modo: AnalisisRemoto['modo'];
  mensaje: string;
  persistido: boolean;
  fuente: string;
  capturado_el: string | null;
  perfil: {
    usuario: string; nombre?: string | null; avatar_url?: string | null; seguidores: number | null; seguidos: number | null;
    me_gusta: number | null; publicaciones: number | null;
  } | null;
  videos: {
    video_id: string;
    url: string;
    descripcion: string;
    vistas: number | null;
    me_gusta: number | null;
    comentarios: number | null;
    guardados: number | null;
    compartidos: number | null;
    hashtags: string[];
    textos_comentarios: string[];
  }[];
  big_five: { origen: 'estimado'; puntajes: Puntajes } | null;
}

export function mapearRespuesta(usuario: string, json: AnalisisJson): AnalisisRemoto {
  return {
    modo: json.modo,
    mensaje: json.mensaje,
    persistido: json.persistido,
    bigFive: json.big_five ? PerfilBigFive.crear(json.big_five.puntajes) : null,
    datos: {
      usuario: json.perfil?.usuario ?? usuario,
      nombre: json.perfil?.nombre ?? null,
      avatarUrl: json.perfil?.avatar_url ?? null,
      seguidores: json.perfil?.seguidores ?? null,
      seguidos: json.perfil?.seguidos ?? null,
      meGustaPerfil: json.perfil?.me_gusta ?? null,
      totalPublicaciones: json.perfil?.publicaciones ?? null,
      publicaciones: json.videos.map((v) => ({
        videoId: v.video_id,
        descripcion: v.descripcion,
        url: v.url,
        vistas: v.vistas,
        meGusta: v.me_gusta,
        comentarios: v.comentarios,
        guardados: v.guardados,
        compartidos: v.compartidos,
        hashtags: v.hashtags,
        textosComentarios: v.textos_comentarios,
      })),
      estado: json.estado,
      fuente: json.fuente,
      capturadoEl: new Date(json.capturado_el ?? Date.now()),
    },
  };
}

/** La app no puede ejecutar Python: consume el servidor serve_tiktok.py. */
export class HttpTikTokScraperAdapter implements DataScraperPort {
  constructor(
    private readonly baseUrl: string | undefined,
    private readonly clave?: string,
    private readonly tokenSupabase?: () => Promise<string | null>,
    private readonly esperaMs = 20_000,
    private readonly pedir: typeof fetch = (...args) => fetch(...args),
  ) {}

  get disponible(): boolean {
    return Boolean(this.baseUrl);
  }

  /** Un servidor gratuito dormido tarda en despertar: se reintenta antes de rendirse. */
  private async enviar(url: string, opciones: RequestInit): Promise<Response> {
    for (let intento = 1; ; intento++) {
      const control = new AbortController();
      const limite = setTimeout(() => control.abort(), 240_000);
      try {
        const respuesta = await this.pedir(url, { ...opciones, signal: control.signal });
        if (intento === 3 || ![502, 503, 504].includes(respuesta.status)) return respuesta;
      } catch {
        // Tras agotar el tiempo no se repite: el servidor pudo haber hecho el trabajo.
        if (intento === 3 || control.signal.aborted) {
          throw new Error('El servidor de análisis no responde (puede estar dormido o apagado). Intenta en un minuto.');
        }
      } finally {
        clearTimeout(limite);
      }
      await new Promise((resolver) => setTimeout(resolver, this.esperaMs));
    }
  }

  async analizar(negocioId: string, usuario: string, maxPublicaciones: number): Promise<AnalisisRemoto> {
    if (!this.baseUrl) throw new Error('El scraper no está configurado (EXPO_PUBLIC_SCRAPER_URL)');
    const sesion = await this.tokenSupabase?.();
    const respuesta = await this.enviar(`${this.baseUrl.replace(/\/$/, '')}/analisis`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(this.clave ? { Authorization: `Bearer ${this.clave}` } : {}),
        ...(sesion ? { 'X-Supabase-Token': sesion } : {}),
      },
      body: JSON.stringify({ negocio_id: negocioId, tiktok_username: usuario, limit: maxPublicaciones }),
    });
    const json = await respuesta.json().catch(() => null);
    if (!respuesta.ok || !json) {
      throw new Error(json?.mensaje ?? `El scraper respondió ${respuesta.status}`);
    }
    return mapearRespuesta(usuario, json as AnalisisJson);
  }
}
