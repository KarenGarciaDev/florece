import { masIdeas } from '../../core/domain/InteligenciaContenido';
import { AsistenteIAPort, ContextoAsistente } from '../../core/ports/AsistenteIAPort';
import { Rasgo, RASGOS } from '../../core/domain/PerfilBigFive';

/** El perfil orienta el consejo, sin nombrar rasgos al usuario. */
const CONSEJOS: Record<Exclude<Rasgo, 'neuroticismo'>, string> = {
  apertura: 'En tus publicaciones muestra algo nuevo o distinto.',
  responsabilidad: 'En tus publicaciones cuenta horarios, pedidos y entregas con claridad.',
  extraversion: 'En tus publicaciones invita a la gente a visitarte y participar.',
  amabilidad: 'En tus publicaciones agradece y saluda a tus clientes.',
};

/** Flor por reglas: gratuito, sin red y sin modelo de lenguaje. Sustituible por otro adaptador. */
export class AsistenteFlorLocalAdapter implements AsistenteIAPort {
  async responder(pregunta: string, c: ContextoAsistente): Promise<string> {
    const p = pregunta.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (/video|tiktok|contenido/.test(p)) {
      const { ideas, llamada } = masIdeas(c.tipoNegocio, c.tipoNegocio === 'otro' && c.rubro !== 'Otro' ? c.rubro : null);
      const lista = ideas.map((i, n) => `${n + 1}. ${i.titulo}: «${i.gancho}»`).join('\n');
      return `Aquí tienes más ideas para tus videos:\n${lista}\nCierra cada uno con: «${llamada}»`;
    }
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
      const ideas = [`Para tu negocio de ${c.rubro.toLowerCase()}, identifica tu producto más vendido y dale visibilidad.`];
      if (c.porReponer.length) ideas.push('Repón a tiempo para no perder ventas.');
      if (c.auditorias.some((a) => a.veredicto === 'anomalia')) ideas.push('Revisa los registros que la auditoría marcó.');
      const puntajes = c.bigFive?.puntajes;
      if (puntajes) {
        const bajo = RASGOS.filter((r) => r !== 'neuroticismo').sort((a, b) => puntajes[a] - puntajes[b])[0] as keyof typeof CONSEJOS;
        ideas.push(CONSEJOS[bajo]);
      }
      return ideas.join(' ');
    }
    return `Hoy en ${c.nombreNegocio}: ventas ${c.ventasHoy}, gastos ${c.gastosHoy}, ganancia estimada ${c.gananciaHoy}.`;
  }
}
