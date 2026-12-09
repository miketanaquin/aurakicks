import "server-only";
import { cache } from "react";
import { seedCatalog, type Product } from "@/lib/catalog";
import { isServerless } from "@/lib/hosting";
import { localSales, localStock } from "@/lib/local-db";
import { supabase } from "@/lib/supabase";
import { z } from "zod";

const path = z
  .string()
  .refine(
    (path) =>
      (/^\/assets\/[a-zA-Z0-9/_.-]+$/.test(path) && !path.includes("..")) ||
      /^\/api\/product-image\/[\da-f-]{36}\.webp$/.test(path),
  );
export const productData = z.object({
  id: z.string().min(1).max(80),
  slug: z
    .string()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .max(110),
  name: z.string().min(2).max(100),
  sku: z.string().min(1).max(80),
  brand: z.string().min(1).max(80),
  category: z.string().min(1).max(80),
  audience: z.enum(["Men", "Women", "Kids", "Unisex"]),
  color: z.string().min(1).max(100),
  description: z.string().min(10).max(1800),
  price: z.number().int().positive().max(5000000),
  compareAt: z.number().int().positive().max(5000000).nullable(),
  image: path,
  images: z.array(path).max(8),
  release: z.iso.date(),
  featured: z.boolean(),
  fresh: z.boolean(),
  popularity: z.number().int().nonnegative(),
});
export const variantData = z.object({
  id: z.string().min(1).max(100),
  size: z.string().regex(/^\d{1,2}(?:\.5|Y)?$/),
  stock: z.number().int().min(0).max(10000),
});
const popularity = (curated:number, sold:number|undefined) => sold ? 100000 + sold : curated;

export const catalog = cache(async (): Promise<Product[]> => {
  const client = await supabase();
  if (client) {
    const { data, error } = await client
      .from("products")
      .select("id,data,product_variants(id,size,stock,reserved)")
      .eq("active", true)
      .order("id")
      .limit(500);
    if (error) throw new Error("Could not load the catalog");
    const salesResult = await client.rpc("public_catalog_sales");
    const records = z.array(z.object({product_id:z.string(),sold:z.number()})).safeParse(salesResult.data);
    const sales = new Map(records.success ? records.data.map(row => [row.product_id,row.sold]) : []);
    return (data || []).map((row) => ({
      ...productData.parse(row.data),
      popularity: popularity(productData.shape.popularity.parse(row.data.popularity), sales.get(row.id)),
      variants: row.product_variants.map((variant) =>
        variantData.parse({
          ...variant,
          stock: variant.stock - variant.reserved,
        }),
      ),
    }));
  }
  if (isServerless()) return seedCatalog;
  const stock = localStock();
  const sales = localSales();
  return seedCatalog.map((product) => ({
    ...product,
    popularity: popularity(product.popularity, sales.get(product.name)),
    variants: product.variants.map((variant) => ({
      ...variant,
      stock: stock.get(variant.id) ?? variant.stock,
    })),
  }));
});
