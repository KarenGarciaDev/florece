import type { Sale } from '../domain/Sale';
import type { SaleRepository } from '../application/ports/SaleRepository';
export class MemorySaleRepository implements SaleRepository {
  private sales: Sale[] = [];
  async save(sale: Sale): Promise<void> {
    if (this.sales.some(current => current.id === sale.id)) throw new Error('Esta venta ya se registró.');
    this.sales = [...this.sales, sale];
  }
  async findAll(): Promise<Sale[]> { return [...this.sales]; }
}
