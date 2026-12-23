import { NavigationProp, useNavigation } from '@react-navigation/native';
import { Image } from 'expo-image';
import { Pressable, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { Tarjeta, Texto } from '../design-system/atoms';
import { Carrusel, Fila } from '../design-system/molecules';
import { Pantalla } from '../design-system/organisms/Pantalla';
import { useAccesibilidad } from '../design-system/theme/AccessibilityProvider';
import { useEsAncho } from '../design-system/responsive';
import { colors, radius, spacing } from '../design-system/tokens';
import { usePanel } from '../hooks/usePanel';

const croissant = require('../../../assets/figma/croissant.svg');

export function InicioScreen() {
  const { negocio, panel } = usePanel('hoy');
  const navigation = useNavigation<NavigationProp<Record<string, object | undefined>>>();
  const { escala } = useAccesibilidad();
  const ancho = useEsAncho();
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
      <Texto variante="dato" color={colors.blanco}>{r.valor}</Texto>
      <Texto color={colors.blanco}>{r.detalle}</Texto>
    </Pressable>
  );

  return (
    <Pantalla saludo={`¡Hola, ${negocio.nombre}!`} alertas={panel?.alertas ?? []}>
      <Texto variante="titulo" color={colors.texto}>Así va tu día</Texto>
      {ancho ? (
        <View style={styles.rejilla}>{resumen.map((r) => carta(r, [styles.enRejilla, escala >= 1.3 && { flexBasis: '45%' }]))}</View>
      ) : (
        <Carrusel>{resumen.map((r) => carta(r, styles.enCarrusel))}</Carrusel>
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
  rejilla: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  enRejilla: { flexBasis: '22%', flexGrow: 1 },
  enCarrusel: { flexGrow: 1 },
  carta: { minHeight: 164, borderRadius: radius.tarjeta, padding: spacing.xl, gap: spacing.xs },
});
