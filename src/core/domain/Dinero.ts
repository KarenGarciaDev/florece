/** Value Object inmutable: importes en centavos enteros. */
export class Dinero {
  private constructor(readonly centavos: number) {}

  static deCentavos(centavos: number): Dinero {
    if (!Number.isSafeInteger(centavos)) throw new Error('El dinero se expresa en centavos enteros');
    return new Dinero(centavos);
  }

  static cero(): Dinero {
    return new Dinero(0);
  }

  /** Convierte texto como "12", "12,5" o "12.50" sin usar coma flotante. */
  static desdeTexto(texto: string): Dinero {
    const match = /^(\d{1,12})(?:[.,](\d{1,2}))?$/.exec(texto.trim());
    if (!match) throw new Error('Escribe un monto válido, por ejemplo 2,50');
    return Dinero.deCentavos(Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0')));
  }

  sumar(otro: Dinero): Dinero {
    return Dinero.deCentavos(this.centavos + otro.centavos);
  }

  restar(otro: Dinero): Dinero {
    return Dinero.deCentavos(this.centavos - otro.centavos);
  }

  multiplicar(cantidad: number): Dinero {
    if (!Number.isSafeInteger(cantidad)) throw new Error('La cantidad debe ser entera');
    return Dinero.deCentavos(this.centavos * cantidad);
  }

  formatear(): string {
    const abs = Math.abs(this.centavos);
    const enteros = String(Math.floor(abs / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    const decimales = String(abs % 100).padStart(2, '0');
    return `${this.centavos < 0 ? '-' : ''}$${enteros},${decimales}`;
  }
}
