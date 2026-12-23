import { useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';

/** Lo mínimo de la Web Speech API que se usa (Chrome, Edge y Safari). */
interface Reconocimiento {
  lang: string;
  interimResults: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

function crearReconocimiento(): Reconocimiento | null {
  if (Platform.OS !== 'web') return null;
  const api = globalThis as unknown as Record<'SpeechRecognition' | 'webkitSpeechRecognition', (new () => Reconocimiento) | undefined>;
  const Clase = api.SpeechRecognition ?? api.webkitSpeechRecognition;
  return Clase ? new Clase() : null;
}

const AVISOS: Record<string, string> = {
  'not-allowed': 'No tengo permiso para usar el micrófono. Actívalo en tu navegador o escribe tu pregunta.',
  'service-not-allowed': 'No tengo permiso para usar el micrófono. Actívalo en tu navegador o escribe tu pregunta.',
  'no-speech': 'No te escuché. Toca el micrófono e inténtalo de nuevo.',
};
const AVISO_GENERAL = 'No pude escucharte esta vez. Puedes escribir tu pregunta.';
const AVISO_TECLADO = 'Escribe tu pregunta o díctala con el micrófono de tu teclado.';

/**
 * Escucha una pregunta. `alTranscribir` recibe el texto mientras se habla y
 * `alTerminar` la frase final; `alTeclado` se usa donde no hay reconocimiento.
 */
export function useDictado({ alTranscribir, alTerminar, alTeclado }: {
  alTranscribir: (texto: string) => void; alTerminar: (texto: string) => void; alTeclado: () => void;
}) {
  const actual = useRef<Reconocimiento | null>(null);
  const [escuchando, setEscuchando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const cancelar = () => {
    actual.current?.abort();
    actual.current = null;
    setEscuchando(false);
  };
  useEffect(() => () => actual.current?.abort(), []);

  const alternar = () => {
    // Segundo toque: termina de escuchar y entrega lo que haya.
    if (actual.current) return actual.current.stop();
    setAviso(null);
    const r = crearReconocimiento();
    if (!r) {
      setAviso(AVISO_TECLADO);
      return alTeclado();
    }
    let frase = '';
    let fallo = false;
    r.lang = 'es-EC';
    r.interimResults = true;
    r.onresult = (e) => {
      frase = Array.from(e.results, (resultado) => resultado[0].transcript).join('').trim();
      alTranscribir(frase);
    };
    r.onerror = (e) => {
      if (e.error === 'aborted') return;
      fallo = true;
      setAviso(AVISOS[e.error] ?? AVISO_GENERAL);
    };
    r.onend = () => {
      if (actual.current !== r) return;
      actual.current = null;
      setEscuchando(false);
      if (frase && !fallo) alTerminar(frase);
    };
    try {
      r.start();
      actual.current = r;
      setEscuchando(true);
    } catch {
      setAviso(AVISO_GENERAL);
    }
  };

  return { escuchando, aviso, alternar, cancelar };
}
