# Módulos y capacidades del negocio

## Personalización
Configurar por conjuntos de categorías, ofertas, herramientas y metas. Las categorías pueden coexistir. Las capacidades habilitadas son la unión de capacidades compatibles, con preferencias explícitas; jamás destruir registros por ocultar una vista. No confundir perfil de empresa con identidad de usuario. El menú base permanece estable; variar tarjetas, campos y ejemplos, no duplicar la app.

| Rubro | Campos y módulos específicos |
|---|---|
| Cafetería/restaurante/comida | platos, recetas, ingredientes, unidades, consumibles/desechables, lotes/caducidad, producción y desperdicios |
| Ropa | talla, color, variante/SKU, existencias por variante, cambios/devoluciones; no mostrar caducidad de alimentos |
| Belleza/peluquería | servicios, citas si se activa, insumos y productos de venta si los ofrece |
| Comercio general | productos, SKU, stock, compras, mínimos |
| Servicios/otro | servicios, pedidos/citas si aplica; inventario opcional |
| Mixto | unión de tipos y capacidades; catálogo distingue producto/servicio, cada ítem tiene sus propios atributos |

Preguntas: categorías (comida/cafetería, restaurante, ropa, belleza, comercio/otros servicios según diseño), oferta (productos, servicios; ambas casillas válidas), herramientas (inventario, producción/perecederos, pedidos, citas), metas (vender más, reducir gastos, conseguir clientes, mejorar redes), redes (TikTok, Facebook, ninguna al omitir). El motor debe aceptar selección múltiple, no enviar al siguiente paso al pulsar una opción. Las preferencias pueden recomendar módulos, no crear datos ni inferir rasgos personales. Si el tipo no declara alimentos, desperdicio alimentario no se activa; preguntar por artículos perecederos solo si corresponde. 

## Contextos delimitados (propuesta)
| Contexto | Responsabilidad y reglas |
|---|---|
| Business/Profile | BusinessProfile, BusinessType, Capability, Preferences; identidad y configuración versionada |
| Sales | Sale, SaleLine, Payment, CatalogItem; precio/cantidad positivos, total calculado, confirmación idempotente, corrección auditada; no confundir unidades con clientes |
| Inventory | StockItem, StockMovement, Recipe, Batch, WasteRecord; entradas por compra, salidas por venta/producción/desperdicio; conversiones de unidad explícitas, alertas por mínimos; evitar stock negativo o pedir corrección |
| Expenses/Finance | Expense, Purchase, CashMovement; separar ingreso, gasto, costo de ventas, saldo de caja y utilidad; compras de stock no son doble gasto al reconocer costo de ventas |
| Orders/Appointments | Order, Appointment (si aplica); estado, fecha y cantidad; respetar cancelaciones y datos mínimos |
| Reporting | consultas sobre movimientos confirmados, período explícito, producto más vendido por unidades/ingresos (indicar criterio), gastos por categoría y tendencias; costo desconocido implica utilidad no disponible |
| Positioning | perfiles, publicaciones, métricas, snapshots, recomendaciones comerciales; cobertura y fuente |
| Assistant | interpretar intención por reglas o voz/texto; preparar comando, pedir confirmación, invocar caso de uso; lectura y sugerencias; sin acceso directo a BD para escribir |

Moneda USD en centavos/decimal exacto, sin floats para dinero. Ventas y gastos con fecha, zona horaria del negocio (Ecuador por defecto configurable). Descuentos/devoluciones si se implementan, auditar y recalcular. El producto más popular en redes no es necesariamente el más vendido.

## Ejemplos al usuario
- Venta: seleccionar producto/servicio con botones grandes, cantidad, precio y confirmar. Por voz: «vendí dos almuerzos a $3» → vista previa → confirmar → recibo/posibilidad de corregir.
- Inventario: tarjetas de insumos o tallas según rubro; alerta “Quedan 3 vasos; revisa tus compras”.
- Finanzas: “Vendiste $42 hoy. Ganancia estimada $12” solo si costos suficientes; si no, “Faltan costos para calcular tu ganancia”.
- Posicionamiento: “En 12 videos disponibles, las publicaciones sobre parrilladas recibieron más interacción. Prueba publicar una oferta y mide tus ventas”. No atribuir ventas a exposición sin datos.
