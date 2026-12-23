import { MaterialIcons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Image } from 'expo-image';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { casosDeUso } from '../../bootstrap/container';
import { EJEMPLOS, ETIQUETAS_NEGOCIO, TIPOS_NEGOCIO, TipoNegocio } from '../../core/domain/UsuarioNegocio';
import { Boton, Campo, Texto } from '../design-system/atoms';
import { avisar } from '../design-system/dialogo';
import { RecuperarDatos } from '../design-system/organisms/Recuperacion';
import { Hoja, logo } from '../design-system/molecules';
import { Pantalla } from '../design-system/organisms/Pantalla';
import { BusinessThemeProvider, useTema } from '../design-system/theme/BusinessThemeProvider';
import { colors, radius, spacing, TOUCH_MIN } from '../design-system/tokens';
import { useAccion } from '../hooks/useAccion';
import { useNegocio } from '../hooks/useNegocio';

export type OnboardingRutas = {
  Bienvenida: undefined;
  Negocio: undefined;
  TikTok: { nombre: string; tipoNegocio: TipoNegocio; tipoPersonalizado: string | null };
};

export function BienvenidaScreen({ navigation }: NativeStackScreenProps<OnboardingRutas, 'Bienvenida'>) {
  const { negocios, cambiarNegocio } = useNegocio();
  const { ocupado, ejecutar } = useAccion();
  return (
    <SafeAreaView style={styles.bienvenida}>
      <ScrollView contentContainerStyle={styles.centro}>
        <Texto variante="marca" color={colors.blanco}>FLORECE</Texto>
        <Image source={logo} style={styles.logo} contentFit="contain" accessibilityLabel="Cerebro con un brote y un tulipán" />
        <Texto variante="cuerpo" color={colors.blanco} style={styles.lema}>TOMAR ALGO ENTRE TUS MANOS</Texto>
      </ScrollView>
      <View style={styles.acciones}>
        <Boton titulo={negocios.length ? 'Crear otro negocio' : 'Empezar'} onPress={() => navigation.navigate('Negocio')} />
        {negocios.map((n) => (
          <Boton key={n.id} variante="suave" titulo={`Entrar a ${n.nombre}`} deshabilitado={ocupado} onPress={() => ejecutar(() => cambiarNegocio(n.id))} />
        ))}
        <RecuperarDatos />
      </View>
    </SafeAreaView>
  );
}

function Progreso({ paso }: { paso: 1 | 2 }) {
  const tema = useTema();
  return (
    <View style={{ alignItems: 'center', gap: spacing.md }}>
      <Texto variante="accion">Paso {paso} de 2</Texto>
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        {[1, 2].map((n) => <View key={n} style={[styles.progreso, { backgroundColor: n <= paso ? tema.primario : colors.pista }]} />)}
      </View>
    </View>
  );
}

export function NegocioScreen({ navigation }: NativeStackScreenProps<OnboardingRutas, 'Negocio'>) {
  const [tipo, setTipo] = useState<TipoNegocio | null>(null);
  const [nombre, setNombre] = useState('');
  const [abierto, setAbierto] = useState(false);
  const [otro, setOtro] = useState('');
  const completo = !!tipo && !!nombre.trim() && (tipo !== 'otro' || !!otro.trim());
  return (
    // El tema cambia en cuanto se elige el tipo de negocio.
    <BusinessThemeProvider tipoNegocio={tipo ?? undefined}>
      <Pantalla
        volver
        formulario
        pie={<Boton titulo="Continuar" deshabilitado={!completo} onPress={() => navigation.navigate('TikTok', { nombre, tipoNegocio: tipo!, tipoPersonalizado: tipo === 'otro' ? otro.trim() : null })} />}
      >
        <Progreso paso={1} />
        <Texto variante="seccion">¿Qué tipo de negocio tienes?</Texto>
        <Pressable accessibilityRole="button" onPress={() => setAbierto(true)} style={styles.select}>
          <Texto variante="accion">{tipo ? ETIQUETAS_NEGOCIO[tipo] : 'Seleccione'}</Texto>
          <MaterialIcons name="expand-more" size={24} color={colors.tinta} />
        </Pressable>
        {tipo === 'otro' && (
          <>
            <Texto variante="seccion">¿Cuál es tu tipo de negocio?</Texto>
            <Campo sinEtiqueta etiqueta="Tipo de negocio" placeholder="Ej. Lavandería" value={otro} onChangeText={setOtro} maxLength={40} />
          </>
        )}
        <Texto variante="seccion">¿Cuál es el nombre de tu empresa?</Texto>
        <Campo sinEtiqueta etiqueta="Nombre de tu empresa" placeholder={EJEMPLOS[tipo ?? 'otro'].negocio} value={nombre} onChangeText={setNombre} maxLength={60} />
        <RecuperarDatos nombreInicial={nombre} />
        <Hoja visible={abierto} titulo="Tipo de negocio" onCerrar={() => setAbierto(false)}>
          {TIPOS_NEGOCIO.map((t) => (
            <Boton key={t} variante="suave" titulo={ETIQUETAS_NEGOCIO[t]} onPress={() => { setTipo(t); setAbierto(false); }} />
          ))}
        </Hoja>
      </Pantalla>
    </BusinessThemeProvider>
  );
}

