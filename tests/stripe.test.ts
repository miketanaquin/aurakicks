import Stripe from "stripe";
import { expect, it } from "vitest";
import { stripeEvent } from "@/lib/stripe-event";

it("verifies the raw-body signature and maps only compatible paid test events", () => {
  const id = crypto.randomUUID();
  const stripe = new Stripe("sk_test_example");
  const source = {
    id: "evt_test",
    livemode: false,
    type: "checkout.session.completed",
    data: {
      object: {
        id: "cs_test_a",
        livemode: false,
        metadata: { orderId: id },
        client_reference_id: id,
        payment_status: "paid",
        currency: "php",
        amount_total: 465000,
      },
    },
  };
  const json = JSON.stringify(source);
  const secret = "whsec_test";
  const header = stripe.webhooks.generateTestHeaderString({
    payload: json,
    secret,
  });
  expect(() =>
    stripe.webhooks.constructEvent(json + " ", header, secret),
  ).toThrow();
  const event = stripe.webhooks.constructEvent(json, header, secret);
  expect(stripeEvent(event)).toMatchObject({
    p_status: "paid",
    p_order: id,
    p_amount: 465000,
  });
  expect(stripeEvent({ ...event, livemode: true })).toBeNull();
  const unpaid = {
    ...source,
    data: { object: { ...source.data.object, payment_status: "unpaid" } },
  };
  expect(stripeEvent(unpaid as unknown as Stripe.Event)).toBeNull();
});
