-- Cambios de diciembre 2026: marcas, categorías nuevas y STOCK por producto.
-- Ejecutar una vez en Supabase → SQL Editor → New query → pegar todo → Run.
-- Se puede ejecutar más de una vez sin problema.

-- 1. Categorías Cestería y Cerería ------------------------------------------
insert into categories (id, name, is_bulky, position) values
  ('cesteria', 'Cestería', false, 6),
  ('cereria',  'Cerería',  false, 7)
on conflict (id) do nothing;

-- 2. Marca de cada producto -------------------------------------------------
alter table items add column if not exists brand text;

-- 3. Stock --------------------------------------------------------------------
-- items.stock: unidades que hay en la tienda.
-- Mientras alguien paga, sus unidades quedan apartadas 35 minutos (orders.hold_until).
-- Al cobrar, se restan del stock. Si el stock llega a 0, el producto sale como agotado.
alter table items add column if not exists stock int not null default 1;
do $$ begin
  alter table items add constraint items_stock_check check (stock >= 0);
exception when duplicate_object then null; end $$;

alter table order_items add column if not exists quantity int not null default 1;
do $$ begin
  alter table order_items add constraint order_items_quantity_check check (quantity > 0);
exception when duplicate_object then null; end $$;

alter table orders add column if not exists hold_until timestamptz;

-- Las reservas del sistema anterior (una pieza = una unidad) se liberan.
update items set status = 'disponible', reserved_until = null where status = 'reservado';
-- Lo que ya estaba vendido queda con 0 unidades.
update items set stock = 0 where status = 'vendido' and stock <> 0;

-- Unidades apartadas ahora mismo por pagos en curso.
create or replace function held_units(p_item uuid)
returns int language sql stable security definer set search_path = public as $$
  select coalesce(sum(oi.quantity), 0)::int
    from order_items oi join orders o on o.id = oi.order_id
   where oi.item_id = p_item and o.status = 'pendiente' and o.hold_until > now();
$$;

-- 4. Catálogo público con marca y unidades disponibles ----------------------
create or replace view catalog with (security_invoker = false) as
select
  i.id, i.ref, i.title, i.category_id, i.price_cents, i.was_price_cents, i.condition,
  i.dimensions, i.material, i.era, i.description, i.created_at, i.sold_at,
  case
    when i.status = 'disponible' and i.stock - held_units(i.id) <= 0 and i.stock > 0 then 'reservado'
    when i.status = 'disponible' and i.stock <= 0 then 'vendido'
    when i.status = 'reservado' and i.reserved_until < now() then 'disponible'
    else i.status::text
  end as status,
  coalesce(
    (select json_agg(json_build_object('path', p.path, 'alt', p.alt) order by p.position)
       from item_photos p where p.item_id = i.id),
    '[]'::json
  ) as photos,
  i.brand,
  greatest(i.stock - held_units(i.id), 0) as stock
from items i
where i.status <> 'borrador'
  and (i.status <> 'vendido' or i.sold_at > now() - interval '60 days');

grant select on catalog to anon, authenticated;

-- 5. Apartar unidades al empezar el pago ------------------------------------
-- p_lines: [{"id": "<uuid>", "qty": 2}, …]
-- Aparta todo o nada. Devuelve los productos apartados (vacío si falta stock).
create or replace function reserve_stock(p_order uuid, p_lines jsonb, p_minutes int default 35)
returns setof items language plpgsql security definer set search_path = public as $$
declare
  l record;
  it items;
begin
  -- Bloquear los productos en orden fijo para que dos pagos a la vez no se pisen.
  perform 1 from items
   where id in (select (x->>'id')::uuid from jsonb_array_elements(p_lines) x)
   order by id for update;

  for l in select (x->>'id')::uuid as id, (x->>'qty')::int as qty from jsonb_array_elements(p_lines) x loop
    select * into it from items where id = l.id;
    if not found or it.status <> 'disponible' or l.qty < 1 or it.stock - held_units(l.id) < l.qty then
      return;  -- falta stock de algún producto: no se aparta nada
    end if;
  end loop;

  insert into order_items (order_id, item_id, title, price_cents, quantity)
  select p_order, i.id, i.title, i.price_cents, (x->>'qty')::int
    from jsonb_array_elements(p_lines) x join items i on i.id = (x->>'id')::uuid;

  update orders set hold_until = now() + make_interval(mins => p_minutes) where id = p_order;

  return query select * from items where id in (select (x->>'id')::uuid from jsonb_array_elements(p_lines) x);
end $$;

-- 6. Cobro completado: pedido pagado y stock descontado (solo una vez) -------
create or replace function complete_order(p_order uuid)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  update orders set status = 'pagado', paid_at = now(), hold_until = null
   where id = p_order and status = 'pendiente';
  if not found then return false; end if;

  update items i
     set stock = greatest(i.stock - oi.quantity, 0),
         status = case when i.stock - oi.quantity <= 0 and i.status = 'disponible' then 'vendido'::item_status else i.status end,
         sold_at = case when i.stock - oi.quantity <= 0 then now() else i.sold_at end
    from order_items oi
   where oi.order_id = p_order and oi.item_id = i.id;
  return true;
end $$;

-- held_units la usa el catálogo público, así que se deja ejecutable (solo devuelve un número).
revoke execute on function reserve_stock(uuid, jsonb, int) from public, anon, authenticated;
revoke execute on function complete_order(uuid) from public, anon, authenticated;
