import { writeFileSync } from "node:fs";
import { seedCatalog } from "../src/lib/catalog.ts";
const literal = (input: string) => "'" + input.replaceAll("'", "''") + "'";
const entries = ["begin;"];
for (const brand of new Set(seedCatalog.map((row) => row.brand)))
  entries.push(
    "insert into public.brands(name) values(" +
      literal(brand) +
      ") on conflict do nothing;",
  );
for (const category of new Set(seedCatalog.map((row) => row.category)))
  entries.push(
    "insert into public.categories(name) values(" +
      literal(category) +
      ") on conflict do nothing;",
  );
for (const item of seedCatalog) {
  const { variants, ...p } = item;
  entries.push(
    "insert into public.products(id,slug,brand,category,data) values(" +
      [p.id, p.slug, p.brand, p.category, JSON.stringify(p)]
        .map(literal)
        .join(",") +
      ") on conflict(id) do nothing;",
  );
  p.images.forEach((path, index) =>
    entries.push(
      "insert into public.product_images(product_id,path,position) values(" +
        [literal(p.id), literal(path), index].join(",") +
        ") on conflict do nothing;",
    ),
  );
  entries.push(
    "insert into public.product_variants(id,product_id,size,stock) values " +
      variants
        .map(
          (v) =>
            "(" +
            [literal(v.id), literal(p.id), literal(v.size), v.stock].join(",") +
            ")",
        )
        .join(",") +
      " on conflict do nothing;",
  );
}
entries.push("commit;");
writeFileSync("supabase/seed.sql", entries.join("\n") + "\n");
