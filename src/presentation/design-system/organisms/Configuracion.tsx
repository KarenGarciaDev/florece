import { MaterialIcons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { useAccion } from '../../hooks/useAccion';
import { useNegocio } from '../../hooks/useNegocio';
import { etiquetaNegocio } from '../../../core/domain/UsuarioNegocio';
import { Boton, Campo, Texto } from '../atoms';
import { BotonIcono, Hoja } from '../molecules';
import { CodigoDeRecuperacion, RecuperarDatos } from './Recuperacion';
import { ESCALAS, useAccesibilidad } from '../theme/AccessibilityProvider';
import { useTema } from '../theme/BusinessThemeProvider';
import { colors, radius, spacing, TOUCH_MIN } from '../tokens';

/** Botón de engranaje y su panel: texto, TikTok y negocios guardados. */
export function Configuracion() {
  const tema = useTema();
  const { negocio, negocios, cambiarNegocio, nuevoNegocio, vincularTikTok } = useNegocio();
  const { escala, cambiarEscala } = useAccesibilidad();
  const { ocupado, ejecutar } = useAccion();
  const [abierto, setAbierto] = useState(false);
  const [usuario, setUsuario] = useState('');

  const cerrar = () => setAbierto(false);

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
        {negocio && (
          <>
            <Texto variante="accion">TikTok</Texto>
            {negocio.perfilTikTok ? (
              <Texto variante="cuerpo">Vinculado: @{negocio.perfilTikTok}</Texto>
            ) : (
              <>
                <Campo etiqueta="Usuario de TikTok" placeholder="@tunegocio" value={usuario} onChangeText={setUsuario} autoCapitalize="none" autoCorrect={false} />
                <Texto variante="detalle" color={colors.texto}>Al vincularlo se activa la pestaña Posición y se analizan datos públicos.</Texto>
                <Boton titulo="Vincular TikTok" deshabilitado={ocupado || !usuario.trim()} onPress={() => ejecutar(async () => { await vincularTikTok(usuario); setUsuario(''); cerrar(); })} />
              </>
            )}

            <CodigoDeRecuperacion negocioId={negocio.id} />
            <RecuperarDatos onRecuperado={cerrar} />

            <Texto variante="accion">Mis negocios</Texto>
            {negocios.map((n) => {
              const activo = n.id === negocio.id;
              return (
                <Pressable
                  key={n.id}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: activo }}
                  disabled={ocupado}
                  onPress={() => ejecutar(async () => { cerrar(); if (!activo) await cambiarNegocio(n.id); })}
                  style={[styles.opcion, activo && { borderColor: tema.acento, backgroundColor: tema.suave }]}
                >
                  <MaterialIcons name={activo ? 'radio-button-checked' : 'radio-button-unchecked'} size={24} color={tema.acento} />
                  <Texto variante="accion" style={{ flex: 1 }}>{n.nombre}</Texto>
                  <Texto variante="detalle" color={colors.texto}>{etiquetaNegocio(n)}</Texto>
                </Pressable>
              );
            })}
            <Boton variante="suave" titulo="Crear otro negocio" deshabilitado={ocupado} onPress={() => ejecutar(async () => { cerrar(); await nuevoNegocio(); })} />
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
