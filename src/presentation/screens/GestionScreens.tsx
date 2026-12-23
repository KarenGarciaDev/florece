import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Image } from 'expo-image';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { casosDeUso } from '../../bootstrap/container';
import { CategoriaInventario } from '../../core/domain/Inventario';
import { ejemplosDeCatalogo, esRubroDeServicios } from '../../core/domain/UsuarioNegocio';
import { Boton, Campo, Tarjeta, Texto } from '../design-system/atoms';
import { Fila, Hoja, Segmentos } from '../design-system/molecules';
import { FormularioVenta } from '../design-system/organisms/FormularioVenta';
import { Pantalla } from '../design-system/organisms/Pantalla';
import { useEsAncho } from '../design-system/responsive';
import { colors, radius, spacing } from '../design-system/tokens';
import { useAccesibilidad } from '../design-system/theme/AccessibilityProvider';
import { useAccion } from '../hooks/useAccion';
import { usePanel } from '../hooks/usePanel';

export type GestionRutas = { Menu: undefined; Ventas: undefined; Gastos: undefined; Inventario: { categoria?: CategoriaInventario } | undefined; Proveedores: undefined };

const MODULOS = [
  { ruta: 'Ventas', titulo: 'Ventas', detalle: 'Registrar venta', color: colors.ventas, icono: require('../../../assets/figma/ventas.svg'), ancho: 49, alto: 51 },
  { ruta: 'Gastos', titulo: 'Gastos', detalle: 'Compras y gastos', color: colors.rosa, icono: require('../../../assets/figma/gastos.svg'), ancho: 42, alto: 49 },
  { ruta: 'Inventario', titulo: 'Productos', detalle: 'Inventario y stock', color: colors.violeta, icono: require('../../../assets/figma/productos.svg'), ancho: 38, alto: 51 },
  { ruta: 'Proveedores', titulo: 'Proveedores', detalle: 'Contactos de compra', color: colors.azul, icono: require('../../../assets/figma/proveedores.svg'), ancho: 49, alto: 49 },
] as const;

export function MenuNegocioScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<GestionRutas>>();
  const { negocio, panel } = usePanel();
  const { escala } = useAccesibilidad();
  const ancho = useEsAncho();
  return (
    <Pantalla saludo={negocio.nombre} alertas={panel?.alertas ?? []}>
      <View style={styles.rejilla}>
        {MODULOS.map((m) => (
          <Pressable
            key={m.titulo}
            accessibilityRole="button"
            onPress={() => navigation.navigate(m.ruta)}
            style={[styles.modulo, { backgroundColor: m.color }, escala >= 1.3 && { flexBasis: '100%' }, ancho && { flexBasis: '22%' }]}
          >
            <Image source={m.icono} style={{ width: m.ancho, height: m.alto }} accessible={false} />
            <Texto variante="titulo" color={colors.blanco}>{m.titulo}</Texto>
            <Texto color={colors.blanco}>{m.detalle}</Texto>
          </Pressable>
        ))}
      </View>
    </Pantalla>
  );
}

export function VentasScreen() {
  const { negocio, panel, recargar } = usePanel();
  const { ocupado, ejecutar } = useAccion();
  const navigation = useNavigation<NativeStackNavigationProp<GestionRutas>>();
  const [abierto, setAbierto] = useState(false);

  const irAInventario = () => {
    setAbierto(false);
    navigation.navigate('Inventario', { categoria: 'producto' });
  };

  const guardar = (productoId: string, cantidad: number) => ejecutar(async () => {
    await casosDeUso.registrarVenta.ejecutar(negocio.id, { productoId, cantidad });
    setAbierto(false);
    await recargar();
  });

  return (
    <Pantalla volver saludo={negocio.nombre} titulo="Ventas" alertas={panel?.alertas ?? []}>
      <Tarjeta style={{ backgroundColor: colors.ventas }}>
        <Texto variante="accion" color={colors.blanco}>Ventas de hoy</Texto>
        <Texto variante="dato" color={colors.blanco}>{panel?.totalVentas.formatear() ?? '…'}</Texto>
        <Texto variante="detalle" color={colors.blanco}>{panel?.ventas.length ?? 0} ventas registradas</Texto>
      </Tarjeta>
      <Boton titulo="Registrar venta" onPress={() => setAbierto(true)} deshabilitado={!panel} />
      <Tarjeta>
        <Texto variante="titulo">Resumen del día</Texto>
        {panel?.ventas.map((v) => <Fila key={v.id} titulo={`${v.cantidad} × ${v.concepto}`} valor={v.total.formatear()} />)}
      </Tarjeta>
      <Hoja visible={abierto} titulo="Registrar venta" onCerrar={() => setAbierto(false)}>
        <FormularioVenta
          productos={panel?.inventario.filter((i) => i.categoria === 'producto') ?? []}
          ocupado={ocupado}
          onGuardar={guardar}
          onIrAInventario={irAInventario}
        />
      </Hoja>
    </Pantalla>
  );
}

