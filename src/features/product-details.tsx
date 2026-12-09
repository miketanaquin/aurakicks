"use client";
import Image from "next/image";
import Link from "next/link";
import { ShoppingBag, ZoomIn } from "lucide-react";
import { useRef, useState } from "react";
import { Drawer } from "@/components/dialog";
import { Favorite, ProductImage } from "@/components/product-card";
import {
  actions,
  bagLine,
  useShopDispatch,
  useShopping,
  useUi,
} from "@/components/providers";
import { money, type Product } from "@/lib/catalog";

export function ProductDetails({ product }: { product: Product }) {
  const [selected, setSelected] = useState("");
  const [current, setCurrent] = useState(product.image);
  const [dialog, setDialog] = useState<"zoom" | "guide" | null>(null);
  const [error, setError] = useState("");
  const dispatch = useShopDispatch();
  const { bag } = useShopping();
  const { notify, setBagOpen } = useUi();
  const zoom = useRef<HTMLButtonElement>(null);
  const guide = useRef<HTMLButtonElement>(null);
  const variant = product.variants.find((v) => v.id === selected);
  const available = product.variants.some((v) => v.stock > 0);
  function add() {
    if (!variant || !variant.stock) {
      setError("Select an available size to add this pair.");
      return;
    }
    const quantity =
      bag.find((row) => row.variantId === selected)?.quantity ?? 0;
    if (quantity >= Math.min(10, variant.stock)) {
      setError(
        "Your bag already contains the available quantity for this size.",
      );
      return;
    }
    dispatch(actions.add(bagLine(product, variant)));
    setError("");
    notify("Added to your bag");
    setBagOpen(true);
  }
  return (
    <div className="detail-layout">
      <div className="gallery">
        <button
          ref={zoom}
          type="button"
          className="gallery-image"
          onClick={() => setDialog("zoom")}
          aria-label="Zoom product image"
        >
          <ProductImage
            src={current}
            alt={
              current.includes("placeholders")
                ? "Product photography unavailable"
                : product.name + " concept sneaker"
            }
            sizes="(min-width: 691px) 55vw, 100vw"
            priority
          />
          <span>
            <ZoomIn size={20} />
          </span>
        </button>
        {product.images.length > 1 && (
          <div className="thumbs">
            {product.images.map((image, index) => (
              <button
                type="button"
                key={image}
                aria-pressed={current === image}
                aria-label={"View image " + String(index + 1)}
                onClick={() => setCurrent(image)}
              >
                <Image src={image} width={64} height={64} alt="" />
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="detail-info">
        <p className="eyebrow marker">{product.brand} · CONCEPT COLLECTION</p>
        <h1>{product.name}</h1>
        <p>
          {product.audience} · {product.category} · {product.color}
        </p>
        <p className="detail-price">
          {money(product.price)}{" "}
          {product.compareAt && <del>{money(product.compareAt)}</del>}
        </p>
        <div className="sizes-heading">
          <span id="size-heading">Select size (US)</span>
          <button
            type="button"
            ref={guide}
            className="text-link"
            onClick={() => setDialog("guide")}
          >
            Size guide
          </button>
        </div>
        <div className="sizes" role="group" aria-labelledby="size-heading">
          {product.variants.map((v) => (
            <button
              key={v.id}
              type="button"
              aria-pressed={selected === v.id}
              disabled={!v.stock}
              onClick={() => {
                setSelected(v.id);
                setError("");
              }}
            >
              {v.size}
            </button>
          ))}
        </div>
        {error && (
          <p role="alert" className="form-error">
            {error}
          </p>
        )}
        <div className="detail-actions">
          <button
            className="button dark"
            type="button"
            onClick={add}
            disabled={!available}
          >
            <ShoppingBag size={17} />
            {available ? "Add to Bag" : "Sold out"}
          </button>
          <Favorite product={product} label />
        </div>
        <details open>
          <summary>Product details</summary>
          <p>{product.description}</p>
          <dl>
            <dt>Style code</dt>
            <dd>{product.sku}</dd>
            <dt>Release</dt>
            <dd>{product.release}</dd>
          </dl>
        </details>
        <details>
          <summary>Shipping &amp; returns</summary>
          <p>
            Standard demo shipping is free from ₱6,000.{" "}
            <Link className="text-link" href="/help">
              See delivery details
            </Link>
          </p>
        </details>
      </div>
      <Drawer
        open={dialog !== null}
        onOpenChange={(value) => {
          if (!value) setDialog(null);
        }}
        placement="center"
        title={dialog === "guide" ? "Size guide" : product.name}
        restoreFocus={() => {
          if (dialog === "guide") guide.current?.focus();
          else zoom.current?.focus();
        }}
      >
        {dialog === "guide" ? (
          <div className="drawer-body">
            <p>
              Sizes are listed in US sizing for the selected audience. Measure
              from heel to longest toe with your heel against a wall, then
              compare with a well-fitting pair from the same size system. Sizes
              ending in Y use US youth sizing.
            </p>
          </div>
        ) : (
          <Image
            className="zoom-image"
            src={current}
            width={850}
            height={850}
            alt={product.name}
          />
        )}
      </Drawer>
    </div>
  );
}
