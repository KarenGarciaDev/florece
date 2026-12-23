import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { casosDeUso } from '../../../bootstrap/container';
import { useAccion } from '../../hooks/useAccion';
import { useNegocio } from '../../hooks/useNegocio';
import { Boton, Campo, Texto } from '../atoms';
import { Hoja } from '../molecules';
import { colors, typography } from '../tokens';

/** Botón y formulario para traer un negocio desde otro dispositivo. Requiere Supabase. */
export function RecuperarDatos({ onRecuperado, nombreInicial }: { onRecuperado?: () => void; nombreInicial?: string }) {
  const { setNegocio } = useNegocio();
  const { ocupado, ejecutar } = useAccion();
  const [abierto, setAbierto] = useState(false);
  const [nombre, setNombre] = useState('');
  const [codigo, setCodigo] = useState('');
  const { recuperacion } = casosDeUso;
  if (!recuperacion) return null;

  const recuperar = () => ejecutar(async () => {
    const negocio = await recuperacion.recuperar(nombre, codigo);
    setAbierto(false);
    onRecuperado?.();
    setNegocio(negocio);
  });

  return (
    <>
      <Boton variante="suave" titulo="Ya tengo un negocio registrado / Recuperar mis datos" onPress={() => { if (nombreInicial) setNombre(nombreInicial); setAbierto(true); }} />
      <Hoja visible={abierto} titulo="Recuperar mis datos" onCerrar={() => setAbierto(false)}>
        <Campo etiqueta="Nombre de tu negocio" placeholder="El que usaste al registrarte" value={nombre} onChangeText={setNombre} />
        <Campo etiqueta="Código de recuperación" placeholder="A1B2-C3D4-E5F6" value={codigo} onChangeText={setCodigo} autoCapitalize="characters" autoCorrect={false} />
        <Texto variante="detalle" color={colors.texto}>El código se mostró al registrarte y puedes crear uno en Configuración.</Texto>
        <Boton titulo="Recuperar" onPress={recuperar} deshabilitado={ocupado || !nombre.trim() || !codigo.trim()} />
      </Hoja>
    </>
  );
}

/** En Configuración: crea y muestra el código del negocio activo. */
export function CodigoDeRecuperacion({ negocioId }: { negocioId: string }) {
  const { ocupado, ejecutar } = useAccion();
  const [creado, setCreado] = useState<{ negocioId: string; codigo: string } | null>(null);
  const { recuperacion } = casosDeUso;
  if (!recuperacion) return null;
  return (
    <>
      <Texto variante="accion">Recuperación de datos</Texto>
      {creado?.negocioId === negocioId ? (
        <>
          <Text selectable style={styles.codigo}>{creado.codigo}</Text>
          <Texto variante="detalle" color={colors.texto}>Anótalo y no lo compartas. Con él y el nombre de tu negocio se pueden traer tus datos a otro equipo.</Texto>
        </>
      ) : (
        <>
          <Texto variante="detalle" color={colors.texto}>Al crear un código nuevo, el anterior deja de servir.</Texto>
          <Boton variante="suave" titulo="Crear código de recuperación" deshabilitado={ocupado}
            onPress={() => ejecutar(async () => setCreado({ negocioId, codigo: await recuperacion.crearCodigo(negocioId) }))} />
        </>
      )}
    </>
  );
}

const styles = StyleSheet.create({ codigo: { ...typography.titulo, color: colors.tinta, textAlign: 'center' } });
