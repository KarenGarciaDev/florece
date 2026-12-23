// Convierte los videos públicos en acciones concretas. Reglas explicables, sin modelo de lenguaje.
import { DatosSociales, PublicacionSocial } from './DatosSociales';
import { PerfilBigFive, Rasgo, RASGOS } from './PerfilBigFive';
import { esRubroDeServicios, TipoNegocio } from './UsuarioNegocio';

export interface VideoDestacado {
  readonly descripcion: string;
  readonly url: string;
  readonly vistas: number;
  readonly razones: readonly string[];
}
export interface Pedido { readonly titulo: string; readonly detalle: string }
export interface IdeaVideo {
  readonly titulo: string;
  readonly gancho: string;
  readonly comoGrabarlo: string;
  readonly llamada: string;
}
export interface InteligenciaContenido {
  readonly destacado: VideoDestacado | null;
  /** `temas`: no hay preguntas visibles y se muestran los temas repetidos. */
  readonly pedidos: { readonly origen: 'comentarios' | 'temas' | 'ninguno'; readonly items: readonly Pedido[] };
  readonly ideas: readonly IdeaVideo[];
}

const normalizar = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

const interacciones = (p: PublicacionSocial) =>
  (p.meGusta ?? 0) + (p.comentarios ?? 0) + (p.guardados ?? 0) + (p.compartidos ?? 0);

/** De mayor a menor alcance; a igual alcance, más interacción. */
const porAlcance = (videos: readonly PublicacionSocial[]) =>
  [...videos].sort((a, b) => (b.vistas ?? 0) - (a.vistas ?? 0) || interacciones(b) - interacciones(a));

const SENALES: readonly [RegExp, string][] = [
  [/\?|¿/, 'Hace una pregunta y eso invita a responder.'],
  [/precio|oferta|promo|descuento|\$|gratis|sorteo/, 'Habla de precio o promoción, algo que la gente busca.'],
  [/como |paso a paso|tutorial|receta|tips?\b|truco/, 'Enseña algo útil que vale la pena guardar.'],
  [/nuevo|estreno|lanzamiento|llego/, 'Presenta una novedad y despierta curiosidad.'],
  [/antes|despues|resultado|transformacion/, 'Muestra un resultado que se entiende a simple vista.'],
  [/gracias|familia|cliente|equipo/, 'Muestra a las personas detrás del negocio.'],
];

function destacar(videos: readonly PublicacionSocial[]): VideoDestacado | null {
  const [mejor] = porAlcance(videos);
  if (!mejor?.vistas) return null;
  const conVistas = videos.filter((v) => v.vistas);
  const promedio = conVistas.reduce((s, v) => s + v.vistas!, 0) / conVistas.length;
  const texto = normalizar(mejor.descripcion);
  const razones = SENALES.filter(([regla]) => regla.test(texto)).map(([, razon]) => razon).slice(0, 2);
  const veces = mejor.vistas / promedio;
  if (veces >= 1.5) razones.unshift(`Tuvo ${veces.toFixed(1).replace('.', ',')} veces más vistas que el promedio de tus videos recientes.`);
  if (texto.length > 0 && texto.length <= 80) razones.push('Su texto es corto y se entiende rápido.');
  if (!razones.length) razones.push('Fue el que más llegó entre tus videos recientes. Prueba repetir su tema y su inicio.');
  return { descripcion: mejor.descripcion, url: mejor.url, vistas: mejor.vistas, razones };
}

type Demanda = 'precio' | 'ubicacion' | 'horarios' | 'envios' | 'reservas' | 'preparacion' | 'opciones';

const DEMANDAS: Record<Demanda, { regla: RegExp; titulo: string; gancho: string }> = {
  precio: { regla: /cuanto|precio|cuesta|\bvalor\b/, titulo: 'Quieren saber el precio', gancho: '¿Cuánto cuesta? Te lo digo sin vueltas.' },
  ubicacion: { regla: /donde|direccion|ubicac|ubicad/, titulo: 'Preguntan dónde encontrarte', gancho: '¿Dónde estamos? Acompáñame hasta la puerta.' },
  horarios: { regla: /horario|abren|cierran|atienden|disponible/, titulo: 'Preguntan horarios y disponibilidad', gancho: 'Guarda este video: estos son nuestros horarios.' },
  envios: { regla: /envio|domicilio|delivery/, titulo: 'Quieren envíos a domicilio', gancho: '¿Hacemos envíos? Mira cómo te llega.' },
  reservas: { regla: /reserv|\bcita\b|turno|agend/, titulo: 'Quieren reservar o agendar', gancho: 'Reservar con nosotros toma menos de un minuto.' },
  preparacion: { regla: /como (se )?(hace|hacen|preparan?)|receta|tutorial|paso a paso/, titulo: 'Quieren ver cómo lo haces', gancho: 'Me preguntaron cómo lo hacemos. Mira.' },
  opciones: { regla: /talla|color|sabor|modelo|tamano/, titulo: 'Preguntan por opciones y variedad', gancho: 'Estas son todas las opciones. ¿Cuál eliges?' },
};

function preguntas(videos: readonly PublicacionSocial[]) {
  const comentarios = videos.flatMap((v) => v.textosComentarios);
  return (Object.keys(DEMANDAS) as Demanda[])
    .map((clave) => ({ clave, ejemplos: comentarios.filter((c) => DEMANDAS[clave].regla.test(normalizar(c))) }))
    .filter((d) => d.ejemplos.length)
    .sort((a, b) => b.ejemplos.length - a.ejemplos.length)
    .slice(0, 3);
}

