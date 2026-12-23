import { MaterialIcons } from '@expo/vector-icons';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useEffect, useState } from 'react';
import { Keyboard, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAccesibilidad } from '../design-system/theme/AccessibilityProvider';
import { Marca } from '../design-system/molecules';
import { useEsAncho } from '../design-system/responsive';
import { useTema } from '../design-system/theme/BusinessThemeProvider';
import { colors, fonts, radius, spacing, TOUCH_MIN } from '../design-system/tokens';

const PESTANAS: Record<string, { titulo: string; icono: keyof typeof MaterialIcons.glyphMap }> = {
  Inicio: { titulo: 'Inicio', icono: 'home' },
  Gestion: { titulo: 'Negocio', icono: 'store' },
  Hablar: { titulo: 'Hablar', icono: 'mic-none' },
  Posicion: { titulo: 'Posición', icono: 'share' },
  Reportes: { titulo: 'Informes', icono: 'insert-chart-outlined' },
};

function useTecladoAbierto() {
  const [abierto, setAbierto] = useState(false);
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const ver = Keyboard.addListener('keyboardDidShow', () => setAbierto(true));
    const ocultar = Keyboard.addListener('keyboardDidHide', () => setAbierto(false));
    return () => { ver.remove(); ocultar.remove(); };
  }, []);
  return abierto;
}

/** Icono y texto en columna: el círculo de Hablar nunca puede tapar su etiqueta. */
export function BarraNavegacion({ state, navigation }: BottomTabBarProps) {
  const tema = useTema();
  const { bottom } = useSafeAreaInsets();
  const { escala } = useAccesibilidad();
  const lateral = useEsAncho();
  const teclado = useTecladoAbierto();
  if (teclado && !lateral) return null;

  return (
    <View style={[styles.barra, lateral ? styles.lateral : { paddingBottom: bottom + spacing.xs }]}>
      {lateral && <View style={styles.marca}><Marca /></View>}
      {state.routes.map((ruta, i) => {
        const { titulo, icono } = PESTANAS[ruta.name];
        const activa = state.index === i;
        const color = activa ? tema.primario : colors.texto;
        const hablar = ruta.name === 'Hablar';
        const pulsar = () => {
          const evento = navigation.emit({ type: 'tabPress', target: ruta.key, canPreventDefault: true });
          if (!activa && !evento.defaultPrevented) navigation.navigate(ruta.name, ruta.params);
        };
        return (
          <Pressable key={ruta.key} accessibilityRole="tab" accessibilityLabel={titulo} accessibilityState={{ selected: activa }} onPress={pulsar} style={lateral ? [styles.pestanaLateral, activa && { backgroundColor: tema.suave }] : styles.pestana}>
            <View style={styles.zonaIcono}>
              {hablar ? (
                <View style={[styles.circulo, { backgroundColor: tema.acento }]}>
                  <MaterialIcons name={icono} size={26} color={colors.blanco} />
                </View>
              ) : (
                <MaterialIcons name={icono} size={26} color={color} />
              )}
            </View>
            {/* Tope de 115% para que cinco etiquetas quepan en una fila. */}
            <Text numberOfLines={1} maxFontSizeMultiplier={1} style={[styles.titulo, { color, fontSize: (lateral ? 16 : 12) * Math.min(escala, 1.15) }]}>
              {titulo}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  barra: { flexDirection: 'row', backgroundColor: colors.blanco, borderTopWidth: 1, borderTopColor: colors.borde, paddingTop: spacing.xs },
  pestana: { flex: 1, minHeight: TOUCH_MIN, alignItems: 'center', gap: spacing.xxs },
  lateral: { width: 220, flexDirection: 'column', borderTopWidth: 0, borderRightWidth: 1, borderRightColor: colors.borde, padding: spacing.md, gap: spacing.xs },
  marca: { paddingVertical: spacing.md, alignItems: 'center' },
  pestanaLateral: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: TOUCH_MIN, borderRadius: radius.chip, paddingHorizontal: spacing.md },
  zonaIcono: { height: 46, alignItems: 'center', justifyContent: 'center' },
  circulo: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  titulo: { fontFamily: fonts.titulo },
});
