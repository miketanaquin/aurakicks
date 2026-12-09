import "server-only";
import Stripe from "stripe";
import {
  CheckoutError,
  localReceipt,
  placeLocalOrder,
  type Order,
} from "@/lib/local-db";
import type { Checkout } from "@/lib/checkout";
import { isServerless } from "@/lib/hosting";
import { hasSupabase, origin, service } from "@/lib/supabase";

export function canCheckout() {
  return hasSupabase()
    ? Boolean(process.env.SUPABASE_SECRET_KEY)
    : !isServerless();
}

export function checkoutMode(): "mock" | "stripe" {
  return process.env.CHECKOUT_MODE === "stripe" &&
    Boolean(process.env.STRIPE_SECRET_KEY || process.env.STRIPE_WEBHOOK_SECRET)
    ? "stripe"
    : "mock";
}
export function stripeClient() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (
    !key?.startsWith("sk_test_") ||
    !process.env.STRIPE_WEBHOOK_SECRET?.startsWith("whsec_") ||
    !hasSupabase()
  ) {
    throw new Error(
      "Stripe test checkout requires Supabase, a test key, and a webhook signing secret",
    );
  }
  return new Stripe(key);
}

export async function receipt(
  actor: string,
  id: string,
): Promise<Order | null> {
  if (!canCheckout()) return null;
  if (!hasSupabase()) return localReceipt(actor, id);
  const { data, error } = await service()
    .from("orders")
    .select(
      "id,status,subtotal,shipping,total,created_at,order_items(name,size,quantity,price),payments(mode,stripe_session)",
    )
    .eq("actor", actor)
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error("Could not load order");
  if (!data) return null;
  const payment = Array.isArray(data.payments)
    ? data.payments[0]
    : data.payments;
  return {
    id: data.id,
    status: data.status,
    subtotal: data.subtotal,
    shipping: data.shipping,
    total: data.total,
    created: data.created_at,
    lines: data.order_items,
    payment: payment?.mode || "mock",
  };
}

export async function placeOrder(
  actor: { actor: string; userId: string | null },
  input: Checkout,
) {
  if (!canCheckout())
    throw new Error("Checkout requires Supabase on this host");
  const mode = checkoutMode();
  const stripe = mode === "stripe" ? stripeClient() : null;
  if (!hasSupabase()) {
    return { id: placeLocalOrder(actor.actor, input).id };
  }
  const client = service();
  const { data: id, error } = await client.rpc("place_order", {
    p_actor: actor.actor,
    p_user: actor.userId,
    p_key: input.key,
    p_items: input.items,
    p_address: input.address,
    p_method: input.method,
    p_mode: mode,
  });
  if (error || typeof id !== "string") {
    if (error?.message.includes("stock_unavailable"))
      throw new CheckoutError(
        "A selected size is no longer available in that quantity.",
      );
    throw new Error("Could not create order");
  }
  const order = await receipt(actor.actor, id);
  if (!order) throw new Error("Could not load new order");
  if (!stripe || order.payment !== "stripe" || order.status !== "pending")
    return { id };
  const { data: payment } = await client
    .from("payments")
    .select("stripe_session")
    .eq("order_id", id)
    .single();
  if (payment?.stripe_session) {
    const session = await stripe.checkout.sessions.retrieve(
      payment.stripe_session,
    );
    if (session.status === "open" && session.url)
      return { id, url: session.url };
    return { id };
  }

  const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] =
    order.lines.map((line) => ({
      quantity: line.quantity,
      price_data: {
        currency: "php",
        unit_amount: line.price,
        product_data: { name: line.name + " · US " + line.size },
      },
    }));
  if (order.shipping)
    lineItems.push({
      quantity: 1,
      price_data: {
        currency: "php",
        unit_amount: order.shipping,
        product_data: { name: "Demo shipping" },
      },
    });
  // The order timestamp keeps retry parameters stable for Stripe's idempotency key.
  const session = await stripe.checkout.sessions.create(
    {
      mode: "payment",
      allowed_payment_method_types: ["card"],
      adaptive_pricing: { enabled: false },
      line_items: lineItems,
      client_reference_id: id,
      metadata: { orderId: id },
      expires_at:
        Math.floor(new Date(order.created).getTime() / 1000) + 45 * 60,
      success_url: origin() + "/checkout/confirmation/" + id,
      cancel_url: origin() + "/checkout/confirmation/" + id,
    },
    { idempotencyKey: "aurakicks-order-" + id },
  );
  if (session.livemode || !session.url)
    throw new Error("Unexpected Stripe session");
  const attached = await client.rpc("attach_stripe_session", {
    p_order: id,
    p_session: session.id,
  });
  if (attached.error || !attached.data)
    throw new Error("Could not record Stripe session");
  return { id, url: session.url };
}
