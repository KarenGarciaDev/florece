# Changelog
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
