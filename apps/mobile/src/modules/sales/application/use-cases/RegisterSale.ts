import { Sale } from '../../domain/Sale';
import type { SaleRepository } from '../ports/SaleRepository';
export class RegisterSale {
  private readonly repository: SaleRepository;
  constructor(repository: SaleRepository) { this.repository = repository; }
  async execute(input: { id: string; item: string; quantity: number; unitPriceCents: number; date: string }): Promise<Sale> {
    const sale = new Sale(input.id, input.item, input.quantity, input.unitPriceCents, input.date);
    await this.repository.save(sale);
    return sale;
  }
}
