"use client";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Minus, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  actions,
  useShopDispatch,
  useShopping,
  useUi,
} from "@/components/providers";
import { money, disclaimer, type Product } from "@/lib/catalog";
import {
  addressSchema,
  shipping,
  shippingFee,
  type ShippingMethod,
} from "@/lib/checkout";
import { ProductCard } from "@/components/product-card";

export function EmptyShopping({
  wishlist = false,
  onContinue,
}: {
  wishlist?: boolean;
  onContinue?: () => void;
}) {
  return (
    <div className="empty">
      <Image
        src={
          wishlist
            ? "/assets/illustrations/saved-sneaker-heart.webp"
            : "/assets/illustrations/open-shopping-bag.webp"
        }
        alt=""
        width={150}
        height={150}
      />
      <h2>{wishlist ? "Nothing saved yet" : "Your bag is empty"}</h2>
      <p>
        {wishlist
          ? "Save the sneakers you want to come back to."
          : "Your next pair is waiting."}
      </p>
      <Link href="/shop" onClick={onContinue} className="button dark">
        Explore sneakers <ArrowRight size={17} />
      </Link>
    </div>
  );
}
function Summary({
  subtotal,
  method = "standard",
  children,
}: {
  subtotal: number;
  method?: ShippingMethod;
  children?: React.ReactNode;
}) {
  const fee = shippingFee(method, subtotal);
  return (
    <aside className="summary" aria-label="Order summary">
      <h2>Order summary</h2>
      <div>
        <span>Subtotal</span>
        <span>{money(subtotal)}</span>
      </div>
      <div>
        <span>{shipping[method].name}</span>
        <span>{fee ? money(fee) : "Free"}</span>
      </div>
      <div className="total">
        <span>Total</span>
        <span>{money(subtotal + fee)}</span>
      </div>
      {children}
    </aside>
  );
}
export function Bag({ compact = false }: { compact?: boolean }) {
  const { bag, ready } = useShopping();
  const dispatch = useShopDispatch();
  const { setBagOpen } = useUi();
  if (!ready)
    return (
      <p className="drawer-body" role="status">
        Loading bag…
      </p>
    );
  if (!bag.length)
    return <EmptyShopping onContinue={() => setBagOpen(false)} />;
  return (
    <div className={compact ? "drawer-body bag-compact" : "shopping-layout"}>
      <div>
        {bag.map((item) => (
          <article className="bag-line" key={item.variantId}>
            <Link
              href={"/product/" + item.slug}
              onClick={() => setBagOpen(false)}
            >
              <Image width={85} height={76} src={item.image} alt={item.name} />
            </Link>
            <div>
              <Link
                href={"/product/" + item.slug}
                onClick={() => setBagOpen(false)}
              >
                <h3>{item.name}</h3>
              </Link>
              <p>US {item.size}</p>
              <div className="quantity">
                <button
                  type="button"
                  aria-label={"Decrease quantity for " + item.name}
                  disabled={item.quantity <= 1}
                  onClick={() =>
                    dispatch(
                      actions.quantity({
                        variantId: item.variantId,
                        quantity: item.quantity - 1,
                      }),
                    )
                  }
                >
                  <Minus size={14} />
                </button>
                <span aria-label="Quantity">{item.quantity}</span>
                <button
                  type="button"
                  aria-label={"Increase quantity for " + item.name}
                  disabled={item.quantity >= 10}
                  onClick={() =>
                    dispatch(
                      actions.quantity({
                        variantId: item.variantId,
                        quantity: item.quantity + 1,
                      }),
                    )
                  }
                >
                  <Plus size={14} />
                </button>
              </div>
              <button
                type="button"
                className="remove"
                onClick={() => dispatch(actions.remove(item.variantId))}
              >
                Remove
              </button>
            </div>
            <strong>{money(item.price * item.quantity)}</strong>
          </article>
        ))}
      </div>
      <Summary
        subtotal={bag.reduce(
          (sum, item) => sum + item.quantity * item.price,
          0,
        )}
      >
        <Link
          href="/checkout"
          onClick={() => setBagOpen(false)}
          className="button dark"
        >
          Checkout <ArrowRight size={17} />
        </Link>
        {compact ? (
          <Link
            href="/bag"
            onClick={() => setBagOpen(false)}
            className="button outline"
          >
            View bag
          </Link>
        ) : (
          <Link href="/shop" className="text-link">
            Continue shopping <ArrowRight size={17} />
          </Link>
        )}
      </Summary>
    </div>
  );
}
export function Wishlist({ products }: { products: Product[] }) {
  const { wishlist, ready } = useShopping();
  const saved = products.filter((product) => wishlist.includes(product.id));
  return !ready ? (
    <p role="status">Loading wishlist…</p>
  ) : saved.length ? (
    <>
      <p className="small-note" style={{ marginBottom: 16 }}>
        Open a saved pair to choose a size and add it to your bag.
      </p>
      <div className="product-grid">
        {saved.map((product,index) => (
          <ProductCard key={product.id} product={product} eager={index<4} />
        ))}
      </div>
    </>
  ) : (
    <EmptyShopping wishlist />
  );
}

