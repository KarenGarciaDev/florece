export class Sale {
  readonly id: string;
  readonly item: string;
  readonly quantity: number;
  readonly unitPriceCents: number;
  readonly date: string;
  constructor(id: string, item: string, quantity: number, unitPriceCents: number, date: string) {
    if (!id || !item.trim() || !Number.isSafeInteger(quantity) || quantity < 1 || !Number.isSafeInteger(unitPriceCents) || unitPriceCents < 1 || !Number.isSafeInteger(quantity * unitPriceCents)) throw new Error('Revisa el producto, la cantidad y el precio.');
    this.id = id; this.item = item.trim(); this.quantity = quantity; this.unitPriceCents = unitPriceCents; this.date = date;
  }
  get totalCents(): number { return this.quantity * this.unitPriceCents; }
}
