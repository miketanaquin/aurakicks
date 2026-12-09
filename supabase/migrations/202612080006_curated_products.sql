create function public.write_admin_product(
  p_product jsonb,
  p_variants jsonb,
  p_create_only boolean
) returns void language plpgsql set search_path='' as $$
declare
  prod text := p_product->>'id';
  brand_name text := p_product->>'brand';
  v jsonb;
  image_path text;
  position_index int := 0;
begin
  if p_create_only then
    insert into public.brands(name) values (brand_name) on conflict (name) do nothing;
  end if;

  insert into public.products(id,slug,brand,category,data)
  values (prod,p_product->>'slug',brand_name,p_product->>'category',p_product)
  on conflict (id) do update
    set slug=excluded.slug,brand=excluded.brand,category=excluded.category,data=excluded.data
    where not p_create_only;
  if not found then
    raise exception using errcode='23505', message='curated_product_exists';
  end if;

  delete from public.product_images where product_id=prod;
  for image_path in select jsonb_array_elements_text(p_product->'images') loop
    insert into public.product_images(product_id,path,position) values (prod,image_path,position_index);
    position_index := position_index+1;
  end loop;
  for v in select value from jsonb_array_elements(p_variants) loop
    insert into public.product_variants(id,product_id,size,stock)
      values (prod||'-'||(v->>'size'),prod,v->>'size',(v->>'stock')::int)
    on conflict (product_id,size) do update set stock=excluded.stock;
  end loop;
end $$;

create or replace function public.admin_save_product(p_product jsonb,p_variants jsonb)
returns void language plpgsql security definer set search_path='' as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  if p_product->>'id' like 'ak-kdb-%'
    and not exists (select 1 from public.products where id=p_product->>'id') then
    raise exception 'curated_product_requires_verified_publish';
  end if;
  perform public.write_admin_product(p_product,p_variants,false);
end $$;

create function public.admin_publish_kicksdb_product(
  p_admin uuid,
  p_product jsonb,
  p_variants jsonb
) returns void language plpgsql security definer set search_path='' as $$
begin
  if not exists (select 1 from public.admin_users where user_id=p_admin) then
    raise exception 'forbidden';
  end if;
  if coalesce(p_product->>'id','') !~ '^ak-kdb-[0-9a-f]{64}$' then
    raise exception 'invalid_curated_product_id';
  end if;
  perform public.write_admin_product(p_product,p_variants,true);
end $$;

revoke all on function public.write_admin_product(jsonb,jsonb,boolean) from public,anon,authenticated,service_role;
revoke all on function public.admin_publish_kicksdb_product(uuid,jsonb,jsonb) from public,anon,authenticated;
grant execute on function public.admin_publish_kicksdb_product(uuid,jsonb,jsonb) to service_role;

create policy curated_product_publish on public.products
  as restrictive for insert to authenticated
  with check (id not like 'ak-kdb-%');
