import { RegisterSale } from '../modules/sales/application/use-cases/RegisterSale';
import { MemorySaleRepository } from '../modules/sales/infrastructure/MemorySaleRepository';
export const saleRepository = new MemorySaleRepository();
export const registerSale = new RegisterSale(saleRepository);
