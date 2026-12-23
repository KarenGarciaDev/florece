import { MaterialIcons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Inventario } from '../../../core/domain/Inventario';
import { Boton, Campo, Texto } from '../atoms';
import { useTema } from '../theme/BusinessThemeProvider';
import { colors, radius, spacing, TOUCH_MIN } from '../tokens';

/** Elegir producto o servicio y cantidad; el total se calcula solo. */
export function FormularioVenta({ productos, ocupado, onGuardar, onIrAInventario }: {
  productos: readonly Inventario[];
  ocupado: boolean;
  onGuardar: (productoId: string, cantidad: number) => void;
  onIrAInventario: () => void;
}) {
  const tema = useTema();
  const [productoId, setProductoId] = useState<string | null>(null);
  const [texto, setTexto] = useState('1');

  if (!productos.length) {
    return (
      <>
        <Texto variante="cuerpo">
          Aún no tienes productos ni servicios registrados. Agrégalos en Inventario para empezar a vender
        </Texto>
        <Boton titulo="Ir a Inventario" onPress={onIrAInventario} />
      </>
    );
  }

  const producto = productos.find((p) => p.id === productoId) ?? null;
  const cantidad = /^\d+$/.test(texto) ? Number(texto) : 0;
  const error = !producto ? null
    : cantidad < 1 ? 'Escribe una cantidad entera mayor que cero.'
      : !producto.esServicio && cantidad > producto.disponible ? `Solo hay ${producto.disponible} disponibles.`
        : null;
  const total = producto?.precio && !error ? producto.precio.multiplicar(cantidad) : null;
  const hayNoVendibles = productos.some((p) => !p.precio || (!p.esServicio && p.disponible < 1));

  return (
    <>
      <Texto variante="accion">Producto o servicio</Texto>
      {productos.map((p) => {
        const activo = p.id === productoId;
        const vendible = !!p.precio && (p.esServicio || p.disponible >= 1);
        return (
          <Pressable
            key={p.id}
            accessibilityRole="radio"
            accessibilityState={{ checked: activo, disabled: !vendible }}
            disabled={!vendible}
            onPress={() => setProductoId(p.id)}
            style={[styles.opcion, activo && { borderColor: tema.acento, backgroundColor: tema.suave }, !vendible && styles.inactiva]}
          >
            <MaterialIcons name={activo ? 'radio-button-checked' : 'radio-button-unchecked'} size={24} color={tema.acento} />
            <View style={{ flex: 1 }}>
              <Texto variante="accion">{p.nombre}</Texto>
              <Texto variante="detalle" color={colors.texto}>
                {p.precio ? `${p.precio.formatear()} c/u` : 'Sin precio'} · {p.esServicio ? 'Servicio' : `Stock: ${p.disponible}`}
              </Texto>
            </View>
          </Pressable>
        );
      })}
      {hayNoVendibles && <Boton variante="texto" titulo="Completar precio o stock en Inventario" onPress={onIrAInventario} />}
      <Texto variante="accion">Cantidad</Texto>
      <Campo etiqueta="Cantidad" placeholder="Cantidad" value={texto} onChangeText={setTexto} numerico="entero" />
      {error && <Texto color={colors.rosa}>{error}</Texto>}
      <View style={[styles.resumen, { backgroundColor: tema.suave }]} accessibilityLiveRegion="polite">
        <Texto color={colors.texto}>
          {producto?.precio && total ? `${cantidad} × ${producto.precio.formatear()}` : 'Elige qué vendiste y la cantidad'}
        </Texto>
        <Texto variante="dato" color={tema.acento}>Total: {total?.formatear() ?? '—'}</Texto>
      </View>
      <Boton titulo="Guardar venta" deshabilitado={!total || ocupado} onPress={() => onGuardar(producto!.id, cantidad)} />
    </>
  );
}

const styles = StyleSheet.create({
  opcion: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: TOUCH_MIN, padding: spacing.md,
    borderWidth: 2, borderColor: colors.borde, borderRadius: radius.chip, backgroundColor: colors.blanco,
  },
  inactiva: { opacity: 0.5 },
  resumen: { borderRadius: radius.chip, padding: spacing.lg, gap: spacing.xs },
});
