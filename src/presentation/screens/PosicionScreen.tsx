import { NavigationProp, RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { comentariosDeEjemplo, InteligenciaContenido } from '../../core/domain/InteligenciaContenido';
import { Boton, Tarjeta, Texto } from '../design-system/atoms';
import { Avatar, BarraProgreso, Fila, Hoja } from '../design-system/molecules';
import { Pantalla } from '../design-system/organisms/Pantalla';
import { useTema } from '../design-system/theme/BusinessThemeProvider';
import { useEsAncho } from '../design-system/responsive';
import { colors, radius, spacing } from '../design-system/tokens';
import { usePanel } from '../hooks/usePanel';
import { usePosicionamiento } from '../hooks/usePosicionamiento';
import { PestanasRutas } from '../navigation/rutas';

function Consejos({ datos, onPedirMas }: { datos: InteligenciaContenido; onPedirMas: () => void }) {
  const tema = useTema();
  const { destacado, pedidos, ideas } = datos;
  return (
    <>
      <Texto variante="titulo">Ideas para grabar</Texto>
      {ideas.map((idea, i) => (
        <View key={idea.titulo} style={[styles.idea, { backgroundColor: tema.suave }]}>
          <Texto variante="accion" color={tema.acento}>{i + 1}. {idea.titulo}</Texto>
          <Texto variante="detalle">Empieza diciendo: «{idea.gancho}»</Texto>
          <Texto variante="detalle">Cómo grabarlo: {idea.comoGrabarlo}</Texto>
          <Texto variante="detalle">Cierra con: «{idea.llamada}»</Texto>
        </View>
      ))}
      {pedidos.items.length > 0 && (
        <>
          <Texto variante="titulo">Lo que piden tus clientes</Texto>
          <Texto variante="detalle" color={colors.texto}>
            {pedidos.origen === 'comentarios' ? 'Según los comentarios visibles de tus videos.'
              : 'No encontramos preguntas visibles. Estos temas se repiten en tus videos más vistos.'}
          </Texto>
          {pedidos.items.map((p) => <Fila key={p.titulo} titulo={p.titulo} detalle={p.detalle} />)}
        </>
      )}
      {destacado && (
        <>
          <Texto variante="titulo">Tu video más visto</Texto>
          {!!destacado.descripcion && <Texto variante="accion">«{destacado.descripcion.slice(0, 120)}»</Texto>}
          <Texto variante="detalle" color={colors.texto}>{destacado.vistas.toLocaleString('es-EC')} vistas. Qué pudo ayudar:</Texto>
          {destacado.razones.map((r) => <Texto key={r} variante="detalle">• {r}</Texto>)}
        </>
      )}
      <Boton titulo="Pedir más ideas a Flor" onPress={onPedirMas} />
    </>
  );
}

export function PosicionScreen() {
  const tema = useTema();
  const ancho = useEsAncho();
  const { negocio, extraccion, inteligencia, mensaje, disponible, analizando, analizar } = usePosicionamiento();
  const datos = extraccion?.datos;
  const { panel } = usePanel('hoy', true);
  const navigation = useNavigation<NavigationProp<PestanasRutas>>();
  const { params } = useRoute<RouteProp<PestanasRutas, 'Posicion'>>();
  const [consejos, setConsejos] = useState(false);
  const hayConsejos = !!inteligencia && !!datos?.publicaciones.length;
  // Desde la campana se llega con los consejos abiertos.
  useEffect(() => {
    if (!params?.consejos || !hayConsejos) return;
    setConsejos(true);
    navigation.setParams({ consejos: undefined } as never);
  }, [params?.consejos, hayConsejos]);
  const pedirMas = () => {
    setConsejos(false);
    navigation.navigate('Hablar', { pregunta: 'Dame más ideas para mis videos' });
  };
  // Sin ningún valor conocido queda en 0 y la tarjeta se oculta.
  const sumar = (clave: 'vistas' | 'meGusta') =>
    datos?.publicaciones.reduce((s, p) => s + (p[clave] ?? 0), 0) ?? 0;
  const metricas = datos ? ([
    ['Seguidores', datos.seguidores ?? 0, colors.lavanda],
    ['Visualizaciones', sumar('vistas'), colors.suaveNaranja],
    ['Me gusta', datos.meGustaPerfil ?? sumar('meGusta'), colors.suaveRosa],
  ] as const).filter(([, valor]) => valor > 0) : [];
  return (
    <Pantalla saludo={negocio.nombre} titulo="Posicionamiento" alertas={panel?.alertas ?? []}>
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
      <View style={styles.rejilla}>
        {metricas.map(([titulo, valor, fondo]) => (
          <View key={titulo} style={[styles.metrica, { backgroundColor: fondo }, ancho && { flexBasis: '22%' }]}>
            <Texto>{titulo}</Texto>
            <Texto variante="titulo">{valor.toLocaleString('es-EC')}</Texto>
          </View>
        ))}
      </View>
      {negocio.perfilTikTok && !analizando && (
        <Tarjeta>
          {inteligencia?.pedidos.origen === 'comentarios' ? (
            <>
              <Texto variante="accion">Lo que más piden tus clientes</Texto>
              {inteligencia.pedidos.items.map((p) => <Fila key={p.titulo} titulo={p.titulo} detalle={p.detalle} />)}
            </>
          ) : (
            // Ejemplos del rubro: el título no los atribuye a la cuenta.
            <>
              <Texto variante="accion">Lo que suelen preguntar en tu rubro</Texto>
              {comentariosDeEjemplo(negocio.tipoNegocio, negocio.tipoPersonalizado).map((c) => (
                <View key={c} style={[styles.idea, { backgroundColor: tema.suave }]}><Texto variante="detalle">{c}</Texto></View>
              ))}
            </>
          )}
        </Tarjeta>
      )}
      {hayConsejos && <Boton titulo="Ver consejos de Flor" variante="suave" onPress={() => setConsejos(true)} />}
      <Hoja visible={consejos} titulo="Consejos de Flor" onCerrar={() => setConsejos(false)}>
        {inteligencia && <Consejos datos={inteligencia} onPedirMas={pedirMas} />}
      </Hoja>
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  rejilla: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  metrica: { flexBasis: '46%', flexGrow: 1, borderRadius: radius.chip, padding: spacing.md, gap: spacing.xs },
  idea: { gap: spacing.xxs, padding: spacing.md, borderRadius: radius.chip },
  perfil: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
});
