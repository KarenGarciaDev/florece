# Estructura inicial — Florece

Este es el punto de partida para que Karen implemente las funcionalidades y haga sus propios commits. Contiene carpetas reservadas, documentación y archivos `.gitkeep` (Git no registra directorios vacíos). **No contiene código de ventas, onboarding, IA, backend o pantallas, ni un proyecto Expo inicializado todavía.** La rama con un ejemplo funcional se mantiene aparte y no debe fusionarse si Karen desea programar por sí misma.

## Arquitectura acordada
- Monorepositorio: `apps/mobile` (React Native, Expo, TypeScript), `apps/api` (NestJS), `services/intelligence` (Python, análisis, scraping, embeddings e IA).
- Monolito modular, DDD (entidades, valores, agregados, lenguaje común y contextos), hexagonal y SOLID.
- Cada módulo mobile ya reserva domain, application/ports, application/use-cases, infrastructure y presentation. Los contextos API y de inteligencia amplían sus capas al implementarse. Las pantallas/rutas están en app; shared/ui reserva Atomic Design; bootstrap compone dependencias.
- GitHub, Jira, Confluence, Figma, IntelliJ; Scrum individual; Conventional Commits con clave Jira. Sin IoT ni Azure.

## Primeros pasos
1. Clonar esta rama: `git clone -b feature/FLOR-10-project-structure https://github.com/KarenGarciaDev/florece.git`.
2. Abrir la carpeta florece en IntelliJ. Confirmar que origin apunta solo a florece.
3. Validar la ubicación de las carpetas. Inicializar Expo en una carpeta temporal independiente con TypeScript y trasladar cuidadosamente la plantilla a apps/mobile, preservando sus carpetas; no ejecutar automáticamente create-expo-app dentro del directorio no vacío sin revisar las instrucciones. El primer commit propio de configuración debe incluir archivos realmente generados por Expo.
4. Construir módulos por historias: FLOR-9 (cuestionario), FLOR-13 (capacidades), FLOR-12 (ventas), FLOR-14 (persistencia). Ejecutar pruebas y registrar un commit por avance significativo.
5. Crear PR hacia develop al terminar una tarea; main permanece aprobada.

## Alcance futuro
Negocio y onboarding de cinco preguntas; catálogo, ventas, gastos, caja, inventario, desperdicio, producción, agenda, reportes, cotizaciones y alertas; TikTok/Facebook mediante adaptadores autorizados; cinco V de Big Data, calidad y Benford cuando aplica, embeddings y similitud, RAG/IA, tendencias y predicción; Big Five voluntario 0–100 por rasgo; voz y lector, accesibilidad, paleta naranja/violeta/azul, 11 principios, Hick (cinco principales como criterio), Figma, resolución y densidad, análisis de UX con consentimiento; CI/CD y SemVer.

Fuente: https://karen250ale100.atlassian.net/wiki/spaces/FLOR/pages/131084
Tarea: https://karen250ale100.atlassian.net/browse/FLOR-10
