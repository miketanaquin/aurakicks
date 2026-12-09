create function public.public_catalog_sales() returns table(product_id text,sold bigint)
 language sql stable security definer set search_path='' as $$
 select v.product_id,sum(line.quantity) as sold
 from public.order_items as line
 join public.orders as o on o.id=line.order_id
 join public.product_variants as v on v.id=line.variant_id
 join public.products as product on product.id=v.product_id and product.active
 where o.status in ('confirmed','processing','shipped','delivered')
 group by v.product_id
$$;
revoke execute on function public.public_catalog_sales() from public;
grant execute on function public.public_catalog_sales() to anon,authenticated;
