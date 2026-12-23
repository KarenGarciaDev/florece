<div align="center">

# UNIVERSIDAD CENTRAL DEL ECUADOR

Desarrollo de Aplicaciones Móviles

**Proyecto Individual · Propuesta Mejorada**

## FLORECE

Asistente Empresarial Inteligente para Microemprendedores<br>
(Evolución y mejora funcional de 360Emprendimiento)

</div>

| Dato | Detalle |
|---|---|
| **Autora** | Karen Alejandra García Barragán |
| **Versión** | 1.0.0 · 23 de diciembre de 2026 |
| **Tecnologías** | React Native (Expo SDK 58), TypeScript, Arquitectura Hexagonal + DDD, Supabase (PostgreSQL + RLS), Python con Playwright (extracción responsable, contenedor Docker para Render) |
| **Versión web pública** | https://karengarciadev.github.io/florece/ |
| **Repositorio oficial** | https://github.com/KarenGarciaDev/florece |

## 1. Objetivo

> **Que un microemprendedor sepa cómo va su negocio y qué hacer después**, registrando ventas, gastos y catálogo en pocos toques, desde el teléfono o la web, sin formación administrativa ni lenguaje técnico.

### Los cuatro pilares (de lo social a lo técnico)

<table class="pilares">
<tr>
<td width="50%" valign="top"><span class="pildora verde"><b>Social</b></span><br><b>Hablar como el emprendedor.</b> Palabras sencillas y ningún modelo técnico a la vista. La validación con un emprendedor real sigue pendiente (sección 5).</td>
<td width="50%" valign="top"><span class="pildora violeta"><b>Solución</b></span><br><b>Decidir con datos propios.</b> Calculadora automática de ventas, catálogo separado en productos y servicios y alertas financieras.</td>
</tr>
<tr>
<td width="50%" valign="top"><span class="pildora ambar"><b>Inteligencia</b></span><br><b>Convertir información en acciones.</b> Análisis en segundo plano de TikTok con caché y consejos concretos de Flor.</td>
<td width="50%" valign="top"><span class="pildora azul"><b>Técnico</b></span><br><b>Una app multiplataforma que funciona.</b> React Native para móvil y web, persistencia en la nube y tema según el rubro.</td>
</tr>
</table>

## 2. ¿Por qué FLORECE mejora la propuesta base?

Muchos emprendedores llevan ventas, inventario y redes sociales en papel o en herramientas separadas. 360Emprendimiento, proyecto de equipo de la materia, planteó reunirlos en un asistente empresarial. FLORECE retoma esa pregunta como proyecto individual y se concentra en que el registro diario funcione con datos reales del negocio.

| Aspecto | 360Emprendimiento (punto de partida) | FLORECE 1.0.0 |
|---|---|---|
| **Datos** | La etapa admite información simulada de ejemplo | Registros propios, guardados en Supabase (o en el dispositivo si no se configura) |
| **Ventas** | Módulo con herramientas y consejo del asesor | Total calculado desde el catálogo; el stock se descuenta solo |
| **Catálogo** | Módulo de stock con productos y servicios | Los servicios no llevan stock ni generan alertas |
| **Asistente** | Asesor 360: chat con respuestas de ejemplo | Flor responde con los registros del negocio y admite voz en la web |
| **Avisos** | Notificaciones configurables desde el perfil | Aviso flotante y campana generados a partir de los datos |
| **Redes sociales** | Área de posicionamiento | Análisis del perfil público de TikTok con ideas de video |
| **Acceso en otro equipo** | Apartado de contraseña y acceso a la cuenta | Nombre del negocio y código de recuperación, sin contraseña |

<sub>La columna de la izquierda describe el punto de partida publicado en el plan de trabajo del equipo (diciembre de 2026); el proyecto grupal pudo avanzar después y pertenece a sus ocho integrantes. En él, la autora tuvo a cargo Finanzas y reportes.</sub>

## 3. Arquitectura de la aplicación

La app se organiza en un registro inicial y cinco secciones. **Posición** aparece solo si se vincula TikTok.

```mermaid
flowchart TD
  A["Registro<br/>en 2 pasos"] --> B["Inicio"]
  A --> C["Negocio"]
  A --> D["Hablar<br/>(Flor)"]
  A --> E["Posición"]
  A --> F["Informes"]
  C --> C1["Ventas"]
  C --> C2["Inventario"]
  C --> C3["Gastos"]
  C --> C4["Proveedores"]
```

