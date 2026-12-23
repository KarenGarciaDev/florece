import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useState } from 'react';
import { casosDeUso } from '../../bootstrap/container';
import { Proveedor } from '../../core/domain/Proveedor';
import { EJEMPLOS } from '../../core/domain/UsuarioNegocio';
import { Boton, Campo, Tarjeta, Texto } from '../design-system/atoms';
import { avisar } from '../design-system/dialogo';
import { Fila, Hoja } from '../design-system/molecules';
import { Pantalla } from '../design-system/organisms/Pantalla';
import { colors } from '../design-system/tokens';
import { useAccion } from '../hooks/useAccion';
import { usePanel } from '../hooks/usePanel';

const VACIO = { id: undefined as string | undefined, nombre: '', insumo: '', telefono: '', diaVisita: '', montoPagar: '', notas: '' };

export function ProveedoresScreen() {
  const { negocio, panel, recargar: recargarPanel } = usePanel();
  const { ocupado, ejecutar } = useAccion();
  const [proveedores, setProveedores] = useState<Proveedor[] | null>(null);
  const [form, setForm] = useState(VACIO);
  const [abierto, setAbierto] = useState(false);
  const campo = (clave: keyof typeof VACIO) => (valor: string) => setForm((f) => ({ ...f, [clave]: valor }));

  const recargar = useCallback(async () => {
    try {
      setProveedores(await casosDeUso.listarProveedores.ejecutar(negocio.id));
    } catch (e) {
      avisar('No se pudo cargar', (e as Error).message);
    }
  }, [negocio.id]);
  useFocusEffect(useCallback(() => void recargar(), [recargar]));

  const abrir = (datos: typeof VACIO) => {
    setForm(datos);
    setAbierto(true);
  };
  const guardar = () => ejecutar(async () => {
    await casosDeUso.guardarProveedor.ejecutar(negocio.id, form);
    setAbierto(false);
    await recargar();
    await recargarPanel(); // avisos de pago
  });

  return (
    <Pantalla volver saludo={negocio.nombre} titulo="Proveedores" alertas={panel?.alertas ?? []}>
      <Tarjeta style={{ backgroundColor: colors.azul }}>
        <Texto variante="accion" color={colors.blanco}>Proveedores registrados</Texto>
        <Texto variante="dato" color={colors.blanco}>{proveedores?.length ?? '…'}</Texto>
      </Tarjeta>
      <Boton titulo="Registrar proveedor" onPress={() => abrir(VACIO)} />
      <Tarjeta>
        <Texto variante="titulo">Tu lista</Texto>
        {proveedores?.length === 0 && <Texto variante="detalle" color={colors.texto}>Aún no tienes proveedores.</Texto>}
        {proveedores?.map((p) => (
          <Fila
            key={p.id}
            titulo={p.nombre}
            detalle={[p.insumo, p.diaVisita && `Visita: ${p.diaVisita}`, p.telefono, p.notas].filter(Boolean).join(' · ')}
            valor={p.montoPagar.centavos ? p.montoPagar.formatear() : undefined}
            onPress={() => abrir({
              id: p.id, nombre: p.nombre, insumo: p.insumo, telefono: p.telefono, diaVisita: p.diaVisita, notas: p.notas,
              montoPagar: p.montoPagar.centavos ? (p.montoPagar.centavos / 100).toFixed(2).replace('.', ',') : '',
            })}
          />
        ))}
      </Tarjeta>
      <Hoja visible={abierto} titulo={form.id ? 'Editar proveedor' : 'Registrar proveedor'} onCerrar={() => setAbierto(false)}>
        <Campo etiqueta="Nombre" placeholder={EJEMPLOS[negocio.tipoNegocio].proveedor} value={form.nombre} onChangeText={campo('nombre')} />
        <Campo etiqueta="Insumo o categoría" placeholder={EJEMPLOS[negocio.tipoNegocio].insumo} value={form.insumo} onChangeText={campo('insumo')} />
        <Campo etiqueta="Teléfono" placeholder="Opcional" value={form.telefono} onChangeText={(v) => campo('telefono')(v.replace(/[^\d+\s()-]/g, ''))} keyboardType="phone-pad" />
        <Campo etiqueta="Día de visita" placeholder="Ej. Lunes o 15/01/2027" value={form.diaVisita} onChangeText={campo('diaVisita')} />
        <Campo etiqueta="Monto a pagar" placeholder="Ej. 25,50 (vacío si no debes)" value={form.montoPagar} onChangeText={campo('montoPagar')} numerico="dinero" />
        <Campo etiqueta="Notas" placeholder="Opcional" value={form.notas} onChangeText={campo('notas')} />
        <Boton titulo="Guardar" onPress={guardar} deshabilitado={ocupado} />
      </Hoja>
    </Pantalla>
  );
}
