# Arquitectura Hexagonal + DDD

## 1. La idea en una frase

La lógica del negocio está en el centro y no sabe si hay una base de datos, un scraper o una pantalla. Todo lo externo se conecta por **puertos** (interfaces) mediante **adaptadores** (implementaciones).

- **Hexagonal (Puertos y Adaptadores):** define *hacia dónde apuntan las dependencias*.
- **DDD (Diseño Guiado por el Dominio):** define *cómo se modela el centro*, con las palabras del negocio.

## 2. Flujo de dependencias

```mermaid
flowchart TD
  PRES["presentation<br/>pantallas, hooks, diseño"]
  BOOT["bootstrap<br/>container.ts"]
  APP["application<br/>casos de uso y DTOs"]
  PORTS["ports<br/>interfaces"]
  DOM["domain<br/>entidades, VO, servicios"]
  INF["infrastructure<br/>adaptadores"]
  EXT[("Supabase · AsyncStorage · Scraper HTTP")]

  PRES --> BOOT
  PRES --> APP
  PRES --> DOM
  BOOT --> APP
  BOOT --> INF
  APP --> PORTS
  APP --> DOM
  PORTS --> DOM
  INF -->|implementa| PORTS
  INF --> DOM
  INF --> EXT
```

Las flechas significan "conoce a". Ninguna sale de `domain` hacia fuera de él (la única excepción es un archivo de datos, `shared/big-five.json`), y `application` nunca importa `infrastructure`.

## 3. Capa por capa

### 3.1 `domain` (`src/core/domain`)

TypeScript puro: sin React, Expo ni Supabase. Aquí viven las reglas que seguirían siendo ciertas aunque se cambiara toda la tecnología.

| Archivo | Tipo DDD | Reglas que protege |
|---|---|---|
| `UsuarioNegocio` | Entidad (raíz) | Nombre obligatorio, tipo válido, `aceptoTerminos` debe ser `true`, TikTok opcional y con formato válido |
| `Venta` | Entidad | Concepto, cantidad entera ≥ 1, total > 0 |
| `Gasto` | Entidad | Concepto y total > 0 |
| `Inventario` | Entidad | Sin cantidades negativas; solo se venden productos con precio y stock; mismo nombre = misma existencia; guarda la fecha del último ingreso |
| `Proveedor` | Entidad | Nombre, insumo, teléfono válido, día de visita reconocible y monto ≥ 0 |
| `Alerta` | Modelo derivado | Se genera de stock bajo, ganancia negativa, pagos próximos y auditorías |
| `DatosSociales` | Modelo de datos | Perfil y publicaciones capturadas |
| `Dinero` | Value Object | Centavos enteros, inmutable |
| `PerfilBigFive` | Value Object | 5 puntajes enteros de 0 a 100, o `pendiente` |
| `DistribucionBenford` | Value Object | Conteo del primer dígito (1 a 9) |
| `AnalizadorBigFiveService` | Servicio de dominio | Estima rasgos a partir de textos |
| `AuditorBenfordService` | Servicio de dominio | Compara datos con la curva de Benford |

### 3.2 `application` (`src/core/application`)

Los **casos de uso** orquestan: piden datos a los puertos, delegan las reglas al dominio y guardan el resultado.

| Caso de uso | Qué orquesta |
|---|---|
| `RegistrarNegocioUseCase` | Crea y guarda el negocio; lanza el análisis sin esperarlo |
| `RegistrarVentaUseCase` | Busca el producto, descuenta stock, guarda la venta y audita. Las ventas van en cola |
| `RegistrarGastoUseCase` | Convierte el texto a `Dinero`, guarda y audita |
| `GuardarInventarioUseCase` | Registra un ingreso: suma al stock si el nombre ya existe. Los ingresos van en cola |
| `VincularTikTokUseCase` | Vincula la cuenta después del registro y lanza el análisis |
| `ObtenerPanelUseCase` | Totales por periodo, producto top, auditorías y alertas |
| `SincronizarAuditoriasUseCase` | Recalcula Benford y guarda solo lo que cambió |
| `AnalizarPerfilTikTokUseCase` | Scraper → Big Five → persistencia |
| `ObtenerUltimaExtraccionUseCase` | Relee la última captura |
| `GuardarProveedorUseCase`, `ListarProveedoresUseCase` | Contactos de compra |
| `ConsultarAsistenteUseCase` | Arma el contexto y pregunta a Flor |

