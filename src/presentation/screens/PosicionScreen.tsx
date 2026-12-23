import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { PerfilBigFive, Rasgo, RASGOS } from '../../core/domain/PerfilBigFive';
import { Boton, Tarjeta, Texto } from '../design-system/atoms';
import { Barra } from '../design-system/molecules';
import { Pantalla } from '../design-system/organisms/Pantalla';
import { useTema } from '../design-system/theme/BusinessThemeProvider';
import { useEsAncho } from '../design-system/responsive';
import { colors, radius, spacing } from '../design-system/tokens';
import { usePosicionamiento } from '../hooks/usePosicionamiento';

const NOMBRES: Record<Rasgo, string> = {
  apertura: 'Apertura', responsabilidad: 'Responsabilidad', extraversion: 'Extraversión',
  amabilidad: 'Amabilidad', neuroticismo: 'Neuroticismo',
};
function BigFive({ perfil, tieneTikTok }: { perfil: PerfilBigFive; tieneTikTok: boolean }) {
  const puntajes = perfil.puntajes;
  return (
    <Tarjeta>
      <Texto variante="titulo">Perfil Big Five</Texto>
      <Texto variante="detalle" color={colors.texto}>
        {puntajes ? 'Estimación orientativa por palabras de tus publicaciones; no es un test psicométrico.'
          : tieneTikTok ? 'Pendiente. Se calcula al analizar al menos 3 publicaciones con descripción.'
            : 'Pendiente. Se calcula a partir de TikTok y no registraste un usuario.'}
      </Texto>
      {puntajes && RASGOS.map((r) => (
        <Barra key={r} apilada etiqueta={NOMBRES[r]} proporcion={puntajes[r] / 100} valor={String(puntajes[r])} />
      ))}
    </Tarjeta>
  );
}

export function PosicionScreen() {
  const tema = useTema();
  const ancho = useEsAncho();
  const { negocio, extraccion, mensaje, disponible, analizando, analizar } = usePosicionamiento();
  const datos = extraccion?.datos;
  const sumar = (clave: 'vistas' | 'meGusta' | 'comentarios') =>
    datos?.publicaciones.reduce((s, p) => s + (p[clave] ?? 0), 0);
  const metricas = datos ? [
    ['Seguidores', datos.seguidores ?? '—', colors.lavanda],
    ['Visualizaciones', sumar('vistas'), colors.suaveNaranja],
    ['Me gusta', datos.meGustaPerfil ?? sumar('meGusta'), colors.suaveRosa],
    ['Comentarios', sumar('comentarios'), colors.suaveVerde],
  ] as const : [];
  const top = [...(datos?.publicaciones ?? [])].sort((a, b) => (b.vistas ?? 0) - (a.vistas ?? 0)).slice(0, 3);
  const maximo = top[0]?.vistas || 1;

  return (
    <Pantalla saludo={negocio.nombre} titulo="Posicionamiento">
      <Texto variante="detalle" color={colors.texto}>
        {negocio.perfilTikTok ? `@${negocio.perfilTikTok} · TikTok` : 'No registraste TikTok; el resto de la app funciona igual.'}
      </Texto>
      {negocio.perfilTikTok && !disponible && (
        <Texto color={colors.rosa}>Scraper no configurado. Define EXPO_PUBLIC_SCRAPER_URL y reinicia Expo.</Texto>
      )}
      {analizando && (
        <Tarjeta style={{ backgroundColor: tema.suave }}>
          <View style={styles.progreso} accessibilityLiveRegion="polite">
            <ActivityIndicator color={tema.acento} />
            <Texto variante="accion" style={{ flex: 1 }}>Analizando tu perfil en segundo plano...</Texto>
          </View>
          <Texto variante="detalle" color={colors.texto}>Puedes seguir usando la app; esto se actualizará solo.</Texto>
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
          {datos.fuente} · {datos.publicaciones.length} videos · capturado el {datos.capturadoEl.toLocaleDateString('es-EC')}
        </Texto>
      )}
      <View style={styles.rejilla}>
        {metricas.map(([titulo, valor, fondo]) => (
          <View key={titulo} style={[styles.metrica, { backgroundColor: fondo }, ancho && { flexBasis: '22%' }]}>
            <Texto>{titulo}</Texto>
            <Texto variante="titulo">{valor}</Texto>
          </View>
        ))}
      </View>
      {top.length > 0 && (
        <Tarjeta>
          <Texto variante="accion">Videos con más vistas</Texto>
          {top.map((p) => <Barra key={p.url} etiqueta={(p.descripcion || 'Sin texto').slice(0, 14)} proporcion={(p.vistas ?? 0) / maximo} valor={String(p.vistas ?? '—')} />)}
        </Tarjeta>
      )}
      <BigFive perfil={negocio.bigFive} tieneTikTok={!!negocio.perfilTikTok} />
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  rejilla: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  metrica: { flexBasis: '46%', flexGrow: 1, borderRadius: radius.chip, padding: spacing.md, gap: spacing.xs },
  progreso: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
});
