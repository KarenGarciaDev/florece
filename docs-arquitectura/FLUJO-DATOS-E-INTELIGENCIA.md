# Flujo de datos e inteligencia

> FLORECE **v1.0.0**. Resumen general, enlaces y puesta en marcha en el [README](../README.md).

## 1. Las 5 V del Big Data en FLORECE

| V | Pregunta | En FLORECE |
|---|---|---|
| **Volumen** | ¿Cuánto? | Videos y comentarios extraídos (`videos_extraidos`, `comentarios_extraidos`) e historial de movimientos |
| **Velocidad** | ¿Qué tan rápido? | Duración y fecha de cada captura (`duracion_ms`, `capturado_el`); análisis en segundo plano |
| **Variedad** | ¿De qué tipos? | Perfil, descripciones, hashtags, comentarios, métricas numéricas y registros contables (`tipos_de_dato`) |
| **Veracidad** | ¿Se puede confiar? | Benford sobre ventas, gastos e inventario; comprobación del autor de cada video; origen y fecha guardados |
| **Valor** | ¿Para qué sirve? | Ideas de contenido, alertas, informes y respuestas de Flor |

**Aclaración honesta:** son datos pequeños (máximo 12 videos por consulta; la app pide 10). El proyecto ilustra las 5 dimensiones, no opera a escala de Big Data.

## 2. Flujo en segundo plano: vista pública → Supabase → Big Five

El registro no espera a TikTok. `RegistrarNegocioUseCase` llama a `AnalisisEnSegundoPlano.iniciar()` sin `await`, el usuario entra a la app y la pantalla Posición se actualiza cuando llega la respuesta.

```mermaid
sequenceDiagram
  actor U as Usuario
  participant A as App
  participant B as AnalisisEnSegundoPlano
  participant S as serve_tiktok.py
  participant P as TikTok público
  participant DB as Supabase

  U->>A: termina el registro con TikTok
  A->>B: iniciar(negocio), sin esperar
  A-->>U: pantalla de Inicio
  B->>S: POST /analisis con clave y sesión
  S->>DB: verificar que el negocio y el usuario son suyos
  S->>P: vista pública (navegador solo si faltan datos)
  alt consulta correcta
    P-->>S: perfil y videos (comentarios si están visibles)
  else falla o CAPTCHA
    S->>S: buscar captura CSV del mismo usuario
  end
  S->>S: estimate_big_five(descripciones)
  S->>DB: rpc guardar_extraccion_tiktok
  S-->>B: datos, modo, mensaje, big_five
  B-->>A: avisa a los suscriptores
  A-->>U: Posición actualizada
```

Es asíncrono **desde el punto de vista del usuario**. Por dentro es una sola petición HTTP larga (límite de 240 s), sin cola de trabajos. El servidor atiende un análisis a la vez y responde 429 si ya hay otro (ver «Extracción responsable»).

### Sin Supabase

El servidor no guarda nada: devuelve los datos, la app calcula el Big Five con `AnalizadorBigFiveService` y lo guarda en el teléfono.

### Estados posibles

| `modo` | Significado |
|---|---|
| `en_vivo` | Datos recién obtenidos de TikTok |
| `respaldo_csv` | Captura anterior del mismo usuario, con su fecha |
| `ninguno` | No hubo datos; no se inventa nada |

Un resultado insuficiente nunca reemplaza un perfil ya calculado.

### Extracción responsable

| Medida | Cómo se aplica |
|---|---|
| Caché de 6 horas | Si el negocio ya tiene en Supabase una captura reciente de esa cuenta, se devuelve sin consultar TikTok. Además hay una caché en memoria por usuario, que se pierde al reiniciar el servidor |
| Volumen | Máximo 12 videos recientes y 10 comentarios visibles por video |
| Pausas y esperas | Pausa entre peticiones y entre videos; límite de 10 s por petición y 15 s por página del navegador |
| Frecuencia | 6 consultas por minuto en `serve_tiktok.py` y una a la vez; el exceso recibe 429 |
| Privacidad | Solo datos públicos. Las cuentas privadas se descartan; no se inicia sesión ni se resuelven CAPTCHA o retos en segundo plano (`--manual` permite a una persona hacerlo en su equipo) |

Las peticiones envían cabeceras de navegador. Estas medidas reducen la carga, pero no sustituyen una autorización de TikTok.

### Qué recibe el emprendedor

