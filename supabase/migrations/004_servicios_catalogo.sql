-- Ejecutar después de 001, 002 y 003. Se puede repetir sin error.

-- Catálogo: los servicios (corte, manicure...) no llevan stock.
alter table public.inventario
  add column if not exists es_servicio boolean not null default false;

-- Nombre del rubro cuando el tipo de negocio es «otro».
alter table public.negocios
  add column if not exists tipo_negocio_otro text;
