export const RASGOS = ['apertura', 'responsabilidad', 'extraversion', 'amabilidad', 'neuroticismo'] as const;
export type Rasgo = (typeof RASGOS)[number];
export type Puntajes = Readonly<Record<Rasgo, number>>;
export type OrigenPerfil = 'pendiente' | 'estimado';

/** Perfil Big Five. `puntajes` (0-100) es null mientras está pendiente. */
export class PerfilBigFive {
  private constructor(
    readonly origen: OrigenPerfil,
    readonly puntajes: Puntajes | null,
  ) {}

  static pendiente(): PerfilBigFive {
    return new PerfilBigFive('pendiente', null);
  }

  static crear(puntajes: Puntajes): PerfilBigFive {
    for (const rasgo of RASGOS) {
      const valor = puntajes[rasgo];
      if (!Number.isInteger(valor) || valor < 0 || valor > 100) {
        throw new Error(`Puntaje inválido en ${rasgo}`);
      }
    }
    return new PerfilBigFive('estimado', { ...puntajes });
  }

  /** Solo vale lo calculado por el análisis; cualquier otro origen guardado queda pendiente. */
  static reconstruir(origen: string, puntajes: Puntajes | null): PerfilBigFive {
    return origen === 'estimado' && puntajes ? PerfilBigFive.crear(puntajes) : PerfilBigFive.pendiente();
  }
}
