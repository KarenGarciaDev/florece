import { Extraccion } from '../domain/DatosSociales';
import { PerfilBigFive } from '../domain/PerfilBigFive';
import { UsuarioNegocio } from '../domain/UsuarioNegocio';
import { AnalizarPerfilTikTokUseCase } from './use-cases/PerfilUseCases';

/** Único aviso de fallo que se muestra; el detalle técnico queda en la consola. */
export const MENSAJE_FALLO = 'No pudimos completar el análisis en este momento, lo intentaremos más tarde.';

export type EstadoAnalisis =
  | { fase: 'en_curso' }
  | { fase: 'terminado'; bigFive: PerfilBigFive | null; extraccion: Extraccion }
  | { fase: 'fallido' };

/** Ejecuta el análisis sin que nadie lo espere y avisa a quien esté suscrito. */
export class AnalisisEnSegundoPlano {
  private readonly estados = new Map<string, EstadoAnalisis>();
  private readonly oyentes = new Set<() => void>();

  constructor(private readonly analizar: AnalizarPerfilTikTokUseCase) {}

  get disponible(): boolean {
    return this.analizar.disponible;
  }

  estado(negocioId: string): EstadoAnalisis | undefined {
    return this.estados.get(negocioId);
  }

  suscribir(oyente: () => void): () => void {
    this.oyentes.add(oyente);
    return () => void this.oyentes.delete(oyente);
  }

  /** No bloquea ni lanza errores; ignora llamadas repetidas mientras corre. */
  iniciar(negocio: UsuarioNegocio): void {
    if (!this.disponible || !negocio.perfilTikTok || this.estado(negocio.id)?.fase === 'en_curso') return;
    this.cambiar(negocio.id, { fase: 'en_curso' });
    this.analizar.ejecutar(negocio).then(
      ({ bigFive, extraccion }) => this.cambiar(negocio.id, extraccion ? { fase: 'terminado', bigFive, extraccion } : { fase: 'fallido' }),
      (e: Error) => {
        console.warn('Análisis de TikTok:', e.message);
        this.cambiar(negocio.id, { fase: 'fallido' });
      },
    );
  }

  private cambiar(negocioId: string, estado: EstadoAnalisis) {
    this.estados.set(negocioId, estado);
    this.oyentes.forEach((oyente) => oyente());
  }
}
