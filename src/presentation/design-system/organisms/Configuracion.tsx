import { MaterialIcons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { useAccion } from '../../hooks/useAccion';
import { useNegocio } from '../../hooks/useNegocio';
import { Boton, Texto } from '../atoms';
import { BotonIcono, Hoja } from '../molecules';
import { ESCALAS, useAccesibilidad } from '../theme/AccessibilityProvider';
import { useTema } from '../theme/BusinessThemeProvider';
import { colors, radius, spacing, TOUCH_MIN } from '../tokens';

/** Botón de engranaje y su panel: tamaño de texto y cierre de sesión. */
export function Configuracion() {
  const tema = useTema();
  const { negocio, cerrarSesion } = useNegocio();
  const { escala, cambiarEscala } = useAccesibilidad();
  const { ocupado, ejecutar } = useAccion();
  const [abierto, setAbierto] = useState(false);
  const [confirmando, setConfirmando] = useState(false);

  const cerrar = () => {
    setAbierto(false);
    setConfirmando(false);
  };

  return (
    <>
      <BotonIcono icono="settings" etiqueta="Configuración" onPress={() => setAbierto(true)} />
      <Hoja visible={abierto} titulo="Configuración" onCerrar={cerrar}>
        <Texto variante="accion">Accesibilidad · Tamaño de texto</Texto>
        {ESCALAS.map((e) => {
          const activo = e.valor === escala;
          return (
            <Pressable
              key={e.valor}
              accessibilityRole="radio"
              accessibilityState={{ checked: activo }}
              onPress={() => cambiarEscala(e.valor)}
              style={[styles.opcion, activo && { borderColor: tema.acento, backgroundColor: tema.suave }]}
            >
              <MaterialIcons name={activo ? 'radio-button-checked' : 'radio-button-unchecked'} size={24} color={tema.acento} />
              <Texto variante="accion" style={{ flex: 1 }}>{e.titulo}</Texto>
            </Pressable>
          );
        })}
        {negocio && !confirmando && <Boton titulo="Cerrar sesión" onPress={() => setConfirmando(true)} />}
        {negocio && confirmando && (
          <>
            <Texto variante="cuerpo">
              Saldrás de {negocio.nombre}. Todavía no hay usuario y contraseña, así que no podrás volver a entrar a este negocio.
            </Texto>
            <Boton titulo="Sí, cerrar sesión" deshabilitado={ocupado} onPress={() => ejecutar(async () => { await cerrarSesion(); cerrar(); })} />
            <Boton variante="texto" titulo="Cancelar" onPress={() => setConfirmando(false)} />
          </>
        )}
      </Hoja>
    </>
  );
}

const styles = StyleSheet.create({
  opcion: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: TOUCH_MIN, padding: spacing.md,
    borderWidth: 2, borderColor: colors.borde, borderRadius: radius.chip, backgroundColor: colors.blanco,
  },
});