`AnalisisEnSegundoPlano` mantiene el estado del análisis (`en_curso`, `terminado`, `fallido`) y avisa a quien esté suscrito. Los **DTOs** (`dtos.ts`) son los datos planos que entran y salen.

### 3.3 `ports` (`src/core/ports`)

Son los contratos que el núcleo necesita.

| Puerto | Necesidad | Adaptadores |
|---|---|---|
| `NegocioRepository` | Guardar y leer el negocio | Supabase, local |
| `MovimientoRepository` | Ventas, gastos, inventario y auditorías | Supabase, local |
| `ProveedorRepository` | Proveedores | Supabase, local |
| `ExtraccionRepository` | Capturas de TikTok | Supabase, local, `ExtraccionConRespaldo` |
| `DataScraperPort` | Obtener datos sociales | `HttpTikTokScraperAdapter` |
| `AsistenteIAPort` | Responder preguntas | `AsistenteFlorLocalAdapter` |

### 3.4 `infrastructure` (`src/infrastructure`)

El único lugar que conoce la tecnología externa: el cliente de Supabase, los **mappers**, AsyncStorage, `fetch` hacia el scraper y la asistente por reglas.

### 3.5 `presentation` (`src/presentation`)

Adaptador primario: es quien inicia las acciones.

- `screens/`: una por vista.
- `hooks/`: conectan las pantallas con los casos de uso (`useNegocio`, `usePanel`, `usePosicionamiento`, `useAsistente`).
- `design-system/`: `tokens.ts`, `atoms`, `molecules`, `organisms` (Atomic Design) y los proveedores de tema y accesibilidad.
- `responsive.ts`: desde 768 px cambia la disposición (barra lateral, cuadrículas, formularios centrados).
- `useAlertas`: muestra como banner cada alerta nueva.
- `public/index.html`: declara el idioma y desactiva el traductor del navegador, que alteraba palabras e impedía actualizar la pantalla.

### 3.6 Raíz de composición (`src/bootstrap/container.ts`)

El único archivo que decide qué adaptador usa cada puerto. Si existen las variables de Supabase usa sus repositorios; si no, los locales. Ningún caso de uso cambia.

### 3.7 El hexágono de Python

`services/intelligence/src/modules/data_collection` repite el patrón en el servidor: `domain` (perfil, publicación, `big_five`), `application` (puertos y `AnalyzeTikTokProfile`) e `infrastructure/adapters` (Playwright, CSV de respaldo y Supabase). `serve_tiktok.py` es el adaptador de entrada HTTP.

## 4. Lenguaje ubicuo

El mismo término se usa al hablar, en el código y en la base de datos.

| Término | Significado | En el código | En la base |
|---|---|---|---|
| Negocio | Quien usa la app | `UsuarioNegocio` | `negocios` |
| Venta | Salida de un producto con cobro | `Venta` | `ventas` |
| Gasto | Dinero que sale | `Gasto` | `gastos` |
| Existencia | Materia prima o producto | `Inventario` | `inventario` |
| Mínimo | Nivel que dispara el aviso | `bajoMinimo` | `minimo` |
| Proveedor | A quién se le compra | `Proveedor` | `proveedores` |
| Auditoría | Revisión con Benford | `ResultadoBenford` | `auditorias_benford` |
| Extracción | Captura de TikTok | `Extraccion` | `tiktok_extracciones` |
| Perfil Big Five | Estilo de comunicación estimado | `PerfilBigFive` | `negocios.big_five` |

