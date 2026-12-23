# FLORECE

*Tomar algo entre tus manos.*

**Versión actual: v1.0.0 — MVP Multiplataforma en Producción** (iOS y Android con Expo Go, y web)

| Enlace | Dirección |
|---|---|
| App web en vivo (GitHub Pages) | https://karengarciadev.github.io/florece/ |
| Prototipo de diseño (Figma) | https://www.figma.com/design/XzqK0xzcUOAQ3mYjDVAE25/FLORECE-PROTOTIPO?node-id=3825-2 |
| Repositorio oficial | https://github.com/KarenGarciaDev/florece |

## Contenido

1. [Qué es](#qué-es)
2. [Qué incluye la versión 1.0.0](#qué-incluye-la-versión-100)
3. [Stack y versiones](#stack-y-versiones)
4. [Diagramas](#diagramas)
5. [Estructura de carpetas](#estructura-de-carpetas)
6. [Guía paso a paso](#guía-paso-a-paso)
7. [Pruebas](#pruebas)
8. [Alcance, limitaciones y hoja de ruta](#alcance-limitaciones-y-hoja-de-ruta)

## Qué es

Una aplicación para pequeños negocios que reúne ventas, gastos, catálogo y proveedores, responde preguntas con la asistente **Flor** y, si el negocio lo desea, usa su perfil público de **TikTok** para proponer qué grabar.

## Qué incluye la versión 1.0.0

### Registro y acceso

- **Onboarding en 2 pasos:** tipo y nombre del negocio; después TikTok (opcional) y términos (obligatorios).
- **Tema dinámico por rubro:** Panadería, Cafetería, Comida, Belleza, Ropa, Comercio y uno personalizado con **«Otro»**. Los textos de ejemplo de los formularios también cambian.
- **Recuperación sin contraseña:** con el **nombre del negocio y un código de recuperación** que la app entrega al registrarse (y se puede renovar en Configuración). El nombre solo no basta, porque es público. Requiere Supabase.

### Negocio

| Módulo | Qué hace |
|---|---|
| **Inventario** | **Productos físicos** (stock y mínimo; un nombre repetido suma stock) y **servicios** (sin stock ni alertas). También materia prima |
| **Ventas** | Se elige del catálogo y la cantidad; el total se calcula solo y el stock baja solo en productos físicos |
| **Gastos** | Concepto con al menos 3 letras y monto mayor que cero |
| **Proveedores** | Nombre, insumo, teléfono, día de visita, monto a pagar y notas |

### Asistente Flor

- Preguntas escritas o **por voz** en navegadores compatibles.
- Ventana emergente con **5 preguntas habituales** según el rubro.
- Responde con contexto de ventas, gastos, existencias y proveedores. La auditoría de Benford y el perfil Big Five orientan la respuesta sin mostrarse.

### Posicionamiento (aparece al vincular TikTok)

- Análisis en segundo plano con barra de progreso y **caché de 6 horas** en Supabase.
- Foto de perfil y métricas reales: seguidores, visualizaciones y me gusta.
- **«Lo que más piden tus clientes»** cuando hay comentarios visibles; si no, **«Lo que suelen preguntar en tu rubro»** (ejemplos, no datos de la cuenta).
- **Consejos de Flor:** ideas para grabar según el rubro y video más visto.

### Informes, avisos y accesibilidad

- **Informes** por día, semana, mes o año: ingresos, gastos, ganancia estimada, margen y lo más vendido.
- **Notificaciones:** aviso flotante y campana con contador rojo (stock bajo, gastos mayores que ventas, pago a proveedor próximo y análisis listo).
- **Configuración:** tamaño de texto `Aa` (100 %, 115 %, 130 %), TikTok, código de recuperación y cambio de negocio.

## Stack y versiones

Versiones instaladas según `package.json`, `package-lock.json`, `requirements.txt` y el `Dockerfile`.

### Aplicación

| Tecnología | Versión | Rol |
|---|---|---|
| Node.js | 22.13 o superior | Ejecutar herramientas y pruebas |
| TypeScript | 6.0.3 | Tipado de todo el código de la app |
| React | 19.3.0 | Componentes y estado |
| React Native | 0.88.2 | Interfaz nativa de iOS y Android |
| React Native Web / React DOM | 0.21.4 / 19.3.0 | La misma interfaz en el navegador |
| Expo SDK | 58 (`expo` 58.1.5) | Desarrollo, Expo Go y exportación web |
| React Navigation | native 7.5.5, tabs ^7.24, stack ^7.22 | Pestañas y pilas de pantallas |
| AsyncStorage | 2.2.0 | Datos en el dispositivo cuando no hay Supabase |
| supabase-js | 2.121.0 | Cliente de la base de datos y la sesión |
| expo-image, expo-font, @expo/vector-icons | 58.0.19, 58.0.12, ^15 | Imágenes, tipografías (Patua One y OFL Sorts Mill) e iconos |
| Web Speech API | del navegador | Voz a texto en la web |
| tsx + `node:test` | 4.23.16 | Pruebas |

### Servidor, datos y despliegue

| Tecnología | Versión | Rol |
|---|---|---|
| Python | 3.12 (imagen Docker) | Servidor de análisis |
| `http.server` y `urllib` | biblioteca estándar | API HTTP y consulta ligera a TikTok. **No se usa FastAPI ni HTTPX** |
| Playwright | 1.66.1 | Segundo intento con Chrome cuando la consulta ligera no basta |
| PostgreSQL / Supabase | servicio gestionado | Tablas, funciones SQL, sesión anónima y Row Level Security |
| Docker | — | Empaqueta Python, Playwright y Chrome |
| Render | plan `free` | Ejecuta el contenedor |
| GitHub Actions / Pages | — | Comprueba, compila y publica la web |

**Arquitectura Hexagonal + DDD:** el dominio tiene las reglas del negocio y no conoce ninguna tecnología; todo lo externo entra por puertos y adaptadores.

## Diagramas

### Arquitectura Hexagonal + DDD

```mermaid
flowchart TB
  PRES["presentation<br/>pantallas, hooks, diseño"]
  BOOT["bootstrap/container.ts<br/>une las piezas"]
  subgraph CORE["core: TypeScript sin frameworks"]
    APP["core/application<br/>casos de uso y DTOs"]
    PORTS["core/ports<br/>interfaces"]
    DOM["core/domain<br/>entidades, Value Objects, servicios"]
  end
  subgraph INF["infrastructure: adaptadores"]
    SB["Supabase"]
    LOC["AsyncStorage"]
    SCR["Cliente del scraper"]
    FLOR["Flor por reglas"]
  end

  PRES --> APP
  PRES --> DOM
  PRES --> BOOT
  BOOT --> APP
  BOOT --> INF
  APP --> DOM
  APP --> PORTS
  PORTS --> DOM
  SB -. implementa .-> PORTS
  LOC -. implementa .-> PORTS
  SCR -. implementa .-> PORTS
  FLOR -. implementa .-> PORTS
```

Las flechas significan «conoce a». Ninguna sale del dominio hacia afuera.

### Flujo en la nube y en segundo plano

```mermaid
sequenceDiagram
  participant GH as GitHub Pages
  participant APP as App (navegador o teléfono)
  participant DB as Supabase PostgreSQL
  participant R as Scraper en Render (Docker)
  participant TT as TikTok público

  GH-->>APP: entrega la web estática
  APP->>DB: sesión anónima, ventas, gastos, inventario
  APP->>R: POST /analisis (clave y sesión), sin bloquear la pantalla
  R->>DB: comprueba el dueño y la caché de 6 h
  alt captura reciente
    DB-->>R: datos guardados
  else sin caché
    R->>TT: vista pública (navegador solo si faltan datos)
    TT-->>R: perfil y videos
    R->>DB: guardar_extraccion_tiktok
  end
  R-->>APP: resultado
  APP-->>APP: aviso flotante y campana
```

GitHub Pages solo entrega archivos; quien habla con Supabase y Render es la app. La app de Expo Go hace lo mismo sin pasar por Pages.

### Entidad-Relación (resumido)

```mermaid
erDiagram
  NEGOCIOS ||--o{ VENTAS : registra
  NEGOCIOS ||--o{ GASTOS : registra
  NEGOCIOS ||--o{ INVENTARIO : tiene
  NEGOCIOS ||--o{ PROVEEDORES : contacta
  NEGOCIOS ||--o{ AUDITORIAS_BENFORD : audita
  NEGOCIOS ||--o{ TIKTOK_EXTRACCIONES : analiza
  TIKTOK_EXTRACCIONES ||--o{ TIKTOK_VIDEOS : contiene
  NEGOCIOS ||--o| PERFILES_BIG_FIVE : resume
  NEGOCIOS ||--o| CODIGOS_RECUPERACION : protege

  NEGOCIOS {
    uuid id PK
    uuid owner_id FK
    text business_name
    text business_type
    boolean accepted_terms
    text tiktok_username
  }
  VENTAS {
    uuid negocio_id FK
    text concepto
    integer cantidad
    bigint total_cents
  }
  GASTOS {
    uuid negocio_id FK
    text concepto
    bigint total_cents
  }
  INVENTARIO {
    uuid negocio_id FK
    text nombre
    numeric cantidad
    bigint precio_cents
    boolean es_servicio
  }
  PROVEEDORES {
    uuid negocio_id FK
    text nombre
    text dia_visita
    bigint monto_pagar_cents
  }
  TIKTOK_EXTRACCIONES {
    uuid negocio_id FK
    text username
    bigint seguidores
    text avatar_url
    timestamptz capturado_el
  }
  CODIGOS_RECUPERACION {
    uuid negocio_id PK
    text codigo_hash
  }
```

El diagrama completo está en la [guía de base de datos](docs-arquitectura/BASE-DE-DATOS-SUPABASE.md).

## Estructura de carpetas

```
florece/
├─ App.tsx, index.ts            Entrada de la app
├─ src/
│  ├─ core/domain/              Reglas: negocio, dinero, inventario, alertas, ideas, Benford, Big Five
│  ├─ core/application/         Casos de uso, DTOs y análisis en segundo plano
│  ├─ core/ports/               Contratos que el núcleo necesita
│  ├─ infrastructure/
│  │  ├─ database/supabase/     Repositorios, mappers y recuperación
│  │  ├─ database/local/        Respaldo en AsyncStorage
│  │  ├─ scrapers/              Cliente HTTP del servidor de análisis
│  │  └─ ai/                    Flor por reglas
│  ├─ presentation/
│  │  ├─ screens/               Una por vista (Informes es ReportesScreen.tsx)
│  │  ├─ hooks/                 Puente con los casos de uso, avisos y voz
│  │  ├─ navigation/            Pestañas y pilas
│  │  └─ design-system/         Tokens, temas y componentes (Atomic Design)
│  └─ bootstrap/                Composición de dependencias
├─ services/intelligence/       Servidor Python (mismo patrón hexagonal)
│  ├─ src/serve_tiktok.py       API HTTP, clave y límite por minuto
│  ├─ src/modules/data_collection/  domain, application e infrastructure
│  ├─ tests/
│  └─ Dockerfile
├─ supabase/migrations/         SQL de 001 a 006
├─ docs-arquitectura/           Guías de estudio
├─ shared/big-five.json         Señales comunes a Python y TypeScript
├─ tests/                       Pruebas de la app
├─ .github/workflows/pages.yml  Publicación automática
└─ render.yaml                  Servicio en Render
```

El árbol archivo por archivo está en la [guía de arquitectura](docs-arquitectura/ARQUITECTURA-HEXAGONAL-DDD.md).

## Guía paso a paso

Comandos en PowerShell (Windows). Orden recomendado: local → Supabase → Render → GitHub Pages.

### 1. Instalar y correr en local

Requisitos: Git, Node.js 22.13 o superior y, en el teléfono, Expo Go compatible con SDK 58.

```powershell
git clone https://github.com/KarenGarciaDev/florece.git
cd florece
npm install
```

**Teléfono (Expo Go):**

```powershell
npm start
```

Con el teléfono en la misma red Wi-Fi, escanea el código QR (Android: desde Expo Go; iPhone: con la cámara).

**Web:**

```powershell
npm run web
```

Sin `.env`, la app funciona y guarda en el dispositivo, pero sin análisis de TikTok ni recuperación.

### 2. Configurar Supabase

1. Crea un proyecto en [supabase.com](https://supabase.com).
2. En **Authentication**, activa **Anonymous sign-ins**.
3. En **SQL Editor**, ejecuta en este orden los archivos de `supabase/migrations/`:

| Orden | Archivo | Añade |
|---|---|---|
| 1 | `001_initial_schema.sql` | Tablas base, RLS y guardado de TikTok |
| 2 | `002_precio_inventario.sql` | Precio de venta |
| 3 | `003_mejoras_inventario_proveedores.sql` | Visitas y pagos a proveedores |
| 4 | `004_servicios_catalogo.sql` | Servicios y rubro personalizado |
| 5 | `005_perfil_tiktok.sql` | Foto y nombre de TikTok, `perfiles_big_five` |
| 6 | `006_recuperacion_negocio.sql` | Recuperación por nombre y código |

4. Crea el archivo de entorno:

```powershell
Copy-Item .env.example .env
```

5. Complétalo con los datos de **Project Settings > API**:

```
EXPO_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=tu-clave-anon
EXPO_PUBLIC_SCRAPER_URL=http://192.168.1.20:8765
EXPO_PUBLIC_SCRAPER_TOKEN=una-clave-larga-inventada-por-ti
```

Usa la clave `anon`, **nunca** `service_role`. Reinicia con `npx expo start --clear`.

**Servidor de análisis en local** (opcional; necesita Python 3.12 o superior y Google Chrome):

```powershell
cd services\intelligence
python -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements.txt
cd ..\..
services\intelligence\.venv\Scripts\python.exe services\intelligence\src\serve_tiktok.py --lan
```

En la URL del scraper va la IPv4 de tu computadora (`ipconfig`), no `localhost`. Opciones: `--manual` (Chrome visible), `--solo-respaldo` (solo capturas CSV), `--respaldo <carpeta>` y `--port`.

### 3. Desplegar el scraper con Docker en Render

El `Dockerfile` parte de `python:3.12-slim-bookworm`, instala las dependencias y Chrome, copia solo `shared/` y el código Python, y ejecuta el servidor con un usuario sin privilegios.

Probar antes en tu equipo (Docker Desktop abierto):

```powershell
docker build -f services/intelligence/Dockerfile -t florece-scraper .
docker run --rm -p 8765:8765 -e SCRAPER_TOKEN=prueba florece-scraper
```

`http://localhost:8765/health` debe responder `{"ok": true}`.

En la nube:

1. En [render.com](https://render.com): **New > Blueprint** y elige el repositorio. Render lee `render.yaml`.
2. Completa las variables:

| Variable | Valor |
|---|---|
| `SCRAPER_TOKEN` | La genera Render; cópiala para el paso 4 |
| `EXPO_PUBLIC_SUPABASE_URL` | URL de tu proyecto |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Clave `anon` |
| `ALLOWED_ORIGIN` | `https://karengarciadev.github.io` |

3. Comprueba `https://<tu-servicio>.onrender.com/health`.

El plan gratuito se duerme, Chrome puede no caber en 512 MB y TikTok puede bloquear IPs de centros de datos.

### 4. GitHub Actions y GitHub Pages

1. **Settings > Pages > Source:** GitHub Actions.
2. **Settings > Secrets and variables > Actions > Variables:**

| Variable | Valor |
|---|---|
| `EXPO_PUBLIC_SUPABASE_URL` | URL del proyecto |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Clave `anon` |
| `EXPO_PUBLIC_SCRAPER_URL` | URL del servicio en Render |
| `EXPO_PUBLIC_SCRAPER_TOKEN` | El `SCRAPER_TOKEN` de Render |

3. Haz push a `main` o ejecuta el flujo desde **Actions**.

`pages.yml` hace `npm ci`, `typecheck`, pruebas, `expo export --platform web` y publica `dist/`. Las variables se incrustan al compilar: si cambian, vuelve a ejecutar el flujo. La ruta `/florece` sale de `experiments.baseUrl` en `app.json`.

> **Seguridad:** todo `EXPO_PUBLIC_*` se puede leer en la web publicada, incluida la clave del scraper. Los datos los protege RLS. No reutilices esa clave y apaga el servicio si notas abuso.

## Pruebas

```powershell
npm run typecheck
npm test
cd services\intelligence
$env:PYTHONPATH = "src"
.venv\Scripts\python.exe -B -m unittest discover -s tests -v
```

## Alcance, limitaciones y hoja de ruta

### Alcance del MVP

Pensado para microemprendedores: registrar rápido y sin fricción, controlar a diario la caja y el catálogo, y analizar contenido público de TikTok sin APIs privadas de pago.

### Limitaciones conocidas

**Cuentas y datos**
- No hay usuario ni contraseña: cada instalación usa una **sesión anónima** de Supabase.
- Para cambiar de equipo se necesita el **nombre del negocio y el código de recuperación**; sin el código no se pueden traer los datos. No hay verificación OTP.
- Con Supabase, ventas, gastos, inventario y proveedores necesitan conexión.
- La materia prima solo suma ingresos; no se registra su consumo.

**Redes sociales**
- Solo metadatos públicos de TikTok: sin cuentas privadas y sin comentarios bloqueados (casi nunca están visibles).
- Caché de 6 horas y límite de consultas por minuto para no saturar.
- TikTok restringe el acceso automatizado y puede bloquear IPs de la nube; un producto comercial debería usar su API oficial.

**Infraestructura gratuita**
- En el plan Free, Render duerme el servicio tras **15 minutos** sin tráfico y despertarlo tarda **alrededor de un minuto** ([documentación de Render](https://render.com/docs/free)). La app reintenta.
- Chrome puede no caber en la memoria del plan gratuito.

**Asistente y voz**
- Flor y las ideas de video funcionan por reglas y plantillas, sin modelo de lenguaje.
- La voz funciona en navegadores compatibles, que pueden enviar el audio a su proveedor. En móvil nativo se dicta con el teclado: para tener voz propia haría falta **añadir una librería de reconocimiento, pedir el permiso de micrófono y compilar un Development Build** (no basta con Expo Go).

**Otros**
- El Big Five es una estimación por palabras clave, no un test psicométrico.
- Los términos y condiciones son un borrador sin revisión legal.

### Trabajo futuro (hoja de ruta v2.0)

Nada de esto está implementado.

1. Verificación OTP por teléfono o correo ([diseño previsto](docs-arquitectura/ARQUITECTURA-HEXAGONAL-DDD.md#fase-futura-verificación-otp)).
2. Flor con un modelo de lenguaje generativo, como otro adaptador de `AsistenteIAPort`.
3. Exportar reportes contables en PDF y Excel.
4. Notificaciones push nativas.
5. Pasarela de cobros locales.

## Guías de estudio

- [Arquitectura Hexagonal + DDD](docs-arquitectura/ARQUITECTURA-HEXAGONAL-DDD.md)
- [Base de datos y Supabase](docs-arquitectura/BASE-DE-DATOS-SUPABASE.md)
- [Flujo de datos e inteligencia](docs-arquitectura/FLUJO-DATOS-E-INTELIGENCIA.md)
