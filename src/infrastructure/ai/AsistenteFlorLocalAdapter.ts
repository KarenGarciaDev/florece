import { AsistenteIAPort, ContextoAsistente } from '../../core/ports/AsistenteIAPort';
import { RASGOS } from '../../core/domain/PerfilBigFive';
import { ETIQUETAS_NEGOCIO } from '../../core/domain/UsuarioNegocio';

/** Flor por reglas: gratuito, sin red y sin modelo de lenguaje. Sustituible por otro adaptador. */
export class AsistenteFlorLocalAdapter implements AsistenteIAPort {
  async responder(pregunta: string, c: ContextoAsistente): Promise<string> {
    const p = pregunta.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (/compr|repon|inventario|falta/.test(p)) {
      return c.porReponer.length
        ? `Conviene reponer: ${c.porReponer.join(', ')}.`
        : 'No veo existencias bajo el mínimo. Revisa que tu inventario esté al día.';
    }
    if (/pagar|debo|proveedor/.test(p)) {
      return c.proveedores.length
        ? `Tus proveedores son: ${c.proveedores.join(', ')}. Todavía no registro deudas, así que no sé a quién le debes.`
        : 'Aún no tienes proveedores registrados. Agrégalos en Negocio > Proveedores.';
    }
    if (/benford|auditor|raro|anomal/.test(p)) {
      return c.auditorias
        .map((a) => `${a.fuente}: ${a.veredicto.replace('_', ' ')} (${a.muestra} datos)`)
        .join('. ') + '. Una diferencia es motivo para revisar, no prueba de fraude.';
    }
    if (/mejor|crecer|idea/.test(p)) {
      const ideas = [`Para tu negocio de ${ETIQUETAS_NEGOCIO[c.tipoNegocio].toLowerCase()}, identifica tu producto más vendido y dale visibilidad.`];
      if (c.porReponer.length) ideas.push('Repón a tiempo para no perder ventas.');
      if (c.auditorias.some((a) => a.veredicto === 'anomalia')) ideas.push('Revisa los registros que la auditoría marcó.');
      const puntajes = c.bigFive?.puntajes;
      if (puntajes) {
        const bajo = RASGOS.filter((r) => r !== 'neuroticismo').sort((a, b) => puntajes[a] - puntajes[b])[0];
        ideas.push(`En tus publicaciones puedes reforzar la ${bajo}.`);
      }
      return ideas.join(' ');
    }
    return `Hoy en ${c.nombreNegocio}: ventas ${c.ventasHoy}, gastos ${c.gastosHoy}, ganancia estimada ${c.gananciaHoy}.`;
  }
}
