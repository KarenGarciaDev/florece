import reglas from '../../../shared/big-five.json';
import { DatosSociales } from './DatosSociales';
import { PerfilBigFive, Puntajes, Rasgo, RASGOS } from './PerfilBigFive';

// Señales léxicas compartidas con el servidor Python (texto en minúsculas y sin tildes).
const SENALES = Object.fromEntries(
  RASGOS.map((rasgo) => [rasgo, new RegExp(reglas.senales[rasgo])]),
) as Record<Rasgo, RegExp>;

export const TEXTOS_MINIMOS = reglas.textosMinimos;

/**
 * Estimación ORIENTATIVA del estilo de comunicación del negocio a partir de sus
 * publicaciones. No es un test psicométrico validado.
 */
export class AnalizadorBigFiveService {
  analizar(datos: DatosSociales): PerfilBigFive {
    const textos = datos.publicaciones
      .map((p) => p.descripcion.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''))
      .filter((t) => t.trim());
    if (textos.length < TEXTOS_MINIMOS) return PerfilBigFive.pendiente();
    const puntajes = Object.fromEntries(
      RASGOS.map((rasgo) => [rasgo, Math.round((100 * textos.filter((t) => SENALES[rasgo].test(t)).length) / textos.length)]),
    ) as Puntajes;
    return PerfilBigFive.crear(puntajes);
  }
}