const VACIAS = new Set(('para como este esta estos estas pero porque cuando donde desde hasta entre sobre todo toda todos todas ' +
  'muy mas menos sin con por los las del que una uno unos unas nos sus tus mis nuestro nuestra hoy ahora aqui asi tambien ' +
  'video videos tiktok parati fyp foryou foryoupage viral tendencia xyzbca ' +
  'the and for with this that you your are was from have has its our out what when how all can just like get new now who will').split(' '));

/** Palabras y etiquetas presentes en al menos dos de los videos con más alcance. */
function temas(videos: readonly PublicacionSocial[]) {
  const mejores = porAlcance(videos).slice(0, Math.max(4, Math.ceil(videos.length / 2)));
  const conteo = new Map<string, { palabra: string; videos: number }>();
  for (const v of mejores) {
    const vistas = new Set<string>();
    for (const palabra of v.descripcion.toLowerCase().match(/\p{L}{3,}/gu) ?? []) {
      const clave = normalizar(palabra);
      if (VACIAS.has(clave) || vistas.has(clave)) continue;
      vistas.add(clave);
      const previo = conteo.get(clave);
      conteo.set(clave, { palabra: previo?.palabra ?? palabra, videos: (previo?.videos ?? 0) + 1 });
    }
  }
  return [...conteo.values()].filter((t) => t.videos >= 2).sort((a, b) => b.videos - a.videos).slice(0, 3);
}

/** El estilo sale del perfil interno; al usuario solo se le muestra la recomendación. */
const ESTILOS: Record<Rasgo, string> = {
  apertura: 'Prueba un ángulo o una transición distinta a la de siempre.',
  responsabilidad: 'Muéstralo paso a paso, con orden y detalles claros.',
  extraversion: 'Habla a la cámara con energía, como si atendieras en el local.',
  amabilidad: 'Cuéntalo cercano, incluyendo a una persona de tu equipo o a un cliente.',
  neuroticismo: 'Usa un tono tranquilo, con voz en off y sin prisa.',
};
const ESTILO_BASE = 'Grábalo vertical, con buena luz y en menos de 30 segundos.';

function estilo(perfil?: PerfilBigFive): string {
  const puntajes = perfil?.puntajes;
  if (!puntajes) return ESTILO_BASE;
  const [dominante] = [...RASGOS].sort((a, b) => puntajes[b] - puntajes[a]);
  return puntajes[dominante] > 0 ? `${ESTILOS[dominante]} ${ESTILO_BASE}` : ESTILO_BASE;
}

interface Rubro { llamada: string; ideas: readonly [string, string][] }

function guiaDelRubro(tipo: TipoNegocio, personalizado: string | null): Rubro {
  const servicio: Rubro = {
    llamada: 'Escríbeme hoy y agenda tu cita.',
    ideas: [['Antes y después', 'Mira cómo llegó y cómo se fue.'], ['El error más común', 'Si haces esto en casa, deja de hacerlo.']],
  };
  const comida: Rubro = {
    llamada: 'Haz tu pedido hoy por mensaje.',
    ideas: [['Así lo preparamos', 'Esto pasa antes de que llegue a tu mesa.'], ['El favorito de la casa', 'Si vienes por primera vez, pide este.']],
  };
  switch (tipo) {
    case 'belleza': return servicio;
    case 'comida': case 'panaderia': case 'cafeteria': return comida;
    case 'ropa': return {
      llamada: 'Escríbenos tu talla y te la separamos.',
      ideas: [['Una prenda, tres looks', 'Una sola prenda y tres formas de usarla.'], ['Recién llegado', 'Acaba de llegar y no va a durar.']],
    };
    default: return esRubroDeServicios(tipo, personalizado) ? servicio : {
      llamada: 'Escríbenos y te ayudamos a elegir.',
      ideas: [['Lo más pedido', 'Esto es lo que más se llevan nuestros clientes.'], ['Detrás del mostrador', 'Así empieza un día en nuestro negocio.']],
    };
  }
}

export function analizarContenido(datos: DatosSociales, negocio: {
  tipoNegocio: TipoNegocio; tipoPersonalizado: string | null; bigFive?: PerfilBigFive;
}): InteligenciaContenido {
  const videos = datos.publicaciones;
  const guia = guiaDelRubro(negocio.tipoNegocio, negocio.tipoPersonalizado);
  const demandas = preguntas(videos);
  const repetidos = demandas.length ? [] : temas(videos);
  const items: Pedido[] = demandas.length
    ? demandas.map((d) => ({
      titulo: DEMANDAS[d.clave].titulo,
      detalle: `${d.ejemplos.length === 1 ? '1 comentario' : `${d.ejemplos.length} comentarios`}. Ejemplo: «${d.ejemplos[0].slice(0, 80)}»`,
    }))
    : repetidos.map((t) => ({ titulo: t.palabra, detalle: `Aparece en ${t.videos} de tus videos con más vistas.` }));

  const comoGrabarlo = estilo(negocio.bigFive);
  const idea = ([titulo, gancho]: readonly [string, string]): IdeaVideo => ({ titulo, gancho, comoGrabarlo, llamada: guia.llamada });
  // La primera idea responde a la audiencia; la segunda es propia del rubro.
  const deLaAudiencia: [string, string] | null = demandas.length
    ? [DEMANDAS[demandas[0].clave].titulo, DEMANDAS[demandas[0].clave].gancho]
    : repetidos.length ? [`Vuelve sobre «${repetidos[0].palabra}»`, `Lo que todavía no te contamos sobre ${repetidos[0].palabra}.`] : null;

  return {
    destacado: destacar(videos),
    pedidos: { origen: demandas.length ? 'comentarios' : items.length ? 'temas' : 'ninguno', items },
    ideas: (deLaAudiencia ? [deLaAudiencia, guia.ideas[0]] : guia.ideas).map(idea),
  };
}
