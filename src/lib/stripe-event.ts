import type Stripe from "stripe";
import { z } from "zod";
export function stripeEvent(event: Stripe.Event) {
  if (
    event.livemode ||
    !["checkout.session.completed", "checkout.session.expired"].includes(
      event.type,
    )
  )
    return null;
  const session = event.data.object as Stripe.Checkout.Session;
  const order = z.uuid().safeParse(session.metadata?.orderId);
  if (
    !order.success ||
    session.client_reference_id !== order.data ||
    session.livemode ||
    session.currency !== "php" ||
    !Number.isInteger(session.amount_total)
  )
    return null;
  if (
    event.type === "checkout.session.completed" &&
    session.payment_status !== "paid"
  )
    return null;
  return {
    p_event: event.id,
    p_order: order.data,
    p_session: session.id,
    p_status: event.type === "checkout.session.expired" ? "expired" : "paid",
    p_amount: session.amount_total,
    p_currency: session.currency,
  };
}
