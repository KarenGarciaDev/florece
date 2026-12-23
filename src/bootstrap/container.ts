// Raíz de composición: único lugar que une puertos con adaptadores.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AnalisisEnSegundoPlano } from '../core/application/AnalisisEnSegundoPlano';
import { generarUuid } from '../core/application/id';
import { ConsultarAsistenteUseCase } from '../core/application/use-cases/ConsultarAsistenteUseCase';
import { ObtenerPanelUseCase } from '../core/application/use-cases/ObtenerPanelUseCase';
import { AnalizarPerfilTikTokUseCase, ObtenerUltimaExtraccionUseCase } from '../core/application/use-cases/PerfilUseCases';
import { GuardarInventarioUseCase, RegistrarGastoUseCase, RegistrarVentaUseCase } from '../core/application/use-cases/RegistrarMovimientos';
import { GuardarProveedorUseCase, ListarProveedoresUseCase } from '../core/application/use-cases/ProveedorUseCases';
import { RecuperarNegocioUseCase } from '../core/application/use-cases/RecuperacionUseCases';
import { RegistrarNegocioUseCase, VincularTikTokUseCase } from '../core/application/use-cases/RegistrarNegocioUseCase';
import { SincronizarAuditoriasUseCase } from '../core/application/use-cases/SincronizarAuditoriasUseCase';
import { AnalizadorBigFiveService } from '../core/domain/AnalizadorBigFiveService';
import { AuditorBenfordService } from '../core/domain/AuditorBenfordService';
import { AsistenteFlorLocalAdapter } from '../infrastructure/ai/AsistenteFlorLocalAdapter';
import { ExtraccionConRespaldo } from '../infrastructure/database/ExtraccionConRespaldo';
import { LocalExtraccionRepository, LocalMovimientoRepository, LocalNegocioRepository } from '../infrastructure/database/local/LocalRepositories';
import { crearClienteSupabase } from '../infrastructure/database/supabase/client';
import { SupabaseExtraccionRepository, SupabaseMovimientoRepository, SupabaseNegocioRepository, SupabaseRecuperacion } from '../infrastructure/database/supabase/SupabaseRepositories';
import { HttpTikTokScraperAdapter } from '../infrastructure/scrapers/HttpTikTokScraperAdapter';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
const supabase = url && anonKey ? crearClienteSupabase(url, anonKey) : null;
const db = supabase?.conSesion ?? null;

const negocios = db ? new SupabaseNegocioRepository(db, AsyncStorage) : new LocalNegocioRepository(AsyncStorage);
const movimientos = db ? new SupabaseMovimientoRepository(db) : new LocalMovimientoRepository(AsyncStorage);
// Ambos adaptadores de movimientos implementan también ProveedorRepository.
const copiaLocal = new LocalExtraccionRepository(AsyncStorage);
const extracciones = db ? new ExtraccionConRespaldo(new SupabaseExtraccionRepository(db), copiaLocal) : copiaLocal;
const scraper = new HttpTikTokScraperAdapter(
  process.env.EXPO_PUBLIC_SCRAPER_URL,
  process.env.EXPO_PUBLIC_SCRAPER_TOKEN,
  db ? async () => (await (await db()).auth.getSession()).data.session?.access_token ?? null : undefined,
);
const auditor = new AuditorBenfordService();
const obtenerPanel = new ObtenerPanelUseCase(movimientos, auditor, movimientos, extracciones);
const sincronizarAuditorias = new SincronizarAuditoriasUseCase(movimientos, auditor);
const analisis = new AnalisisEnSegundoPlano(
  new AnalizarPerfilTikTokUseCase(scraper, negocios, extracciones, new AnalizadorBigFiveService()),
);

/** Recuerda qué novedades ya se anunciaron en este dispositivo. */
export const avisosVistos = {
  visto: async (id: string) => (await AsyncStorage.getItem(`florece:aviso:${id}`)) !== null,
  marcar: (id: string) => AsyncStorage.setItem(`florece:aviso:${id}`, '1'),
};

const puertoRecuperacion = db ? new SupabaseRecuperacion(db) : null;
const recuperarNegocio = puertoRecuperacion && new RecuperarNegocioUseCase(puertoRecuperacion, negocios);

export const casosDeUso = {
  /** null sin Supabase: los datos solo existen en este dispositivo. */
  recuperacion: puertoRecuperacion && recuperarNegocio && {
    crearCodigo: (negocioId: string) => puertoRecuperacion.crearCodigo(negocioId),
    recuperar: (nombre: string, codigo: string) => recuperarNegocio.ejecutar(nombre, codigo),
  },
  negocios,
  analisis,
  registrarNegocio: new RegistrarNegocioUseCase(negocios, generarUuid, analisis),
  registrarVenta: new RegistrarVentaUseCase(movimientos, generarUuid, sincronizarAuditorias),
  vincularTikTok: new VincularTikTokUseCase(negocios, analisis),
  registrarGasto: new RegistrarGastoUseCase(movimientos, generarUuid, sincronizarAuditorias),
  guardarInventario: new GuardarInventarioUseCase(movimientos, generarUuid, sincronizarAuditorias),
  obtenerPanel,
  guardarProveedor: new GuardarProveedorUseCase(movimientos, generarUuid),
  listarProveedores: new ListarProveedoresUseCase(movimientos),
  sincronizarAuditorias,
  obtenerUltimaExtraccion: new ObtenerUltimaExtraccionUseCase(extracciones),
  consultarAsistente: new ConsultarAsistenteUseCase(new AsistenteFlorLocalAdapter(), obtenerPanel, sincronizarAuditorias, movimientos),
};

export const almacenamiento: 'supabase' | 'local' = db ? 'supabase' : 'local';
