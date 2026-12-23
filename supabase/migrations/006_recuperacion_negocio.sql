-- Recuperar un negocio en otro dispositivo con su nombre y un código. Ejecutar después de 001.
-- Se puede repetir sin error.

-- Solo se guarda la huella del código. RLS activo y sin políticas: nadie lee la tabla.
create table if not exists public.codigos_recuperacion (
  negocio_id uuid primary key references public.negocios (id) on delete cascade,
  codigo_hash text not null,
  created_at timestamptz not null default now()
);
alter table public.codigos_recuperacion enable row level security;
revoke all on table public.codigos_recuperacion from anon, authenticated;

-- Genera un código nuevo (reemplaza el anterior). Solo para el dueño actual.
create or replace function public.crear_codigo_recuperacion(p_negocio uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare
  codigo text := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12));
begin
  if not exists (select 1 from public.negocios n where n.id = p_negocio and n.owner_id = (select auth.uid())) then
    raise exception 'Negocio no permitido';
  end if;
  insert into public.codigos_recuperacion (negocio_id, codigo_hash, created_at)
  values (p_negocio, encode(sha256(convert_to(codigo, 'UTF8')), 'hex'), now())
  on conflict (negocio_id) do update set codigo_hash = excluded.codigo_hash, created_at = now();
  return substr(codigo, 1, 4) || '-' || substr(codigo, 5, 4) || '-' || substr(codigo, 9, 4);
end $$;

-- Pasa el negocio a la sesión que llama si coinciden el nombre (sin mayúsculas
-- ni espacios) y el código. Todos sus datos lo siguen, porque RLS mira al dueño.
create or replace function public.recuperar_negocio(p_nombre text, p_codigo text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  encontrado uuid;
begin
  if (select auth.uid()) is null then
    raise exception 'Sesión requerida';
  end if;
  update public.negocios n
     set owner_id = (select auth.uid())
    from public.codigos_recuperacion c
   where c.negocio_id = n.id
     and c.codigo_hash = encode(sha256(convert_to(upper(regexp_replace(p_codigo, '[^0-9A-Fa-f]', '', 'g')), 'UTF8')), 'hex')
     and lower(regexp_replace(n.business_name, '\s+', '', 'g')) = lower(regexp_replace(p_nombre, '\s+', '', 'g'))
  returning n.id into encontrado;
  return encontrado;
end $$;

revoke execute on function public.crear_codigo_recuperacion(uuid) from public, anon;
revoke execute on function public.recuperar_negocio(text, text) from public, anon;
grant execute on function public.crear_codigo_recuperacion(uuid) to authenticated;
grant execute on function public.recuperar_negocio(text, text) to authenticated;