export function TikTokScreen({ route }: NativeStackScreenProps<OnboardingRutas, 'TikTok'>) {
  const [usuario, setUsuario] = useState('');
  const [acepta, setAcepta] = useState(false);
  const [terminos, setTerminos] = useState(false);
  const { setNegocio } = useNegocio();
  const { ocupado, ejecutar } = useAccion();

  const registrar = (perfilTikTok: string | null) => ejecutar(async () => {
    const negocio = await casosDeUso.registrarNegocio.ejecutar({ ...route.params, aceptoTerminos: acepta, perfilTikTok });
    setNegocio(negocio);
    // Sin la migración 006 el registro sigue igual; el código se puede crear después.
    const codigo = await casosDeUso.recuperacion?.crearCodigo(negocio.id).catch(() => null);
    if (codigo) avisar('Guarda tu código de recuperación', `${codigo}\n\nCon él y el nombre de tu negocio puedes recuperar tus datos en otro equipo.`);
  });

  return (
    <BusinessThemeProvider tipoNegocio={route.params.tipoNegocio}>
      <Pantalla
        volver
        formulario
        pie={<>
          <Boton titulo="Continuar" deshabilitado={!acepta || ocupado} onPress={() => registrar(usuario)} />
          <Boton variante="texto" titulo="Omitir por ahora" deshabilitado={!acepta || ocupado} onPress={() => registrar(null)} />
        </>}
      >
        <Progreso paso={2} />
        <Texto variante="seccion">Ingresa tu usuario de TikTok</Texto>
        <Texto variante="detalle" color={colors.texto}>Es opcional. Puedes usar toda la app sin él.</Texto>
        <Campo sinEtiqueta etiqueta="Usuario de TikTok" placeholder="@ tunegocio" value={usuario} onChangeText={setUsuario} autoCapitalize="none" autoCorrect={false} />
        <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: acepta }} onPress={() => setAcepta(!acepta)} style={styles.check}>
          {/* Dibujada con vistas: se ve igual en móvil y web. */}
          <View style={[styles.casilla, acepta && styles.casillaMarcada]}>
            {acepta && <Text style={styles.visto}>✓</Text>}
          </View>
          <Texto variante="accion" style={{ flex: 1 }}>Acepto los términos y condiciones</Texto>
        </Pressable>
        <Boton variante="texto" titulo="Leer términos" onPress={() => setTerminos(true)} />
        <Hoja visible={terminos} titulo="Términos y condiciones" onCerrar={() => setTerminos(false)}>
          <Texto variante="cuerpo">
            Al usar FLORECE aceptas que guardemos la información que registras de tu negocio (ventas, gastos e inventario)
            con el único fin de mostrarte tus resúmenes, reportes y recomendaciones.
          </Texto>
          <Texto variante="cuerpo">
            Si indicas tu usuario de TikTok, se consultan únicamente datos públicos de tu perfil y tus publicaciones
            (métricas, descripciones y comentarios visibles) para analizar tu posicionamiento y ofrecer una estimación
            orientativa de tu estilo de comunicación. Indicarlo es opcional.
          </Texto>
          <Texto variante="cuerpo">
            No vendemos tu información ni pedimos las contraseñas de tus redes sociales.
          </Texto>
        </Hoja>
      </Pantalla>
    </BusinessThemeProvider>
  );
}

const styles = StyleSheet.create({
  bienvenida: { flex: 1, backgroundColor: colors.tinta, padding: spacing.xxl },
  centro: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.lg },
  logo: { width: '100%', maxWidth: 320, aspectRatio: 1, flexShrink: 1 },
  lema: { fontSize: 30, lineHeight: 42, textAlign: 'center' },
  progreso: { width: 92, height: 7, borderRadius: radius.barra },
  select: { minHeight: TOUCH_MIN, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.blanco, borderWidth: 1, borderColor: colors.tinta, borderRadius: 5, paddingHorizontal: spacing.md },
  acciones: { width: '100%', maxWidth: 420, alignSelf: 'center', gap: spacing.sm },
  casilla: { width: 28, height: 28, borderRadius: 7, borderWidth: 2, borderColor: colors.casilla, backgroundColor: colors.blanco, alignItems: 'center', justifyContent: 'center' },
  casillaMarcada: { backgroundColor: colors.verde, borderColor: colors.verde },
  visto: { color: colors.blanco, fontSize: 20, lineHeight: 24, fontWeight: '900' },
  check: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: TOUCH_MIN },
});