| Módulo | Qué resuelve |
|---|---|
| **Registro** | Rubro (con nombre propio en «Otro»), nombre del negocio, TikTok opcional y términos. El color cambia con el rubro |
| **Inicio** | Carrusel con ventas, gastos, ganancia y lo más vendido |
| **Negocio** | Ventas automáticas, inventario de productos y servicios, gastos validados y proveedores con visitas y pagos |
| **Asistente Flor** | Preguntas escritas, por voz o desde una ventana de preguntas habituales |
| **Posicionamiento** | Métricas públicas, preguntas de clientes e ideas para grabar |
| **Informes** | Balance, margen y lo más vendido por día, semana, mes o año |

## 4. Módulos implementados

Capturas de la versión web en tamaño de teléfono, ejecutada en local con **datos de demostración**. El análisis de TikTok de las figuras usa un **servidor simulado**: sus cifras no son de una cuenta real.

### Registro en 2 pasos

<table class="pantallas">
<tr>
<td width="33%" valign="top" align="center"><img src="img/01-bienvenida.png" width="200" alt="Bienvenida"><br><b>Bienvenida</b><br><sub>Entrada a la app</sub></td>
<td width="33%" valign="top" align="center"><img src="img/02-registro-negocio.png" width="200" alt="Paso 1"><br><b>Paso 1</b><br><sub>Rubro y nombre; el tema cambia al elegir</sub></td>
<td width="33%" valign="top" align="center"><img src="img/03-registro-tiktok.png" width="200" alt="Paso 2"><br><b>Paso 2</b><br><sub>TikTok opcional y términos obligatorios</sub></td>
</tr>
</table>

### Inicio y menú de Negocio

<table class="pantallas">
<tr>
<td width="33%" valign="top" align="center"><img src="img/04-inicio.png" width="200" alt="Inicio"><br><b>Inicio</b><br><sub>Resumen del día y últimas ventas</sub></td>
<td width="33%" valign="top" align="center"><img src="img/05-negocio.png" width="200" alt="Negocio"><br><b>Negocio</b><br><sub>Cuatro módulos de operación</sub></td>
<td width="33%" valign="top" align="center"><img src="img/06-inventario.png" width="200" alt="Productos y servicios"><br><b>Productos y servicios</b><br><sub>Stock solo para lo físico</sub></td>
</tr>
</table>

### Ventas, gastos y proveedores

<table class="pantallas">
<tr>
<td width="33%" valign="top" align="center"><img src="img/07-venta.png" width="200" alt="Venta automática"><br><b>Venta automática</b><br><sub>Cantidad × precio, sin calcular a mano</sub></td>
<td width="33%" valign="top" align="center"><img src="img/08-gastos.png" width="200" alt="Gastos"><br><b>Gastos</b><br><sub>Concepto descriptivo y monto mayor que cero</sub></td>
<td width="33%" valign="top" align="center"><img src="img/09-proveedores.png" width="200" alt="Proveedores"><br><b>Proveedores</b><br><sub>Día de visita y monto a pagar</sub></td>
</tr>
</table>

### Asistente Flor y avisos

<table class="pantallas">
<tr>
<td width="33%" valign="top" align="center"><img src="img/10-flor-preguntas.png" width="200" alt="Preguntas habituales"><br><b>Preguntas habituales</b><br><sub>Cinco sugerencias según el rubro</sub></td>
<td width="33%" valign="top" align="center"><img src="img/11-flor-respuesta.png" width="200" alt="Respuesta de Flor"><br><b>Respuesta de Flor</b><br><sub>Usa las ventas registradas</sub></td>
<td width="33%" valign="top" align="center"><img src="img/12-aviso.png" width="200" alt="Aviso flotante"><br><b>Aviso flotante</b><br><sub>Stock bajo en el momento</sub></td>
</tr>
</table>

### Posicionamiento (datos simulados)

<table class="pantallas">
<tr>
<td width="33%" valign="top" align="center"><img src="img/13-posicionamiento.png" width="200" alt="Métricas y preguntas"><br><b>Métricas y preguntas</b><br><sub>Sin comentarios visibles, muestra ejemplos del rubro</sub></td>
<td width="33%" valign="top" align="center"><img src="img/14-consejos.png" width="200" alt="Consejos de Flor"><br><b>Consejos de Flor</b><br><sub>Ideas con inicio y cierre para grabar</sub></td>
</tr>
</table>

