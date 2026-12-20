# Florece — guía para agentes de código

Proyecto académico individual. App móvil para emprendedores, no es TESTIGO. Antes de cambiar código, leer:
- [Visión y alcance](docs/requirements/vision-florece.md).
- [Módulos y reglas](docs/requirements/modulos-y-capacidades.md).
- [Experiencia, Figma y accesibilidad](docs/design/onboarding-y-sistema-diseno.md).
- [Arquitectura y tecnologías](docs/architecture/tecnologias-y-arquitectura.md), junto al [ADR existente](docs/adr/0001-arquitectura.md).
- [Posicionamiento e inteligencia](docs/architecture/inteligencia-y-datos.md).
- [Calidad y entregas](docs/quality/criterios-y-roadmap.md).

## Reglas de trabajo
1. Inspeccionar `git status`, rama y código actual antes de tocar archivos. No sobrescribir cambios locales de la persona desarrolladora, no hacer reset/force-push, no trabajar directamente en main. Cada tarea FLOR en feature branch desde develop, commits pequeños y verificables, PR a develop.
2. Separar implementación existente de propuestas. No declarar listo algo sin pruebas; no alterar el POC de TikTok en experiments salvo decisión explícita.
3. DDD + arquitectura hexagonal + SOLID: dependencias hacia dominio/aplicación; tecnología externa a través de puertos y adaptadores. Evitar duplicación, microservicios prematuros y carpetas sin propósito.
4. UX en español, móvil, accesible; cinco preguntas con selección múltiple real, persistencia de respuestas y configuración editable. No asumas restaurante como único negocio. No obligar a vincular redes.
5. Datos reales autorizados y trazables en producción, fixtures solo en pruebas, null no es cero. No evadir CAPTCHA/bloqueos, no almacenar cookies/tokens en Git ni publicar datos personales. Big Five no se infiere de likes; Benford no demuestra fraude.
6. Antes de terminar, ejecutar pruebas reproducibles, inspeccionar diff, explicar en español qué se implementó, cómo probarlo y qué falta. No realizar merge o despliegue sin autorización.
