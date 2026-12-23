# FLORECE

*Tomar algo entre tus manos.*

- **Repositorio:** https://github.com/KarenGarciaDev/florece
- **Versión web (GitHub Pages):** https://karengarciadev.github.io/florece/

## ¿Qué es FLORECE?

Una aplicación multiplataforma (iOS, Android y web) para pequeños negocios: panaderías, cafeterías, salones de belleza, tiendas de ropa, comida y comercios. Reúne en el teléfono las ventas, los gastos, el inventario y los proveedores, revisa la consistencia de esos registros con la **Ley de Benford**, responde preguntas con la asistente **Flor** y, si el negocio lo desea, analiza su perfil público de **TikTok** para estimar su estilo de comunicación (**Big Five**).

## Funcionalidades implementadas

| Módulo | Qué hace |
|---|---|
| **Onboarding en 2 pasos** | Paso 1: tipo y nombre del negocio. Paso 2: usuario de TikTok (opcional) y aceptación de términos (obligatoria) |
| **Diseño adaptable** | Menos de 768 px: barra inferior y carrusel. Desde 768 px: barra lateral y cuadrículas de 4 columnas |
| **Tema dinámico** | Colores de botones, acentos y fondos según el tipo de negocio |
| **Inicio** | Carrusel (o cuadrícula) con ventas, gastos, ganancia y producto más vendido; últimas ventas |
| **Ventas** | Se elige un producto del inventario y la cantidad; el total se calcula solo y el stock se descuenta |
| **Gastos** | Concepto y monto |
| **Inventario** | Registro de ingresos: un nombre repetido suma stock y actualiza la fecha. La lista es de solo lectura |
| **Proveedores** | Nombre, insumo, teléfono, día de visita, monto a pagar y notas |
| **Asistente Flor** | Responde sobre reposición, proveedores, auditoría, ideas y resumen del día |
| **Posicionamiento** | Métricas de TikTok, videos con más vistas y Big Five, en segundo plano. La pestaña solo aparece con TikTok vinculado |
| **Informes** | Ingresos, gastos y ganancia por día, semana, mes o año, más la auditoría de Benford |
| **Notificaciones** | Banner de 4 segundos y campana: stock bajo, gastos mayores que ventas, pago a proveedor en 2 días o menos y registros por revisar |
| **Configuración** | Tamaño de texto (100 %, 115 %, 130 %), vincular TikTok y cambiar o crear negocios |

## Stack tecnológico

| Herramienta | Rol en el proyecto |
|---|---|
| **React Native** | Interfaz nativa de iOS y Android con un solo código |
| **React Native Web** | La misma interfaz en el navegador |
| **Expo SDK 58** | Servidor de desarrollo, Expo Go, fuentes, imágenes y exportación web |
| **TypeScript** | Dominio, casos de uso, adaptadores e interfaz con tipado estático |
| **React Navigation** | Pestañas inferiores y pilas de pantallas |
| **Arquitectura Hexagonal** | Aísla la lógica de negocio de la base de datos, el scraper y la UI |
| **DDD** | Entidades, Value Objects y servicios con el vocabulario del negocio |
| **AsyncStorage** | Guarda los datos en el teléfono cuando no hay Supabase |
| **PostgreSQL / Supabase** | Base de datos relacional, autenticación anónima y Row Level Security |
| **Python 3.12** | Servidor HTTP de análisis (biblioteca estándar) |
| **Playwright** | Abre Chrome y lee los datos públicos del perfil de TikTok |
| **Docker** | Empaqueta Python, Playwright y Chrome para desplegar el scraper |
| **Render** | Ejecuta el contenedor en la nube |
| **GitHub Actions** | Comprueba tipos, corre las pruebas y compila la web |
| **GitHub Pages** | Aloja la versión web estática |

## Arquitectura Hexagonal + DDD

