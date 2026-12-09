export const audiences = ["Men", "Women", "Kids", "Unisex"] as const;
export const categories = [
  "Lifestyle",
  "Running",
  "Streetwear",
  "Training",
  "Court",
] as const;
const names = [
  "Velocity 01",
  "Form Runner",
  "Pace Theory",
  "District Low",
  "Rift Trail",
  "Studio Court",
  "Frame 02",
  "Motion Core",
  "Drift Mesh",
  "Metro Form",
  "Shift Runner",
  "Terra Low",
  "Avenue 90",
  "Flight Form",
  "Stride Club",
  "Pulse Mini",
] as const;
const colorways = [
  "Bone / Black",
  "Cloud / Silver",
  "Charcoal / Volt",
  "Sand / Cream",
  "Clay / White",
  "Black / Stone",
  "Silver / Navy",
  "Cream / Gum",
] as const;
const picturedColors = [
  "Ivory / Forest",
  "Triple Black",
  "Ivory / Blue",
  "Charcoal / Volt",
  "Oxblood / White",
  "Lilac / Cloud",
  "Ivory / Sage",
  "Black / Gum",
  "Olive / Charcoal",
  "Sand / Cream",
  "Navy / Silver",
  "Rose / Ivory",
  "White / Volt",
  "Wheat / Bone",
  "Black / Violet",
  "Ivory / Navy",
] as const;
const brands = [
  "AuraKicks",
  "Form Division",
  "Pace Works",
  "District Atelier",
] as const;

export interface Product {
  id: string;
  slug: string;
  name: string;
  sku: string;
  brand: string;
  category: string;
  audience: string;
  color: string;
  description: string;
  price: number;
  compareAt: number | null;
  image: string;
  images: string[];
  release: string;
  featured: boolean;
  fresh: boolean;
  popularity: number;
  variants: { id: string; size: string; stock: number }[];
}

export const seedCatalog: Product[] = Array.from(
  { length: 120 },
  (_, index) => {
    const family = index % names.length;
    const edition = Math.floor(index / names.length);
    const name = names[family];
    const color =
      edition === 0
        ? picturedColors[family]
        : colorways[(family + edition) % colorways.length];
    const audience =
      audiences[(family + (edition ? edition : 0)) % audiences.length];
    const category = categories[(family + edition) % categories.length];
    const id = "ak-" + String(index + 1).padStart(3, "0");
    const sizes =
      audience === "Kids"
        ? ["1Y", "2Y", "3Y", "4Y", "5Y", "6Y", "7Y"]
        : audience === "Women"
          ? ["5", "5.5", "6", "6.5", "7", "7.5", "8", "8.5", "9", "10"]
          : [
              "6",
              "6.5",
              "7",
              "7.5",
              "8",
              "8.5",
              "9",
              "9.5",
              "10",
              "11",
              "12",
              "13",
            ];
    const base = (3290 + family * 240 + edition * 90) * 100;
    const onSale = index % 7 === 5;
    const image = "/assets/products/" + id + ".webp";
    return {
      id,
      slug:
        name.toLowerCase().replaceAll(" ", "-") +
        "-" +
        color.toLowerCase().replace(" / ", "-") +
        (edition ? "-e" + edition : ""),
      name,
      sku: id.toUpperCase(),
      brand: brands[family % brands.length],
      category,
      audience,
      color,
      description:
        name +
        " pairs a sculpted profile with tonal layers and a grounded stance. The " +
        color.toLowerCase() +
        " colorway belongs to the AuraKicks demonstration collection.",
      price: onSale ? base - 85000 : base,
      compareAt: onSale ? base : null,
      image,
      images: [image],
      release: new Date(Date.UTC(2026, 10, 25 - index))
        .toISOString()
        .slice(0, 10),
      featured: index < 9,
      fresh: index < 20,
      popularity: 120 - index,
      variants: sizes.map((size, position) => ({
        id: id + "-" + size,
        size,
        stock: (index + position * 3) % 11,
      })),
    };
  },
);

export interface Filters {
  q?: string;
  brand?: string;
  audience?: string;
  category?: string;
  size?: string;
  color?: string;
  min?: string;
  max?: string;
  available?: string;
  new?: string;
  sale?: string;
  sort?: string;
  page?: string;
}

export const money = (centavos: number) =>
  new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    maximumFractionDigits: centavos % 100 ? 2 : 0,
  }).format(centavos / 100);

export function filterCatalog(products: Product[], filters: Filters) {
  const query = (filters.q ?? "")
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);
  const matches = products.filter((product) => {
    const text = [
      product.name,
      product.brand,
      product.category,
      product.sku,
      product.color,
    ]
      .join(" ")
      .toLowerCase();
    return (
      query.every((term) => text.includes(term)) &&
      (!filters.brand || product.brand === filters.brand) &&
      (!filters.audience || product.audience === filters.audience) &&
      (!filters.category || product.category === filters.category) &&
      (!filters.color || product.color === filters.color) &&
      (!filters.size ||
        product.variants.some(
          (variant) => variant.size === filters.size && variant.stock > 0,
        )) &&
      (!filters.min ||
        !Number.isFinite(Number(filters.min)) ||
        product.price >= Number(filters.min) * 100) &&
      (!filters.max ||
        !Number.isFinite(Number(filters.max)) ||
        product.price <= Number(filters.max) * 100) &&
      (filters.available !== "1" ||
        product.variants.some((variant) => variant.stock > 0)) &&
      (filters.new !== "1" || product.fresh) &&
      (filters.sale !== "1" || product.compareAt !== null)
    );
  });
  return matches.sort((a, b) => {
    const order =
      filters.sort === "price-asc"
        ? a.price - b.price
        : filters.sort === "price-desc"
          ? b.price - a.price
          : filters.sort === "newest"
            ? b.release.localeCompare(a.release)
            : filters.sort === "popular"
              ? b.popularity - a.popularity
              : Number(b.featured) - Number(a.featured) ||
                b.popularity - a.popularity;
    return order || a.id.localeCompare(b.id);
  });
}

export const disclaimer =
  "AuraKicks is a personal portfolio project created for educational and demonstration purposes only. No actual purchases or commercial transactions are processed. Product names, trademarks, and third-party imagery belong to their respective owners.";