type Address = z.infer<typeof addressSchema>;
const fields = [
  ["name", "Full name", "name"],
  ["email", "Email", "email"],
  ["street", "Address", "street-address"],
  ["city", "City", "address-level2"],
  ["province", "Province", "address-level1"],
  ["postalCode", "Postal code", "postal-code"],
] as const;
export function CheckoutForm({
  mode,
  enabled,
  email,
}: {
  mode: "mock" | "stripe";
  enabled: boolean;
  email?: string;
}) {
  const { bag, ready } = useShopping();
  const dispatch = useShopDispatch();
  const router = useRouter();
  const [method, setMethod] = useState<ShippingMethod>("standard");
  const [error, setError] = useState("");
  const attempt = useRef({ key: "", payload: "" });
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<Address>({
    resolver: zodResolver(addressSchema),
    defaultValues: { email: email || "" },
  });
  async function submit(address: Address) {
    setError("");
    const payload = {
      items: bag.map((row) => ({
        variantId: row.variantId,
        quantity: row.quantity,
      })),
      address,
      method,
    };
    const serialized = JSON.stringify(payload);
    if (attempt.current.payload !== serialized)
      attempt.current = { key: crypto.randomUUID(), payload: serialized };
    try {
      const session = await fetch("/api/checkout", { method: "PUT" });
      if (!session.ok) throw new Error("Could not start checkout. Try again.");
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...payload, key: attempt.current.key }),
      });
      const result = (await response.json()) as {
        message?: string;
        id?: string;
        url?: string;
      };
      if (!response.ok) throw new Error(result.message || "Checkout failed.");
      if (result.url) {
        try {
          sessionStorage.setItem(
            "aurakicks-stripe-order",
            JSON.stringify({ id: result.id, lines: payload.items }),
          );
        } catch {}
        window.location.assign(result.url);
        return;
      }
      if (!result.id) throw new Error("Could not find the order confirmation.");
      dispatch(actions.clear());
      router.replace("/checkout/confirmation/" + result.id);
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Checkout failed. Try again.",
      );
    }
  }
  return (
    <>
      <p className="checkout-note">{disclaimer}</p>
      {!enabled ? (
        <div className="empty">
          <h2>Checkout setup required</h2>
          <p>Connect Supabase to place demo orders on this host.</p>
          <Link className="button dark" href="/bag">
            Back to bag
          </Link>
        </div>
      ) : !ready ? (
        <p role="status">Loading checkout…</p>
      ) : !bag.length ? (
        <EmptyShopping />
      ) : (
        <div className="shopping-layout">
          <form
            noValidate
            className="form-grid panel"
            onSubmit={(event) => {
              void handleSubmit(submit)(event);
            }}
          >
            <h2>Contact &amp; shipping</h2>
            <p className="small-note">
              Philippine delivery simulation. Use sample details for this demo.
            </p>
            <button
              type="button"
              className="text-link justify-self-start"
              onClick={() => {
                const values: Address = {
                  name: "Alex Reyes",
                  email: "alex@example.com",
                  street: "25 Sample Street",
                  city: "Quezon City",
                  province: "Metro Manila",
                  postalCode: "1100",
                };
                Object.entries(values).forEach(([name, value]) =>
                  setValue(name as keyof Address, value, {
                    shouldValidate: true,
                  }),
                );
              }}
            >
              Fill with sample details
            </button>
            {fields.map(([name, label, completion]) => (
              <label key={name}>
                {label}
                <input
                  className="control"
                  autoComplete={completion}
                  type={name === "email" ? "email" : "text"}
                  inputMode={name === "postalCode" ? "numeric" : undefined}
                  {...register(name)}
                  aria-invalid={Boolean(errors[name])}
                  aria-describedby={errors[name] ? name + "-error" : undefined}
                />
                {errors[name] && (
                  <span id={name + "-error"} className="form-error">
                    {errors[name]?.message}
                  </span>
                )}
              </label>
            ))}
            <fieldset>
              <legend>Shipping method</legend>
              {(Object.keys(shipping) as ShippingMethod[]).map((key) => (
                <label key={key} className="check">
                  <input
                    type="radio"
                    name="shipping"
                    checked={method === key}
                    onChange={() => setMethod(key)}
                  />
                  {shipping[key].name}
                </label>
              ))}
            </fieldset>
            <fieldset>
              <legend>Payment</legend>
              <p>
                {mode === "stripe"
                  ? "Stripe test checkout. Use a Stripe test card."
                  : "Simulated payment. No card details required."}
              </p>
            </fieldset>
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            <button className="button dark" disabled={isSubmitting}>
              {isSubmitting
                ? "Placing order…"
                : mode === "stripe"
                  ? "Continue to Stripe test checkout"
                  : "Place simulated order"}
              <ArrowRight size={17} />
            </button>
          </form>
          <Summary
            subtotal={bag.reduce(
              (sum, item) => sum + item.quantity * item.price,
              0,
            )}
            method={method}
          >
            {bag.map((item) => (
              <div key={item.variantId}>
                <span>
                  {item.name} · US {item.size} × {item.quantity}
                </span>
                <span>{money(item.quantity * item.price)}</span>
              </div>
            ))}
          </Summary>
        </div>
      )}
    </>
  );
}
