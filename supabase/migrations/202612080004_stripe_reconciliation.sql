create function public.release_uncreated_stripe_order(p_order uuid) returns boolean language plpgsql security definer set search_path='' as $$
declare pending_order public.orders%rowtype; payment public.payments%rowtype; line record;
begin
 select * into pending_order from public.orders where id=p_order for update;
 if not found or pending_order.status<>'pending' or pending_order.created_at>now()-interval '70 minutes' then return false; end if;
 select * into payment from public.payments where order_id=p_order for update;
 if not found or payment.mode<>'stripe' or payment.stripe_session is not null then return false; end if;
 for line in select * from public.order_items where order_id=p_order order by variant_id loop
  update public.product_variants set reserved=reserved-line.quantity where id=line.variant_id;
 end loop;
 update public.payments set status='expired' where order_id=p_order;
 update public.orders set status='expired' where id=p_order;
 return true;
end $$;
revoke execute on function public.release_uncreated_stripe_order(uuid) from public,anon,authenticated;
grant execute on function public.release_uncreated_stripe_order(uuid) to service_role;
