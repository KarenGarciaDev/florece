# Changelog
## [1.0.0] - 2026-12-23
### Added
- Aviso flotante cada vez que termina un análisis y contador rojo en la campana.
- Preguntas habituales en una ventana emergente, según el rubro.
- Ejemplos de preguntas del sector en Posicionamiento, identificados como ejemplos.
- Preguntas por voz a Flor en navegadores compatibles.
- Acceso a la recuperación desde el paso 1 del registro.
- Posicionamiento sin la gráfica de videos ni la tarjeta de comentarios.
- Recuperación del negocio en otro equipo con su nombre y un código (migración 006).
- Informes con balance, margen, más vendidos y avisos sencillos.
- Guías de arquitectura y despliegue ampliadas.
- La auditoría de Benford deja de mostrarse; sigue calculándose para Flor.
- Consejos de Flor en una vista aparte, con 3 ideas por rubro y acceso a pedir más.
- Aviso flotante y en la campana cuando hay ideas nuevas.
- Ejemplos de inventario, proveedores, gastos y registro según el rubro; los videos sin texto se numeran.
- Posicionamiento muestra el video más visto, lo que piden los clientes y dos ideas para grabar.
- Caché de 6 horas, pausas y límite de consultas por minuto en el análisis de TikTok.
- El perfil Big Five pasa a ser interno y se ocultan las métricas sin datos.
- Servicios en el catálogo, sin stock ni alertas (migración 004).
- Foto y nombre de TikTok, barra de progreso y tabla `perfiles_big_five` (migración 005).
- Extracción por petición HTTP a la vista pública de TikTok; el navegador queda como segundo intento.
- Nombre del rubro al elegir «Otro».

### Fixed
- Los campos numéricos ya no admiten letras y los gastos exigen un concepto descriptivo.
- Posicionamiento ya no muestra mensajes técnicos.

### Added
- Diseño adaptable a tablet y escritorio, banner de notificaciones y carrusel en Inicio.
- Día de visita y monto a pagar en proveedores (migración 003).
- Cambio entre negocios guardados y vinculación de TikTok desde Configuración.

### Changed
- El inventario registra ingresos y suma duplicados; la lista es de solo lectura.
- La pestaña Posición solo aparece con TikTok vinculado; Reportes pasa a llamarse Informes.

### Fixed
- El traductor del navegador cambiaba textos y congelaba el total de la venta y la casilla de términos.
## [0.2.0-beta.1] - 2026-12-22
### Added
- App Expo SDK 58 con arquitectura hexagonal y DDD: onboarding, ventas, gastos, inventario, reportes y Flor.
- Auditoría Ley de Benford, estimación Big Five y puente HTTP al scraper de TikTok.
- Persistencia local y Supabase con RLS.
- Análisis de TikTok que guarda captura, videos y Big Five, con respaldo CSV.
- Análisis en segundo plano desde el registro, datos de Posición persistentes y auditoría Benford automática.

### Changed
- Proveedores, tarjetas de inicio navegables, configuración (tamaño de texto y cerrar sesión) y versión web.
- Dockerfile del scraper y publicación en GitHub Pages.
- Las ventas se registran sobre productos del inventario y el total se calcula solo.
- El Big Five es de solo lectura.
- Teclado, cabecera y texto de términos corregidos.

## [0.1.0-beta.1] - candidato sin publicar
### Added
- Estructura Expo Router TypeScript y tokens de Florece.
- Onboarding de cinco preguntas, perfil y política de capacidades.
- Entidad de venta, puerto de persistencia y adaptador temporal de memoria.
- Pruebas de dominio.
### Known limitations
- No guarda datos después de reiniciar; falta comprobar en Expo Go del teléfono.
- Figma, operaciones avanzadas, voz y APIs sociales se integran por etapas.
