import { Alert, Platform } from 'react-native';

/** Alert.alert no hace nada en web; allí se usa el diálogo del navegador. */
export function avisar(titulo: string, mensaje: string) {
  if (Platform.OS === 'web') globalThis.alert(`${titulo}\n\n${mensaje}`);
  else Alert.alert(titulo, mensaje);
}
