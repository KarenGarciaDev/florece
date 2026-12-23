import { MaterialIcons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Alerta } from '../../../core/domain/Alerta';
import { Texto } from '../atoms';
import { colors, radius, spacing, TOUCH_MIN } from '../tokens';

const ICONOS: Record<Alerta['tipo'], keyof typeof MaterialIcons.glyphMap> = {
  inventario: 'inventory-2', auditoria: 'fact-check', finanzas: 'trending-down', pago: 'payments', contenido: 'auto-awesome',
};

/** Banner flotante en la parte superior. */
export function Aviso({ alerta, onCerrar }: { alerta: Alerta; onCerrar: () => void }) {
  const { top } = useSafeAreaInsets();
  return (
    <View style={[styles.zona, { top: top + spacing.sm }]}>
      <Pressable accessibilityRole="alert" accessibilityLiveRegion="polite" onPress={onCerrar} style={styles.aviso}>
        <MaterialIcons name={ICONOS[alerta.tipo]} size={26} color={colors.blanco} />
        <Texto variante="accion" color={colors.blanco} style={{ flex: 1 }}>{alerta.mensaje}</Texto>
        <MaterialIcons name="close" size={22} color={colors.blanco} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  zona: { position: 'absolute', left: spacing.md, right: spacing.md, alignItems: 'center', zIndex: 10, pointerEvents: 'box-none' },
  aviso: {
    width: '100%', maxWidth: 480, minHeight: TOUCH_MIN, flexDirection: 'row', alignItems: 'center', gap: spacing.md,
    padding: spacing.md, borderRadius: radius.chip, backgroundColor: colors.tinta, boxShadow: '0 6px 20px rgba(39, 33, 61, 0.35)',
  },
});
