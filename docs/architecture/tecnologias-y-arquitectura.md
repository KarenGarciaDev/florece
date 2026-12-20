# Arquitectura y tecnologías
Consultar primero ADR 0001 vigente. Diseño objetivo para beta por etapas; verificar archivos/manifiestos actuales y compatibilidad antes de instalar versiones.

## Decisión
Monorepo (un repositorio, no una sola capa), monolito modular para negocio + servicio/módulo Python de inteligencia separado por necesidad técnica, no microservicios por cada módulo. Menos despliegues y complejidad para una persona, contratos claros y posibilidad de cambiar fuentes. Hexagonal porque protege reglas de negocio de React Native/SQLite/Playwright y habilita pruebas con adaptadores falsos sin depender de Internet. MVC puede servir en presentación, no es sustituto de arquitectura de dominio; arquitectura en capas tradicional sin inversión puede acoplar dominio a persistencia. Microservicios añadidos antes de necesitar escalado elevan costo y operación.

## Tecnologías
| Capa | Elección o propuesta |
|---|---|
| UX | Figma; tokens de diseño; React Native + Expo (Go para beta cuando componentes compatibles), TypeScript; Expo Router propuesto |
| Persistencia móvil | SQLite local (Expo SQLite candidato), migraciones y repositorios; modo offline |
| API en fase servidor | NestJS + TypeScript candidato como monolito modular REST/JSON; autenticación y autorización, PostgreSQL si se necesita sincronización; elegir infraestructura económica tras validar requisitos. No enviar secretos a EXPO_PUBLIC_* |
| Inteligencia | Python (venv independiente); Playwright para POC existente, json/re/csv/datetime/pathlib; no Tkinter en producción; análisis opcional pandas/numpy/scikit-learn/sentence-transformers si soportados por entorno y licencias; pruebas unittest existentes |
| Voz | Entrada por teclado/dictado del sistema primero; síntesis de voz del sistema (Expo Speech candidato), confirmar disponibilidad en el entorno; si reconocimiento dedicado exige native build, evaluar después, mantener entrada manual |
| Contratos | JSON schemas/DTO y errores versionados; REST cuando exista API; evitar dependencia de fuentes directas en móvil |
| Tooling | Git/GitHub, Jira FLOR, Confluence, IntelliJ IDEA, Python venv, Figma, CI con pruebas; Expo Go según compatibilidad; alojamiento gratuito/asequible a evaluar, no asumir cuotas o Azure |

## Estructura objetivo (no crear carpetas vacías ni renombrar lo existente sin revisar)
```
florece/
  AGENTS.md
  apps/mobile/                  # UI y adaptadores móviles
  apps/api/                     # futuro servidor modular, si se requiere
  services/intelligence/
    experiments/tiktok-scraper/ # POC, conservar
    src/modules/data_collection/
      domain/
      application/ports/
      application/use_cases/
      infrastructure/adapters/
    src/modules/positioning/    # futura lógica analítica separada
    tests/
    requirements.txt
  packages/contracts/           # cuando haya dos consumidores
  packages/design-tokens/       # cuando esté implementado
  docs/
  infra/                        # cuando exista despliegue
```
Cada contexto de negocio: dominio (entidades, value objects, invariantes), aplicación (casos de uso y puertos de salida/entrada), infraestructura (adaptadores DB/HTTP), presentación (pantallas/controladores). Dependency rule: dominio no importa framework, JSON de proveedor o BD. Ports son contratos; adaptadores implementan puertos; composition root inyecta dependencias. Casos de uso orquestan transacciones y políticas; tests de dominio puros. DDD: lenguaje ubicuo, límites de contexto, agregados con invariantes, servicios de dominio cuando las reglas no pertenecen a entidad; traducción entre contextos mediante contratos, no imports cruzados de infraestructura. SOLID: SRP (scraper no genera UI ni calcula negocio), OCP (agregar Facebook mediante adaptador), LSP (proveedores cumplen contrato y estados), ISP (interfaces pequeñas), DIP (caso de uso depende de puerto, no Playwright). Preferir simplicidad antes que patrones ornamentales.
