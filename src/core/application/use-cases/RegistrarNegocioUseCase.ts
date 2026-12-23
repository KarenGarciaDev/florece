import { UsuarioNegocio } from '../../domain/UsuarioNegocio';
import { NegocioRepository } from '../../ports/NegocioRepository';
import { RegistroNegocioDTO } from '../dtos';
import { GenerarId } from '../id';

export interface IniciadorAnalisis {
  iniciar(negocio: UsuarioNegocio): void;
}

export class RegistrarNegocioUseCase {
  constructor(
    private readonly negocios: NegocioRepository,
    private readonly generarId: GenerarId,
    private readonly analisis?: IniciadorAnalisis,
  ) {}

  async ejecutar(dto: RegistroNegocioDTO): Promise<UsuarioNegocio> {
    if (dto.tipoNegocio === 'otro' && !dto.tipoPersonalizado?.trim()) throw new Error('Escribe cuál es tu tipo de negocio');
    const negocio = UsuarioNegocio.crear({ ...dto, id: this.generarId() });
    await this.negocios.guardar(negocio);
    await this.negocios.activar(negocio.id);
    // Fire-and-forget: el registro no espera a TikTok.
    if (negocio.perfilTikTok) this.analisis?.iniciar(negocio);
    return negocio;
  }
}

export class VincularTikTokUseCase {
  constructor(private readonly negocios: NegocioRepository, private readonly analisis?: IniciadorAnalisis) {}

  async ejecutar(negocio: UsuarioNegocio, usuario: string): Promise<UsuarioNegocio> {
    const vinculado = negocio.conTikTok(usuario);
    await this.negocios.guardar(vinculado);
    this.analisis?.iniciar(vinculado);
    return vinculado;
  }
}
