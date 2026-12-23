import assert from 'node:assert/strict';
import { test } from 'node:test';
import { generarUuid } from '../src/core/application/id';
import { ConsultarAsistenteUseCase } from '../src/core/application/use-cases/ConsultarAsistenteUseCase';
import { ObtenerPanelUseCase } from '../src/core/application/use-cases/ObtenerPanelUseCase';
import { GuardarInventarioUseCase, RegistrarGastoUseCase, RegistrarVentaUseCase } from '../src/core/application/use-cases/RegistrarMovimientos';
import { RegistrarNegocioUseCase, VincularTikTokUseCase } from '../src/core/application/use-cases/RegistrarNegocioUseCase';
import { generarAlertas } from '../src/core/domain/Alerta';
import { diasHastaVisita } from '../src/core/domain/Proveedor';
import { AnalizarPerfilTikTokUseCase } from '../src/core/application/use-cases/PerfilUseCases';
import { AnalisisEnSegundoPlano } from '../src/core/application/AnalisisEnSegundoPlano';
import { ObtenerUltimaExtraccionUseCase } from '../src/core/application/use-cases/PerfilUseCases';
import { SincronizarAuditoriasUseCase } from '../src/core/application/use-cases/SincronizarAuditoriasUseCase';
import { GuardarProveedorUseCase, ListarProveedoresUseCase } from '../src/core/application/use-cases/ProveedorUseCases';
import { AnalizadorBigFiveService } from '../src/core/domain/AnalizadorBigFiveService';
import { AuditorBenfordService } from '../src/core/domain/AuditorBenfordService';
import { Dinero } from '../src/core/domain/Dinero';
import { PerfilBigFive } from '../src/core/domain/PerfilBigFive';
import { RecuperarNegocioUseCase } from '../src/core/application/use-cases/RecuperacionUseCases';
import { resumirFinanzas } from '../src/core/domain/ResumenFinanciero';
import { comentariosDeEjemplo, preguntasHabituales } from '../src/core/domain/InteligenciaContenido';
import { analizarContenido, masIdeas } from '../src/core/domain/InteligenciaContenido';
import { limpiarNumero } from '../src/core/domain/entradaNumerica';
import { EJEMPLOS, esRubroDeServicios, etiquetaNegocio, TIPOS_NEGOCIO, UsuarioNegocio } from '../src/core/domain/UsuarioNegocio';
import { AsistenteFlorLocalAdapter } from '../src/infrastructure/ai/AsistenteFlorLocalAdapter';
import { memoriaStore } from '../src/infrastructure/database/local/KeyValueStore';
import { LocalExtraccionRepository, LocalMovimientoRepository, LocalNegocioRepository } from '../src/infrastructure/database/local/LocalRepositories';
import { AnalisisJson, HttpTikTokScraperAdapter, mapearRespuesta } from '../src/infrastructure/scrapers/HttpTikTokScraperAdapter';

const base = { id: '1', nombre: 'Panadería Luna', tipoNegocio: 'panaderia' as const, aceptoTerminos: true, perfilTikTok: null };

test('TikTok es opcional y los términos obligatorios', () => {
  const sinTikTok = UsuarioNegocio.crear({ ...base, perfilTikTok: '  ' });
  assert.equal(sinTikTok.perfilTikTok, null);
  assert.equal(sinTikTok.bigFive.origen, 'pendiente');
  assert.equal(UsuarioNegocio.crear({ ...base, perfilTikTok: '@luna' }).perfilTikTok, 'luna');
  assert.throws(() => UsuarioNegocio.crear({ ...base, aceptoTerminos: false }), /términos/);
});

test('Dinero trabaja en centavos enteros', () => {
  assert.equal(Dinero.desdeTexto('0,1').sumar(Dinero.desdeTexto('0.2')).centavos, 30);
  assert.equal(Dinero.deCentavos(123456).formatear(), '$1.234,56');
  assert.equal(Dinero.cero().restar(Dinero.deCentavos(5)).formatear(), '-$0,05');
  assert.throws(() => Dinero.deCentavos(1.5));
  assert.throws(() => Dinero.desdeTexto('1.234'));
});

test('Benford distingue muestra insuficiente, conforme y anomalía', () => {
  const auditor = new AuditorBenfordService();
  assert.equal(auditor.auditar('ventas', [100, 200]).veredicto, 'muestra_insuficiente');
  const geometrica = Array.from({ length: 200 }, (_, i) => Math.round(100 * 1.07 ** i));
  assert.equal(auditor.auditar('ventas', geometrica).veredicto, 'conforme');
  assert.equal(auditor.auditar('gastos', Array(50).fill(900)).veredicto, 'anomalia');
});

