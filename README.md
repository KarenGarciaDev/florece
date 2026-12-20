# Florece 🌱
**Tomar algo entre manos**. App móvil para emprendedores: personalización del negocio, ventas, caja, existencias, reportes y asistencia.

## Descargar la beta desde GitHub

```powershell
git clone -b feature/FLOR-10-initial-architecture https://github.com/KarenGarciaDev/florece.git
cd florece
```

El repositorio personal es privado. La beta está en la rama de trabajo. `main` conserva el punto de partida documentado; el PR hacia `develop` se revisa antes de integrar. Consulta [la arquitectura y alcance objetivo](docs/architecture.md).

## Ejecutar en IntelliJ (Windows)
1. Abre la carpeta `florece` y su terminal.
2. Verifica `node --version`, `npm --version`, `git --version`. Usa Node LTS compatible con el SDK instalado.
3. `cd apps/mobile`
4. `npm ci` (si hay package-lock.json; si no, `npm install`)
5. `npm start`. Escanea el QR con Expo Go compatible, o presiona `w` para web.
6. Para validar: `npm run typecheck` y `npm test`.

**Estado:** primera base beta local; el registro de perfil y ventas es temporal en memoria. No hay autenticación, persistencia real, scraping, voz nativa, predicción ni API remota. Ninguna de esas funciones debe mostrarse como disponible hasta integrarse y probarse. No se usan IoT ni Azure.

## Arquitectura
- `apps/mobile/src/app`: rutas Expo Router y composición de pantallas (entrada).
- `modules/business/domain`: lenguaje del negocio y política de capacidades.
- `modules/sales/domain`: entidad Sale, montos en centavos, invariantes.
- `modules/sales/application`: caso de uso RegisterSale y puerto SaleRepository.
- `modules/sales/infrastructure`: adaptador de memoria para la primera demo.
- `shared/ui`: componentes y tokens semánticos.
- `bootstrap`: composición/inyección de dependencias.
- `apps/mobile/tests`: pruebas aisladas del dominio.
- `docs/adr`: decisiones arquitectónicas.

No se importan React, Expo ni almacenamiento desde el dominio. La aplicación depende de un puerto, y el adaptador lo implementa. El monorepo está preparado para un backend futuro, no contiene microservicios vacíos.

## Git y gestión
Repositorio privado personal; ramas `main`, `develop` y `feature/FLOR-10-initial-architecture`; PR hacia develop. No mezclar con TESTIGO.
Jira: https://karen250ale100.atlassian.net/browse/FLOR-10
Confluence: https://karen250ale100.atlassian.net/wiki/spaces/FLOR/pages/131141

### Restaurar historial Git (opcional)
El ZIP incluye `florece-history.bundle` (historial y tres ramas locales), además de los archivos listos para abrir en IntelliJ. Para reconstruir el repositorio y ramas, en otra carpeta ejecuta `git clone florece-history.bundle florece-git` desde el directorio que contiene el bundle y después `git -C florece-git branch -a`. El bundle conserva los SHA originales locales. Los árboles de archivos fueron verificados al importarlos a GitHub, donde los commits se recrearon con nuevos SHA. Para continuar el desarrollo, clona el repositorio privado como se indicó arriba; no empujes el historial del bundle sobre el nuevo remoto. Comprueba `git remote -v` para no apuntar al proyecto TESTIGO.
