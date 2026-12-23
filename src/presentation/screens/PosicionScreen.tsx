import { StyleSheet, View } from 'react-native';
import { InteligenciaContenido } from '../../core/domain/InteligenciaContenido';
import { Boton, Tarjeta, Texto } from '../design-system/atoms';
import { Avatar, Barra, BarraProgreso, Fila } from '../design-system/molecules';
import { Pantalla } from '../design-system/organisms/Pantalla';
import { useTema } from '../design-system/theme/BusinessThemeProvider';
import { useEsAncho } from '../design-system/responsive';
import { colors, radius, spacing } from '../design-system/tokens';
import { usePosicionamiento } from '../hooks/usePosicionamiento';

function Inteligencia({ datos }: { datos: InteligenciaContenido }) {
  const tema = useTema();
  const { destacado, pedidos, ideas } = datos;
  return (
    <>
      {destacado && (
        <Tarjeta>
          <Texto variante="titulo">Tu video más visto</Texto>
          {!!destacado.descripcion && <Texto variante="accion" color={tema.acento}>«{destacado.descripcion.slice(0, 120)}»</Texto>}
          <Texto variante="detalle" color={colors.texto}>{destacado.vistas.toLocaleString('es-EC')} vistas. Qué pudo ayudar:</Texto>
          {destacado.razones.map((r) => <Texto key={r} variante="detalle">• {r}</Texto>)}
        </Tarjeta>
      )}
      <Tarjeta>
        <Texto variante="titulo">Lo que piden tus clientes</Texto>
        <Texto variante="detalle" color={colors.texto}>
          {pedidos.origen === 'comentarios' ? 'Según los comentarios visibles de tus videos.'
            : pedidos.origen === 'temas' ? 'No encontramos preguntas visibles. Estos temas se repiten en tus videos más vistos.'
              : 'Todavía no hay suficiente información. Invita a tu público a preguntar en tu próximo video.'}
        </Texto>
        {pedidos.items.map((p) => <Fila key={p.titulo} titulo={p.titulo} detalle={p.detalle} />)}
      </Tarjeta>
      <Tarjeta style={{ backgroundColor: tema.suave }}>
        <Texto variante="titulo">Idea para tu próximo video</Texto>
        {ideas.map((idea, i) => (
          <View key={idea.titulo} style={styles.idea}>
            <Texto variante="accion" color={tema.acento}>{i + 1}. {idea.titulo}</Texto>
            <Texto variante="detalle">Empieza diciendo: «{idea.gancho}»</Texto>
            <Texto variante="detalle">Cómo grabarlo: {idea.comoGrabarlo}</Texto>
            <Texto variante="detalle">Cierra con: «{idea.llamada}»</Texto>
          </View>
        ))}
      </Tarjeta>
    </>
  );
}

export function PosicionScreen() {
  const tema = useTema();
  const ancho = useEsAncho();
  const { negocio, extraccion, inteligencia, mensaje, disponible, analizando, analizar } = usePosicionamiento();
  const datos = extraccion?.datos;
  // Sin ningún valor conocido queda en 0 y la tarjeta se oculta.
  const sumar = (clave: 'vistas' | 'meGusta' | 'comentarios') =>
    datos?.publicaciones.reduce((s, p) => s + (p[clave] ?? 0), 0) ?? 0;
  const metricas = datos ? ([
    ['Seguidores', datos.seguidores ?? 0, colors.lavanda],
    ['Visualizaciones', sumar('vistas'), colors.suaveNaranja],
    ['Me gusta', datos.meGustaPerfil ?? sumar('meGusta'), colors.suaveRosa],
    ['Comentarios', sumar('comentarios'), colors.suaveVerde],
  ] as const).filter(([, valor]) => valor > 0) : [];
  const top = (datos?.publicaciones ?? []).filter((p) => p.vistas)
    .sort((a, b) => b.vistas! - a.vistas!).slice(0, 3);
  const maximo = top[0]?.vistas ?? 1;

  return (
    <Pantalla saludo={negocio.nombre} titulo="Posicionamiento">
      {negocio.perfilTikTok ? (
        <Tarjeta>
          <View style={styles.perfil}>
            <Avatar url={datos?.avatarUrl} nombre={datos?.nombre || negocio.perfilTikTok} />
            <View style={{ flex: 1 }}>
              <Texto variante="titulo">{datos?.nombre || negocio.nombre}</Texto>
              <Texto variante="detalle" color={colors.texto}>@{negocio.perfilTikTok} · TikTok</Texto>
            </View>
          </View>
        </Tarjeta>
      ) : (
        <Texto variante="detalle" color={colors.texto}>No registraste TikTok; el resto de la app funciona igual.</Texto>
      )}
      {analizando && (
        <Tarjeta style={{ backgroundColor: tema.suave }}>
          <View accessibilityLiveRegion="polite">
            <Texto variante="accion">Estamos analizando tu perfil... Puedes seguir utilizando la app, esto tomará un tiempo.</Texto>
          </View>
          <BarraProgreso />
        </Tarjeta>
      )}
      {negocio.perfilTikTok && disponible && !analizando && (
        <Boton titulo={extraccion ? 'Actualizar análisis' : 'Analizar TikTok'} onPress={analizar} />
      )}
      {mensaje && !analizando && (
        <Tarjeta style={{ backgroundColor: tema.suave }}>
          <View accessibilityLiveRegion="polite"><Texto variante="detalle">{mensaje}</Texto></View>
        </Tarjeta>
      )}
      {datos && (
        <Texto variante="detalle" color={colors.texto}>
          {datos.publicaciones.length} videos · actualizado el {datos.capturadoEl.toLocaleDateString('es-EC')}
        </Texto>
      )}
      {inteligencia && !!datos?.publicaciones.length && <Inteligencia datos={inteligencia} />}
      <View style={styles.rejilla}>
        {metricas.map(([titulo, valor, fondo]) => (
          <View key={titulo} style={[styles.metrica, { backgroundColor: fondo }, ancho && { flexBasis: '22%' }]}>
            <Texto>{titulo}</Texto>
            <Texto variante="titulo">{valor.toLocaleString('es-EC')}</Texto>
          </View>
        ))}
      </View>
      {top.length > 0 && (
        <Tarjeta>
          <Texto variante="accion">Videos con más vistas</Texto>
          {top.map((p) => <Barra key={p.url} etiqueta={(p.descripcion || 'Sin texto').slice(0, 14)} proporcion={p.vistas! / maximo} valor={p.vistas!.toLocaleString('es-EC')} />)}
        </Tarjeta>
      )}
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  rejilla: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  metrica: { flexBasis: '46%', flexGrow: 1, borderRadius: radius.chip, padding: spacing.md, gap: spacing.xs },
  idea: { gap: spacing.xxs, paddingTop: spacing.sm },
  perfil: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
});