const json = (textos: string[]): AnalisisJson => ({
  estado: 'completed', modo: 'en_vivo', mensaje: 'Datos obtenidos de TikTok.', persistido: false,
  fuente: 'prueba', capturado_el: '2026-12-22T00:00:00+00:00', perfil: null, big_five: null,
  videos: textos.map((descripcion, i) => ({
    video_id: String(i), url: `u${i}`, descripcion, vistas: 1, me_gusta: 1, comentarios: 0,
    guardados: 0, compartidos: 0, hashtags: [], textos_comentarios: [],
  })),
});

test('el análisis respeta lo que ya guardó el servidor', async () => {
  const negocios = new LocalNegocioRepository(memoriaStore());
  const negocio = UsuarioNegocio.crear({ ...base, perfilTikTok: 'luna' });
  const puntajes = { apertura: 10, responsabilidad: 20, extraversion: 30, amabilidad: 40, neuroticismo: 0 };
  const caso = (respuesta: AnalisisJson) => new AnalizarPerfilTikTokUseCase(
    { disponible: true, analizar: async () => mapearRespuesta('luna', respuesta) },
    negocios, new LocalExtraccionRepository(memoriaStore()), new AnalizadorBigFiveService(),
  ).ejecutar(negocio);

  const remoto = await caso({ ...json([]), persistido: true, big_five: { origen: 'estimado', puntajes } });
  assert.equal(remoto.bigFive?.puntajes?.amabilidad, 40);
  assert.equal(await negocios.obtener(), null); // no se duplica la escritura

  await negocios.guardar(negocio);
  await negocios.activar(negocio.id);
  const local = await caso(json(['Gracias', 'Nuevo', 'Ven hoy!']));
  assert.equal(local.bigFive?.puntajes?.amabilidad, 33);
  assert.equal((await negocios.obtener())?.bigFive.origen, 'estimado');
});

test('Big Five queda pendiente sin textos y estima con publicaciones', () => {
  const analizador = new AnalizadorBigFiveService();
  const respuesta = (textos: string[]) => mapearRespuesta('luna', json(textos)).datos;
  assert.equal(analizador.analizar(respuesta([])).origen, 'pendiente');
  const perfil = analizador.analizar(respuesta(['Gracias familia', 'Nuevo sabor', 'Ven hoy!']));
  assert.equal(perfil.origen, 'estimado');
  assert.equal(perfil.puntajes?.amabilidad, 33);
});

test('flujo completo con repositorios locales', async () => {
  const store = memoriaStore();
  const negocios = new LocalNegocioRepository(store);
  const movimientos = new LocalMovimientoRepository(store);
  const negocio = await new RegistrarNegocioUseCase(negocios, generarUuid).ejecutar(base);
  assert.equal((await negocios.obtener())?.nombre, 'Panadería Luna');

  await new GuardarInventarioUseCase(movimientos, generarUuid).ejecutar(negocio.id, { nombre: 'Croissant', categoria: 'producto', cantidad: 10, unidad: 'u', minimo: 9, precio: '2' });
  const vender = new RegistrarVentaUseCase(movimientos, generarUuid);
  const [croissant] = await movimientos.listarInventario(negocio.id);
  await Promise.all([
    vender.ejecutar(negocio.id, { productoId: croissant.id, cantidad: 2 }),
    new RegistrarGastoUseCase(movimientos, generarUuid).ejecutar(negocio.id, { concepto: 'Harina', total: '1,50' }),
  ]);

  const panel = new ObtenerPanelUseCase(movimientos, new AuditorBenfordService());
  const resumen = await panel.ejecutar(negocio.id, 'hoy');
  assert.equal(resumen.ganancia.centavos, 250);
  assert.equal(resumen.inventario[0].cantidad, 8);
  assert.equal(resumen.alertas.length, 1);
  const flor = new ConsultarAsistenteUseCase(
    new AsistenteFlorLocalAdapter(), panel, new SincronizarAuditoriasUseCase(movimientos, new AuditorBenfordService()),
  );
  assert.match(await flor.ejecutar(negocio, '¿Qué necesito comprar?'), /Croissant/);
});

