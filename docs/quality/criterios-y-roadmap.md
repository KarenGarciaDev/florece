# Calidad, evidencias y roadmap de beta

## Criterios de aceptación verificables
- Completar cinco preguntas; marcar/desmarcar varias opciones de una pregunta sin avanzar; regresar y mantener selecciones; omitir redes; volver a configuración y modificar sin borrar datos.
- En negocio mixto, mostrar union de capacidades; ropa no muestra desechables de alimentos; productos y servicios pueden coexistir. 
- Registrar venta manual y por voz/texto cuando disponible; confirmar, corregir, recalcular stock, ventas y gastos; evitar doble contabilización; validar cantidades y dinero. Pruebas de dominio sin frameworks; integración con adaptadores locales.
- Posicionamiento real: prueba con perfil autorizado, comprobar métricas contra fuente disponible, no simular como si real; prueba de parcial, no disponible y verificación requerida; cobertura y fecha, conteo de comentarios vs textos, cero vs desconocido. Probar mapper con fixture independiente de prueba en vivo. CSV exportado autorizado como camino de recuperación.
- UX: botones ≥48 dp, contraste, lector de pantalla, escalado, alternativa a voz, estado de progreso, explicación y corrección de errores; ensayo con emprendedor, medir tiempo/errores de tareas y observaciones, no inventar resultados.
- Seguridad: repositorio público sin secretos, tokens y cookies, información privada ni exports reales; autenticación/aislamiento por negocio cuando haya servidor, validación de entrada. 
- Entrega: README reproducible con comandos, versiones verificadas por lockfiles/requirements, pruebas y evidencia, changelog, ADR de decisiones y limitaciones, capturas sin información privada.

## Orden de trabajo
1. Consolidar contexto y prototipo, validar tareas y arquitectura. 
2. Cerrar FLOR-30 con pruebas de adaptador y extracción/importación autorizada; revisar cambios locales de la persona desarrolladora, no reescribir POC. 
3. Implementar núcleo local (configuración, catálogo, ventas/gastos, persistencia) y un flujo terminado. 
4. Inventario adaptativo, reportes simples y asistente con confirmación; posicionamiento de TikTok y segundo proveedor solo si viable.
5. Validación con usuario, accesibilidad y documentación incremental; beta antes de ampliar. Después sincronización, Facebook si procede, analítica avanzada, cotizaciones.
 
## Gestión y versionado
Jira FLOR para historias/tareas/criterios y Scrum individual (planificación, avance, revisión y retrospectiva); Confluence para documentación y evidencias; GitHub para historia técnica. Rama develop de integración, main estable, feature/FLOR-n-descripción por tarea; commits significativos convencionales feat/fix/test/docs/refactor/chore con FLOR-n, PR a develop con resumen y pruebas, no inflar commits artificialmente. SemVer: 0.x desarrollo inicial; etiquetas prerelease como 0.1.0-alpha.1 o 0.1.0-beta.1 según estado, 1.0.0 contrato estable solamente cuando cumpla alcance. Criterios de beta y evidencia antes de etiquetar. Para la entrega académica, priorizar valor funcional, no prometer que todo estará terminado.