### Informes financieros y campana

<table class="pantallas">
<tr>
<td width="33%" valign="top" align="center"><img src="img/15-informes.png" width="200" alt="Informes"><br><b>Informes</b><br><sub>Balance, margen y lo más vendido</sub></td>
<td width="33%" valign="top" align="center"><img src="img/16-campana.png" width="200" alt="Campana"><br><b>Campana</b><br><sub>Pagos, stock e ideas pendientes</sub></td>
</tr>
</table>

## 5. Alcance, limitaciones y hoja de ruta

### Alcance logrado

- Registro diario de ventas, gastos, inventario, servicios y proveedores.
- Informes y avisos calculados a partir de esos registros.
- Asistente por reglas, con voz en navegadores compatibles.
- Análisis de contenido público de TikTok sin APIs privadas de pago.
- Versión web publicada en GitHub Pages y código probado con pruebas automáticas de dominio.

### Limitaciones del MVP

| Limitación | Consecuencia |
|---|---|
| Sesión anónima, sin contraseña ni OTP | Cambiar de equipo exige nombre y código; sin código no se recupera |
| Caché de 6 horas en TikTok | Actualizar antes de ese plazo devuelve los mismos datos |
| Solo datos públicos | Sin cuentas privadas; los comentarios casi nunca están visibles |
| Servidor gratuito en Render | Se duerme tras 15 minutos sin tráfico y tarda alrededor de un minuto en despertar |
| Flor y las ideas usan reglas | No es un modelo de lenguaje; las respuestas son acotadas |
| Voz del navegador | El audio puede viajar a su proveedor; en móvil nativo se dicta con el teclado |
| No incluye Recursos Humanos, cotizaciones, facturación, metas ni punto de equilibrio | Funciones de la propuesta base que quedan fuera de este MVP |
| **Sin validación con un emprendedor real** | Falta comprobar que las soluciones le sirven |

### Hoja de ruta (no implementado)

1. Probar la app con un emprendedor real y ajustar según lo observado.
2. Verificación OTP por teléfono o correo.
3. Flor con un modelo de lenguaje generativo.
4. Exportación de reportes en PDF y Excel.
5. Notificaciones push nativas y pasarela de cobros locales.

## 6. Arquitectura técnica

### Hexagonal + DDD

El **dominio** contiene las reglas del negocio en TypeScript puro. Los **casos de uso** las coordinan y piden lo externo mediante **puertos**; los **adaptadores** los implementan. Así se cambia la base de datos o el asistente sin tocar las reglas.

```mermaid
flowchart LR
  P["presentation<br/>React Native"] --> A["application<br/>casos de uso"]
  A --> D["domain<br/>reglas"]
  A --> O["ports<br/>interfaces"]
  O --> D
  I["infrastructure<br/>Supabase, local,<br/>scraper, Flor"] -. implementa .-> O
```

### Despliegue en la nube

```mermaid
flowchart LR
  GIT["push a main"] --> ACT["GitHub Actions<br/>tipos, pruebas, export"] --> PAG["GitHub Pages"]
  PAG --> APP["App web"]
  APP --> SB[("Supabase<br/>PostgreSQL + RLS")]
  APP --> REN["Render<br/>Docker: Python + Playwright"]
  REN --> TT["TikTok público"]
  REN --> SB
```

| Componente | Versión o servicio | Función |
|---|---|---|
| React Native / React | 0.88.2 / 19.3.0 | Interfaz móvil y web |
| Expo SDK | 58 | Desarrollo y exportación web |
| TypeScript | 6.0.3 | Tipado estático |
| Supabase | PostgreSQL + RLS | Datos aislados por sesión |
| Python / Playwright | 3.12 / 1.66.1 | Servidor de análisis (biblioteca estándar) |
| Docker / Render | Blueprint `render.yaml` | Contenedor del servidor |
| GitHub Actions / Pages | `pages.yml` | Publicación automática |

La instalación paso a paso está en el [README](../README.md) y el detalle en las guías de [arquitectura](ARQUITECTURA-HEXAGONAL-DDD.md), [base de datos](BASE-DE-DATOS-SUPABASE.md) y [flujo de datos](FLUJO-DATOS-E-INTELIGENCIA.md).