test('el registro dispara el análisis sin esperarlo y todo sobrevive a un reinicio', async () => {
  const store = memoriaStore();
  let terminar!: () => void;
  const respuesta = new Promise<void>((resolve) => (terminar = resolve));
  let llamadas = 0;
  const crear = () => new AnalisisEnSegundoPlano(new AnalizarPerfilTikTokUseCase(
    { disponible: true, analizar: async () => { llamadas++; await respuesta; return mapearRespuesta('luna', json(['Gracias', 'Nuevo', 'Ven hoy!'])); } },
    new LocalNegocioRepository(store), new LocalExtraccionRepository(store), new AnalizadorBigFiveService(),
  ));
  const analisis = crear();
  const negocio = await new RegistrarNegocioUseCase(new LocalNegocioRepository(store), generarUuid, analisis)
    .ejecutar({ ...base, perfilTikTok: 'luna' });
  assert.equal(analisis.estado(negocio.id)?.fase, 'en_curso'); // el registro ya terminó
  analisis.iniciar(negocio);
  const fin = new Promise<void>((resolve) => analisis.suscribir(resolve));
  terminar();
  await fin;
  assert.equal(llamadas, 1);
  assert.equal(analisis.estado(negocio.id)?.fase, 'terminado');

  // "Reinicio": repositorios nuevos sobre el mismo almacenamiento.
  const releido = await new LocalNegocioRepository(store).obtener();
  assert.equal(releido?.bigFive.origen, 'estimado');
  const extraccion = await new ObtenerUltimaExtraccionUseCase(new LocalExtraccionRepository(store)).ejecutar(releido!);
  assert.equal(extraccion?.datos.publicaciones.length, 3);
  assert.ok(extraccion.datos.capturadoEl instanceof Date);
});

test('sin TikTok no se dispara ningún análisis', async () => {
  let llamadas = 0;
  await new RegistrarNegocioUseCase(new LocalNegocioRepository(memoriaStore()), generarUuid, { iniciar: () => llamadas++ }).ejecutar(base);
  assert.equal(llamadas, 0);
});

test('Benford se guarda al registrar, sin duplicar, y Flor lo recibe', async () => {
  const movimientos = new LocalMovimientoRepository(memoriaStore());
  let guardados = 0;
  const original = movimientos.guardarAuditoria.bind(movimientos);
  movimientos.guardarAuditoria = (id, r) => (guardados++, original(id, r));
  const sincronizar = new SincronizarAuditoriasUseCase(movimientos, new AuditorBenfordService());
  await new RegistrarGastoUseCase(movimientos, generarUuid, sincronizar).ejecutar('1', { concepto: 'Harina', total: '9' });
  assert.equal((await movimientos.listarAuditorias('1'))[0].fuente, 'gastos');
  await sincronizar.ejecutar('1');
  assert.equal(guardados, 1);
  const flor = new ConsultarAsistenteUseCase(
    new AsistenteFlorLocalAdapter(), new ObtenerPanelUseCase(movimientos, new AuditorBenfordService()), sincronizar,
  );
  const respuesta = await flor.ejecutar(UsuarioNegocio.crear(base), 'auditoría');
  assert.match(respuesta, /pocos registros/);
  assert.doesNotMatch(respuesta, /benford/i);
});

test('la venta calcula el total, respeta el stock y solo usa productos del inventario', async () => {
  const movimientos = new LocalMovimientoRepository(memoriaStore());
  const inventario = new GuardarInventarioUseCase(movimientos, generarUuid);
  const vender = new RegistrarVentaUseCase(movimientos, generarUuid);
  await assert.rejects(vender.ejecutar('1', { productoId: 'no-existe', cantidad: 1 }), /Inventario/);
  await assert.rejects(inventario.ejecutar('1', { nombre: 'Pan', categoria: 'producto', cantidad: 5, unidad: 'u', minimo: 0 }), /precio/);
  const pan = await inventario.ejecutar('1', { nombre: 'Pan', categoria: 'producto', cantidad: 5, unidad: 'u', minimo: 0, precio: '0,35' });
  await assert.rejects(vender.ejecutar('1', { productoId: pan.id, cantidad: 6 }), /Solo hay 5/);
  await assert.rejects(vender.ejecutar('1', { productoId: pan.id, cantidad: 1.5 }), /entero/);

  // Dos ventas simultáneas no pueden vender más de lo que hay.
  const resultados = await Promise.allSettled([3, 3].map((cantidad) => vender.ejecutar('1', { productoId: pan.id, cantidad })));
  assert.deepEqual(resultados.map((r) => r.status), ['fulfilled', 'rejected']);
  assert.equal((await movimientos.listarVentas('1'))[0].total.centavos, 105);
  assert.equal((await movimientos.listarInventario('1'))[0].cantidad, 2);

  // Si la venta no se guarda, el stock vuelve.
  movimientos.guardarVenta = async () => { throw new Error('sin red'); };
  await assert.rejects(vender.ejecutar('1', { productoId: pan.id, cantidad: 1 }), /sin red/);
  assert.equal((await movimientos.listarInventario('1'))[0].cantidad, 2);
});

