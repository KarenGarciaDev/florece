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

interface Rubro { llamada: string; comentarios: readonly string[]; ideas: readonly [titulo: string, gancho: string][] }

/** Las 3 primeras ideas van en los consejos; las demás las entrega Flor cuando le piden más. */
const GUIAS = {
  belleza: {
    llamada: 'Escríbeme hoy y agenda tu cita.',
    comentarios: ['¿Qué precio tiene el corte y dónde están ubicados?', 'Me encantó el resultado, ¿atienden hoy?', '¿Puedo agendar una cita para el sábado?'],
    ideas: [
      ['Antes y después', 'Mira cómo llegó y cómo se fue.'],
      ['El error más común', 'Si haces esto en casa, deja de hacerlo.'],
      ['Cuidado en casa', 'Para que el resultado te dure más, haz esto.'],
      ['Elige tu estilo', '¿Cuál te quedaría mejor, el primero o el segundo?'],
      ['Un turno en 20 segundos', 'Así se vive una cita con nosotros.'],
      ['Mito o verdad', 'Te dijeron que esto daña el cabello o la piel. Veamos.'],
    ],
  },
  panaderia: {
    llamada: 'Aparta tu pan de hoy por mensaje.',
    comentarios: ['¿Hacen entregas a domicilio?', '¿A qué hora sale el pan calientito?', '¿Hacen pasteles por encargo?'],
    ideas: [
      ['Recién salido del horno', 'Escucha cómo cruje.'],
      ['De la masa a la vitrina', 'Esto pasa mientras tú todavía duermes.'],
      ['El favorito de la casa', 'Si vienes por primera vez, pide este.'],
      ['Con qué acompañarlo', 'Este pan con esto cambia tu desayuno.'],
      ['Encargos para celebrar', '¿Tienes una fiesta? Mira lo que podemos preparar.'],
      ['Cómo conservarlo', 'Para que siga suave mañana, haz esto.'],
    ],
  },
  cafeteria: {
    llamada: 'Ven hoy o pide tu café por mensaje.',
    comentarios: ['¿A qué hora abren?', '¿Dónde están ubicados? Quiero ir a probar.', '¿Tienen opciones sin lactosa?'],
    ideas: [
      ['Tu café en primer plano', 'Mira cómo se forma la espuma.'],
      ['El combo de la mañana', 'Si sales con prisa, pide esto.'],
      ['Un rincón para quedarte', '¿Buscas dónde trabajar o conversar? Mira este lugar.'],
      ['La bebida de temporada', 'Solo la tenemos por estos días.'],
      ['Elige por mí', '¿Frío o caliente? Comenta y te sorprendemos.'],
      ['Quién te prepara el café', 'Te presento a quien hace tu pedido.'],
    ],
  },
  comida: {
    llamada: 'Haz tu pedido hoy por mensaje.',
    comentarios: ['¿Cuánto cuesta el menú de hoy?', '¿Hacen entregas a domicilio?', '¿Se puede reservar mesa para el fin de semana?'],
    ideas: [
      ['Así lo preparamos', 'Esto pasa antes de que llegue a tu mesa.'],
      ['El plato estrella', 'Si vienes por primera vez, pide este.'],
      ['El menú de hoy', '¿No sabes qué almorzar? Mira esto.'],
      ['El primer bocado', 'Mira la cara de quien lo prueba.'],
      ['Ingredientes frescos', 'Así escogemos lo que vas a comer.'],
      ['Para compartir', 'Esto alcanza para toda la mesa.'],
    ],
  },
  ropa: {
    llamada: 'Escríbenos tu talla y te la separamos.',
    comentarios: ['¿Tienen disponible en otras tallas?', '¿Hacen envíos?', '¿Qué precio tiene y en qué colores viene?'],
    ideas: [
      ['Una prenda, tres looks', 'Una sola prenda y tres formas de usarla.'],
      ['Recién llegado', 'Acaba de llegar y no va a durar.'],
      ['Pruébatelo conmigo', 'Así queda puesto de verdad.'],
      ['Qué ponerte para', '¿Tienes un evento? Te armo el conjunto.'],
      ['La tela de cerca', 'Fíjate en este detalle antes de comprar.'],
      ['Elige entre dos', '¿Con cuál te quedas, el uno o el dos?'],
    ],
  },
  comercio: {
    llamada: 'Escríbenos y te ayudamos a elegir.',
    comentarios: ['¿Lo tienen disponible?', '¿Hacen envíos?', '¿Qué precio tiene y dónde están ubicados?'],
    ideas: [
      ['Lo más pedido', 'Esto es lo que más se llevan nuestros clientes.'],
      ['Recién llegado', 'Mira lo que acaba de entrar.'],
      ['Regalos que sí gustan', '¿No sabes qué regalar? Mira estas opciones.'],
      ['Cómo se usa', 'Muchos lo compran y no saben que también sirve para esto.'],
      ['Compara antes de elegir', 'Estas dos opciones parecen iguales, pero no.'],
      ['Detrás del mostrador', 'Así empieza un día en nuestro negocio.'],
    ],
  },
  servicio: {
    llamada: 'Escríbenos y agenda tu turno.',
    comentarios: ['¿Cuánto cuesta el servicio?', '¿Tienen turno disponible esta semana?', '¿Atienden a domicilio?'],
    ideas: [
      ['Antes y después', 'Mira cómo llegó y cómo quedó.'],
      ['Señales de que necesitas ayuda', 'Si te está pasando esto, no lo dejes para después.'],
      ['Así trabajamos', 'Esto hacemos desde que nos contactas.'],
      ['El error más común', 'Antes de intentarlo en casa, mira esto.'],
      ['Cuánto tarda', 'En este tiempo lo tienes listo.'],
      ['Un cliente contento', 'Mira lo que pasó al entregar el trabajo.'],
    ],
  },
  otro: {
    llamada: 'Escríbenos y te contamos más.',
    comentarios: ['¿Qué precio tiene?', '¿Dónde están ubicados?', '¿Qué días atienden?'],
    ideas: [
      ['Qué hacemos', 'Si todavía no nos conoces, esto es lo que hacemos.'],
      ['Detrás de cámaras', 'Así empieza un día en nuestro negocio.'],
      ['Lo más pedido', 'Esto es lo que más nos piden.'],
      ['Por qué empezamos', 'Todo comenzó con esta idea.'],
      ['Una duda frecuente', 'Muchos nos preguntan esto antes de decidirse.'],
      ['Un cliente contento', 'Mira su reacción al recibirlo.'],
    ],
  },
} satisfies Record<string, Rubro>;

