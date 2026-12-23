-- Precio unitario de los productos, en centavos. Ejecutar después de 001.
alter table public.inventario add column precio_cents bigint check (precio_cents > 0);