test('un Big Five manual guardado antes vuelve a pendiente', () => {
  const puntajes = { apertura: 50, responsabilidad: 50, extraversion: 50, amabilidad: 50, neuroticismo: 50 };
  assert.equal(PerfilBigFive.reconstruir('manual', puntajes).origen, 'pendiente');
  assert.equal(PerfilBigFive.reconstruir('estimado', puntajes).origen, 'estimado');
});

test('proveedores: valida, edita sin duplicar y Flor los conoce', async () => {
  const movimientos = new LocalMovimientoRepository(memoriaStore());
  const guardar = new GuardarProveedorUseCase(movimientos, generarUuid);
  await assert.rejects(guardar.ejecutar('1', { nombre: 'Molino', insumo: '', telefono: '', notas: '' }), /provee/);
  await assert.rejects(guardar.ejecutar('1', { nombre: 'Molino', insumo: 'harina', telefono: 'abc', notas: '' }), /teléfono/);
  const molino = await guardar.ejecutar('1', { nombre: 'Molino', insumo: 'harina', telefono: '099 123 4567', notas: '' });
  await guardar.ejecutar('1', { id: molino.id, nombre: 'Molino Sur', insumo: 'harina', telefono: '', notas: '' });
  const lista = await new ListarProveedoresUseCase(movimientos).ejecutar('1');
  assert.deepEqual(lista.map((p) => p.nombre), ['Molino Sur']);
  const sincronizar = new SincronizarAuditoriasUseCase(movimientos, new AuditorBenfordService());
  const flor = new ConsultarAsistenteUseCase(
    new AsistenteFlorLocalAdapter(), new ObtenerPanelUseCase(movimientos, new AuditorBenfordService()), sincronizar, movimientos,
  );
  assert.match(await flor.ejecutar(UsuarioNegocio.crear(base), '¿A quién debo pagar?'), /Molino Sur/);
});

test('desactivar el negocio: un análisis pendiente lo actualiza sin volver a activarlo', async () => {
  const store = memoriaStore();
  const negocios = new LocalNegocioRepository(store);
  const negocio = UsuarioNegocio.crear({ ...base, perfilTikTok: 'luna' });
  await negocios.guardar(negocio);
  await negocios.activar(negocio.id);
  await negocios.desactivar();
  await new AnalizarPerfilTikTokUseCase(
    { disponible: true, analizar: async () => mapearRespuesta('luna', json(['Gracias', 'Nuevo', 'Ven hoy!'])) },
    negocios, new LocalExtraccionRepository(store), new AnalizadorBigFiveService(),
  ).ejecutar(negocio);
  assert.equal(await negocios.obtener(), null);
  assert.equal((await negocios.listar())[0].bigFive.origen, 'estimado');
});

test('el adaptador reintenta mientras el servidor despierta', async () => {
  let intentos = 0;
  const pedir = (async () => {
    intentos++;
    if (intentos === 1) throw new TypeError('sin conexión');
    if (intentos === 2) return new Response('', { status: 503 });
    return new Response(JSON.stringify(json([])), { status: 200 });
  }) as typeof fetch;
  const adaptador = new HttpTikTokScraperAdapter('https://x', 'k', undefined, 1, pedir);
  assert.equal((await adaptador.analizar('1', 'luna', 10)).modo, 'en_vivo');
  assert.equal(intentos, 3);
  const caido = new HttpTikTokScraperAdapter('https://x', 'k', undefined, 1, (async () => { throw new TypeError(); }) as typeof fetch);
  await assert.rejects(caido.analizar('1', 'luna', 10), /dormido/);
});

