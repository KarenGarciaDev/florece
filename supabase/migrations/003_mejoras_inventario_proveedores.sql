-- Ejecutar después de 001 y 002. Se puede repetir sin error.

-- Proveedores: día de visita y monto pendiente (en centavos enteros).
alter table public.proveedores
  add column if not exists dia_visita text not null default '',
  add column if not exists monto_pagar_cents bigint not null default 0 check (monto_pagar_cents >= 0);

-- Inventario: fecha del último ingreso (ya existe desde 001; se asegura por si falta).
alter table public.inventario
  add column if not exists updated_at timestamptz not null default now();
