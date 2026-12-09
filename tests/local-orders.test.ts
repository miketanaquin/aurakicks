import { afterAll, beforeAll, expect, it } from "vitest";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { localReceipt, localStock, placeLocalOrder } from "@/lib/local-db";
import { seedCatalog } from "@/lib/catalog";
import type { Checkout } from "@/lib/checkout";

const folder = mkdtempSync(join(tmpdir(), "aurakicks-test-"));
beforeAll(() => {
  process.env.AURAKICKS_DB_PATH = join(folder, "test.sqlite");
});
afterAll(() => {
  delete process.env.AURAKICKS_DB_PATH;
  try {
    rmSync(folder, { recursive: true, force: true });
  } catch {}
});
const address = {
  name: "Alex Reyes",
  email: "alex@example.com",
  street: "25 Sample Street",
  city: "Quezon City",
  province: "Metro Manila",
  postalCode: "1100",
};
const product = seedCatalog[0],
  variant = product.variants.find((row) => row.stock === 3)!;
const input = (): Checkout => ({
  items: [{ variantId: variant.id, quantity: 3 }],
  address,
  method: "standard",
  key: crypto.randomUUID(),
});

it("commits once and exposes the receipt only to its actor", () => {
  const request = input();
  const order = placeLocalOrder("guest:first", request);
  expect(placeLocalOrder("guest:first", request)).toEqual(order);
  expect(order.subtotal).toBe(product.price * 3);
  expect(localStock().get(variant.id)).toBe(0);
  expect(localReceipt("guest:other", order.id)).toBeNull();
  expect(localReceipt("guest:first", order.id)?.id).toBe(order.id);
});

it("rolls back earlier stock updates when any line is unavailable", () => {
  const available = product.variants.find((row) => row.stock === 6)!;
  const stock = localStock().get(available.id);
  const request = input();
  expect(() =>
    placeLocalOrder("guest:other", {
      ...request,
      items: [
        { variantId: available.id, quantity: 1 },
        { variantId: variant.id, quantity: 10 },
      ],
    }),
  ).toThrow(/no longer available/);
  expect(localStock().get(available.id)).toBe(stock);
});