test('el ingreso de un nombre repetido suma stock y actualiza la fecha', async () => {
  const movimientos = new LocalMovimientoRepository(memoriaStore());
  const ingresar = new GuardarInventarioUseCase(movimientos, generarUuid);
  const primero = await ingresar.ejecutar('1', { nombre: 'Pan de Agua', categoria: 'producto', cantidad: 5, unidad: '', minimo: 2, precio: '0,35' });
  await new Promise((r) => setTimeout(r, 5));
  await ingresar.ejecutar('1', { nombre: '  pan  DE agua ', categoria: 'producto', cantidad: 7, unidad: '' });
  const lista = await movimientos.listarInventario('1');
  assert.equal(lista.length, 1);
  assert.deepEqual([lista[0].cantidad, lista[0].minimo, lista[0].unidad, lista[0].precio?.centavos], [12, 2, 'u', 35]);
  assert.ok(lista[0].fechaActualizacion! > primero.fechaActualizacion!);
  await assert.rejects(ingresar.ejecutar('1', { nombre: 'Pan de agua', categoria: 'producto', cantidad: -3, unidad: '' }), /ingresa/);
  await assert.rejects(ingresar.ejecutar('1', { nombre: 'Pan de agua', categoria: 'producto', cantidad: 1, unidad: 'kg' }), /se registra en u/);
});

test('el total de la venta multiplica en centavos', async () => {
  const movimientos = new LocalMovimientoRepository(memoriaStore());
  const pan = await new GuardarInventarioUseCase(movimientos, generarUuid)
    .ejecutar('1', { nombre: 'Torta', categoria: 'producto', cantidad: 50, unidad: 'u', precio: '2,50' });
  assert.equal(pan.precio!.multiplicar(4).formatear(), '$10,00');
});

test('alertas de ganancia negativa y de pago próximo a proveedor', async () => {
  const miercoles = new Date(2026, 11, 23, 10);
  assert.equal(diasHastaVisita('Viernes', miercoles), 2);
  assert.equal(diasHastaVisita('miércoles', miercoles), 0);
  assert.equal(diasHastaVisita('25/12', miercoles), 2);
  assert.equal(diasHastaVisita('20/12/2026', miercoles), -3);
  assert.equal(diasHastaVisita('31/02/2027', miercoles), null);

  const movimientos = new LocalMovimientoRepository(memoriaStore());
  await new RegistrarGastoUseCase(movimientos, generarUuid).ejecutar('1', { concepto: 'Harina', total: '9' });
  const guardar = new GuardarProveedorUseCase(movimientos, generarUuid);
  const datos = { insumo: 'harina', telefono: '', notas: '' };
  await guardar.ejecutar('1', { ...datos, nombre: 'Molino', diaVisita: 'Viernes', montoPagar: '25,50' });
  await guardar.ejecutar('1', { ...datos, nombre: 'Lejano', diaVisita: 'Lunes', montoPagar: '5' });
  await guardar.ejecutar('1', { ...datos, nombre: 'Sin deuda', diaVisita: 'Viernes' });
  await assert.rejects(guardar.ejecutar('1', { ...datos, nombre: 'X', diaVisita: 'pronto' }), /Día de visita/);
  const guardado = (await movimientos.listar('1')).find((p) => p.nombre === 'Molino')!;
  assert.deepEqual([guardado.diaVisita, guardado.montoPagar.centavos], ['Viernes', 2550]);

  const panel = await new ObtenerPanelUseCase(movimientos, new AuditorBenfordService(), movimientos)
    .ejecutar('1', 'anio', new Date(Date.now()));
  assert.equal(panel.alertas[0].mensaje, 'Tus gastos de hoy superan a tus ventas');
  const pagos = generarAlertas({ inventario: [], gananciaHoy: Dinero.cero(), proveedores: await movimientos.listar('1'), ahora: miercoles });
  assert.deepEqual(pagos.map((a) => a.mensaje), ['Pago a Molino: $25,50 en 2 días']);
});

test('se puede cambiar entre negocios guardados y vincular TikTok después', async () => {
  const negocios = new LocalNegocioRepository(memoriaStore());
  let analisis = 0;
  const registrar = new RegistrarNegocioUseCase(negocios, generarUuid);
  const luna = await registrar.ejecutar(base);
  const sol = await registrar.ejecutar({ ...base, nombre: 'Café Sol', tipoNegocio: 'cafeteria' });
  assert.equal((await negocios.obtener())?.id, sol.id);
  await negocios.desactivar();
  assert.equal(await negocios.obtener(), null);
  await negocios.activar(luna.id);
  assert.equal((await negocios.obtener())?.nombre, 'Panadería Luna');

  const vincular = new VincularTikTokUseCase(negocios, { iniciar: () => analisis++ });
  await assert.rejects(vincular.ejecutar(luna, '  '), /usuario/);
  await vincular.ejecutar(luna, '@luna');
  assert.equal((await negocios.obtener())?.perfilTikTok, 'luna');
  assert.equal(analisis, 1);
  assert.equal((await negocios.listar()).length, 2);
});

