import { PatuaOne_400Regular } from '@expo-google-fonts/patua-one';
import { SortsMillGoudy_400Regular } from '@expo-google-fonts/sorts-mill-goudy';
import { NavigationContainer } from '@react-navigation/native';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { ReactNode } from 'react';
import { ActivityIndicator, Platform, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Boton, Texto } from './src/presentation/design-system/atoms';
import { AccessibilityProvider } from './src/presentation/design-system/theme/AccessibilityProvider';
import { BusinessThemeProvider } from './src/presentation/design-system/theme/BusinessThemeProvider';
import { colors } from './src/presentation/design-system/tokens';
import { NegocioProvider, useNegocio } from './src/presentation/hooks/useNegocio';
import { AppNavigator } from './src/presentation/navigation/AppNavigator';

function Raiz() {
  const { negocio, cargando, error, reintentar } = useNegocio();
  const [fuentes, errorFuentes] = useFonts({ PatuaOne_400Regular, SortsMillGoudy_400Regular });

  if (cargando || (!fuentes && !errorFuentes)) {
    return <View style={{ flex: 1, justifyContent: 'center', backgroundColor: colors.tinta }}><ActivityIndicator color={colors.blanco} /></View>;
  }
  if (error) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', padding: 24, gap: 16, backgroundColor: colors.crema }}>
        <Texto variante="cuerpo">No se pudieron cargar tus datos. {error}</Texto>
        <Boton titulo="Reintentar" onPress={reintentar} />
      </View>
    );
  }
  return (
    <BusinessThemeProvider tipoNegocio={negocio?.tipoNegocio}>
      <NavigationContainer>
        <StatusBar style="auto" />
        <AppNavigator />
      </NavigationContainer>
    </BusinessThemeProvider>
  );
}

/** En web, la app se centra como un teléfono; en móvil no cambia nada. */
function MarcoWeb({ children }: { children: ReactNode }) {
  if (Platform.OS !== 'web') return children;
  return (
    <View style={{ flex: 1, alignItems: 'center', backgroundColor: colors.crema }}>
      <View style={{ flex: 1, width: '100%', maxWidth: 480, overflow: 'hidden', boxShadow: '0 0 32px rgba(39, 33, 61, 0.14)' }}>
        {children}
      </View>
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AccessibilityProvider>
        <NegocioProvider>
          <MarcoWeb>
            <Raiz />
          </MarcoWeb>
        </NegocioProvider>
      </AccessibilityProvider>
    </SafeAreaProvider>
  );
}