`analizarContenido` (dominio) produce tres bloques: el video más visto con posibles razones, lo que pide el público y tres ideas para grabar según el rubro. Se ven en «Ver consejos de Flor» y se anuncian con un aviso. Los pedidos salen de los comentarios cuando se pueden ver; en la práctica la vista pública no suele mostrarlos y entonces se usan los temas repetidos, indicándolo en pantalla. El Big Five solo ajusta el estilo sugerido: no se muestra.

Con comentarios visibles, Posicionamiento muestra «Lo que más piden tus clientes». Sin ellos muestra 3 **ejemplos inventados del rubro** bajo «Lo que suelen preguntar en tu rubro», sin atribuirlos a la cuenta. No entran en el análisis ni se guardan.

## 3. Big Five (interno)

Se calcula y guarda, pero no se muestra: elige el tono de las ideas de video («Cómo grabarlo») y un consejo de Flor, sin nombrar rasgos.

| Rasgo | Señales de ejemplo en las publicaciones |
|---|---|
| Apertura | nuevo, innovador, creativo, especial |
| Responsabilidad | pedidos, horario, entrega, calidad |
| Extraversión | signos de exclamación, visítanos, sorteo |
| Amabilidad | gracias, familia, bienvenidos, ❤ |
| Neuroticismo | problema, disculpa, urgente, queja |

Puntaje de un rasgo = `100 × textos con la señal / total de textos`. Se necesitan al menos 3 textos. Los cinco puntajes son independientes y no suman 100.

Es un análisis léxico orientativo del **estilo de comunicación del negocio**, no un test psicométrico ni una evaluación de una persona.

## 4. Veracidad: la Ley de Benford (interno)

Se calcula sobre todo el historial y se guarda en `auditorias_benford`. No aparece en Informes ni en la campana: solo da contexto a Flor, que si se le pregunta sugiere revisar registros en lenguaje sencillo.

En muchos conjuntos de datos que abarcan varios órdenes de magnitud, el primer dígito no es uniforme: el 1 aparece mucho más que el 9.

`P(d) = log10(1 + 1/d)`

| Dígito | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 |
|---|---|---|---|---|---|---|---|---|---|
| % esperado | 30,1 | 17,6 | 12,5 | 9,7 | 7,9 | 6,7 | 5,8 | 5,1 | 4,6 |

### Cálculo

1. Se toma el primer dígito significativo de cada valor (se ignoran los ceros).
2. Chi-cuadrado: `χ² = Σ (observado − esperado)² / esperado`, con conteos.
3. Se compara con los valores críticos para 8 grados de libertad.
4. Se informa además la desviación media absoluta (no decide el veredicto).

| Condición | Veredicto | Lectura |
|---|---|---|
| Menos de 30 datos | `muestra_insuficiente` | No se concluye nada |
| χ² ≤ 15,507 (p = 0,05) | `conforme` | Sigue el patrón |
| χ² ≤ 20,09 (p = 0,01) | `revisar` | Conviene mirar |
| χ² > 20,09 | `anomalia` | Se aleja: revisar registros |

```mermaid
sequenceDiagram
  participant C as RegistrarVenta o Gasto
  participant A as SincronizarAuditorias
  participant R as MovimientoRepository
  participant B as AuditorBenfordService
  participant F as Flor

  C->>A: ejecutar(negocioId)
  A->>R: ventas, gastos, inventario y auditorías previas
  loop cada fuente
    A->>B: auditar(fuente, valores)
    B-->>A: chi-cuadrado y veredicto
    opt si cambió
      A->>R: guardarAuditoria()
    end
  end
  F->>A: pide auditorías para responder
  A-->>F: veredictos
```

### Límites

Una anomalía **no prueba fraude**. Un negocio pequeño con precios fijos, montos redondeados o rangos estrechos se aleja de Benford de forma legítima. El inventario es la fuente menos adecuada: pocas existencias y cantidades muy parecidas.

## 5. Alertas

`ObtenerPanelUseCase` las calcula con `generarAlertas` cada vez que se carga un panel. No se guardan: existen mientras se cumple la condición.

```mermaid
flowchart LR
  D["Movimientos, inventario<br/>y proveedores"] --> G["generarAlertas"]
  G --> C["Campana"]
  G --> N{"¿Alerta nueva?"}
  N -->|Sí| B["Banner 4 s"]
```

| Alerta | Condición |
|---|---|
| Gastos mayores que ventas | Ventas de hoy menos gastos de hoy < 0 |
| Pago a proveedor | Monto > 0 y la visita es en 2 días o menos, o la fecha ya pasó |
| Stock bajo | Producto o materia prima con cantidad ≤ mínimo (los servicios no) |
| Análisis listo o ideas nuevas | Hay una captura de TikTok; el aviso flotante sale al verla por primera vez y cada vez que termina un análisis |

