import { catalog } from "@/lib/catalog-server";
import { filterCatalog, type Filters } from "@/lib/catalog";
import { Shop } from "@/features/shop";

export const metadata = {
  title: "Shop Sneakers",
  alternates: { canonical: "/shop" },
};
const keys = [
  "q",
  "brand",
  "audience",
  "category",
  "size",
  "color",
  "min",
  "max",
  "available",
  "new",
  "sale",
  "sort",
  "page",
] as const;
const sortValues = ["featured", "newest", "price-asc", "price-desc", "popular"];
const distinct = (values: string[]) =>
  [...new Set(values)].sort((a, b) =>
    a.localeCompare(b, undefined, { numeric: true }),
  );

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const filters: Filters = {};
  for (const key of keys) {
    const value = params[key];
    if (typeof value === "string" && value.trim())
      filters[key] = value.trim().slice(0, 100);
  }
  if (filters.sort && !sortValues.includes(filters.sort)) delete filters.sort;
  const products = await catalog();
  const matched = filterCatalog(products, filters);
  const pages = Math.max(1, Math.ceil(matched.length / 24));
  const page = Math.min(
    pages,
    Math.max(1, Math.floor(Number(filters.page) || 1)),
  );
  const options = {
    brand: distinct(products.map((p) => p.brand)),
    audience: distinct(products.map((p) => p.audience)),
    category: distinct(products.map((p) => p.category)),
    size: distinct(products.flatMap((p) => p.variants.map((v) => v.size))),
    color: distinct(products.map((p) => p.color)),
  };
  const title = filters.q
    ? "Search results"
    : filters.new === "1"
      ? "New Arrivals"
      : filters.sale === "1"
        ? "Sale"
        : filters.audience
          ? (filters.audience === "Unisex"
              ? "Unisex"
              : filters.audience + "’s") + " Sneakers"
          : filters.category || filters.brand || "Shop Sneakers";
  return (
    <>
      <section className="shell shop-head">
        <p className="eyebrow marker">DEMONSTRATION CATALOG</p>
        <h1 className="page-title">{title}</h1>
        <p>
          {filters.q
            ? "Results for “" + filters.q + "”"
            : "Find a pair for your rotation."}
        </p>
      </section>
      <Shop
        key={JSON.stringify(filters)}
        filters={filters}
        options={options}
        items={matched.slice((page - 1) * 24, page * 24)}
        page={page}
        pages={pages}
        total={matched.length}
      />
    </>
  );
}
