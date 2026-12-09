"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Heart } from "lucide-react";
import { money, type Product } from "@/lib/catalog";
import {
  actions,
  useShopDispatch,
  useShopping,
  useUi,
} from "@/components/providers";

export function ProductImage({
  src,
  alt,
  sizes = "(min-width: 1024px) 25vw, 50vw",
  priority = false,
  eager = false,
}: {
  src: string;
  alt: string;
  sizes?: string;
  priority?: boolean;
  eager?: boolean;
}) {
  return (
    <Image
      fill
      src={src}
      alt={alt}
      sizes={sizes}
      preload={priority}
      loading={eager && !priority ? "eager" : undefined}
      className="product-image"
    />
  );
}

export function Favorite({
  product,
  label = false,
}: {
  product: Product;
  label?: boolean;
}) {
  const selected = useShopping().wishlist.includes(product.id);
  const dispatch = useShopDispatch();
  const { notify, hasAccount } = useUi();
  const [saving,setSaving] = useState(false);
  return (
    <button
      type="button"
      className={label ? "button outline" : "card-heart"}
      aria-label={
        (selected ? "Remove from wishlist: " : "Save to wishlist: ") +
        product.name
      }
      aria-pressed={selected}
      disabled={saving}
      onClick={() => {
        dispatch(actions.toggle(product.id));
        notify(selected ? "Removed from wishlist" : "Saved to wishlist");
        if(!hasAccount)return;
        setSaving(true);
        void fetch("/api/wishlist", {
          method: "PUT",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ productId: product.id, saved: !selected }),
        })
          .then((result) => {
            if (!result.ok) {
              dispatch(actions.toggle(product.id));
              notify("Wishlist could not be updated. Try again.");
            }
          })
          .catch(() => {
            dispatch(actions.toggle(product.id));
            notify("Wishlist could not be updated. Try again.");
          }).finally(()=>setSaving(false));
      }}
    >
      <Heart size={19} fill={selected ? "currentColor" : "none"} />
      {label && (selected ? "Saved to wishlist" : "Add to wishlist")}
    </button>
  );
}

export function ProductCard({ product, eager=false }: { product: Product; eager?:boolean }) {
  const available = product.variants.some((variant) => variant.stock > 0);
  return (
    <article className="product-card">
      <div className="card-media">
        <Link
          href={"/product/" + product.slug}
          aria-label={"View " + product.name + " in " + product.color}
        >
          <ProductImage
            src={product.image}
            eager={eager}
            alt={
              product.image.includes("/placeholders/")
                ? ""
                : product.name + " concept sneaker"
            }
          />
        </Link>
        {(!available || product.fresh || product.compareAt) && (
          <span className={"card-tag" + (product.fresh ? " new" : "")}>
            {!available
              ? "Sold out"
              : product.compareAt
                ? "Sale"
                : "Just dropped"}
          </span>
        )}
        <Favorite product={product} />
      </div>
      <Link className="card-info" href={"/product/" + product.slug}>
        <div className="card-title">
          <h3>{product.name}</h3>
          <span>{money(product.price)}</span>
        </div>
        <div className="card-caption">
          {product.brand} · {product.category}
          {product.compareAt && <del>{money(product.compareAt)}</del>}
        </div>
        <p className="card-color">{product.color}</p>
      </Link>
    </article>
  );
}