test('un negocio guardado por la versión anterior sigue apareciendo', async () => {
  const store = memoriaStore();
  await store.setItem('florece:negocio', JSON.stringify({
    id: 'viejo', business_name: 'Luna', business_type: 'panaderia', accepted_terms: true, tiktok_username: null, big_five: null,
  }));
  const negocios = new LocalNegocioRepository(store);
  assert.equal((await negocios.obtener())?.id, 'viejo');
  assert.equal((await negocios.listar()).length, 1);
});

test('los servicios se venden sin stock y no generan alertas', async () => {
  const movimientos = new LocalMovimientoRepository(memoriaStore());
  const inventario = new GuardarInventarioUseCase(movimientos, generarUuid);
  const corte = await inventario.ejecutar('1', { nombre: 'Corte', categoria: 'producto', cantidad: NaN, unidad: '', precio: '5', esServicio: true });
  await new RegistrarVentaUseCase(movimientos, generarUuid).ejecutar('1', { productoId: corte.id, cantidad: 3 });
  const panel = await new ObtenerPanelUseCase(movimientos, new AuditorBenfordService()).ejecutar('1', 'hoy');
  assert.deepEqual([panel.totalVentas.centavos, panel.inventario[0].esServicio, panel.alertas.length], [1500, true, 0]);
  assert.equal(panel.auditorias.find((a) => a.fuente === 'inventario')?.muestra, 0);
  await assert.rejects(inventario.ejecutar('1', { nombre: 'corte', categoria: 'producto', cantidad: 1, unidad: '', precio: '5' }), /servicio/);
});

test('entradas numéricas, concepto del gasto y montos mayores que cero', async () => {
  assert.equal(limpiarNumero('a1b2,5x9', 2), '12,59');
  assert.equal(limpiarNumero('-3.4.5', 2), '3.45');
  assert.equal(limpiarNumero('12,5', 0), '12');
  const movimientos = new LocalMovimientoRepository(memoriaStore());
  const gasto = new RegistrarGastoUseCase(movimientos, generarUuid);
  await assert.rejects(gasto.ejecutar('1', { concepto: 'a1 2', total: '5' }), /3 letras/);
  await assert.rejects(gasto.ejecutar('1', { concepto: 'Luz', total: '0,00' }), /mayor que cero/);
  await assert.rejects(
    new GuardarProveedorUseCase(movimientos, generarUuid).ejecutar('1', { nombre: 'M', insumo: 'x', telefono: '', notas: '', montoPagar: '0' }),
    /mayor que cero/,
  );
});

test('«Otro» exige el nombre del rubro y lo conserva', async () => {
  const negocios = new LocalNegocioRepository(memoriaStore());
  const registrar = new RegistrarNegocioUseCase(negocios, generarUuid);
  await assert.rejects(registrar.ejecutar({ ...base, tipoNegocio: 'otro', tipoPersonalizado: ' ' }), /tipo de negocio/);
  await registrar.ejecutar({ ...base, tipoNegocio: 'otro', tipoPersonalizado: 'Peluquería canina' });
  const guardado = (await negocios.obtener())!;
  assert.equal(etiquetaNegocio(guardado), 'Peluquería canina');
  assert.ok(esRubroDeServicios(guardado.tipoNegocio, guardado.tipoPersonalizado));
});

test('un perfil inaccesible termina como fallo sin guardar nada', async () => {
  const store = memoriaStore();
  const analisis = new AnalisisEnSegundoPlano(new AnalizarPerfilTikTokUseCase(
    { disponible: true, analizar: async () => ({ ...mapearRespuesta('luna', json([])), modo: 'ninguno' as const }) },
    new LocalNegocioRepository(store), new LocalExtraccionRepository(store), new AnalizadorBigFiveService(),
  ));
  const negocio = UsuarioNegocio.crear({ ...base, perfilTikTok: 'luna' });
  const fin = new Promise<void>((resolve) => analisis.suscribir(() => {
    if (analisis.estado(negocio.id)?.fase !== 'en_curso') resolve();
  }));
  analisis.iniciar(negocio);
  await fin;
  assert.equal(analisis.estado(negocio.id)?.fase, 'fallido');
});

