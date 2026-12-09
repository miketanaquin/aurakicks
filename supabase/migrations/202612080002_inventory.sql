create function public.admin_set_stock(p_id text,p_stock int) returns void language plpgsql security definer set search_path='' as $$
begin
 if not public.is_admin() then raise exception 'forbidden'; end if;
 update public.product_variants set stock=p_stock where id=p_id and p_stock>=reserved;
 if not found then raise exception 'invalid stock'; end if;
end $$;
revoke execute on function public.admin_set_stock(text,int) from public,anon;
grant execute on function public.admin_set_stock(text,int) to authenticated;
