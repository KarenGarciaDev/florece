# ADR-001: Monolito modular, DDD y hexagonal
Estado: aceptado como diseño beta.
- Separar adaptadores de entrada (pantallas) y salida (repositorio) mediante casos de uso y puertos.
- Mantener reglas de negocio en módulos TypeScript puros; unidades monetarias en centavos enteros.
- Repositorio en memoria como adaptador temporal de demostración; futuro SQLite y servidor por etapas.
- No IoT ni Azure. No microservicios antes de validar necesidades de escala.
- Conservar una sola app con perfil y capacidades configurables.