const rasgos = /apertura|responsabilidad|extraversi|amabilidad|neurotic|big five/i;

test('inteligencia de contenido: destacado, pedidos por comentarios e ideas sin jerga', () => {
  const datos = mapearRespuesta('luna', json(['Gracias familia', '¿Ya probaste el nuevo corte?', 'Ven hoy'])).datos;
  const [a, b, c] = datos.publicaciones;
  const perfil = PerfilBigFive.reconstruir('estimado', { apertura: 0, responsabilidad: 0, extraversion: 90, amabilidad: 0, neuroticismo: 0 });
  const r = analizarContenido(
    { ...datos, publicaciones: [{ ...a, vistas: 10 }, { ...b, vistas: 100, textosComentarios: ['¿Cuánto cuesta?', 'precio porfa', '¿Dónde quedan?'] }, { ...c, vistas: 10 }] },
    { tipoNegocio: 'belleza', tipoPersonalizado: null, bigFive: perfil },
  );
  assert.equal(r.destacado?.vistas, 100);
  assert.match(r.destacado!.razones[0], /2,5 veces/);
  assert.deepEqual([r.pedidos.origen, r.pedidos.items.map((i) => i.titulo)], ['comentarios', ['Quieren saber el precio', 'Preguntan dónde encontrarte']]);
  assert.equal(r.ideas.length, 3);
  assert.match(r.ideas[0].gancho, /Cuánto cuesta/);
  assert.match(r.ideas[0].comoGrabarlo, /energía/);
  assert.doesNotMatch(JSON.stringify(r), rasgos);
});

test('inteligencia de contenido: sin comentarios usa temas repetidos y no inventa', () => {
  const negocio = { tipoNegocio: 'panaderia' as const, tipoPersonalizado: null };
  const conTemas = analizarContenido(mapearRespuesta('luna', json(['Croissant recién horneado #fyp', 'Nuestro croissant #fyp', 'Hola'])).datos, negocio);
  assert.deepEqual([conTemas.pedidos.origen, conTemas.pedidos.items.map((i) => i.titulo)], ['temas', ['croissant']]);
  assert.match(conTemas.ideas[0].titulo, /croissant/);
  const vacio = analizarContenido(mapearRespuesta('luna', json([])).datos, negocio);
  assert.deepEqual([vacio.destacado, vacio.pedidos.origen, vacio.ideas.length], [null, 'ninguno', 3]);
});

test('cada rubro tiene sus ideas, sus ejemplos y más ideas en Flor', async () => {
  const datos = mapearRespuesta('luna', json([])).datos;
  const titulos = TIPOS_NEGOCIO.map((tipoNegocio) => {
    const ideas = analizarContenido(datos, { tipoNegocio, tipoPersonalizado: null }).ideas.map((i) => i.titulo);
    const extra = masIdeas(tipoNegocio, null).ideas.map((i) => i.titulo);
    assert.equal(new Set([...ideas, ...extra]).size, 6);
    return ideas.join();
  });
  assert.equal(new Set(titulos).size, TIPOS_NEGOCIO.length);
  assert.match(analizarContenido(datos, { tipoNegocio: 'otro', tipoPersonalizado: 'Lavandería' }).ideas[0].titulo, /Lavandería/);
  assert.equal(EJEMPLOS.panaderia.gasto, 'Ej. Saco de harina y levadura');
  assert.equal(EJEMPLOS.comida.proveedor, 'Ej. Tostadora de café');
  assert.equal(EJEMPLOS.belleza.servicio, 'Ej. Corte de cabello o manicure');
  assert.equal(EJEMPLOS.comercio.producto, 'Ej. Camiseta básica');
  assert.equal(EJEMPLOS.otro.servicio, 'Ej. Servicio bajo pedido');

  const movimientos = new LocalMovimientoRepository(memoriaStore());
  const flor = new ConsultarAsistenteUseCase(
    new AsistenteFlorLocalAdapter(), new ObtenerPanelUseCase(movimientos, new AuditorBenfordService()),
    new SincronizarAuditoriasUseCase(movimientos, new AuditorBenfordService()),
  );
  assert.match(await flor.ejecutar(UsuarioNegocio.crear(base), 'Dame más ideas para mis videos'), /Con qué acompañarlo/);
});

