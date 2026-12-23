import { MaterialIcons } from '@expo/vector-icons';
import { NavigationProp, RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { ComponentRef, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { preguntasHabituales } from '../../core/domain/InteligenciaContenido';
import { Boton, Tarjeta, Texto } from '../design-system/atoms';
import { Fila, Hoja } from '../design-system/molecules';
import { Pantalla } from '../design-system/organisms/Pantalla';
import { escalar, useAccesibilidad } from '../design-system/theme/AccessibilityProvider';
import { useTema } from '../design-system/theme/BusinessThemeProvider';
import { colors, radius, spacing, typography } from '../design-system/tokens';
import { usePanel } from '../hooks/usePanel';
import { useAsistente } from '../hooks/useAsistente';
import { useDictado } from '../hooks/useDictado';
import { PestanasRutas } from '../navigation/rutas';

export function HablarScreen() {
  const tema = useTema();
  const { escala } = useAccesibilidad();
  const { negocio, conversacion, ocupado, preguntar } = useAsistente();
  const [texto, setTexto] = useState('');
  const [sugerencias, setSugerencias] = useState(false);
  const { panel } = usePanel('hoy', true);
  const entrada = useRef<ComponentRef<typeof TextInput>>(null);
  const navigation = useNavigation<NavigationProp<PestanasRutas>>();
  const { params } = useRoute<RouteProp<PestanasRutas, 'Hablar'>>();

  // Pregunta enviada desde otra pantalla: se hace una sola vez.
  useEffect(() => {
    if (!params?.pregunta) return;
    void preguntar(params.pregunta);
    navigation.setParams({ pregunta: undefined } as never);
  }, [params?.pregunta]);

  const dictado = useDictado({
    alTranscribir: setTexto,
    alTerminar: (frase) => { void preguntar(frase); setTexto(''); },
    alTeclado: () => entrada.current?.focus(),
  });
  // Al cambiar de pestaña el micrófono se apaga.
  useEffect(() => navigation.addListener('blur', dictado.cancelar), [navigation]);

  const enviar = () => {
    void preguntar(texto);
    setTexto('');
  };

  return (
    <Pantalla saludo={negocio.nombre} alertas={panel?.alertas ?? []}>
      <View style={{ alignItems: 'center', gap: spacing.sm }}>
        <Texto variante="seccion">Hola, soy Flor ✨</Texto>
        <Texto variante="detalle" color={colors.texto}>¿En qué puedo ayudarte hoy?</Texto>
        <Pressable accessibilityRole="button" accessibilityLabel={dictado.escuchando ? 'Dejar de escuchar' : 'Hablar con Flor'} onPress={dictado.alternar} style={[styles.halo, { backgroundColor: dictado.escuchando ? colors.suaveRosa : tema.suave }]}>
          <View style={[styles.micro, { backgroundColor: tema.acento }]}>
            <MaterialIcons name={dictado.escuchando ? 'stop' : 'mic-none'} size={32} color={colors.blanco} />
          </View>
        </Pressable>
        <View accessibilityLiveRegion="polite">
          <Texto color={colors.texto}>{dictado.escuchando ? 'Te escucho...' : dictado.aviso ?? 'Toca el micrófono y haz tu pregunta.'}</Texto>
        </View>
      </View>
      <TextInput ref={entrada} accessibilityLabel="Tu pregunta" placeholder="Escribe tu pregunta" placeholderTextColor="#766c77" value={texto} onChangeText={setTexto} onSubmitEditing={enviar} returnKeyType="send" style={escalar(styles.entrada, escala)} />
      <Boton titulo="Preguntar" onPress={enviar} deshabilitado={ocupado || !texto.trim()} />
      <Boton variante="suave" titulo="Preguntas habituales" onPress={() => setSugerencias(true)} />
      {conversacion.map((m, i) => (
        <Tarjeta key={conversacion.length - i}>
          <Texto color={colors.texto}>{m.pregunta}</Texto>
          <Texto variante="cuerpo">{m.respuesta}</Texto>
        </Tarjeta>
      ))}
      <Hoja visible={sugerencias} titulo="Preguntas habituales" onCerrar={() => setSugerencias(false)}>
        {preguntasHabituales(negocio.tipoNegocio, negocio.tipoPersonalizado).map((p) => (
          <View key={p} style={[styles.sugerencia, { backgroundColor: tema.suave }]}>
            <Fila titulo={p} onPress={() => { setSugerencias(false); void preguntar(p); }} />
          </View>
        ))}
      </Hoja>
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  halo: { width: 124, height: 124, borderRadius: 62, alignItems: 'center', justifyContent: 'center' },
  micro: { width: 86, height: 86, borderRadius: 43, alignItems: 'center', justifyContent: 'center' },
  entrada: { minHeight: 52, borderWidth: 1, borderColor: colors.bordeCampo, borderRadius: radius.campo, backgroundColor: colors.blanco, paddingHorizontal: spacing.md, color: colors.tinta, ...typography.accion },
  sugerencia: { borderRadius: radius.chip, paddingHorizontal: spacing.md },
});
