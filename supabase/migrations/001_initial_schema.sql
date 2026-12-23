-- FLORECE: esquema inicial. Requiere activar "Anonymous sign-ins" en Authentication.
create table public.negocios (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  business_name text not null check (length(trim(business_name)) > 0),
  business_type text not null check (business_type in ('belleza','comercio','comida','ropa','panaderia','cafeteria','otro')),
  accepted_terms boolean not null default false,
  tiktok_username text,
  big_five jsonb,
  created_at timestamptz not null default now()
);

create table public.ventas (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references public.negocios (id) on delete cascade,
  concepto text not null,
  cantidad integer not null check (cantidad > 0),
  total_cents bigint not null check (total_cents > 0),
  created_at timestamptz not null default now()
);

create table public.gastos (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references public.negocios (id) on delete cascade,
  concepto text not null,
  total_cents bigint not null check (total_cents > 0),
  created_at timestamptz not null default now()
);

create table public.inventario (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references public.negocios (id) on delete cascade,
  nombre text not null,
  categoria text not null check (categoria in ('materia_prima','producto')),
  cantidad numeric not null check (cantidad >= 0),
  unidad text not null default 'u',
  minimo numeric not null default 0 check (minimo >= 0),
  updated_at timestamptz not null default now()
);

create table public.auditorias_benford (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references public.negocios (id) on delete cascade,
  fuente text not null check (fuente in ('ventas','gastos','inventario')),
  muestra integer not null check (muestra >= 0),
  observada jsonb not null,
  chi_cuadrado numeric not null,
  desviacion_media numeric not null,
  veredicto text not null check (veredicto in ('muestra_insuficiente','conforme','revisar','anomalia')),
  created_at timestamptz not null default now()
);

create index on public.negocios (owner_id);
create index on public.ventas (negocio_id, created_at);
create index on public.gastos (negocio_id, created_at);
create index on public.inventario (negocio_id);
create index on public.auditorias_benford (negocio_id, created_at);

-- Row Level Security: cada usuario solo ve y modifica su propio negocio.
alter table public.negocios enable row level security;
create policy negocios_propios on public.negocios for all to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

do $$
declare tabla text;
begin
  foreach tabla in array array['ventas','gastos','inventario','auditorias_benford'] loop
    execute format('alter table public.%I enable row level security', tabla);
    execute format(
      'create policy %I on public.%I for all to authenticated
         using (exists (select 1 from public.negocios n where n.id = negocio_id and n.owner_id = (select auth.uid())))
         with check (exists (select 1 from public.negocios n where n.id = negocio_id and n.owner_id = (select auth.uid())))',
      tabla || '_propios', tabla);
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- TikTok: captura cruda y métricas (3V) previas al análisis Big Five.
-- Si ya habías ejecutado este archivo, ejecuta solo desde esta línea.
-- ---------------------------------------------------------------------------
create table public.tiktok_extracciones (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references public.negocios (id) on delete cascade,
  username text not null,
  estado text not null check (estado in ('completed','partial','verification_required','unavailable')),
  modo text not null check (modo in ('en_vivo','respaldo_csv','ninguno')),
  motivo text,
  fuente text not null,
  seguidores bigint,
  seguidos bigint,
  me_gusta_perfil bigint,
  publicaciones_totales bigint,
  videos_extraidos integer not null default 0,      -- volumen
  comentarios_extraidos integer not null default 0, -- volumen
  duracion_ms integer not null default 0,           -- velocidad
  tipos_de_dato jsonb not null default '[]',        -- variedad
  datos_crudos jsonb not null default '{}',
  big_five jsonb,                                   -- valor
  capturado_el timestamptz,
  created_at timestamptz not null default now(),
  unique (id, negocio_id)
);

create table public.tiktok_videos (
  id uuid primary key default gen_random_uuid(),
  extraccion_id uuid not null,
  negocio_id uuid not null,
  video_id text not null,
  url text not null,
  descripcion text not null default '',
  vistas bigint,
  me_gusta bigint,
  comentarios bigint,
  guardados bigint,
  compartidos bigint,
  hashtags jsonb not null default '[]',
  textos_comentarios jsonb not null default '[]',
  unique (extraccion_id, video_id),
  foreign key (extraccion_id, negocio_id)
    references public.tiktok_extracciones (id, negocio_id) on delete cascade
);

