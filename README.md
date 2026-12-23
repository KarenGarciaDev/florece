# FLORECE

*Tomar algo entre tus manos.*

- **Repositorio:** https://github.com/KarenGarciaDev/florece
- **Versión web (GitHub Pages):** https://karengarciadev.github.io/florece/

## ¿Qué es FLORECE?

Una aplicación multiplataforma (iOS, Android y web) para pequeños negocios: panaderías, cafeterías, salones de belleza, tiendas de ropa, comida, comercios y cualquier otro rubro. Reúne ventas, gastos, catálogo de productos y servicios y proveedores; responde preguntas con la asistente **Flor** y, si el negocio lo desea, analiza su perfil público de **TikTok** para proponer qué grabar.

## Funcionalidades

| Módulo | Qué hace |
|---|---|
| **Registro en 2 pasos** | Paso 1: tipo (con nombre propio si es «Otro») y nombre del negocio. Paso 2: TikTok opcional y términos obligatorios |
| **Tema y diseño adaptable** | Colores según el rubro. Menos de 768 px: barra inferior; desde 768 px: barra lateral |
| **Inicio** | Ventas, gastos, ganancia, lo más vendido y últimas ventas |
| **Ventas** | Producto o servicio y cantidad; el total se calcula solo. Solo los productos físicos descuentan stock |
| **Gastos** | Concepto (mínimo 3 letras) y monto mayor que cero |
| **Inventario** | Empieza vacío. **Producto físico** (stock y mínimo) o **Servicio** (solo precio, sin alertas de stock) |
| **Proveedores** | Nombre, insumo, teléfono, día de visita, monto a pagar y notas |
| **Ejemplos por rubro** | Los textos de ayuda de los formularios cambian según el tipo de negocio |
| **Posicionamiento** | Foto de perfil, seguidores, visualizaciones, me gusta y «Consejos de Flor» (3 ideas para grabar). Muestra lo que piden los clientes o, sin comentarios visibles, preguntas habituales del rubro |
| **Asistente Flor** | Ventana de preguntas habituales por rubro; preguntas escritas o por voz (en navegadores compatibles): reposición, proveedores, revisión de registros, más ideas de video y resumen del día |
| **Informes** | Balance del período, margen de ganancia, lo más vendido y avisos sencillos |
| **Notificaciones** | Aviso flotante y campana en las pantallas principales |
| **Recuperación de datos** | Nombre del negocio + código, sin usuario ni contraseña (requiere Supabase) |
| **Configuración** | Tamaño de texto, TikTok, código de recuperación y cambio de negocio |

### Lo que funciona por dentro y no se muestra

El **Big Five** y la **auditoría de Benford** se calculan y guardan, pero el usuario no ve puntajes ni veredictos: solo ajustan las ideas y las respuestas de Flor.

## Stack

React Native y React Native Web con **Expo SDK 58**, **TypeScript**, React Navigation, AsyncStorage, **Supabase** (PostgreSQL, sesión anónima, RLS), servidor de análisis en **Python 3.12** con Playwright, **Docker** en **Render** y **GitHub Actions** + **GitHub Pages**.

## Arquitectura en un vistazo

```mermaid
flowchart LR
  UI["Presentación<br/>pantallas y hooks"] --> UC["Aplicación<br/>casos de uso"]
  UC --> DOM["Dominio"]
  UC --> PORTS["Puertos"]
  PORTS --> DOM
  SB["Supabase"] -. implementa .-> PORTS
  LOC["AsyncStorage"] -. implementa .-> PORTS
  SCR["Scraper HTTP"] -. implementa .-> PORTS
  FLOR["Flor por reglas"] -. implementa .-> PORTS
  SCR -->|HTTP| PY["serve_tiktok.py (Docker en Render)"]
  PY --> TT["TikTok público"]
  PY --> PG[("Supabase")]
  SB --> PG
```

## Guías de estudio

