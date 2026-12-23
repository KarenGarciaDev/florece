/** Frecuencias del primer dígito significativo (índice 0 = dígito 1). */
export class DistribucionBenford {
  static readonly ESPERADA: readonly number[] = Array.from({ length: 9 }, (_, i) => Math.log10(1 + 1 / (i + 1)));

  private constructor(readonly conteos: readonly number[]) {}

  static desdeValores(valores: readonly number[]): DistribucionBenford {
    const conteos = Array<number>(9).fill(0);
    for (const valor of valores) {
      const digito = DistribucionBenford.primerDigito(valor);
      if (digito) conteos[digito - 1] += 1;
    }
    return new DistribucionBenford(conteos);
  }

  static primerDigito(valor: number): number | null {
    const abs = Math.abs(valor);
    if (!Number.isFinite(abs) || abs === 0) return null;
    // La notación exponencial siempre empieza por el primer dígito significativo.
    return Number(abs.toExponential()[0]);
  }

  get total(): number {
    return this.conteos.reduce((a, b) => a + b, 0);
  }

  get observada(): number[] {
    return this.conteos.map((c) => (this.total ? c / this.total : 0));
  }
}
