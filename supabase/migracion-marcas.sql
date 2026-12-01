-- Marcas (diciembre 2026). Ejecutar una vez en Supabase → SQL Editor → New query → Run.
-- Añade la marca a las piezas y la publica en el catálogo de la web.

alter table items add column if not exists brand text;

create or replace view catalog with (security_invoker = false) as
select
  i.id, i.ref, i.title, i.category_id, i.price_cents, i.was_price_cents, i.condition,
  i.dimensions, i.material, i.era, i.description, i.created_at, i.sold_at,
  case
    when i.status = 'reservado' and i.reserved_until < now() then 'disponible'
    else i.status::text
  end as status,
  coalesce(
    (select json_agg(json_build_object('path', p.path, 'alt', p.alt) order by p.position)
       from item_photos p where p.item_id = i.id),
    '[]'::json
  ) as photos,
  i.brand
from items i
where i.status <> 'borrador'
  and (i.status <> 'vendido' or i.sold_at > now() - interval '60 days');

grant select on catalog to anon, authenticated;
