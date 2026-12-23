import { AnalizadorBigFiveService } from '../../domain/AnalizadorBigFiveService';
import { Extraccion } from '../../domain/DatosSociales';
import { UsuarioNegocio } from '../../domain/UsuarioNegocio';
import { DataScraperPort } from '../../ports/DataScraperPort';
import { ExtraccionRepository } from '../../ports/ExtraccionRepository';
import { NegocioRepository } from '../../ports/NegocioRepository';

export class AnalizarPerfilTikTokUseCase {
  constructor(
    private readonly scraper: DataScraperPort,
    private readonly negocios: NegocioRepository,
    private readonly extracciones: ExtraccionRepository,
    private readonly analizador: AnalizadorBigFiveService,
  ) {}

  get disponible(): boolean {
    return this.scraper.disponible;
  }

  async ejecutar(negocio: UsuarioNegocio) {
    if (!negocio.perfilTikTok) throw new Error('No registraste un usuario de TikTok');
    const { datos, bigFive, modo, persistido } = await this.scraper.analizar(negocio.id, negocio.perfilTikTok, 10);
    // Sin perfil (privado o inaccesible) no hay nada que guardar ni mostrar.
    if (modo === 'ninguno') return { bigFive: null, extraccion: null };

    const extraccion: Extraccion = { datos, modo, analizadoEl: new Date() };
    // Si el servidor guardó, su perfil manda; si no, lo calcula y guarda la app.
    const calculado = persistido ? bigFive : this.analizador.analizar(datos);
    // Un resultado insuficiente no reemplaza un perfil ya existente.
    const perfil = calculado && calculado.origen !== 'pendiente' ? calculado : null;
    try {
      await this.extracciones.guardar(negocio.id, extraccion, persistido);
      if (perfil && !persistido) {
        // Se guarda en su negocio aunque ahora haya otro activo.
        const actual = (await this.negocios.listar()).find((n) => n.id === negocio.id);
        if (actual) await this.negocios.guardar(actual.conBigFive(perfil));
      }
    } catch (e) {
      console.warn('No se pudo guardar el análisis:', (e as Error).message);
    }
    return { bigFive: perfil, extraccion };
  }
}

export class ObtenerUltimaExtraccionUseCase {
  constructor(private readonly extracciones: ExtraccionRepository) {}

  async ejecutar(negocio: UsuarioNegocio): Promise<Extraccion | null> {
    const extraccion = await this.extracciones.ultima(negocio.id);
    return extraccion?.datos.usuario.toLowerCase() === negocio.perfilTikTok?.toLowerCase() ? extraccion : null;
  }
}
