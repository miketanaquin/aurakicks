import { PGlite } from "@electric-sql/pglite";
import { readdirSync, readFileSync } from "node:fs";
import { afterAll, beforeAll, expect, it } from "vitest";
import { filterCatalog, seedCatalog } from "@/lib/catalog";
import { productData } from "@/lib/catalog-server";

const db = new PGlite();
const customer = "11111111-1111-4111-8111-111111111111";
const stranger = "22222222-2222-4222-8222-222222222222";
const formerAdmin = "33333333-3333-4333-8333-333333333333";
const migrations = "supabase/migrations";
const removeAdmin = "202612080007_remove_admin.sql";
const curatedId = "ak-kdb-" + "a".repeat(64);
const curatedProduct = productData.parse({
  ...seedCatalog[0],
  id: curatedId,
  slug: "curated-dunk-low",
  name: "Curated Dunk Low",
  brand: "Nike",
  category: "Running",
  sku: "SD-42",
  price: 723400,
  image: "/api/product-image/44444444-4444-4444-8444-444444444444.webp",
  images: ["/api/product-image/44444444-4444-4444-8444-444444444444.webp"],
});
const curatedVariant = { id: curatedId + "-8", size: "8", stock: 2 };
let existingOrder: string;

function migrate(file: string) {
  const sql = readFileSync(migrations + "/" + file, "utf8").replace(
    "create extension if not exists pgcrypto;",
    "",
  );
  return db.exec(sql);
}

beforeAll(async () => {
  await db.exec(`
    create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth;
    create table auth.users(id uuid primary key,raw_user_meta_data jsonb);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    grant usage on schema auth to anon,authenticated,service_role;
    create schema storage;
    create table storage.buckets(id text primary key, name text, public boolean, file_size_limit int, allowed_mime_types text[]);
  `);
  const files = readdirSync(migrations).filter((file) => file.endsWith(".sql")).sort();
  for (const file of files.filter((file) => file < removeAdmin)) await migrate(file);
  await db.exec(`
    insert into auth.users(id) values('${customer}'),('${stranger}'),('${formerAdmin}');
    insert into public.admin_users values('${formerAdmin}', now());
    insert into public.brands values('AuraKicks');
    insert into public.categories values('Running');
    insert into public.products(id,slug,brand,category,data) values('p','p','AuraKicks','Running','{"id":"p","slug":"p","brand":"AuraKicks","category":"Running","price":400000,"name":"Pair"}');
    insert into public.products(id,slug,brand,category,active,data)
      values('hidden','hidden','AuraKicks','Running',false,'{"id":"hidden","slug":"hidden","brand":"AuraKicks","category":"Running","price":400000,"name":"Hidden pair"}');
    insert into public.product_variants(id,product_id,size,stock)
      values('p-7','p','7',4),('p-8','p','8',3),('p-9','p','9',1);
  `);
  await db.query("select public.admin_publish_kicksdb_product($1,$2,$3)", [
    formerAdmin,
    JSON.stringify(curatedProduct),
    JSON.stringify([curatedVariant]),
  ]);
  existingOrder = await place("user:" + customer, customer, crypto.randomUUID(), "p-9", 1, "mock");
  for (const file of files.filter((file) => file >= removeAdmin)) await migrate(file);
});
afterAll(() => db.close());

async function api(role: string, id = "") {
  await db.exec("reset role; set role " + role);
  await db.query("select set_config('request.jwt.claim.sub',$1,false)", [id]);
}
async function place(
  actor: string,
  user: string,
  key: string,
  size: string,
  quantity: number,
  mode: string,
) {
  return (
    await db.query<{ id: string }>(
      "select public.place_order($1,$2,$3,$4,$5,$6,$7) as id",
      [
        actor,
        user,
        key,
        JSON.stringify([{ variantId: size, quantity }]),
        "{}",
        "standard",
        mode,
      ],
    )
  ).rows[0].id;
}
it("retains customer data and removes former admin access", async () => {
  await api("authenticated", formerAdmin);
  expect((await db.query("select id from public.profiles")).rows).toEqual([{ id: formerAdmin }]);
  expect((await db.query("select id from public.orders")).rows).toEqual([]);
  expect((await db.query("select order_id from public.order_items")).rows).toEqual([]);
  expect((await db.query("select order_id from public.payments")).rows).toEqual([]);
  expect((await db.query("select id from public.products where id = 'hidden'")).rows).toEqual([]);
  await expect(db.query("update public.products set active = true where id = 'hidden'"))
    .rejects.toThrow(/permission denied/);
  await expect(db.query("insert into public.brands(name) values ('New brand')"))
    .rejects.toThrow(/permission denied/);
  await expect(db.query("insert into public.categories(name) values ('New category')"))
    .rejects.toThrow(/permission denied/);
  await expect(db.query("select public.admin_order_status($1, 'cancelled')", [existingOrder]))
    .rejects.toThrow(/does not exist/);
  await expect(db.query("select * from public.admin_users")).rejects.toThrow(/does not exist/);

  await api("authenticated", customer);
  expect((await db.query("select id from public.profiles")).rows).toEqual([{ id: customer }]);
  expect((await db.query("select id, status from public.orders where id = $1", [existingOrder])).rows)
    .toEqual([{ id: existingOrder, status: "confirmed" }]);
  expect((await db.query("select order_id from public.order_items where order_id = $1", [existingOrder])).rows)
    .toEqual([{ order_id: existingOrder }]);
  expect((await db.query("select status from public.payments where order_id = $1", [existingOrder])).rows)
    .toEqual([{ status: "paid" }]);

  await api("anon");
  expect((await db.query("select id from public.products where id = 'hidden'")).rows).toEqual([]);
});