test('la campana guarda el aviso de ideas solo si hay videos', async () => {
  const movimientos = new LocalMovimientoRepository(memoriaStore());
  const extracciones = new LocalExtraccionRepository(memoriaStore());
  const panel = new ObtenerPanelUseCase(movimientos, new AuditorBenfordService(), undefined, extracciones);
  assert.equal((await panel.ejecutar('1', 'hoy')).alertas.length, 0);
  await extracciones.guardar('1', { datos: mapearRespuesta('luna', json(['Hola'])).datos, modo: 'en_vivo', analizadoEl: new Date() });
  const [aviso] = (await panel.ejecutar('1', 'hoy')).alertas;
  assert.deepEqual([aviso.tipo, aviso.mensaje], ['contenido', 'Flor tiene 3 ideas nuevas para tu próximo video']);
});

test('informes: margen, más vendidos y avisos sin auditorías a la vista', async () => {
  const movimientos = new LocalMovimientoRepository(memoriaStore());
  const inventario = new GuardarInventarioUseCase(movimientos, generarUuid);
  const pan = await inventario.ejecutar('1', { nombre: 'Pan', categoria: 'producto', cantidad: 100, unidad: 'u', precio: '1' });
  const vender = new RegistrarVentaUseCase(movimientos, generarUuid);
  for (let i = 0; i < 40; i++) await vender.ejecutar('1', { productoId: pan.id, cantidad: 1 });
  await new RegistrarGastoUseCase(movimientos, generarUuid).ejecutar('1', { concepto: 'Harina', total: '30' });
  const panel = await new ObtenerPanelUseCase(movimientos, new AuditorBenfordService()).ejecutar('1', 'hoy');
  // Benford marca los precios fijos, pero no genera avisos.
  assert.equal(panel.auditorias[0].veredicto, 'anomalia');
  assert.deepEqual(panel.alertas, []);
  const resumen = resumirFinanzas(panel);
  assert.deepEqual([resumen.margen, panel.masVendidos[0].unidades, resumen.avisos], [25, 40, ['Todo en orden por ahora.']]);
  await new RegistrarGastoUseCase(movimientos, generarUuid).ejecutar('1', { concepto: 'Horno', total: '50' });
  const perdida = resumirFinanzas(await new ObtenerPanelUseCase(movimientos, new AuditorBenfordService()).ejecutar('1', 'hoy'));
  assert.match(perdida.avisos[0], /\$40,00 más/);
});

test('recuperar exige nombre y código, y activa solo lo que el puerto entrega', async () => {
  const negocios = new LocalNegocioRepository(memoriaStore());
  const luna = UsuarioNegocio.crear(base);
  await negocios.guardar(luna);
  const pedidos: string[] = [];
  const caso = new RecuperarNegocioUseCase({
    crearCodigo: async () => '',
    recuperar: async (_nombre, codigo) => (pedidos.push(codigo), codigo === 'A1B2C3D4E5F6' ? luna.id : null),
  }, negocios);
  await assert.rejects(caso.ejecutar('Panadería Luna', ''), /12 caracteres/);
  assert.equal(pedidos.length, 0);
  await assert.rejects(caso.ejecutar('Panadería Luna', 'ffff-ffff-ffff'), /No encontramos/);
  assert.equal((await caso.ejecutar('  panadería luna ', 'a1b2-c3d4-e5f6')).id, luna.id);
  assert.equal((await negocios.obtener())?.id, luna.id);
});

test('Flor responde cada pregunta habitual y hay 3 ejemplos por rubro', async () => {
  const flor = new AsistenteFlorLocalAdapter();
  const contexto = { nombreNegocio: 'Luna', tipoNegocio: 'belleza' as const, rubro: 'Belleza', ventasHoy: '$8,00', gastosHoy: '$0,00', gananciaHoy: '$8,00', porReponer: [], proveedores: [], auditorias: [], masVendido: { concepto: 'Corte', unidades: 3 } };
  const respuestas = await Promise.all(preguntasHabituales('belleza', null).map((p) => flor.responder(p, contexto)));
  [/ventas \$8,00/, /Corte: 3/, /existencias/, /ideas para tus videos/, /Negocio > Ventas/].forEach((esperado, i) => assert.match(respuestas[i], esperado));
  for (const tipo of TIPOS_NEGOCIO) {
    assert.equal(comentariosDeEjemplo(tipo, null).length, 3);
    assert.equal(preguntasHabituales(tipo, null).length, 5);
  }
  assert.match(comentariosDeEjemplo('otro', 'Peluquería canina')[1], /turno/);
});