- [Arquitectura Hexagonal + DDD y árbol de carpetas](docs-arquitectura/ARQUITECTURA-HEXAGONAL-DDD.md)
- [Base de datos, RLS y recuperación](docs-arquitectura/BASE-DE-DATOS-SUPABASE.md)
- [Flujo de datos, TikTok e inteligencia](docs-arquitectura/FLUJO-DATOS-E-INTELIGENCIA.md)

---

# Guía de instalación y despliegue

Los comandos usan PowerShell (Windows). El orden recomendado es: local → Supabase → Render → GitHub Pages.

## 1. Ejecutar en local

Requisitos: Node.js 22.13 o superior y Expo Go compatible con SDK 58. Para el servidor de análisis: Python 3.12 o superior y Google Chrome.

```powershell
git clone https://github.com/KarenGarciaDev/florece.git
cd florece
npm install
npm start        # teléfono con Expo Go (misma red Wi-Fi)
npm run web      # navegador
```

Sin archivo `.env` la app funciona y guarda todo en el dispositivo. En ese modo no hay análisis de TikTok ni recuperación de datos.

## 2. Supabase

1. Crea un proyecto en [supabase.com](https://supabase.com).
2. En **Authentication**, activa **Anonymous sign-ins**.
3. En **SQL Editor** ejecuta, en orden, cada archivo de `supabase/migrations/`:

| Orden | Archivo | Añade |
|---|---|---|
| 1 | `001_initial_schema.sql` | Tablas base, RLS y función de guardado de TikTok |
| 2 | `002_precio_inventario.sql` | Precio de venta |
| 3 | `003_mejoras_inventario_proveedores.sql` | Visitas y pagos a proveedores |
| 4 | `004_servicios_catalogo.sql` | Servicios y rubro personalizado |
| 5 | `005_perfil_tiktok.sql` | Foto y nombre de TikTok; `perfiles_big_five` |
| 6 | `006_recuperacion_negocio.sql` | Recuperación por nombre y código |

Si la base ya existía, ejecuta solo los que falten.

4. Copia `.env.example` como `.env` y complétalo con **Project Settings > API**:

```
EXPO_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=tu-clave-anon
EXPO_PUBLIC_SCRAPER_URL=http://192.168.1.20:8765
EXPO_PUBLIC_SCRAPER_TOKEN=una-clave-larga-inventada-por-ti
```

| Clave | Uso |
|---|---|
| `anon` | Pública; va en la app. RLS protege las filas |
| `service_role` | Se salta RLS. **No se usa ni se publica** |

5. Reinicia con `npx expo start --clear`. Los datos guardados antes en el teléfono no se suben.

### Servidor de análisis en local

```powershell
cd services\intelligence
python -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements.txt
cd ..\..
services\intelligence\.venv\Scripts\python.exe services\intelligence\src\serve_tiktok.py --lan
```

En `.env`, la URL del scraper lleva la IPv4 de tu computadora (`ipconfig`), no `localhost`.

| Opción | Efecto |
|---|---|
| `--manual` | Chrome visible para resolver una verificación a mano |
| `--solo-respaldo` | No consulta TikTok; usa capturas CSV |
| `--respaldo <carpeta>` | Carpeta de capturas |
| `--port` | Puerto (por defecto `PORT` u 8765) |

## 3. Docker y Render

### Cómo está construido el contenedor

`services/intelligence/Dockerfile`, con la **raíz del repositorio** como contexto:

| Paso | Para qué |
|---|---|
| `FROM python:3.12-slim-bookworm` | Imagen base pequeña |
| `ENV PLAYWRIGHT_BROWSERS_PATH=/ms-playwright` | Navegador en una ruta común |
| `COPY requirements.txt` + `pip install` | Capa cacheable: solo cambia si cambian las dependencias |
| `apt-get install libatomic1` y `playwright install --with-deps chrome` | Chrome y sus librerías |
| `COPY shared` y `COPY .../src` | Solo el código; ni capturas ni datos locales |
| `useradd scraper` + `USER scraper` | El proceso no corre como root |
| `CMD serve_tiktok.py --lan` | Escucha en `0.0.0.0` en el puerto `PORT` |

`.dockerignore` deja fuera `node_modules`, `.env`, `.git`, `docs`, `assets`, `dist` y las capturas.

Probar la imagen en local (Docker Desktop abierto):

```powershell
docker build -f services/intelligence/Dockerfile -t florece-scraper .
docker run --rm -p 8765:8765 -e SCRAPER_TOKEN=prueba florece-scraper
```

`http://localhost:8765/health` debe responder `{"ok": true}`.

### `render.yaml`

Es un *Blueprint*: describe un servicio web `runtime: docker`, plan `free`, con `dockerfilePath`, `dockerContext: .` y `healthCheckPath: /health`.

| Variable | Valor |
|---|---|
| `SCRAPER_TOKEN` | La genera Render (`generateValue`) |
| `EXPO_PUBLIC_SUPABASE_URL` | Se escribe en el panel (`sync: false`) |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Se escribe en el panel |
| `ALLOWED_ORIGIN` | `https://karengarciadev.github.io` (CORS) |

### Desplegar

1. En [render.com](https://render.com): **New > Blueprint** y elige el repositorio.
2. Completa las variables marcadas y crea el servicio.
3. Copia el valor de `SCRAPER_TOKEN` (pestaña *Environment*).
4. Comprueba `https://<tu-servicio>.onrender.com/health`.
5. Con **Auto-Deploy** activo, cada push a `main` reconstruye la imagen; si no, usa **Manual Deploy**.

Ten en cuenta: el plan gratuito se duerme y pierde la caché en memoria (la de Supabase se mantiene); Chrome puede no caber en 512 MB; TikTok puede bloquear IPs de centros de datos.

## 4. GitHub Actions y GitHub Pages

1. **Settings > Pages > Source:** GitHub Actions.
2. **Settings > Secrets and variables > Actions > Variables:**

| Variable | Valor |
|---|---|
| `EXPO_PUBLIC_SUPABASE_URL` | URL del proyecto |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Clave `anon` |
| `EXPO_PUBLIC_SCRAPER_URL` | URL de Render |
| `EXPO_PUBLIC_SCRAPER_TOKEN` | El `SCRAPER_TOKEN` de Render |

3. Haz push a `main` o ejecuta el flujo desde **Actions**.

`.github/workflows/pages.yml` hace:

```mermaid
flowchart LR
  P["push a main"] --> C["checkout y Node 22"] --> I["npm ci"] --> T["typecheck y npm test"]
  T --> E["expo export --platform web → dist/"] --> A["upload-pages-artifact"] --> D["deploy-pages"]
```

Si una comprobación falla, no se publica. Las variables se **incrustan al compilar**: tras cambiarlas hay que volver a ejecutar el flujo. La ruta `/florece` sale de `experiments.baseUrl` en `app.json`; cámbiala si cambia el nombre del repositorio. Las pruebas de Python no corren en este flujo.

> **Seguridad:** todo `EXPO_PUBLIC_*` se puede leer en la web publicada, incluida la clave del scraper. El servidor exige además una sesión y limita las consultas por minuto, pero cualquiera puede crear una sesión anónima. No reutilices esa clave y apaga el servicio si notas abuso.

## 5. Pruebas

```powershell
npm run typecheck
npm test
cd services\intelligence
$env:PYTHONPATH = "src"
.venv\Scripts\python.exe -B -m unittest discover -s tests -v
```

## Limitaciones actuales

- Flor y las ideas de video funcionan por reglas y plantillas, sin modelo de lenguaje.
- La voz usa el reconocimiento del navegador (Chrome, Edge, Safari), que puede enviar el audio a su proveedor. En Expo Go y en navegadores sin esa función se escribe o se dicta con el teclado.
- Los comentarios de TikTok casi nunca están visibles sin verificación; entonces se usan los temas que se repiten en los videos.
- Sin código de recuperación no hay forma de traer los datos a otro equipo.
- Con Supabase configurado, ventas, gastos, inventario y proveedores necesitan conexión.
- La materia prima solo suma ingresos; no se registra su consumo.
- El Big Five es una estimación por palabras clave, no un test psicométrico.
- Los términos y condiciones son un borrador sin revisión legal.
