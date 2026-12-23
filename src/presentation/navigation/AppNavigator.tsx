import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useEsAncho } from '../design-system/responsive';
import { useNegocio } from '../hooks/useNegocio';
import { useNovedadesContenido } from '../hooks/useNovedadesContenido';
import { GastosScreen, GestionRutas, InventarioScreen, MenuNegocioScreen, VentasScreen } from '../screens/GestionScreens';
import { HablarScreen } from '../screens/HablarScreen';
import { InicioScreen } from '../screens/InicioScreen';
import { BienvenidaScreen, NegocioScreen, OnboardingRutas, TikTokScreen } from '../screens/OnboardingScreens';
import { PosicionScreen } from '../screens/PosicionScreen';
import { ProveedoresScreen } from '../screens/ProveedoresScreen';
import { ReportesScreen } from '../screens/ReportesScreen';
import { BarraNavegacion } from './BarraNavegacion';

const Onboarding = createNativeStackNavigator<OnboardingRutas>();
const Gestion = createNativeStackNavigator<GestionRutas>();
const Tabs = createBottomTabNavigator();
const sinCabecera = { headerShown: false };

function GestionStack() {
  return (
    <Gestion.Navigator screenOptions={sinCabecera}>
      <Gestion.Screen name="Menu" component={MenuNegocioScreen} />
      <Gestion.Screen name="Ventas" component={VentasScreen} />
      <Gestion.Screen name="Gastos" component={GastosScreen} />
      <Gestion.Screen name="Inventario" component={InventarioScreen} />
      <Gestion.Screen name="Proveedores" component={ProveedoresScreen} />
    </Gestion.Navigator>
  );
}

export function AppNavigator() {
  const { negocio } = useNegocio();
  const ancho = useEsAncho();
  useNovedadesContenido(negocio);

  if (!negocio) {
    return (
      <Onboarding.Navigator screenOptions={sinCabecera}>
        <Onboarding.Screen name="Bienvenida" component={BienvenidaScreen} />
        <Onboarding.Screen name="Negocio" component={NegocioScreen} />
        <Onboarding.Screen name="TikTok" component={TikTokScreen} />
      </Onboarding.Navigator>
    );
  }

  return (
    // key: al cambiar de negocio no queda ningún dato del anterior en pantalla.
    <Tabs.Navigator key={negocio.id} screenOptions={{ ...sinCabecera, tabBarPosition: ancho ? 'left' : 'bottom' }} tabBar={(props) => <BarraNavegacion {...props} />}>
      <Tabs.Screen name="Inicio" component={InicioScreen} />
      {/* Al salir de Negocio vuelve a su menú: así "Volver" nunca encadena módulos. */}
      <Tabs.Screen name="Gestion" component={GestionStack} options={{ popToTopOnBlur: true }} />
      <Tabs.Screen name="Hablar" component={HablarScreen} />
      {/* Sin TikTok no hay nada que posicionar; se vincula desde Configuración. */}
      {negocio.perfilTikTok ? <Tabs.Screen name="Posicion" component={PosicionScreen} /> : null}
      <Tabs.Screen name="Reportes" component={ReportesScreen} />
    </Tabs.Navigator>
  );
}