function guiaDelRubro(tipo: TipoNegocio, personalizado: string | null): Rubro {
  if (tipo !== 'otro') return GUIAS[tipo];
  const guia = esRubroDeServicios(tipo, personalizado) ? GUIAS.servicio : GUIAS.otro;
  if (!personalizado) return guia;
  // El rubro que escribió el usuario aparece en la primera idea.
  const [[, gancho], ...resto] = guia.ideas;
  return { ...guia, ideas: [[`${personalizado} por dentro`, gancho], ...resto] };
}

/** Muestras inventadas del rubro: nunca se presentan como comentarios de la cuenta. */
export function comentariosDeEjemplo(tipo: TipoNegocio, personalizado: string | null): readonly string[] {
  return guiaDelRubro(tipo, personalizado).comentarios;
}

/** Ideas que no aparecen en los consejos, para cuando se le piden más a Flor. */
export function masIdeas(tipo: TipoNegocio, personalizado: string | null) {
  const { ideas, llamada } = guiaDelRubro(tipo, personalizado);
  return { ideas: ideas.slice(3).map(([titulo, gancho]) => ({ titulo, gancho })), llamada };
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
  // La primera idea responde a la audiencia (si hay señales); el resto son del rubro.
  const deLaAudiencia: [string, string] | null = demandas.length
    ? [DEMANDAS[demandas[0].clave].titulo, DEMANDAS[demandas[0].clave].gancho]
    : repetidos.length ? [`Vuelve sobre «${repetidos[0].palabra}»`, `Lo que todavía no te contamos sobre ${repetidos[0].palabra}.`] : null;

  return {
    destacado: destacar(videos),
    pedidos: { origen: demandas.length ? 'comentarios' : items.length ? 'temas' : 'ninguno', items },
    ideas: (deLaAudiencia ? [deLaAudiencia, ...guia.ideas] : guia.ideas).slice(0, 3).map(idea),
  };
}

const PALABRAS: Record<TipoNegocio, { vendido: string; reponer: string }> = {
  belleza: { vendido: 'servicio', reponer: '¿Qué productos de belleza debo reponer?' },
  panaderia: { vendido: 'pan o producto', reponer: '¿Qué insumos debo reponer?' },
  cafeteria: { vendido: 'bebida o producto', reponer: '¿Qué insumos debo reponer?' },
  comida: { vendido: 'plato', reponer: '¿Qué ingredientes debo reponer?' },
  ropa: { vendido: 'prenda', reponer: '¿Qué prendas debo reponer?' },
  comercio: { vendido: 'producto', reponer: '¿Qué mercadería debo reponer?' },
  otro: { vendido: 'producto', reponer: '¿Qué necesito comprar?' },
};

/** Sugerencias para Flor; el adaptador sabe responder cada una. */
export function preguntasHabituales(tipo: TipoNegocio, personalizado: string | null): string[] {
  const { vendido, reponer } = PALABRAS[tipo];
  const palabra = tipo === 'otro' && esRubroDeServicios(tipo, personalizado) ? 'servicio' : vendido;
  return [
    '¿Cómo van mis ventas de hoy?',
    `¿Qué ${palabra} se vende más?`,
    reponer,
    'Dame una idea de video para atraer clientes',
    'Registrar una venta',
  ];
}
