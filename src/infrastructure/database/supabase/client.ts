import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

export function crearClienteSupabase(url: string, anonKey: string) {
  const client: SupabaseClient = createClient(url, anonKey, {
    auth: { storage: AsyncStorage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
  });
  let sesion: Promise<void> | null = null;

  /** Sesión anónima: RLS necesita auth.uid(). Actívala en el panel de Supabase. */
  const conSesion = async (): Promise<SupabaseClient> => {
    sesion ??= (async () => {
      const { data } = await client.auth.getSession();
      if (data.session) return;
      const { error } = await client.auth.signInAnonymously();
      if (error) throw new Error(`Supabase: ${error.message}`);
    })().catch((e) => {
      sesion = null;
      throw e;
    });
    await sesion;
    return client;
  };
  const cerrarSesion = async () => {
    // 'local': basta con olvidar la sesión en este dispositivo, funciona sin red.
    const { error } = await client.auth.signOut({ scope: 'local' });
    if (error) throw new Error(`Supabase: ${error.message}`);
    sesion = null;
  };
  return { conSesion, cerrarSesion };
}

export type ConSesion = () => Promise<SupabaseClient>;
