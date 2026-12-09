import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { receipt } from "@/lib/orders";
import { orderActor } from "@/lib/session";
import { money, disclaimer } from "@/lib/catalog";
import { StripeBagSettlement } from "@/features/stripe-bag-settlement";

export const metadata = {
  title: "Order Confirmation",
  robots: { index: false },
};
export default async function Confirmation({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const id = z.uuid().safeParse((await params).id);
  const actor = await orderActor();
  if (!actor || !id.success) notFound();
  const order = await receipt(actor.actor, id.data);
  if (!order) notFound();
  const pending = order.status === "pending";
  const confirmed = [
    "confirmed",
    "processing",
    "shipped",
    "delivered",
  ].includes(order.status);
  return (
    <section className="shell section receipt">
      {order.payment === "stripe" && confirmed && (
        <StripeBagSettlement id={order.id} />
      )}
      <Image
        src="/assets/illustrations/confirmed.webp"
        alt=""
        width={156}
        height={156}
      />
      <p className="eyebrow marker">DEMO ORDER</p>
      <h1 className="page-title">
        {pending
          ? "Payment pending"
          : confirmed
            ? "Order confirmed."
            : "Order " + order.status + "."}
      </h1>
      <p>
        {pending
          ? "Refresh to check for the Stripe test payment confirmation."
          : "Your order reference is " + order.id + "."}
      </p>
      <div className="panel">
        <h2>Order summary</h2>
        <ol>
          {order.lines.map((line, i) => (
            <li key={i}>
              <span>
                {line.name} · US {line.size} × {line.quantity}
              </span>
              <strong>{money(line.price * line.quantity)}</strong>
            </li>
          ))}
          <li>
            <span>Shipping</span>
            <strong>{money(order.shipping)}</strong>
          </li>
          <li>
            <span>Total</span>
            <strong>{money(order.total)}</strong>
          </li>
        </ol>
      </div>
      <p className="small-note">{disclaimer}</p>
      <Link
        style={{ marginTop: 15 }}
        className="button dark"
        href={pending ? "/bag" : "/shop"}
      >
        {pending ? "Back to bag" : "Continue shopping"}
      </Link>
    </section>
  );
}