El día de visita puede ser un día de la semana o una fecha `dd/mm` o `dd/mm/aaaa`. Para dar un pago por hecho, se deja el monto vacío.

## 6. Flor

`ConsultarAsistenteUseCase` arma el contexto (rubro, totales del día, productos por reponer, proveedores, auditorías y Big Five si existe) y lo entrega a `AsistenteIAPort`. El adaptador actual responde por **reglas** (palabras clave): no usa un modelo de lenguaje ni red.

### Voz

`useDictado` (presentación) usa la Web Speech API en web (`es-EC`): transcribe mientras se habla y envía la frase al mismo caso de uso que el texto escrito. Sin permiso, o si no se oye nada, muestra un aviso sencillo. En el teléfono con Expo Go no existe esa API: se enfoca el campo para usar el dictado del teclado. La app no guarda audio, pero el navegador puede enviarlo a su proveedor para reconocerlo.

## 7. Informes

`resumirFinanzas` calcula, para hoy, semana, mes o año: el **margen** (ganancia / ventas), avisos en lenguaje sencillo (pérdida del período, pagos próximos, stock bajo) y el panel aporta los **3 más vendidos** por unidades.

## 8. Preguntas y respuestas para la defensa

**¿Por qué arquitectura hexagonal en una app pequeña?**
Porque hay tres dependencias que cambian: la base de datos, el origen de datos sociales y la asistente. Con puertos se sustituyen sin tocar las reglas, y el dominio se prueba sin teléfono. El costo es más archivos.

**¿Qué diferencia hay entre Entidad y Value Object?**
La entidad tiene identidad (`Venta` con `id`); el Value Object solo tiene valor y es inmutable (`Dinero`).

**¿Por qué el dinero en centavos enteros?**
Para evitar errores de coma flotante (`0.1 + 0.2 ≠ 0.3`).

**¿Dónde se aplica la inversión de dependencias?**
Los casos de uso reciben interfaces; `container.ts` decide si inyecta Supabase o almacenamiento local.

**Si la clave `anon` es pública, ¿cómo se protegen los datos?**
Con RLS: PostgreSQL solo entrega filas cuyo negocio pertenece a `auth.uid()`. La clave `service_role`, que se salta RLS, no se usa.

**¿Es legal y ético el scraping?**
Solo se leen datos públicos del usuario que el propio negocio indica, tras aceptar los términos, sin contraseñas y sin resolver CAPTCHA automáticamente. Aun así, los términos de TikTok restringen el acceso automatizado: es un prototipo académico, y en producción habría que usar su API oficial. Los términos de la app no tienen revisión legal.

**¿Por qué el usuario no ve el Big Five ni Benford?**
Son señales técnicas que se malinterpretan fácilmente: un puntaje no es un test y una desviación de Benford no prueba fraude. El dueño recibe acciones concretas; los modelos trabajan por detrás.

**¿Cómo recupero mis datos sin contraseña?**
Con el nombre del negocio y el código de recuperación. El nombre solo no basta porque es público.

**¿Qué pasa si TikTok bloquea la consulta?**
Se usa la captura CSV del mismo usuario, si existe. Si no, la app muestra un aviso sencillo y el resto sigue funcionando.

**¿El Big Five es científicamente válido?**
No como medida psicométrica. Es una heurística léxica explicable y reproducible. Validarlo requeriría un corpus etiquetado y contrastar con un instrumento estandarizado.

**¿Por qué Benford y no un modelo de aprendizaje automático?**
No necesita datos de entrenamiento, es explicable y barato. Solo señala qué revisar.

**¿Por qué se exigen 30 datos?**
Con menos, la prueba chi-cuadrado no es fiable. Incluso con 30, los dígitos altos tienen conteos esperados menores que 5, así que el resultado es orientativo.

**¿Esto es Big Data?**
No por escala. Se muestran las 5 V sobre datos pequeños; para escalar harían falta colas de trabajos, varios workers y almacenamiento analítico.

**¿Qué mejorarías?**
La hoja de ruta v2.0 está en el [README](../README.md#trabajo-futuro-hoja-de-ruta-v20): OTP, modelo generativo para Flor, reportes PDF/Excel, notificaciones push y cobros. Además, técnicamente: venta transaccional en la base, sincronización offline, cola de análisis, y clave del scraper fuera del cliente.
