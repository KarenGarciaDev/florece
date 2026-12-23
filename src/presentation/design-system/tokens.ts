// Extraído del Figma "FLORECE-PROTOTIPO" (variables y capas del sistema de diseño).
export const colors = {
  tinta: '#27213d',
  texto: '#665f74',
  crema: '#fff9f5',
  /** Contador de la campana: igual en todos los rubros. */
  notificacion: '#c62828',
  blanco: '#ffffff',
  borde: '#ede5e0',
  bordeCampo: '#786e80',
  casilla: '#62586f',
  pista: '#e9dfd8',
  accion: '#c2410c',
  acento: '#7138d4',
  lavanda: '#ede4ff',
  rosa: '#a5295e',
  verde: '#086450',
  azul: '#246399',
  violeta: '#6437a0',
  ventas: '#b83e09',
  suaveNaranja: '#ffe5d3',
  suaveRosa: '#fbe0ee',
  suaveVerde: '#dcf1e7',
  suaveAzul: '#e0ecff',
} as const;

export const spacing = { xxs: 4, xs: 6, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32 } as const;
export const radius = { barra: 4, campo: 10, chip: 14, boton: 19, tarjeta: 22, modal: 24 } as const;
export const TOUCH_MIN = 48;

export const fonts = {
  titulo: 'PatuaOne_400Regular',
  marca: 'SortsMillGoudy_400Regular',
} as const;

export const typography = {
  marca: { fontFamily: fonts.marca, fontSize: 56, lineHeight: 72 },
  logotipo: { fontFamily: fonts.marca, fontSize: 20, lineHeight: 30 },
  cuerpo: { fontFamily: fonts.marca, fontSize: 18, lineHeight: 26 },
  detalle: { fontFamily: fonts.marca, fontSize: 15, lineHeight: 22 },
  dato: { fontFamily: fonts.titulo, fontSize: 34, lineHeight: 42, fontVariant: ['tabular-nums' as const] },
  seccion: { fontFamily: fonts.titulo, fontSize: 29, lineHeight: 36 },
  titulo: { fontFamily: fonts.titulo, fontSize: 22, lineHeight: 28 },
  accion: { fontFamily: fonts.titulo, fontSize: 17, lineHeight: 22 },
  etiqueta: { fontFamily: fonts.titulo, fontSize: 14, lineHeight: 20 },
  micro: { fontFamily: fonts.titulo, fontSize: 12, lineHeight: 16 },
};
