import { NavigationProp, useNavigation } from '@react-navigation/native';
import { PestanasRutas } from '../../navigation/rutas';
import { Image } from 'expo-image';
import { ReactNode, useState } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Texto } from '../atoms';
import { BotonIcono, Fila, Hoja, Marca } from '../molecules';
import { ANCHO_CONTENIDO, ANCHO_FORMULARIO, useEsAncho } from '../responsive';
import { useTema } from '../theme/BusinessThemeProvider';
import { colors, spacing } from '../tokens';
import { useNegocio } from '../../hooks/useNegocio';
import { Configuracion } from './Configuracion';
import { Alerta } from '../../../core/domain/Alerta';

const campana = require('../../../../assets/figma/bell.svg');

function Notificaciones({ alertas }: { alertas: Alerta[] }) {
  const tema = useTema();
  const [abierto, setAbierto] = useState(false);
  const navigation = useNavigation<NavigationProp<PestanasRutas>>();
  return (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel={`Notificaciones: ${alertas.length}`} onPress={() => setAbierto(true)} style={styles.campana}>
        <Image source={campana} style={{ width: 28, height: 28 }} />
        {alertas.length > 0 && (
          <View style={[styles.contador, { backgroundColor: tema.primario }]}>
            <Texto variante="micro" color={colors.blanco}>{alertas.length}</Texto>
          </View>
        )}
      </Pressable>
      <Hoja visible={abierto} titulo="Notificaciones" onCerrar={() => setAbierto(false)}>
        {alertas.length === 0 && <Texto variante="detalle">Todo al día.</Texto>}
        {alertas.map((a) => (a.tipo === 'contenido' ? (
          <Fila key={a.id} titulo={a.mensaje} onPress={() => { setAbierto(false); navigation.navigate('Posicion', { consejos: true }); }} />
        ) : <Texto key={a.id} variante="accion">• {a.mensaje}</Texto>))}
      </Hoja>
    </>
  );
}

/** Plantilla común: área segura, cabecera de marca y contenido desplazable. */
export function Pantalla({ titulo, saludo, volver, alertas, children, pie, formulario }: {
  /** Contenido angosto y centrado en pantallas amplias. */
  formulario?: boolean; titulo?: string; saludo?: string; volver?: boolean; alertas?: Alerta[]; children: ReactNode; pie?: ReactNode;
}) {
  const navigation = useNavigation();
  const tema = useTema();
  const { negocio } = useNegocio();
  const ancho = useEsAncho();
  const limite = { width: '100%' as const, maxWidth: formulario ? ANCHO_FORMULARIO : ANCHO_CONTENIDO, alignSelf: 'center' as const };
  return (
    <SafeAreaView style={styles.raiz} edges={['top', 'left', 'right']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
        <View style={[styles.cabecera, limite, ancho && { paddingHorizontal: spacing.xl }]}>
          {/* Engranaje a la izquierda: la esquina derecha la ocupa el botón flotante de Expo Go. */}
          <View style={styles.lateral}>
            {volver ? <BotonIcono icono="arrow-back" etiqueta="Volver" onPress={() => navigation.goBack()} />
              : negocio && <Configuracion />}
          </View>
          {/* En pantallas amplias la marca está en la barra lateral. */}
          {ancho && negocio ? <View /> : <Marca />}
          <View style={styles.lateral} />
        </View>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.contenido, limite, ancho && { padding: spacing.xxl }]}>
          {(saludo || alertas) && (
            <View style={styles.saludo}>
              <Texto variante="seccion" color={tema.acento} style={{ flex: 1 }}>{saludo ?? ''}</Texto>
              {alertas && <Notificaciones alertas={alertas} />}
            </View>
          )}
          {titulo && <Texto variante="titulo">{titulo}</Texto>}
          {children}
          {/* Dentro del scroll para que el teclado nunca tape Continuar o Guardar. */}
          {pie && <SafeAreaView edges={['bottom']} style={styles.pie}>{pie}</SafeAreaView>}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  raiz: { flex: 1, backgroundColor: colors.crema },
  cabecera: { minHeight: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.sm },
  lateral: { width: 48 },
  saludo: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  contenido: { flexGrow: 1, padding: spacing.xl, gap: spacing.md },
  pie: { marginTop: 'auto', gap: spacing.xs },
  campana: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.blanco, alignItems: 'center', justifyContent: 'center' },
  contador: { position: 'absolute', right: -3, top: -3, minWidth: 21, height: 21, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
});