create index on public.tiktok_extracciones (negocio_id, created_at);
create index on public.tiktok_videos (negocio_id);

do $$
declare tabla text;
begin
  foreach tabla in array array['tiktok_extracciones','tiktok_videos'] loop
    execute format('alter table public.%I enable row level security', tabla);
    execute format(
      'create policy %I on public.%I for all to authenticated
         using (exists (select 1 from public.negocios n where n.id = negocio_id and n.owner_id = (select auth.uid())))
         with check (exists (select 1 from public.negocios n where n.id = negocio_id and n.owner_id = (select auth.uid())))',
      tabla || '_propios', tabla);
  end loop;
end $$;

-- Guarda extracción, videos y perfil en una transacción. security invoker: aplica RLS.
create function public.guardar_extraccion_tiktok(p jsonb) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  nueva uuid;
  negocio uuid := (p->>'negocio_id')::uuid;
begin
  insert into public.tiktok_extracciones (
    negocio_id, username, estado, modo, motivo, fuente, seguidores, seguidos, me_gusta_perfil,
    publicaciones_totales, videos_extraidos, comentarios_extraidos, duracion_ms, tipos_de_dato,
    datos_crudos, big_five, capturado_el)
  values (
    negocio, p->>'username', p->>'estado', p->>'modo', p->>'motivo', p->>'fuente',
    (p->'perfil'->>'seguidores')::bigint, (p->'perfil'->>'seguidos')::bigint,
    (p->'perfil'->>'me_gusta')::bigint, (p->'perfil'->>'publicaciones')::bigint,
    (p->'metricas_3v'->>'videos')::integer, (p->'metricas_3v'->>'comentarios')::integer,
    (p->'metricas_3v'->>'duracion_ms')::integer, p->'metricas_3v'->'tipos_de_dato',
    p->'datos_crudos', nullif(p->'big_five', 'null'::jsonb), (p->>'capturado_el')::timestamptz)
  returning id into nueva;

  insert into public.tiktok_videos (
    extraccion_id, negocio_id, video_id, url, descripcion, vistas, me_gusta, comentarios,
    guardados, compartidos, hashtags, textos_comentarios)
  select nueva, negocio, v.video_id, v.url, v.descripcion, v.vistas, v.me_gusta, v.comentarios,
         v.guardados, v.compartidos, v.hashtags, v.textos_comentarios
  from jsonb_to_recordset(p->'videos') as v(
    video_id text, url text, descripcion text, vistas bigint, me_gusta bigint, comentarios bigint,
    guardados bigint, compartidos bigint, hashtags jsonb, textos_comentarios jsonb);

  -- Sin estimación nueva se conserva el perfil anterior.
  if p->'big_five'->>'origen' = 'estimado' then
    update public.negocios set big_five = p->'big_five' where id = negocio;
  end if;
  return nueva;
end $$;

revoke execute on function public.guardar_extraccion_tiktok(jsonb) from public, anon;
grant execute on function public.guardar_extraccion_tiktok(jsonb) to authenticated;

-- ---------------------------------------------------------------------------
-- Proveedores. Si ya habías ejecutado este archivo, ejecuta solo desde esta línea.
-- ---------------------------------------------------------------------------
create table public.proveedores (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references public.negocios (id) on delete cascade,
  nombre text not null check (length(trim(nombre)) > 0),
  insumo text not null check (length(trim(insumo)) > 0),
  telefono text not null default '',
  notas text not null default '',
  created_at timestamptz not null default now()
);
create index on public.proveedores (negocio_id);
alter table public.proveedores enable row level security;
create policy proveedores_propios on public.proveedores for all to authenticated
  using (exists (select 1 from public.negocios n where n.id = negocio_id and n.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.negocios n where n.id = negocio_id and n.owner_id = (select auth.uid())));
