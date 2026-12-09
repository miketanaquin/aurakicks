import { stripeClient } from "@/lib/orders";
import { stripeEvent } from "@/lib/stripe-event";
import { service } from "@/lib/supabase";
export const runtime = "nodejs";
export async function POST(request: Request) {
  const signature = request.headers.get("stripe-signature");
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!signature || !secret) return new Response(null, { status: 400 });
  let event;
  try {
    event = stripeClient().webhooks.constructEvent(
      await request.text(),
      signature,
      secret,
    );
  } catch {
    return new Response(null, { status: 400 });
  }
  const params = stripeEvent(event);
  if (!params) return new Response(null, { status: 204 });
  const { error } = await service().rpc("apply_stripe_event", params);
  return new Response(null, { status: error ? 500 : 204 });
}
