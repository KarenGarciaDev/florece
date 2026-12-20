# UX/UI, onboarding y sistema visual

Figma fuente de diseño: https://www.figma.com/design/2RyOtbBGH6u0dxNE3g4BcD/Florece-%C2%B7-Tu-negocio--en-tus-manos?node-id=0-1
No sustituir flujo original sin revisión. Propuesta v2: bienvenida + cinco preguntas, navegación de vuelta, progreso, casillas independientes, no opción redundante “Ambos”; redes opcionales. Un usuario puede seleccionar más de un rubro, oferta, herramienta, meta y red. Opciones se mantienen al volver. Continuar requiere categoría y oferta o elección explícita de omitir cuando opcional. Un tipo “Otro” permite personalizar, no bloquea. Para redes, cuadros independientes por plataforma, nombre de usuario/URL de cuenta comercial propia o autorizada, autorización independiente; omitir sin error. Los campos pueden ilustrarse en Figma sin capturar texto real hasta implementar.

| Paso | Pregunta | Elecciones |
|---|---|---|
| 1 | ¿Qué tipo de negocio tienes? | Cafetería, restaurante, ropa, belleza, comercio/servicios, otro (agrupar en 5 alternativas principales cuando posible; no sacrificar cobertura) |
| 2 | ¿Qué ofreces en tu negocio? | Productos, servicios; ambos independientes |
| 3 | ¿Qué necesitas organizar? | Inventario, producción/perecederos, pedidos, citas (solo capacidades aplicables) |
| 4 | ¿Qué te gustaría mejorar? | Vender más, reducir gastos, conseguir clientes, redes |
| 5 | ¿Dónde compartes tu negocio? | TikTok y Facebook (ambas o ninguna); vincular después |

Nombre del negocio editable en configuración, no añadir sexta pregunta obligatoria. Tras finalizar, activar tarjetas relevantes. Nunca mostrar desechables/recetas a una tienda de ropa por defecto. 

## Diseño visual y accesibilidad
Conservar Nunito, crema cálida y carácter amable del Figma. Base propuesta: fondo #FFF9F5, tinta #27213D, texto secundario #665F74, naranja principal oscuro #B64816 (acción primaria), violeta #6740AA (selección con tilde visible), azul #2355A6 (información/enlaces), blanco #FFFFFF; verde y rojo con etiqueta/ícono para estados. Naranja brillante puede usarse como acento no textual. Validar combinaciones WCAG AA (objetivo ≥4.5:1 texto normal, ≥3:1 texto grande y elementos funcionales relevantes), no comunicar por color solo. Tipografía 16–18 sp base, títulos 24–34 sp, soporte de escalado de texto sin clipping; controles táctiles ≥48 dp, separación 8–12 dp. Íconos acompañados de texto, no emoji como única etiqueta. Espaciado en múltiplos de 4/8, radios consistentes, layout flexible y scroll; 390×844 diseño de referencia, no fijar a píxeles de dispositivo. RGB digital; CMYK solo si se imprime. Respetar contraste, orientación, densidad y estados de error, carga, vacío y sin conexión. Aspectos 1:1, 9:16, 16:9 solo para previsualización de contenidos si se necesita.

React Native: roles y etiquetas accesibles, checkbox con accessibilityState.checked, orden de lectura, foco visible, texto escalable, lector VoiceOver/TalkBack, reducido movimiento, dictado y alternativa de teclado/manual. Sin preguntas de discapacidad, todos pueden configurar tamaño de letra/voz. Validar con tecnologías asistivas reales, no afirmar conformidad solo por Figma.

## Fundamentos de interacción
- Ley de Hick-Hyman: más alternativas/complejidad aumentan el esfuerzo; cinco pasos y hasta cinco categorías prominentes como decisión de diseño, no límite matemático universal. Chunking, agrupación y revelación progresiva. Multi-selección sin navegación inesperada.
- Fitts: blancos amplios y próximos, acción primaria cerca del pulgar. Jakob: controles familiares (checkbox, atrasar, navegación inferior); Gestalt: proximidad, similitud, continuidad y jerarquía; consistencia y feedback inmediato.
- 10 heurísticas de Nielsen: visibilidad del estado (progreso/carga); mundo real (ventas, gastos); control y libertad (volver/corregir); consistencia; prevención de errores (confirmar); reconocimiento antes que memoria (íconos + etiquetas); flexibilidad (voz/manual); minimalismo (una acción prioritaria); recuperación (mensaje con solución); ayuda contextual.
- 10 principios de buen diseño de Dieter Rams + accesibilidad transversal como undécimo criterio evaluable del proyecto: innovación útil, utilidad, estética, comprensión, discreción, honestidad, durabilidad, detalle, responsabilidad ambiental (menos desperdicios, no decoración pesada), menos diseño pero mejor, e inclusión. Son criterios de diseño, no una certificación.
- Atomic Design: tokens → átomos (texto, ícono, checkbox) → moléculas (tarjeta de opción, campo, alerta) → organismos (cuestionario, lista de ventas, navegación) → pantallas. Componentes reutilizables con estados default, selected, pressed, disabled, loading, error. Diseño orientado a tareas: registrar en pocos toques, evitar dashboards saturados.
