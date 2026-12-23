import { UsuarioNegocio } from '../../domain/UsuarioNegocio';
import { NegocioRepository } from '../../ports/NegocioRepository';
import { RecuperacionPort } from '../../ports/RecuperacionPort';

export class RecuperarNegocioUseCase {
  constructor(private readonly recuperacion: RecuperacionPort, private readonly negocios: NegocioRepository) {}

  async ejecutar(nombre: string, codigo: string): Promise<UsuarioNegocio> {
    if (!nombre.trim()) throw new Error('Escribe el nombre de tu negocio');
    const limpio = codigo.replace(/[\s-]/g, '').toUpperCase();
    // El nombre es público (está en el letrero): sin el código no se entrega nada.
    if (!/^[0-9A-F]{12}$/.test(limpio)) throw new Error('El código tiene 12 caracteres, por ejemplo A1B2-C3D4-E5F6');
    const id = await this.recuperacion.recuperar(nombre.trim(), limpio);
    if (!id) throw new Error('No encontramos un negocio con ese nombre y código');
    const negocio = (await this.negocios.listar()).find((n) => n.id === id);
    if (!negocio) throw new Error('No encontramos un negocio con ese nombre y código');
    await this.negocios.activar(id);
    return negocio;
  }
}
