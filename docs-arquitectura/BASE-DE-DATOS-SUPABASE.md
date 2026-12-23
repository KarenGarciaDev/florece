# Base de datos: Supabase / PostgreSQL

> FLORECE **v1.0.0**. Resumen general, enlaces y puesta en marcha en el [README](../README.md).

## 1. Visión general

Supabase ofrece PostgreSQL, autenticación y una API REST. La app usa `supabase-js`; el servidor Python usa la API REST con la sesión del usuario.

| Migración | Contenido |
|---|---|
| `supabase/migrations/001_initial_schema.sql` | 8 tablas base, índices, políticas RLS y la función `guardar_extraccion_tiktok` |
| `supabase/migrations/002_precio_inventario.sql` | Columna `inventario.precio_cents` |
| `supabase/migrations/003_mejoras_inventario_proveedores.sql` | `proveedores.dia_visita` y `monto_pagar_cents`; fecha de ingreso en `inventario.updated_at` |
| `supabase/migrations/004_servicios_catalogo.sql` | `inventario.es_servicio` y `negocios.tipo_negocio_otro` |
| `supabase/migrations/005_perfil_tiktok.sql` | Avatar y nombre en `tiktok_extracciones`; tabla `perfiles_big_five` |

| `supabase/migrations/006_recuperacion_negocio.sql` | Tabla `codigos_recuperacion` y funciones de recuperación |

Se ejecutan en ese orden. En total quedan **10 tablas**. De la 003 en adelante se pueden repetir sin error.

## 2. Diagrama Entidad-Relación

```mermaid
erDiagram
  AUTH_USERS ||--o{ NEGOCIOS : posee
  NEGOCIOS ||--o{ VENTAS : registra
  NEGOCIOS ||--o{ GASTOS : registra
  NEGOCIOS ||--o{ INVENTARIO : tiene
  NEGOCIOS ||--o{ PROVEEDORES : contacta
  NEGOCIOS ||--o{ AUDITORIAS_BENFORD : audita
  NEGOCIOS ||--o{ TIKTOK_EXTRACCIONES : analiza
  TIKTOK_EXTRACCIONES ||--o{ TIKTOK_VIDEOS : contiene
  NEGOCIOS ||--o| PERFILES_BIG_FIVE : resume
  NEGOCIOS ||--o| CODIGOS_RECUPERACION : protege

  PERFILES_BIG_FIVE {
    uuid negocio_id PK
    uuid extraccion_id FK
    text origen
    jsonb puntajes
    timestamptz updated_at
  }
  CODIGOS_RECUPERACION {
    uuid negocio_id PK
    text codigo_hash
    timestamptz created_at
  }

  AUTH_USERS {
    uuid id PK
  }
  NEGOCIOS {
    uuid id PK
    uuid owner_id FK
    text business_name
    text business_type
    text tipo_negocio_otro "nullable"
    boolean accepted_terms
    text tiktok_username "nullable"
    jsonb big_five "nullable"
    timestamptz created_at
  }
  VENTAS {
    uuid id PK
    uuid negocio_id FK
    text concepto
    integer cantidad
    bigint total_cents
    timestamptz created_at
  }
  GASTOS {
    uuid id PK
    uuid negocio_id FK
    text concepto
    bigint total_cents
    timestamptz created_at
  }
  INVENTARIO {
    uuid id PK
    uuid negocio_id FK
    text nombre
    text categoria
    numeric cantidad
    text unidad
    numeric minimo
    bigint precio_cents "nullable"
    boolean es_servicio
    timestamptz updated_at
  }
  PROVEEDORES {
    uuid id PK
    uuid negocio_id FK
    text nombre
    text insumo
    text telefono
    text dia_visita
    bigint monto_pagar_cents
    text notas
    timestamptz created_at
  }
  AUDITORIAS_BENFORD {
    uuid id PK
    uuid negocio_id FK
    text fuente
    integer muestra
    jsonb observada
    numeric chi_cuadrado
    numeric desviacion_media
    text veredicto
    timestamptz created_at
  }
  TIKTOK_EXTRACCIONES {
    uuid id PK
    uuid negocio_id FK
    text username
    text estado
    text modo
    text motivo "nullable"
    text fuente
    bigint seguidores
    bigint seguidos
    bigint me_gusta_perfil
    bigint publicaciones_totales
    integer videos_extraidos
    integer comentarios_extraidos
    integer duracion_ms
    jsonb tipos_de_dato
    jsonb datos_crudos
    text nombre_mostrado "nullable"
    text avatar_url "nullable"
    jsonb big_five
    timestamptz capturado_el
    timestamptz created_at
  }
  TIKTOK_VIDEOS {
    uuid id PK
    uuid extraccion_id FK
    uuid negocio_id FK
    text video_id
    text url
    text descripcion
    bigint vistas
    bigint me_gusta
    bigint comentarios
    bigint guardados
    bigint compartidos
    jsonb hashtags
    jsonb textos_comentarios
  }
```

`ventas` no tiene clave foránea hacia `inventario`: guarda el nombre del producto en `concepto`, de modo que el historial no cambia si el producto se renombra.

## 3. Reglas en la propia base

| Regla | Dónde |
|---|---|
| Tipo de negocio dentro de una lista | `check (business_type in (...))` |
| Términos: `NOT NULL DEFAULT FALSE` | `negocios.accepted_terms` (el dominio además exige `true`) |
| TikTok opcional | `tiktok_username` admite nulo |
| Montos positivos en centavos | `total_cents bigint check (> 0)`, `precio_cents` |
| Cantidades no negativas | `inventario.cantidad`, `minimo` |
| Deuda con proveedor no negativa | `proveedores.monto_pagar_cents` |
| Veredictos y fuentes cerrados | `auditorias_benford` |
| Un video no se repite por captura | `unique (extraccion_id, video_id)` |
| Un video pertenece al mismo negocio que su captura | FK compuesta `(extraccion_id, negocio_id)` |
| Borrado en cascada | Todas las tablas hijas |

