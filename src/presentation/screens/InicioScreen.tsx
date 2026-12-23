import { NavigationProp, useNavigation } from '@react-navigation/native';
import { Image } from 'expo-image';
import { Platform, Pressable, ScrollView, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { Tarjeta, Texto } from '../design-system/atoms';
import { Fila } from '../design-system/molecules';
import { Pantalla } from '../design-system/organisms/Pantalla';
import { useAccesibilidad } from '../design-system/theme/AccessibilityProvider';
import { colors, radius, spacing } from '../design-system/tokens';
import { usePanel } from '../hooks/usePanel';

const croissant = require('../../../assets/figma/croissant.svg');

export function InicioScreen() {
  const { negocio, panel } = usePanel('hoy');
  const navigation = useNavigation<NavigationProp<Record<string, object | undefined>>>();
  const { escala } = useAccesibilidad();
  // initial: false deja el menú de Negocio debajo, para que "Volver" funcione.
  const gestion = (screen: string, params?: object) => () => navigation.navigate('Gestion', { screen, params, initial: false });
  const resumen = panel ? [
    { titulo: 'Ventas de hoy', ir: gestion('Ventas'), valor: panel.totalVentas.formatear(), detalle: `Ventas registradas: ${panel.ventas.length}`, color: colors.ventas },
    { titulo: 'Gastos de hoy', ir: gestion('Gastos'), valor: panel.totalGastos.formatear(), detalle: `Gastos registrados: ${panel.gastos.length}`, color: colors.rosa },
    { titulo: 'Ganancia estimada', ir: () => navigation.navigate('Reportes'), valor: panel.ganancia.formatear(), detalle: 'Ventas menos gastos', color: colors.verde },
    { titulo: 'Lo más vendido', ir: gestion('Inventario', { categoria: 'producto' }), valor: panel.topProducto?.concepto ?? '—', detalle: panel.topProducto ? `${panel.topProducto.unidades} unidades · ${panel.topProducto.total.formatear()}` : 'Sin ventas hoy', color: colors.violeta },
  ] : [];

  const carta = (r: (typeof resumen)[number], tamano: StyleProp<ViewStyle>) => (
    <Pressable
      key={r.titulo}
      accessibilityRole="button"
      accessibilityLabel={`${r.titulo}: ${r.valor}`}
      onPress={r.ir}
      style={({ pressed }) => [styles.carta, tamano, { backgroundColor: r.color, opacity: pressed ? 0.85 : 1 }]}
    >
      <Texto variante="titulo" color={colors.blanco}>{r.titulo}</Texto>
      <Texto variante={Platform.OS === 'web' ? 'seccion' : 'dato'} color={colors.blanco}>{r.valor}</Texto>
      <Texto color={colors.blanco}>{r.detalle}</Texto>
    </Pressable>
  );

  return (
    <Pantalla saludo={`¡Hola, ${negocio.nombre}!`} alertas={panel?.alertas ?? []}>
      <Texto variante="titulo" color={colors.texto}>Así va tu día</Texto>
      {Platform.OS === 'web' ? (
        // En computadora no se puede deslizar: las cuatro tarjetas quedan a la vista.
        <View style={styles.rejilla}>{resumen.map((r) => carta(r, [styles.enRejilla, escala >= 1.3 && { flexBasis: '100%' }]))}</View>
      ) : (
        <ScrollView style={{ flexGrow: 0 }} horizontal showsHorizontalScrollIndicator={false} snapToInterval={276 + spacing.md} decelerationRate="fast" contentContainerStyle={{ gap: spacing.md }}>
          {resumen.map((r) => carta(r, { width: 276 }))}
        </ScrollView>
      )}
      <Texto variante="titulo">Lo último</Texto>
      <Tarjeta>
        {!panel?.ventas.length && <Texto variante="detalle" color={colors.texto}>Aún no hay ventas hoy. Regístralas desde Negocio.</Texto>}
        {panel?.ventas.slice(0, 3).map((v) => (
          <Fila
            key={v.id}
            titulo={`${v.cantidad} × ${v.concepto}`}
            detalle={`Venta · ${v.total.formatear()}`}
            inicio={negocio.tipoNegocio === 'panaderia' ? <Image source={croissant} style={{ width: 36, height: 36 }} accessible={false} /> : undefined}
          />
        ))}
      </Tarjeta>
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  rejilla: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  enRejilla: { flexBasis: '46%', flexGrow: 1, padding: spacing.md },
  carta: { minHeight: 164, borderRadius: radius.tarjeta, padding: spacing.xl, gap: spacing.xs },
});
