-- Ejecutar después de 001. Se puede repetir sin error.

-- Foto y nombre públicos del perfil.
alter table public.tiktok_extracciones
  add column if not exists nombre_mostrado text,
  add column if not exists avatar_url text;

-- Último Big Five estimado de cada negocio.
create table if not exists public.perfiles_big_five (
  negocio_id uuid primary key references public.negocios (id) on delete cascade,
  extraccion_id uuid references public.tiktok_extracciones (id) on delete set null,
  origen text not null check (origen = 'estimado'),
  puntajes jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.perfiles_big_five enable row level security;
drop policy if exists perfiles_big_five_propios on public.perfiles_big_five;
create policy perfiles_big_five_propios on public.perfiles_big_five for all to authenticated
  using (exists (select 1 from public.negocios n where n.id = negocio_id and n.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.negocios n where n.id = negocio_id and n.owner_id = (select auth.uid())));

create or replace function public.guardar_extraccion_tiktok(p jsonb) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  nueva uuid;
  negocio uuid := (p->>'negocio_id')::uuid;
begin
  insert into public.tiktok_extracciones (
    negocio_id, username, estado, modo, motivo, fuente, seguidores, seguidos, me_gusta_perfil,
    publicaciones_totales, videos_extraidos, comentarios_extraidos, duracion_ms, tipos_de_dato,
    datos_crudos, big_five, capturado_el, nombre_mostrado, avatar_url)
  values (
    negocio, p->>'username', p->>'estado', p->>'modo', p->>'motivo', p->>'fuente',
    (p->'perfil'->>'seguidores')::bigint, (p->'perfil'->>'seguidos')::bigint,
    (p->'perfil'->>'me_gusta')::bigint, (p->'perfil'->>'publicaciones')::bigint,
    (p->'metricas_3v'->>'videos')::integer, (p->'metricas_3v'->>'comentarios')::integer,
    (p->'metricas_3v'->>'duracion_ms')::integer, p->'metricas_3v'->'tipos_de_dato',
    p->'datos_crudos', nullif(p->'big_five', 'null'::jsonb), (p->>'capturado_el')::timestamptz,
    p->'perfil'->>'nombre', p->'perfil'->>'avatar_url')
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
    insert into public.perfiles_big_five (negocio_id, extraccion_id, origen, puntajes, updated_at)
    values (negocio, nueva, 'estimado', p->'big_five'->'puntajes', now())
    on conflict (negocio_id) do update
      set extraccion_id = excluded.extraccion_id, puntajes = excluded.puntajes, updated_at = now();
  end if;
  return nueva;
end $$;

