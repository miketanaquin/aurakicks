import { checkoutSchema } from "@/lib/checkout";
import { guestSession, orderActor, rate } from "@/lib/session";
import { validOrigin } from "@/lib/supabase";
import { CheckoutError } from "@/lib/local-db";
import { clientIp } from "@/lib/hosting";
import { canCheckout, placeOrder } from "@/lib/orders";
export const runtime = "nodejs";

function unavailable() {
  return Response.json(
    { message: "Checkout is temporarily unavailable. Try again." },
    { status: 503, headers: { "Cache-Control": "no-store" } },
  );
}

export async function PUT(request: Request) {
  if (!validOrigin(request)) return new Response(null, { status: 403 });
  if (!canCheckout()) return unavailable();
  await guestSession(true);
  return new Response(null, {
    status: 204,
    headers: { "Cache-Control": "no-store" },
  });
}
export async function POST(request: Request) {
  if (!validOrigin(request))
    return Response.json(
      { message: "Invalid request origin." },
      { status: 403 },
    );
  if (!canCheckout()) return unavailable();
  const actor = await orderActor();
  if (!actor)
    return Response.json(
      { message: "Start a checkout session and retry." },
      { status: 401 },
    );
  const body = await request.text();
  if (body.length > 18000)
    return Response.json({ message: "Order is too large." }, { status: 413 });
  let input: unknown;
  try {
    input = JSON.parse(body);
  } catch {
    input = null;
  }
  const result = checkoutSchema.safeParse(input);
  if (!result.success)
    return Response.json(
      { message: "Check your shipping details and bag quantities." },
      { status: 400 },
    );
  try {
    const address = clientIp(request.headers);
    if (
      (address && !(await rate(address, "checkout-ip", 30))) ||
      !(await rate(actor.actor, "checkout", 12))
    )
      return Response.json(
        { message: "Too many checkout attempts. Try again in a minute." },
        { status: 429, headers: { "Retry-After": "60" } },
      );
    return Response.json(await placeOrder(actor, result.data), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return error instanceof CheckoutError
      ? Response.json({ message: error.message }, { status: 409 })
      : unavailable();
  }
}
