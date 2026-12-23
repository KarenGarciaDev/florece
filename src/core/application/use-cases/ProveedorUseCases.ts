import { Dinero } from '../../domain/Dinero';
import { Proveedor } from '../../domain/Proveedor';
import { ProveedorRepository } from '../../ports/ProveedorRepository';
import { ProveedorDTO } from '../dtos';
import { GenerarId } from '../id';

export class GuardarProveedorUseCase {
  constructor(private readonly proveedores: ProveedorRepository, private readonly generarId: GenerarId) {}

  async ejecutar(negocioId: string, dto: ProveedorDTO): Promise<Proveedor> {
    const monto = dto.montoPagar?.trim() ? Dinero.desdeTexto(dto.montoPagar) : null;
    if (monto && monto.centavos <= 0) throw new Error('El monto a pagar debe ser mayor que cero (o déjalo vacío)');
    const proveedor = Proveedor.crear({
      ...dto,
      id: dto.id ?? this.generarId(),
      montoPagar: monto ?? Dinero.cero(),
    });
    await this.proveedores.guardar(negocioId, proveedor);
    return proveedor;
  }
}

export class ListarProveedoresUseCase {
  constructor(private readonly proveedores: ProveedorRepository) {}

  async ejecutar(negocioId: string): Promise<Proveedor[]> {
    return (await this.proveedores.listar(negocioId)).sort((a, b) => a.nombre.localeCompare(b.nombre));
  }
}