```mermaid
flowchart LR
  subgraph P["Presentación · React Native"]
    UI["Pantallas y hooks"]
  end
  subgraph CORE["Núcleo · TypeScript sin frameworks"]
    UC["Aplicación<br/>casos de uso"]
    DOM["Dominio<br/>entidades, VO, servicios"]
    PORTS["Puertos<br/>interfaces"]
  end
  subgraph I["Infraestructura · adaptadores"]
    SB["Repositorios Supabase"]
    LOC["Repositorios locales"]
    SCR["HttpTikTokScraperAdapter"]
    FLOR["AsistenteFlorLocalAdapter"]
  end
  ROOT["bootstrap/container.ts"]

  UI --> UC
  UC --> DOM
  UC --> PORTS
  PORTS --> DOM
  SB -. implementa .-> PORTS
  LOC -. implementa .-> PORTS
  SCR -. implementa .-> PORTS
  FLOR -. implementa .-> PORTS
  ROOT -. conecta .-> UC
  ROOT -. crea .-> I

  SB --> PG[("Supabase<br/>PostgreSQL")]
  LOC --> AS[("AsyncStorage")]
  SCR -->|HTTP| PY["serve_tiktok.py<br/>Playwright"]
  PY --> TT["TikTok público"]
  PY --> PG
```

### Guías de estudio

- [Arquitectura Hexagonal y DDD](docs-arquitectura/ARQUITECTURA-HEXAGONAL-DDD.md)
- [Base de datos y Supabase](docs-arquitectura/BASE-DE-DATOS-SUPABASE.md)
- [Flujo de datos e inteligencia](docs-arquitectura/FLUJO-DATOS-E-INTELIGENCIA.md) (5 V, Big Five, Benford y preguntas de defensa)

## Estructura del repositorio

```
App.tsx, index.ts          Entrada de la app
src/core/domain            Reglas de negocio
src/core/application       Casos de uso y DTOs
src/core/ports             Interfaces
src/infrastructure         Supabase, almacenamiento local, scraper y Flor
src/presentation           Pantallas, hooks y sistema de diseño
src/bootstrap              Composición de dependencias
services/intelligence      Servidor de análisis en Python
shared/big-five.json       Señales léxicas comunes a Python y TypeScript
supabase/migrations        Esquema SQL
tests                      Pruebas de la app
```

---

## Guía paso a paso

Los comandos usan PowerShell (Windows).

### Requisitos

- Node.js 22.13 o superior (`nvm use 22.21.1`)
- Expo Go compatible con SDK 58
- Solo para el scraper: Python 3.12 o superior y Google Chrome

### a) Ejecutar en local

```powershell
git clone https://github.com/KarenGarciaDev/florece.git
cd florece
nvm use 22.21.1
npm install
```

**Expo Go (teléfono):**

```powershell
npm start
```

Con el teléfono en la misma red Wi-Fi que la computadora, escanea el código QR con Expo Go (Android) o con la cámara (iPhone).

**Web (navegador):**

```powershell
npm run web
```

Sin archivo `.env` la app funciona completa (salvo el análisis de TikTok) y guarda los datos en el dispositivo.

### b) Configurar `.env` y Supabase