## 4. Row Level Security (RLS)

La clave `anon` es pública: viaja dentro de la app. Lo que protege los datos es **RLS**, que filtra cada fila dentro de la base. Está activo en las 10 tablas; `codigos_recuperacion` no tiene políticas, así que solo la tocan las funciones de la migración 006.

```sql
-- negocios: solo el dueño
using (owner_id = (select auth.uid()))
with check (owner_id = (select auth.uid()))

-- tablas hijas: solo filas de un negocio propio
using (exists (select 1 from public.negocios n
               where n.id = negocio_id and n.owner_id = (select auth.uid())))
```

- `using` controla qué filas se pueden leer, modificar o borrar.
- `with check` controla qué filas se pueden insertar o dejar tras un cambio.
- `(select auth.uid())` se evalúa una vez por consulta, no una vez por fila.

La app inicia una **sesión anónima** (hay que activar *Anonymous sign-ins*): cada instalación tiene su propio `auth.uid()` y solo ve sus datos. La app no cierra esa sesión: un mismo usuario puede tener varios negocios y cambiar entre ellos. Cuál está activo se guarda en el dispositivo. Si se borran los datos del navegador o la app, la sesión se pierde y los datos se traen con el código de recuperación (sección 5).

## 5. Funciones

### Guardado de TikTok

`guardar_extraccion_tiktok(p jsonb)` hace en una sola transacción:

1. Inserta la captura en `tiktok_extracciones`.
2. Inserta sus videos en `tiktok_videos`.
3. Si hay una estimación nueva, actualiza `negocios.big_five` y `perfiles_big_five` (desde la migración 005).

Es `security invoker` (se aplican las políticas RLS de quien llama), usa `search_path = ''` y solo el rol `authenticated` puede ejecutarla.

### Recuperación por nombre y código

```mermaid
sequenceDiagram
  participant A as App (equipo nuevo)
  participant DB as Supabase
  A->>DB: sesión anónima
  A->>DB: rpc recuperar_negocio(nombre, código)
  DB->>DB: compara la huella del código y el nombre normalizado
  alt coinciden
    DB->>DB: negocios.owner_id = auth.uid()
    DB-->>A: id del negocio
    A->>DB: consultas normales (RLS ya muestra todo)
  else no coinciden
    DB-->>A: null
  end
```

| Función | Quién | Qué hace |
|---|---|---|
| `crear_codigo_recuperacion(uuid)` | El dueño | Genera 12 caracteres, guarda solo su SHA-256 y reemplaza el anterior |
| `recuperar_negocio(nombre, código)` | Sesión autenticada | Traslada el negocio a quien llama |

- El nombre se compara sin distinguir mayúsculas ni espacios; las tildes sí cuentan.
- Son `security definer` con `search_path = ''`, porque deben saltar RLS de forma controlada; `anon` no puede ejecutarlas.
- Todos los datos (ventas, gastos, inventario, proveedores y TikTok) siguen al negocio porque sus políticas miran al dueño.
- Es un **traslado**: el equipo anterior deja de ver ese negocio. El código sigue sirviendo hasta crear otro.

## 6. Mappers: `toDomain` y `toPersistence`

`src/infrastructure/database/supabase/mappers.ts` traduce entre las filas y las entidades, para que el dominio no conozca nombres de columnas.

```ts
export const VentaMapper = {
  toDomain: (r) => Venta.crear({ id: r.id, concepto: r.concepto, cantidad: r.cantidad,
    total: Dinero.deCentavos(Number(r.total_cents)), fecha: new Date(r.created_at) }),
  toPersistence: (negocioId, v) => ({ id: v.id, negocio_id: negocioId, concepto: v.concepto,
    cantidad: v.cantidad, total_cents: v.total.centavos, created_at: v.fecha.toISOString() }),
};
```

| Dominio | Base |
|---|---|
| `nombre`, `tipoNegocio` | `business_name`, `business_type` |
| `aceptoTerminos`, `perfilTikTok` | `accepted_terms`, `tiktok_username` |
| `total: Dinero` | `total_cents: bigint` |
| `esServicio`, `tipoPersonalizado` | `es_servicio`, `tipo_negocio_otro` |
| `fecha: Date` | `created_at: timestamptz` |

Como `toDomain` usa `crear(...)`, una fila inválida produce un error en lugar de un objeto corrupto.

## 7. Respaldo local

```mermaid
flowchart TD
  Q{"¿Existen EXPO_PUBLIC_SUPABASE_URL<br/>y ANON_KEY?"}
  Q -->|No| L["Repositorios locales<br/>AsyncStorage"]
  Q -->|Sí| S["Repositorios Supabase"]
  S --> E["Capturas de TikTok:<br/>Supabase y copia local"]
```

| Situación | Comportamiento |
|---|---|
| Sin `.env` | Todo se guarda en el teléfono y funciona sin conexión |
| Con Supabase y sin red | Ventas, gastos, inventario y proveedores **no** están disponibles; la última captura de TikTok sí, desde la copia local |

No hay sincronización entre ambos modos: los datos locales no se suben al configurar Supabase. El almacenamiento local usa las mismas filas que los mappers, con claves `florece:negocios`, `florece:ventas`, `florece:gastos`, etc.

Una diferencia: en Supabase cada cambio de auditoría añade una fila (queda historial); en local se conserva solo la última por fuente.

## 8. Privacidad

Los comentarios de TikTok son texto de terceros (se guardan sin autor). Si no se necesitan, conviene borrarlos.
