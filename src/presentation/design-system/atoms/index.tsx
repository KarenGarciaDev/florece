import { ReactNode } from 'react';
import { Pressable, StyleProp, StyleSheet, Text, TextInput, TextInputProps, TextStyle, View, ViewStyle } from 'react-native';
import { limpiarNumero } from '../../../core/domain/entradaNumerica';
import { escalar, useAccesibilidad } from '../theme/AccessibilityProvider';
import { useTema } from '../theme/BusinessThemeProvider';
import { colors, radius, spacing, TOUCH_MIN, typography } from '../tokens';

export function Texto({ variante = 'etiqueta', color = colors.tinta, style, children }: {
  variante?: keyof typeof typography; color?: string; style?: StyleProp<TextStyle>; children: ReactNode;
}) {
  const { escala } = useAccesibilidad();
  return <Text style={escalar(StyleSheet.flatten([typography[variante], { color }, style]), escala)}>{children}</Text>;
}

export function Boton({ titulo, onPress, variante = 'primario', deshabilitado, style }: {
  titulo: string; onPress: () => void; variante?: 'primario' | 'texto' | 'suave';
  deshabilitado?: boolean; style?: StyleProp<ViewStyle>;
}) {
  const tema = useTema();
  const fondo = variante === 'primario' ? tema.primario : variante === 'suave' ? tema.suave : 'transparent';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!deshabilitado }}
      disabled={deshabilitado}
      onPress={onPress}
      style={({ pressed }) => [styles.boton, { backgroundColor: fondo, opacity: deshabilitado ? 0.45 : pressed ? 0.8 : 1 }, style]}
    >
      <Texto variante="accion" color={variante === 'primario' ? colors.blanco : tema.acento}>{titulo}</Texto>
    </Pressable>
  );
}

const NUMERICOS = {
  dinero: { decimales: 2, teclado: 'decimal-pad' },
  cantidad: { decimales: 3, teclado: 'decimal-pad' },
  entero: { decimales: 0, teclado: 'number-pad' },
} as const;

export function Campo({ etiqueta, sinEtiqueta, numerico, style, onChangeText, ...props }: TextInputProps & {
  etiqueta: string;
  /** Cuando la pantalla ya muestra la pregunta encima. */
  sinEtiqueta?: boolean;
  /** Impide escribir o pegar letras, también en la web. */
  numerico?: keyof typeof NUMERICOS;
}) {
  const { escala } = useAccesibilidad();
  const regla = numerico ? NUMERICOS[numerico] : null;
  return (
    <View style={{ gap: spacing.xxs }}>
      {!sinEtiqueta && <Texto>{etiqueta}</Texto>}
      <TextInput accessibilityLabel={etiqueta} placeholderTextColor="#766c77" style={escalar(StyleSheet.flatten([styles.campo, style]), escala)}
        keyboardType={regla?.teclado}
        {...props}
        onChangeText={regla && onChangeText ? (texto) => onChangeText(limpiarNumero(texto, regla.decimales)) : onChangeText}
      />
    </View>
  );
}

export function Tarjeta({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.tarjeta, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  boton: { minHeight: 56, borderRadius: radius.boton, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
  campo: {
    minHeight: TOUCH_MIN + 4, borderWidth: 1, borderColor: colors.bordeCampo, borderRadius: radius.campo,
    backgroundColor: colors.blanco, paddingHorizontal: spacing.md, color: colors.tinta, ...typography.accion,
  },
  tarjeta: { backgroundColor: colors.blanco, borderRadius: radius.tarjeta, padding: spacing.lg, gap: spacing.sm },
});