1. Crea un proyecto gratuito en [supabase.com](https://supabase.com).
2. En **SQL Editor** ejecuta, en este orden:
   1. `supabase/migrations/001_initial_schema.sql`
   2. `supabase/migrations/002_precio_inventario.sql`
   3. `supabase/migrations/003_mejoras_inventario_proveedores.sql`
   4. `supabase/migrations/004_servicios_catalogo.sql`
   5. `supabase/migrations/005_perfil_tiktok.sql`
3. En **Authentication**, activa **Anonymous sign-ins**.
4. Crea el archivo de entorno:

   ```powershell
   Copy-Item .env.example .env
   ```

5. Complétalo con los datos de tu proyecto:

   ```
   EXPO_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=tu-clave-anon
   EXPO_PUBLIC_SCRAPER_URL=http://192.168.1.20:8765
   EXPO_PUBLIC_SCRAPER_TOKEN=una-clave-larga-inventada-por-ti
   ```

   Usa la clave `anon`, **nunca** `service_role`. En la URL del scraper va la IPv4 de tu computadora (`ipconfig`), no `localhost`.

6. Reinicia Expo limpiando la caché: `npx expo start --clear`.

Los datos guardados antes en el teléfono no se migran a Supabase.

#### Levantar el scraper en local (opcional)

Instalación, una sola vez:

```powershell
cd services\intelligence
python -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements.txt
cd ..\..
```

Se usa el Google Chrome instalado, así que no hace falta `playwright install`. Luego, desde la raíz:

```powershell
services\intelligence\.venv\Scripts\python.exe services\intelligence\src\serve_tiktok.py --lan
```

Permite Python en el firewall solo para redes privadas. En otra terminal, ejecuta `npm start`.

| Opción | Efecto |
|---|---|
| `--manual` | Chrome visible para resolver una verificación a mano |
| `--solo-respaldo` | No consulta TikTok; usa capturas CSV guardadas |
| `--respaldo <carpeta>` | Carpeta de capturas (por defecto `services/intelligence/experiments/tiktok-scraper/Resultados`) |

Si la consulta en vivo falla, el servidor usa la captura CSV más reciente **del mismo usuario** e indica el motivo y la fecha. Si no hay captura, lo dice; nunca inventa datos.

### c) Desplegar el scraper en Render con Docker

Probar la imagen en tu computadora (con Docker Desktop abierto):

```powershell
docker build -f services/intelligence/Dockerfile -t florece-scraper .
docker run --rm -p 8765:8765 -e SCRAPER_TOKEN=prueba florece-scraper
```

Abre `http://localhost:8765/health`: debe responder `{"ok": true}`.

En la nube:

1. Sube el repositorio a GitHub.
2. En [render.com](https://render.com): **New > Blueprint** y elige el repositorio. Render lee `render.yaml` y `services/intelligence/Dockerfile`.
3. Completa `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY` y `ALLOWED_ORIGIN` = `https://karengarciadev.github.io`.
4. Copia el valor generado de `SCRAPER_TOKEN`.
5. Comprueba `https://<tu-servicio>.onrender.com/health`.

Ten en cuenta:

- El plan gratuito se duerme; la app reintenta y muestra los últimos datos guardados.
- TikTok suele bloquear IPs de centros de datos: en la nube puede fallar aunque en local funcione. La imagen no incluye capturas de respaldo.
- Chrome consume mucha memoria; 512 MB pueden no bastar.

### d) Publicar en GitHub Pages

1. En el repositorio: **Settings > Pages > Source:** GitHub Actions.
2. **Settings > Secrets and variables > Actions > Variables:** crea `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`, `EXPO_PUBLIC_SCRAPER_URL` (la URL de Render) y `EXPO_PUBLIC_SCRAPER_TOKEN` (el `SCRAPER_TOKEN` de Render).
3. Haz push a `main`, o ejecuta el flujo desde **Actions**.
4. La app queda en https://karengarciadev.github.io/florece/

El flujo `.github/workflows/pages.yml` ejecuta `typecheck`, pruebas y `expo export --platform web`. Si el repositorio cambia de nombre, ajusta `experiments.baseUrl` en `app.json`.

> **Seguridad:** todo `EXPO_PUBLIC_*` se puede leer en la web publicada, incluida la clave del scraper. Con Supabase configurado el servidor exige además una sesión, pero cualquiera puede crear una sesión anónima. No reutilices esa clave y apaga el servicio si notas abuso.

## Pruebas

```powershell
npm run typecheck
npm test
cd services\intelligence
$env:PYTHONPATH = "src"
.venv\Scripts\python.exe -B -m unittest discover -s tests -v
```

## Limitaciones actuales

- Flor responde por reglas, sin modelo de lenguaje ni reconocimiento de voz.
- Se registran proveedores, pero no deudas.
- El Big Five es una estimación orientativa por palabras clave, no un test psicométrico.
- Con Supabase configurado, ventas, gastos e inventario necesitan conexión.
- No hay usuario y contraseña: los negocios quedan ligados al navegador o teléfono donde se crearon.
- La materia prima solo suma ingresos; todavía no hay forma de registrar su consumo.
- Los términos y condiciones son un borrador sin revisión legal.
