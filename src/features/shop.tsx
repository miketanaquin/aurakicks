"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SlidersHorizontal, X } from "lucide-react";
import { useState } from "react";
import { Drawer } from "@/components/dialog";
import { ProductCard } from "@/components/product-card";
import type { Filters, Product } from "@/lib/catalog";

type Options = Partial<Record<keyof Filters, string[]>>;
export const filterNames: Partial<Record<keyof Filters, string>> = {
  brand: "Brand",
  audience: "Audience",
  category: "Category",
  size: "US size",
  color: "Color",
  min: "Minimum price",
  max: "Maximum price",
  available: "In stock",
  new: "New arrivals",
  sale: "Sale",
};
const sorts = [
  ["featured", "Featured"],
  ["newest", "Newest"],
  ["price-asc", "Price: low to high"],
  ["price-desc", "Price: high to low"],
  ["popular", "Popularity"],
];

function path(filters: Filters, overrides: Partial<Filters> = {}) {
  const params = new URLSearchParams();
  Object.entries({ ...filters, ...overrides }).forEach(([key, value]) => {
    if (value) params.set(key, value);
  });
  return "/shop" + (params.size ? "?" + params.toString() : "");
}
function FilterForm({
  filters,
  options,
  onSubmit,
}: {
  filters: Filters;
  options: Options;
  onSubmit?: () => void;
}) {
  const router = useRouter();
  return (
    <form
      className="filters"
      action="/shop"
      onSubmit={(event) => {
        event.preventDefault();
        const values = Object.fromEntries(
          new FormData(event.currentTarget),
        ) as Filters;
        onSubmit?.();
        router.push(path(values));
      }}
    >
      {filters.q && <input type="hidden" name="q" value={filters.q} />}
      {filters.sort && <input type="hidden" name="sort" value={filters.sort} />}
      {Object.entries(options).map(([key, values]) => (
        <details open key={key}>
          <summary>{filterNames[key as keyof Filters]}</summary>
          <label className="sr-only" htmlFor={"filter-" + key}>
            {filterNames[key as keyof Filters]}
          </label>
          <select
            className="control"
            id={"filter-" + key}
            name={key}
            defaultValue={filters[key as keyof Filters] ?? ""}
          >
            <option value="">All</option>
            {values.map((value) => (
              <option value={value} key={value}>
                {value}
              </option>
            ))}
          </select>
        </details>
      ))}
      <details open>
        <summary>Price (PHP)</summary>
        <div className="two-fields">
          <label>
            Min
            <input
              className="control"
              type="number"
              min="0"
              name="min"
              defaultValue={filters.min}
            />
          </label>
          <label>
            Max
            <input
              className="control"
              type="number"
              min="0"
              name="max"
              defaultValue={filters.max}
            />
          </label>
        </div>
      </details>
      <details open>
        <summary>Availability</summary>
        {(["available", "new", "sale"] as const).map((key) => (
          <label className="check" key={key}>
            <input
              type="checkbox"
              name={key}
              value="1"
              defaultChecked={filters[key] === "1"}
            />
            {filterNames[key]}
          </label>
        ))}
      </details>
      <button className="button dark" type="submit">
        Apply filters
      </button>
    </form>
  );
}

export function Shop({
  filters,
  options,
  items,
  page,
  pages,
  total,
}: {
  filters: Filters;
  options: Options;
  items: Product[];
  page: number;
  pages: number;
  total: number;
}) {
  const [show, setShow] = useState(true);
  const [drawer, setDrawer] = useState(false);
  const router = useRouter();
  const selected = Object.keys(filterNames).filter((key) =>
    Boolean(filters[key as keyof Filters]),
  ) as (keyof Filters)[];
  return (
    <div className={"shell shop-layout" + (show ? "" : " closed")}>
      {show && (
        <aside className="desktop-filters" aria-label="Product filters">
          <FilterForm filters={filters} options={options} />
        </aside>
      )}
      <div className="shop-main">
        <div className="shop-toolbar">
          <p aria-live="polite">
            {total} {total === 1 ? "product" : "products"}
          </p>
          <div className="toolbar">
            <button
              className="button outline desktop-filters"
              type="button"
              onClick={() => setShow(!show)}
            >
              <SlidersHorizontal size={15} />
              {show ? "Hide filters" : "Show filters"}
            </button>
            <button
              className="button outline mobile-filter"
              type="button"
              onClick={() => setDrawer(true)}
            >
              <SlidersHorizontal size={15} />
              Filters
            </button>
            <select
              aria-label="Sort products"
              className="control"
              value={filters.sort || "featured"}
              onChange={(event) =>
                router.push(
                  path(filters, { sort: event.target.value, page: undefined }),
                )
              }
            >
              {sorts.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </div>
        {selected.length > 0 && (
          <div className="filter-chips">
            {selected.map((key) => (
              <Link
                href={path(filters, { [key]: undefined, page: undefined })}
                key={key}
                aria-label={"Remove " + filterNames[key] + " filter"}
              >
                {filters[key] === "1" ? filterNames[key] : filters[key]}{" "}
                <X size={12} />
              </Link>
            ))}
            <Link href={path({ q: filters.q, sort: filters.sort })}>
              Clear all
            </Link>
          </div>
        )}
        {items.length ? (
          <div className="product-grid">
            {items.map((product,index) => (
              <ProductCard key={product.id} product={product} eager={index<4} />
            ))}
          </div>
        ) : (
          <div className="empty">
            <h2>No matching sneakers</h2>
            <p>Try another search or clear your filters.</p>
            <Link className="button dark" href="/shop">
              Shop all sneakers
            </Link>
          </div>
        )}
        {pages > 1 && (
          <nav className="pagination" aria-label="Product pages">
            {page > 1 && (
              <Link href={path(filters, { page: String(page - 1) })}>
                Previous
              </Link>
            )}
            <span aria-current="page">
              {page} / {pages}
            </span>
            {page < pages && (
              <Link href={path(filters, { page: String(page + 1) })}>Next</Link>
            )}
          </nav>
        )}
      </div>
      <Drawer open={drawer} onOpenChange={setDrawer} title="Filters">
        <div className="drawer-body">
          <FilterForm
            filters={filters}
            options={options}
            onSubmit={() => setDrawer(false)}
          />
        </div>
      </Drawer>
    </div>
  );
}