export function GastosScreen() {
  const { negocio, panel, recargar } = usePanel();
  const { ocupado, ejecutar } = useAccion();
  const [abierto, setAbierto] = useState(false);
  const [concepto, setConcepto] = useState('');
  const [total, setTotal] = useState('');

  const guardar = () => ejecutar(async () => {
    await casosDeUso.registrarGasto.ejecutar(negocio.id, { concepto, total });
    setAbierto(false);
    setConcepto(''); setTotal('');
    await recargar();
  });

  return (
    <Pantalla volver saludo={negocio.nombre} titulo="Gastos" alertas={panel?.alertas ?? []}>
      <Tarjeta style={{ backgroundColor: colors.rosa }}>
        <Texto variante="accion" color={colors.blanco}>Gastos de hoy</Texto>
        <Texto variante="dato" color={colors.blanco}>{panel?.totalGastos.formatear() ?? '…'}</Texto>
        <Texto variante="detalle" color={colors.blanco}>{panel?.gastos.length ?? 0} gastos registrados</Texto>
      </Tarjeta>
      <Boton titulo="Registrar gasto" onPress={() => setAbierto(true)} />
      <Tarjeta>
        <Texto variante="titulo">Resumen del día</Texto>
        {panel?.gastos.map((g) => <Fila key={g.id} titulo={g.concepto} valor={g.total.formatear()} />)}
      </Tarjeta>
      <Hoja visible={abierto} titulo="Registrar gasto" onCerrar={() => setAbierto(false)}>
        <Campo etiqueta="Concepto" placeholder="¿En qué gastaste?" value={concepto} onChangeText={setConcepto} />
        <Campo etiqueta="Total" placeholder="Total, ej. 12,50" value={total} onChangeText={setTotal} numerico="dinero" />
        <Boton titulo="Guardar gasto" onPress={guardar} deshabilitado={ocupado} />
      </Hoja>
    </Pantalla>
  );
}

const FORMULARIO_VACIO = { nombre: '', cantidad: '', unidad: '', minimo: '', precio: '', esServicio: false };
const numero = (texto: string) => (texto.trim() ? Number(texto.replace(',', '.')) : NaN);

