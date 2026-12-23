import { PatuaOne_400Regular } from '@expo-google-fonts/patua-one';
import { SortsMillGoudy_400Regular } from '@expo-google-fonts/sorts-mill-goudy';
import { DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Boton, Texto } from './src/presentation/design-system/atoms';
import { AccessibilityProvider } from './src/presentation/design-system/theme/AccessibilityProvider';
import { BusinessThemeProvider } from './src/presentation/design-system/theme/BusinessThemeProvider';
import { colors } from './src/presentation/design-system/tokens';
import { AlertasProvider } from './src/presentation/hooks/useAlertas';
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
      <NavigationContainer theme={{ ...DefaultTheme, colors: { ...DefaultTheme.colors, background: colors.crema } }}>
        <StatusBar style="auto" />
        <AppNavigator />
      </NavigationContainer>
    </BusinessThemeProvider>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AccessibilityProvider>
        <NegocioProvider>
          <AlertasProvider>
            <Raiz />
          </AlertasProvider>
        </NegocioProvider>
      </AccessibilityProvider>
    </SafeAreaProvider>
  );
}