## 5. Entidades y Value Objects

- **Entidad:** tiene identidad (`id`). Dos ventas iguales en monto siguen siendo ventas distintas.
- **Value Object:** se define por su valor y no se modifica; cada operación devuelve uno nuevo.

Las entidades se crean con `crear(...)`: el constructor es privado, así que no puede existir un objeto inválido.

### `Dinero`: centavos enteros

En coma flotante `0.1 + 0.2` da `0.30000000000000004`. Con dinero eso es un error. `Dinero` guarda **centavos enteros**:

```ts
Dinero.desdeTexto('2,50').multiplicar(3).formatear(); // "$7,50"  (750 centavos)
```

`desdeTexto` separa enteros y decimales como texto, sin pasar por decimales binarios. En la base se guarda como `bigint` (`total_cents`, `precio_cents`).

## 6. Servicios de dominio

Contienen reglas que no pertenecen a una sola entidad.

### `AnalizadorBigFiveService`

1. Pasa las descripciones a minúsculas y sin tildes.
2. Si hay menos de **3** textos, devuelve `PerfilBigFive.pendiente()`.
3. Para cada rasgo: puntaje = porcentaje de textos que contienen alguna de sus señales (`shared/big-five.json`).

Ejemplo: 10 publicaciones, 4 con "nuevo" o "especial" → Apertura = 40.

Python hace el mismo cálculo (`estimate_big_five`) leyendo el mismo JSON. Es orientativo, no un test validado, y el usuario no puede editarlo.

### `AuditorBenfordService`

Cuenta primeros dígitos con `DistribucionBenford`, calcula chi-cuadrado y desviación media, y emite un veredicto. El detalle está en [Flujo de datos e inteligencia](FLUJO-DATOS-E-INTELIGENCIA.md).

## 7. Principios SOLID aplicados

| Principio | Ejemplo en FLORECE |
|---|---|
| **S** Responsabilidad única | `Dinero` solo maneja importes; cada mapper solo traduce; `AuditorBenfordService` solo audita |
| **O** Abierto/cerrado | Un Flor con modelo de lenguaje sería un adaptador nuevo de `AsistenteIAPort`, sin tocar el caso de uso |
| **L** Sustitución de Liskov | Los repositorios locales y los de Supabase son intercambiables |
| **I** Segregación de interfaces | Puertos separados por necesidad: proveedores, movimientos, negocio, extracciones. `RegistrarNegocioUseCase` solo pide `IniciadorAnalisis` (un método) |
| **D** Inversión de dependencias | Los casos de uso reciben interfaces por el constructor; `container.ts` inyecta las implementaciones |

## 8. Recorrido de ejemplo: registrar una venta

```mermaid
sequenceDiagram
  actor U as Usuario
  participant S as VentasScreen
  participant C as RegistrarVentaUseCase
  participant R as MovimientoRepository
  participant P as Inventario
  participant A as SincronizarAuditorias

  U->>S: elige producto y cantidad
  S->>C: ejecutar(negocioId, productoId, cantidad)
  C->>R: listarInventario()
  R-->>C: productos
  C->>P: vender(cantidad)
  P-->>C: total y producto con menos stock
  C->>R: guardarInventario(restante)
  C->>R: guardarVenta(venta)
  Note over C,R: Si guardar la venta falla, se repone el stock
  C->>A: recalcular Benford
  C-->>S: venta registrada
```

Esta compensación la hace la aplicación; no es una transacción de base de datos.

## 9. Qué se gana y cómo se prueba

Como el núcleo no depende de la tecnología, las pruebas de `tests/domain.test.ts` corren en Node, sin teléfono ni servidor (usan `memoriaStore` en lugar de AsyncStorage). El costo es tener más archivos e interfaces que en una app escrita directamente sobre Supabase.
