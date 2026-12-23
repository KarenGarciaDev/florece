import { MaterialIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { ComponentRef, ReactNode, useEffect, useRef, useState } from 'react';
import { Animated, Easing, KeyboardAvoidingView, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useEsAncho } from '../responsive';
import { useTema } from '../theme/BusinessThemeProvider';
import { colors, radius, spacing, TOUCH_MIN } from '../tokens';
import { Texto } from '../atoms';

export const logo = require('../../../../assets/figma/logo.png');

export function Marca() {
  return (
    <View style={styles.marca}>
      <Image source={logo} style={{ width: 40, height: 40 }} contentFit="contain" accessible={false} />
      <Texto variante="logotipo">FLORECE</Texto>
    </View>
  );
}

export function BotonIcono({ icono, etiqueta, onPress }: {
  icono: keyof typeof MaterialIcons.glyphMap; etiqueta: string; onPress: () => void;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={etiqueta} onPress={onPress} style={styles.icono}>
      <MaterialIcons name={icono} size={26} color={colors.tinta} />
    </Pressable>
  );
}

export function Fila({ titulo, detalle, valor, inicio, onPress }: {
  titulo: string; detalle?: string; valor?: string; inicio?: ReactNode; onPress?: () => void;
}) {
  const tema = useTema();
  return (
    <Pressable accessibilityRole={onPress ? 'button' : undefined} disabled={!onPress} onPress={onPress} style={styles.fila}>
      {inicio}
      <View style={{ flex: 1 }}>
        <Texto variante="accion">{titulo}</Texto>
        {detalle ? <Texto variante="detalle" color={colors.texto}>{detalle}</Texto> : null}
      </View>
      {valor ? <Texto variante="accion" color={tema.acento}>{valor}</Texto> : null}
      {onPress ? <MaterialIcons name="chevron-right" size={24} color={colors.tinta} /> : null}
    </Pressable>
  );
}

export function Segmentos<T extends string>({ opciones, valor, onCambio }: {
  opciones: readonly { valor: T; titulo: string }[]; valor: T; onCambio: (v: T) => void;
}) {
  const tema = useTema();
  return (
    <View style={styles.segmentos}>
      {opciones.map((o) => {
        const activo = o.valor === valor;
        return (
          <Pressable
            key={o.valor}
            accessibilityRole="tab"
            accessibilityState={{ selected: activo }}
            onPress={() => onCambio(o.valor)}
            style={[styles.segmento, activo && { backgroundColor: tema.acento }]}
          >
            <Texto color={activo ? colors.blanco : colors.tinta} style={{ textAlign: 'center' }}>{o.titulo}</Texto>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Barra({ etiqueta, proporcion, valor, color, apilada }: {
  etiqueta: string; proporcion: number; valor: string; color?: string; apilada?: boolean;
}) {
  const tema = useTema();
  return (
    <View style={[styles.barra, apilada && styles.barraApilada]} accessible accessibilityLabel={`${etiqueta}: ${valor}`}>
      <Texto style={apilada ? undefined : { width: 110, flexShrink: 1 }}>{apilada ? `${etiqueta} · ${valor}` : etiqueta}</Texto>
      <View style={[styles.pista, apilada && { flex: 0 }]}>
        <View style={{ width: `${Math.round(Math.min(1, Math.max(0, proporcion)) * 100)}%`, height: 9, backgroundColor: color ?? tema.acento, borderRadius: radius.barra }} />
      </View>
      {!apilada && <Texto style={{ minWidth: 62, textAlign: 'right' }}>{valor}</Texto>}
    </View>
  );
}

/** Foto de perfil; si no hay o no carga, las iniciales. */
export function Avatar({ url, nombre, tamano = 64 }: { url?: string | null; nombre: string; tamano?: number }) {
  const tema = useTema();
  const [fallida, setFallida] = useState<string | null>(null);
  const forma = { width: tamano, height: tamano, borderRadius: tamano / 2 };
  if (url && url !== fallida) {
    return <Image source={{ uri: url }} style={forma} contentFit="cover" onError={() => setFallida(url)} accessibilityLabel={`Foto de perfil de ${nombre}`} />;
  }
  const iniciales = nombre.replace(/^@/, '').split(/[\s._]+/).filter(Boolean).slice(0, 2).map((p) => [...p][0].toUpperCase()).join('');
  return (
    <View style={[forma, styles.iniciales, { backgroundColor: tema.acento }]} accessible accessibilityLabel={`Perfil de ${nombre}`}>
      <Texto variante="titulo" color={colors.blanco}>{iniciales || '?'}</Texto>
    </View>
  );
}

/** Barra animada para tareas sin porcentaje conocido. */
export function BarraProgreso() {
  const tema = useTema();
  const [ancho, setAncho] = useState(0);
  const [avance] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const ciclo = Animated.loop(Animated.timing(avance, { toValue: 1, duration: 1400, easing: Easing.inOut(Easing.ease), useNativeDriver: false }));
    ciclo.start();
    return () => ciclo.stop();
  }, [avance]);
  const tramo = ancho * 0.4;
  return (
    <View accessibilityRole="progressbar" accessibilityLabel="Analizando" onLayout={(e) => setAncho(e.nativeEvent.layout.width)} style={styles.progreso}>
      <Animated.View style={{ width: tramo, height: 9, borderRadius: radius.barra, backgroundColor: tema.acento, transform: [{ translateX: avance.interpolate({ inputRange: [0, 1], outputRange: [-tramo, ancho] }) }] }} />
    </View>
  );
}

/** Una tarjeta por página, deslizable; los puntos indican y cambian la página. */
export function Carrusel({ children }: { children: ReactNode[] }) {
  const tema = useTema();
  const lista = useRef<ComponentRef<typeof ScrollView>>(null);
  const [ancho, setAncho] = useState(0);
  const [pagina, setPagina] = useState(0);
  return (
    <View onLayout={(e) => setAncho(e.nativeEvent.layout.width)}>
      <ScrollView
        ref={lista}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={(e) => ancho && setPagina(Math.round(e.nativeEvent.contentOffset.x / ancho))}
      >
        {children.map((hijo, i) => <View key={i} style={{ width: ancho }}>{hijo}</View>)}
      </ScrollView>
      <View style={styles.puntos}>
        {children.map((_, i) => (
          <Pressable
            key={i}
            accessibilityRole="button"
            accessibilityLabel={`Tarjeta ${i + 1} de ${children.length}`}
            accessibilityState={{ selected: i === pagina }}
            onPress={() => lista.current?.scrollTo({ x: i * ancho, animated: true })}
            style={styles.zonaPunto}
          >
            <View style={[styles.punto, { backgroundColor: i === pagina ? tema.acento : colors.pista }, i === pagina && { width: 22 }]} />
          </Pressable>
        ))}
      </View>
    </View>
  );
}

export function Hoja({ visible, titulo, onCerrar, children }: {
  visible: boolean; titulo: string; onCerrar: () => void; children: ReactNode;
}) {
  const ancho = useEsAncho();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCerrar} statusBarTranslucent>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <SafeAreaView style={styles.fondoModal}>
        <View style={[styles.modal, ancho && { maxWidth: 560, padding: spacing.xxl }]}>
          <View style={styles.modalCabecera}>
            <Texto variante="titulo" style={{ flex: 1 }}>{titulo}</Texto>
            <BotonIcono icono="close" etiqueta="Cerrar" onPress={onCerrar} />
          </View>
          <ScrollView style={{ flexShrink: 1 }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: spacing.md }}>{children}</ScrollView>
        </View>
      </SafeAreaView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  iniciales: { alignItems: 'center', justifyContent: 'center' },
  progreso: { height: 9, overflow: 'hidden', backgroundColor: colors.pista, borderRadius: radius.barra },
  puntos: { flexDirection: 'row', justifyContent: 'center' },
  zonaPunto: { minWidth: 32, height: TOUCH_MIN, alignItems: 'center', justifyContent: 'center' },
  punto: { width: 10, height: 10, borderRadius: 5 },
  marca: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  icono: { width: TOUCH_MIN, height: TOUCH_MIN, borderRadius: TOUCH_MIN / 2, backgroundColor: colors.blanco, alignItems: 'center', justifyContent: 'center' },
  fila: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: TOUCH_MIN, paddingVertical: spacing.sm },
  segmentos: { flexDirection: 'row', gap: spacing.xs, backgroundColor: colors.blanco, borderRadius: radius.chip, padding: spacing.xxs },
  segmento: { flex: 1, minHeight: TOUCH_MIN, paddingHorizontal: 2, borderRadius: radius.chip, alignItems: 'center', justifyContent: 'center' },
  barra: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 28 },
  barraApilada: { flexDirection: 'column', alignItems: 'stretch', gap: spacing.xxs },
  pista: { flex: 1, height: 9, backgroundColor: colors.pista, borderRadius: radius.barra },
  fondoModal: { flex: 1, backgroundColor: '#27213d8a', justifyContent: 'center', padding: spacing.lg },
  modal: { backgroundColor: colors.crema, borderRadius: radius.modal, padding: spacing.lg, maxHeight: '100%', width: '100%', maxWidth: 448, alignSelf: 'center', gap: spacing.md },
  modalCabecera: { flexDirection: 'row', alignItems: 'center' },
});
