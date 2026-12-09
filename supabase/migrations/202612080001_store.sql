create extension if not exists pgcrypto;
create table public.profiles (
 id uuid primary key references auth.users on delete cascade,
 display_name text not null default '' check (length(display_name) <= 80),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.admin_users (user_id uuid primary key references auth.users on delete cascade, created_at timestamptz not null default now());
create table public.brands (name text primary key check(length(name) between 1 and 80), created_at timestamptz not null default now());
create table public.categories (name text primary key check(length(name) between 1 and 80), created_at timestamptz not null default now());
create table public.products (
 id text primary key, slug text unique not null, brand text not null references public.brands, category text not null references public.categories,
 active boolean not null default true, data jsonb not null,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 check(data->>'id' = id and data->>'slug' = slug and data->>'brand' = brand and data->>'category' = category),
 check(((data->>'price')::integer between 1 and 5000000) is true)
);
create index products_active_idx on public.products (active,id);
create index products_brand_idx on public.products (brand);
create index products_category_idx on public.products (category);
create table public.product_images (
 id bigint generated always as identity primary key, product_id text not null references public.products on delete cascade,
 path text not null check((path like '/assets/%' or path ~ '^/api/product-image/[0-9a-f-]{36}[.]webp$') and path not like '%..%'), position integer not null check(position >= 0),
 created_at timestamptz not null default now(), unique(product_id,position), unique(product_id,path)
);
create table public.product_variants (
 id text primary key, product_id text not null references public.products on delete cascade, size text not null,
 stock integer not null check(stock between 0 and 10000), reserved integer not null default 0 check(reserved between 0 and stock),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(product_id,size)
);
create table public.wishlists (
 user_id uuid not null references auth.users on delete cascade, product_id text not null references public.products on delete cascade,
 created_at timestamptz not null default now(), primary key(user_id,product_id)
);
create table public.addresses (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users on delete cascade, data jsonb not null,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index addresses_user_idx on public.addresses (user_id);
create table public.orders (
 id uuid primary key default gen_random_uuid(), user_id uuid references auth.users on delete set null, actor text not null, request_key uuid not null,
 status text not null check(status in ('pending','confirmed','processing','shipped','delivered','cancelled','expired')),
 address jsonb not null, shipping_method text not null check(shipping_method in ('standard','express')),
 subtotal integer not null default 0 check(subtotal >= 0), shipping integer not null default 0 check(shipping >= 0),
 total integer generated always as (subtotal + shipping) stored, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 unique(actor,request_key)
);
create index orders_user_idx on public.orders (user_id,created_at desc);
create index orders_status_idx on public.orders (status,created_at desc);
create table public.order_items (
 order_id uuid not null references public.orders on delete cascade, variant_id text not null references public.product_variants,
 name text not null, size text not null, quantity integer not null check(quantity between 1 and 10), price integer not null check(price > 0),
 primary key(order_id,variant_id)
);
create table public.payments (
 order_id uuid primary key references public.orders on delete cascade,
 mode text not null check(mode in ('mock','stripe')), status text not null check(status in ('pending','paid','expired','cancelled')),
 stripe_session text unique, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.discounts (
 code text primary key, percentage integer not null check(percentage between 1 and 90), active boolean not null default false,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.stripe_events (id text primary key, received_at timestamptz not null default now());
create table public.rate_limits (id text primary key, hits int not null, expires timestamptz not null);

create function public.is_admin() returns boolean language sql stable security definer set search_path='' as $$
 select exists (select 1 from public.admin_users where user_id=auth.uid())
$$;
create function public.create_profile() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.profiles (id,display_name) values(new.id,left(coalesce(new.raw_user_meta_data->>'name',''),80)) on conflict do nothing;
 return new;
end $$;
create trigger create_profile after insert on auth.users for each row execute function public.create_profile();
insert into public.profiles(id) select id from auth.users on conflict do nothing;
create function public.set_updated_at() returns trigger language plpgsql set search_path='' as $$
begin new.updated_at = now(); return new; end $$;
do $$
declare name text;
begin
 foreach name in array array['profiles','products','product_variants','addresses','orders','payments','discounts'] loop
  execute format('create trigger update_timestamp before update on public.%I for each row execute function public.set_updated_at()', name);
 end loop;
 foreach name in array array['profiles','admin_users','brands','categories','products','product_images','product_variants','wishlists','addresses','orders','order_items','payments','discounts','stripe_events','rate_limits'] loop
  execute format('alter table public.%I enable row level security', name);
 end loop;
end $$;
revoke all on public.profiles,public.admin_users,public.brands,public.categories,public.products,public.product_images,public.product_variants,public.wishlists,public.addresses,public.orders,public.order_items,public.payments,public.discounts,public.stripe_events,public.rate_limits from anon,authenticated;
grant select on public.brands,public.categories,public.products,public.product_images,public.product_variants to anon,authenticated;
grant insert,update on public.brands,public.categories,public.products to authenticated;
grant select on public.profiles,public.orders,public.order_items,public.payments to authenticated;
grant update(display_name) on public.profiles to authenticated;
grant select,insert,update,delete on public.addresses,public.wishlists to authenticated;
grant all on public.profiles,public.admin_users,public.brands,public.categories,public.products,public.product_images,public.product_variants,public.wishlists,public.addresses,public.orders,public.order_items,public.payments,public.discounts,public.stripe_events,public.rate_limits to service_role;
grant usage,select on sequence public.product_images_id_seq to service_role;

create policy brand_read on public.brands for select using(true);
create policy category_read on public.categories for select using(true);
create policy active_product_read on public.products for select using(active or public.is_admin());
create policy image_read on public.product_images for select using(exists(select 1 from public.products where id=product_id));
create policy variant_read on public.product_variants for select using(exists(select 1 from public.products where id=product_id));
create policy brand_manage on public.brands for all to authenticated using(public.is_admin()) with check(public.is_admin());
create policy category_manage on public.categories for all to authenticated using(public.is_admin()) with check(public.is_admin());
create policy product_manage on public.products for all to authenticated using(public.is_admin()) with check(public.is_admin());
create policy profile_read on public.profiles for select to authenticated using(id=auth.uid() or public.is_admin());
create policy profile_update on public.profiles for update to authenticated using(id=auth.uid()) with check(id=auth.uid());
create policy address_owner on public.addresses for all to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
create policy wishlist_owner on public.wishlists for all to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
create policy order_read on public.orders for select to authenticated using(user_id=auth.uid() or public.is_admin());
create policy line_read on public.order_items for select to authenticated using(exists(select 1 from public.orders where id=order_id));
create policy payment_read on public.payments for select to authenticated using(exists(select 1 from public.orders where id=order_id));

create function public.take_rate_limit(bucket text, max_hits int) returns boolean language plpgsql security definer set search_path='' as $$
declare count int;
begin
 delete from public.rate_limits where expires < now()-interval '5 minutes';
 insert into public.rate_limits as r values(bucket,1,now()+interval '1 minute') on conflict(id) do update
 set hits=case when r.expires<=now() then 1 else r.hits+1 end,
 expires=case when r.expires<=now() then excluded.expires else r.expires end returning hits into count;
 return count<=max_hits;
end $$;

create function public.place_order(p_actor text,p_user uuid,p_key uuid,p_items jsonb,p_address jsonb,p_method text,p_mode text)
 returns uuid language plpgsql security definer set search_path='' as $$
declare order_key uuid; row record; qty int; subtotal_amount int := 0; matched int := 0; expected int;
begin
 if p_actor is null or p_method not in ('standard','express') or p_mode not in ('mock','stripe') then raise exception 'invalid checkout'; end if;
 perform pg_advisory_xact_lock(hashtextextended(p_actor || ':' || p_key::text,0));
 select id into order_key from public.orders where actor=p_actor and request_key=p_key;
 if found then return order_key; end if;
 expected := jsonb_array_length(p_items);
 if expected not between 1 and 30 then raise exception 'invalid basket'; end if;
 insert into public.orders(user_id,actor,request_key,status,address,shipping_method) values
  (p_user,p_actor,p_key,case when p_mode='mock' then 'confirmed' else 'pending' end,p_address,p_method) returning id into order_key;
 for row in select v.*, p.data, item->>'quantity' as requested
  from jsonb_array_elements(p_items) item join public.product_variants v on v.id=item->>'variantId'
   join public.products p on p.id=v.product_id and p.active order by v.id for update of v
 loop
  matched := matched+1;
  qty := row.requested::int;
  if qty not between 1 and 10 or row.stock-row.reserved<qty then raise exception 'stock_unavailable' using errcode='P0001'; end if;
  if p_mode='mock' then update public.product_variants set stock=stock-qty where id=row.id;
  else update public.product_variants set reserved=reserved+qty where id=row.id; end if;
  insert into public.order_items values(order_key,row.id,row.data->>'name',row.size,qty,(row.data->>'price')::int);
  subtotal_amount := subtotal_amount + qty*(row.data->>'price')::int;
 end loop;
 if matched<>expected then raise exception 'stock_unavailable' using errcode='P0001'; end if;
 update public.orders set subtotal=subtotal_amount,shipping=case when p_method='express' then 30000 when subtotal_amount>=600000 then 0 else 15000 end where id=order_key;
 insert into public.payments(order_id,mode,status) values(order_key,p_mode,case when p_mode='mock' then 'paid' else 'pending' end);
 return order_key;
end $$;

create function public.attach_stripe_session(p_order uuid,p_session text) returns boolean language plpgsql security definer set search_path='' as $$
begin
 update public.payments set stripe_session=p_session where order_id=p_order and mode='stripe' and (stripe_session is null or stripe_session=p_session);
 return found;
end $$;

create function public.apply_stripe_event(p_event text,p_order uuid,p_session text,p_status text,p_amount int,p_currency text)
returns void language plpgsql security definer set search_path='' as $$
declare current_order public.orders%rowtype; payment public.payments%rowtype; line record;
begin
 if p_status not in ('paid','expired') then raise exception 'invalid payment state'; end if;
 select * into current_order from public.orders where id=p_order for update;
 if not found then raise exception 'unknown order'; end if;
 select * into payment from public.payments where order_id=p_order for update;
 if not found or payment.mode<>'stripe' or (payment.stripe_session is not null and payment.stripe_session<>p_session)
  or p_currency is distinct from 'php' or p_amount is distinct from current_order.total then raise exception 'invalid payment'; end if;
 insert into public.stripe_events(id) values(p_event) on conflict do nothing;
 if not found or current_order.status<>'pending' then return; end if;
 for line in select * from public.order_items where order_id=p_order order by variant_id loop
  update public.product_variants set reserved=reserved-line.quantity,
   stock=stock-case when p_status='paid' then line.quantity else 0 end where id=line.variant_id;
 end loop;
 update public.payments set stripe_session=p_session,status=p_status where order_id=p_order;
 update public.orders set status=case when p_status='paid' then 'confirmed' else 'expired' end where id=p_order;
end $$;

create function public.admin_order_status(p_order uuid,p_next text) returns void language plpgsql security definer set search_path='' as $$
declare old_state text; payment_mode text; line record;
begin
 if not public.is_admin() then raise exception 'forbidden'; end if;
 select status into old_state from public.orders where id=p_order for update;
 select mode into payment_mode from public.payments where order_id=p_order;
 if not coalesce((old_state='confirmed' and p_next='processing') or (old_state='processing' and p_next='shipped') or
  (old_state='shipped' and p_next='delivered') or (payment_mode='mock' and old_state in ('confirmed','processing') and p_next='cancelled'),false)
  then raise exception 'invalid order transition'; end if;
 if p_next='cancelled' then
  for line in select * from public.order_items where order_id=p_order order by variant_id loop
   update public.product_variants set stock=stock+line.quantity where id=line.variant_id;
  end loop;
  update public.payments set status='cancelled' where order_id=p_order;
 end if;
 update public.orders set status=p_next where id=p_order;
end $$;

create function public.admin_save_product(p_product jsonb,p_variants jsonb) returns void language plpgsql security definer set search_path='' as $$
declare prod text := p_product->>'id'; v jsonb; image_path text; position_index int := 0;
begin
 if not public.is_admin() then raise exception 'forbidden'; end if;
 insert into public.products(id,slug,brand,category,data) values(prod,p_product->>'slug',p_product->>'brand',p_product->>'category',p_product)
 on conflict(id) do update set slug=excluded.slug,brand=excluded.brand,category=excluded.category,data=excluded.data;
 delete from public.product_images where product_id=prod;
 for image_path in select jsonb_array_elements_text(p_product->'images') loop
  insert into public.product_images(product_id,path,position) values(prod,image_path,position_index);
  position_index := position_index+1;
 end loop;
 for v in select value from jsonb_array_elements(p_variants) loop
  insert into public.product_variants(id,product_id,size,stock) values(prod||'-'||(v->>'size'),prod,v->>'size',(v->>'stock')::int)
  on conflict(product_id,size) do update set stock=excluded.stock;
 end loop;
end $$;

revoke execute on function public.create_profile(),public.set_updated_at() from public,anon,authenticated;
revoke execute on function public.is_admin(),public.admin_order_status(uuid,text),public.admin_save_product(jsonb,jsonb) from public;
grant execute on function public.is_admin() to anon,authenticated;
grant execute on function public.admin_order_status(uuid,text),public.admin_save_product(jsonb,jsonb) to authenticated;
revoke execute on function public.take_rate_limit(text,int),public.place_order(text,uuid,uuid,jsonb,jsonb,text,text),
 public.attach_stripe_session(uuid,text),public.apply_stripe_event(text,uuid,text,text,int,text) from public,anon,authenticated;
grant execute on function public.take_rate_limit(text,int),public.place_order(text,uuid,uuid,jsonb,jsonb,text,text),
 public.attach_stripe_session(uuid,text),public.apply_stripe_event(text,uuid,text,text,int,text) to service_role;
