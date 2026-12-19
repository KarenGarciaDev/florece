import type { Sale } from '../../domain/Sale';
export interface SaleRepository {
  save(sale: Sale): Promise<void>;
  findAll(): Promise<Sale[]>;
}
