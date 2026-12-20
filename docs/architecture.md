# Arquitectura y alcance de Florece

**Objetivo:** una sola aplicación móvil para cualquier emprendimiento. Personalizar módulos mediante cinco preguntas de onboarding y agrupar la navegación en cinco destinos principales. Eslogan: "Tomar algo entre manos". La beta local 0.1.0-beta.1 implementa el perfil, capacidades, registro de ventas en memoria y resumen básico; las demás funcionalidades son planificación.

## Decisiones técnicas
- Monorepo, backend monolito modular y servicio Python separado por necesidades técnicas. No microservicios innecesarios.
- DDD estratégico (contextos y lenguaje ubicuo) y táctico (entidades, objetos de valor, agregados, servicios y eventos del dominio cuando correspondan).
- Hexagonal: adaptadores de entrada llaman casos de uso; casos de uso dependen de dominio y puertos; adaptadores de salida implementan puertos. Inyección en bootstrap. No importar React Native, ORM, HTTP ni scraping desde el dominio.
- SOLID: responsabilidades separadas, extensiones por adaptadores, sustitución comprobada mediante contratos, interfaces pequeñas, inversión de dependencias.
- Scrum adaptado a una persona; Design Thinking, Double Diamond, Atomic Design y CRISP-DM según el problema.
- No IoT, Azure ni gastos obligatorios. SQLite local previsto; NestJS + PostgreSQL/Prisma como objetivo. Expo Go para pruebas compatibles; development builds si requieren código nativo adicional.

## Estructura objetivo (crear carpetas solo al implementar)
```
florece/
  apps/
    mobile/
      src/
        app/                         # Expo Router: auth, onboarding, tabs
        modules/
          business/                  # perfil, capacidades
          catalog/
          sales/                     # dominio, casos de uso, puertos, adaptadores
          expenses/                  # caja, obligaciones y gastos
          inventory/                 # compras, existencias, lotes, mermas
          reports/
          positioning/
          alerts/
          assistant/
        shared/ui/                   # tokens y componentes reutilizables
        bootstrap/                   # composición e inyección
      tests/
    api/                             # NestJS, módulos delimitados; PostgreSQL
  services/
    intelligence/                    # Python / FastAPI cuando se requiera
      src/modules/
        data_collection/
        data_quality/
        social_analytics/
        market_trends/
        embeddings/
        forecasting/
        personality/
        recommendations/
        assistant/
      tests/
  packages/                          # contratos y tokens comunes, cuando aporten valor
  docs/adr/
  infra/                             # despliegue posterior
  .github/workflows/                 # CI/CD posterior
  README.md
  CHANGELOG.md
  .env.example
  .gitignore
```

## Mapa de funcionalidades
| Jira | Módulo o capacidad | Criterio |
|---|---|---|
| FLOR-9, FLOR-13 | Onboarding y adaptación | Cinco preguntas; campos condicionales TikTok/Facebook; módulos pertinentes al negocio |
| FLOR-12, FLOR-14, FLOR-15 | Venta, inventario, gastos y caja | Importe entero en centavos, validación y persistencia; separar caja de ganancia |
| FLOR-17, FLOR-26, FLOR-28 | Reportes, alertas y cotizaciones | Stock mínimo, caducidad, compras, producción, pedidos, resultados; cotizaciones posteriores |
| FLOR-16, FLOR-18, FLOR-19, FLOR-30, FLOR-31 | Posicionamiento e inteligencia | APIs y scraping autorizado, fuente/fecha, tendencias, 5 V, calidad, embeddings y predicción validada |
| FLOR-22, FLOR-23, FLOR-29 | Asistente, voz, RAG y Big Five | Texto y lectura, dictado, confirmación antes de registrar, rasgos OCEAN voluntarios e independientes 0–100 |
| FLOR-8, FLOR-21, FLOR-27 | Diseño y accesibilidad | Figma, Atomic Design, Hick, 11 principios y pruebas en dispositivos |
| FLOR-20, FLOR-24, FLOR-25, FLOR-32, FLOR-33 | Calidad, seguridad y entrega | Pruebas, autenticación, autorización, sincronización, Git/Jira, SemVer y changelog |

## Datos e inteligencia
Pipeline de extracción autorizada → almacenamiento con fuente y fecha → normalización/deduplicación → calidad → análisis reproducible → recomendación explicable. Las cinco V: volumen, velocidad, variedad, veracidad, valor. Benford es una prueba de distribución de primeras cifras aplicable solo a muestras adecuadas; no prueba fraude ni veracidad general. Embeddings y similitud coseno, temas, sentimiento cuando sea validado, tendencias y pronósticos evaluados con históricos y métricas. Big Five OCEAN mediante evaluación consentida; no inferir personalidad de terceros desde redes. Las puntuaciones comerciales son un modelo distinto. No exponer credenciales de redes en la app.

## Diseño y accesibilidad
Marca original naranja, azul y violeta; tema consistente con preferencias; RGB en pantallas (CMYK para impresión), relaciones 16:9, 1:1 y 9:16, resolución, densidad y unidades lógicas. Figma y tokens con Atomic Design. Hick (máximo cinco opciones principales por decisión del proyecto), Fitts, Jakob, Miller, Gestalt, Nielsen. Once principios del docente: innovador, usable, estético, entendible, discreto, honesto, duradero, cuidado hasta el detalle, respetuoso con el ambiente, menos es más, accesibilidad. Lector de pantalla, tamaño de letra, contraste, roles y etiquetas, foco, área táctil, no depender solo del color o del audio. Analítica consentida sin capturar datos sensibles. Validación antes de afirmar cumplimiento.

## Control de cambios
main aprobado; develop integración; feature/FLOR-XX-descripcion; fix/FLOR-XX-descripcion. Commit con clave Jira y tipo (feat, fix, docs, refactor, test, chore); PR hacia develop y evidencia de las pruebas. Sin commits artificiales ni trabajo directo en main. SemVer, alpha, beta, rc y estable; changelog.

## Fuente de verdad
- [Guía maestra](https://karen250ale100.atlassian.net/wiki/spaces/FLOR/pages/131084)
- [Decisiones DDD y arquitectura hexagonal](https://karen250ale100.atlassian.net/wiki/spaces/FLOR/pages/98333)
- [Pruebas y evidencia de la beta](https://karen250ale100.atlassian.net/wiki/spaces/FLOR/pages/557085)
- [Guía Git y commits](https://karen250ale100.atlassian.net/wiki/spaces/FLOR/pages/164051)
- [Jira FLOR](https://karen250ale100.atlassian.net/jira/software/projects/FLOR/boards/2)

Esta especificación no representa funcionalidades instaladas; cada una se construye y verifica con su incidencia.