export function InventarioScreen() {
  const { params } = useRoute<RouteProp<GestionRutas, 'Inventario'>>();
  const { negocio, panel, recargar } = usePanel();
  const { ocupado, ejecutar } = useAccion();
  const [categoria, setCategoria] = useState<CategoriaInventario>(params?.categoria ?? 'materia_prima');
  const [abierto, setAbierto] = useState(false);
  const [form, setForm] = useState(FORMULARIO_VACIO);
  const campo = (clave: Exclude<keyof typeof form, 'esServicio'>) => (valor: string) => setForm((f) => ({ ...f, [clave]: valor }));
  const ejemplos = ejemplosDeCatalogo(negocio.tipoNegocio, negocio.tipoPersonalizado);
  const esServicio = categoria === 'producto' && form.esServicio;
  const nuevoFormulario = () => ({ ...FORMULARIO_VACIO, esServicio: esRubroDeServicios(negocio.tipoNegocio, negocio.tipoPersonalizado) });
  const items = panel?.inventario.filter((i) => i.categoria === categoria) ?? [];

  const guardar = () => ejecutar(async () => {
    await casosDeUso.guardarInventario.ejecutar(negocio.id, {
      nombre: form.nombre, categoria, unidad: form.unidad, cantidad: numero(form.cantidad), precio: form.precio,
      minimo: form.minimo.trim() ? numero(form.minimo) : undefined, esServicio,
    });
    setAbierto(false);
    setForm(nuevoFormulario());
    await recargar();
  });

  return (
    <Pantalla volver saludo={negocio.nombre} titulo="Inventario" alertas={panel?.alertas ?? []}>
      <Texto color={colors.texto}>El stock sube al registrar un ingreso y baja con las ventas. Repetir un nombre suma a lo que ya hay.</Texto>
      <Segmentos opciones={[{ valor: 'materia_prima', titulo: 'Materia prima' }, { valor: 'producto', titulo: 'Productos y servicios' }]} valor={categoria} onCambio={setCategoria} />
      <Tarjeta>
        {!items.length && <Texto variante="detalle" color={colors.texto}>Sin registros todavía.</Texto>}
        {items.map((i) => (
          <Fila
            key={i.id}
            titulo={i.nombre}
            detalle={[
              categoria === 'producto' ? (i.precio ? `${i.precio.formatear()} c/u` : 'Sin precio') : null,
              i.bajoMinimo ? 'Stock bajo' : null,
              i.fechaActualizacion ? `Ingreso: ${i.fechaActualizacion.toLocaleDateString('es-EC')}` : null,
            ].filter(Boolean).join(' · ') || undefined}
            valor={i.esServicio ? 'Servicio' : `${i.cantidad} ${i.unidad}`}
          />
        ))}
      </Tarjeta>
      <Boton titulo={categoria === 'producto' ? 'Agregar al catálogo' : 'Registrar ingreso'} onPress={() => { setForm(nuevoFormulario()); setAbierto(true); }} />
      <Hoja visible={abierto} titulo={categoria === 'producto' ? 'Agregar al catálogo' : 'Registrar ingreso'} onCerrar={() => setAbierto(false)}>
        {categoria === 'producto' && (
          <Segmentos
            opciones={[{ valor: 'fisico', titulo: 'Producto físico' }, { valor: 'servicio', titulo: 'Servicio' }]}
            valor={form.esServicio ? 'servicio' : 'fisico'}
            onCambio={(v) => setForm((f) => ({ ...f, esServicio: v === 'servicio' }))}
          />
        )}
        <Campo etiqueta="Nombre" placeholder={esServicio ? ejemplos.servicio : categoria === 'producto' ? ejemplos.producto : ejemplos.materiaPrima} value={form.nombre} onChangeText={campo('nombre')} />
        {categoria === 'producto' && (
          <Campo etiqueta={esServicio ? 'Precio del servicio' : 'Precio unitario'} placeholder="Ej. 2,00" value={form.precio} onChangeText={campo('precio')} numerico="dinero" />
        )}
        {!esServicio && (
          <>
            <Campo etiqueta="Cantidad" placeholder={categoria === 'producto' ? 'Stock inicial o que ingresa' : 'Cantidad que ingresa'} value={form.cantidad} onChangeText={campo('cantidad')} numerico="cantidad" />
            <Campo etiqueta="Unidad" placeholder="u, kg, g (vacío: la actual o u)" value={form.unidad} onChangeText={campo('unidad')} autoCapitalize="none" />
            <Campo etiqueta="Stock mínimo" placeholder="Avisar al llegar a" value={form.minimo} onChangeText={campo('minimo')} numerico="cantidad" />
          </>
        )}
        <Boton titulo="Guardar" onPress={guardar} deshabilitado={ocupado} />
      </Hoja>
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  rejilla: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  modulo: { flexBasis: '46%', flexGrow: 1, minHeight: 176, borderRadius: radius.tarjeta, alignItems: 'center', justifyContent: 'center', gap: spacing.xs, padding: spacing.md },
});
