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
    const negocio = UsuarioNegocio.crear({ id: this.generarId(), ...dto });
    await this.negocios.guardar(negocio);
    // Fire-and-forget: el registro no espera a TikTok.
    if (negocio.perfilTikTok) this.analisis?.iniciar(negocio);
    return negocio;
  }
}
