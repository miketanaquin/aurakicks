begin;

drop policy brand_manage on public.brands;
drop policy category_manage on public.categories;
drop policy product_manage on public.products;
drop policy curated_product_publish on public.products;
revoke insert, update on public.brands, public.categories, public.products from authenticated;

alter policy active_product_read on public.products using (active);
alter policy profile_read on public.profiles using (id = auth.uid());
alter policy order_read on public.orders using (user_id = auth.uid());

drop function public.admin_save_product(jsonb, jsonb);
drop function public.admin_publish_kicksdb_product(uuid, jsonb, jsonb);
drop function public.write_admin_product(jsonb, jsonb, boolean);
drop function public.admin_set_stock(text, integer);
drop function public.admin_order_status(uuid, text);
drop function public.is_admin();
drop table public.admin_users;

commit;
