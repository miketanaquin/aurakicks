import { describe, expect, it } from "vitest";
import { filterCatalog, money, seedCatalog } from "@/lib/catalog";
import { checkoutSchema, shippingFee } from "@/lib/checkout";

describe("catalog", () => {
  it("has stable unique slugs and variants", () => {
    expect(seedCatalog).toHaveLength(120);
    expect(new Set(seedCatalog.map((product) => product.slug)).size).toBe(120);
    const variants = seedCatalog.flatMap((product) =>
      product.variants.map((row) => row.id),
    );
    expect(new Set(variants).size).toBe(variants.length);
  });
  it("matches names, brands, SKUs and colorways and applies stock filters", () => {
    const product = seedCatalog[0];
    expect(filterCatalog(seedCatalog, { q: "ak-001 forest" })).toEqual([
      product,
    ]);
    expect(
      filterCatalog(seedCatalog, {
        q: "aurakicks",
        size: "7",
        available: "1",
      }).every((item) =>
        item.variants.some((s) => s.size === "7" && s.stock > 0),
      ),
    ).toBe(true);
    expect(
      filterCatalog(seedCatalog, { category: "Definitely not a category" }),
    ).toEqual([]);
  });
  it("sorts exact PHP prices", () => {
    const sorted = filterCatalog(seedCatalog, {
      sort: "price-desc",
      sale: "1",
    });
    expect(
      sorted.every(
        (item, index) => index === 0 || item.price <= sorted[index - 1].price,
      ),
    ).toBe(true);
    expect(sorted.every((item) => item.compareAt !== null)).toBe(true);
    expect(money(430000)).toBe("₱4,300");
  });
});

describe("checkout input", () => {
  it("rejects duplicate variants and prices shipping from integer centavos", () => {
    const line = { variantId: "a-7", quantity: 1 };
    const input = {
      items: [line, line],
      method: "standard",
      key: crypto.randomUUID(),
      address: {
        name: "Alex Reyes",
        email: "alex@example.com",
        street: "25 Sample Street",
        city: "Quezon City",
        province: "Metro Manila",
        postalCode: "1100",
      },
    };
    expect(checkoutSchema.safeParse(input).success).toBe(false);
    expect(checkoutSchema.safeParse({ ...input, items: [line] }).success).toBe(
      true,
    );
    expect(shippingFee("standard", 599999)).toBe(15000);
    expect(shippingFee("standard", 600000)).toBe(0);
    expect(shippingFee("express", 600000)).toBe(30000);
  });
});