it("enforces stock-safe order idempotency", async () => {
  await api("service_role");
  const key = crypto.randomUUID();
  const order = await place(
    "user:" + customer,
    customer,
    key,
    "p-7",
    4,
    "mock",
  );
  expect(await place("user:" + customer, customer, key, "p-7", 4, "mock")).toBe(
    order,
  );
  await expect(
    place("user:" + stranger, stranger, crypto.randomUUID(), "p-7", 1, "mock"),
  ).rejects.toThrow("stock_unavailable");
  await api("authenticated", stranger);
  expect((await db.query("select id from public.orders")).rows).toEqual([]);
  await api("authenticated", customer);
  expect((await db.query("select id from public.orders where id = $1", [order])).rows)
    .toEqual([{ id: order }]);
  expect(
    (await db.query("select stock from public.product_variants where id='p-7'"))
      .rows,
  ).toEqual([{ stock: 0 }]);
});
it("releases Stripe reservations once and ignores repeated or late events", async () => {
  await api("service_role");
  const order = await place(
    "user:" + customer,
    customer,
    crypto.randomUUID(),
    "p-8",
    2,
    "stripe",
  );
  const apply = (event: string, status: string, amount = 800000) =>
    db.query(
      "select public.apply_stripe_event($1,$2,'cs_test_x',$3,$4,'php')",
      [event, order, status, amount],
    );
  expect(
    (
      await db.query(
        "select stock,reserved from public.product_variants where id='p-8'",
      )
    ).rows,
  ).toEqual([{ stock: 3, reserved: 2 }]);
  await expect(apply("wrong", "paid", 100)).rejects.toThrow(/invalid payment/);
  await apply("expired", "expired");
  await apply("expired", "expired");
  await apply("late", "paid");
  expect(
    (
      await db.query(
        "select stock,reserved from public.product_variants where id='p-8'",
      )
    ).rows,
  ).toEqual([{ stock: 3, reserved: 0 }]);
  expect(
    (await db.query("select status from public.orders where id=$1", [order]))
      .rows,
  ).toEqual([{ status: "expired" }]);
});

it("retains service-only recovery for an unattached Stripe reservation", async () => {
  await api("service_role");
  const order = await place("user:" + customer, customer, crypto.randomUUID(), "p-8", 1, "stripe");
  const release = () => db.query(
    "select public.release_uncreated_stripe_order($1) as released",
    [order],
  );
  expect((await release()).rows).toEqual([{ released: false }]);

  await api("authenticated", formerAdmin);
  await expect(release()).rejects.toThrow(/permission denied/);

  await api("service_role");
  await db.query("update public.orders set created_at = now() - interval '71 minutes' where id = $1", [order]);
  expect((await release()).rows).toEqual([{ released: true }]);
  expect((await release()).rows).toEqual([{ released: false }]);
  expect((await db.query("select stock, reserved from public.product_variants where id = 'p-8'")).rows)
    .toEqual([{ stock: 3, reserved: 0 }]);
});

it("keeps previously published products and images available at checkout", async () => {
  await api("anon");
  const { rows } = await db.query<{
    data: typeof curatedProduct;
    variants: (typeof curatedVariant)[];
  }>(
    `
    select data, (
      select json_agg(json_build_object('id', id, 'size', size, 'stock', stock))
      from public.product_variants where product_id = products.id
    ) as variants
    from public.products where active and id = $1
  `,
    [curatedId],
  );
  expect(
    filterCatalog(
      rows.map((row) => ({ ...row.data, variants: row.variants })),
      { q: curatedProduct.sku, size: "8" },
    ),
  ).toEqual([{ ...curatedProduct, variants: [curatedVariant] }]);
  expect(
    (
      await db.query(
        "select path from public.product_images where product_id = $1",
        [curatedId],
      )
    ).rows,
  ).toEqual([{ path: curatedProduct.image }]);

  await api("service_role");
  const order = await place(
    "user:" + customer,
    customer,
    crypto.randomUUID(),
    curatedVariant.id,
    1,
    "mock",
  );
  expect(
    (
      await db.query(
        "select name, price from public.order_items where order_id = $1",
        [order],
      )
    ).rows,
  ).toEqual([{ name: curatedProduct.name, price: curatedProduct.price }]);
  expect(
    (
      await db.query(
        "select stock from public.product_variants where id = $1",
        [curatedVariant.id],
      )
    ).rows,
  ).toEqual([{ stock: 1 }]);
});
