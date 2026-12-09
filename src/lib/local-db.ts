import "server-only";
import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { seedCatalog } from "@/lib/catalog";
import { shippingFee, type Checkout } from "@/lib/checkout";
import { isServerless } from "@/lib/hosting";

export class CheckoutError extends Error {}

interface OrderLine {
  name: string;
  size: string;
  quantity: number;
  price: number;
}
export interface Order {
  id: string;
  status: string;
  payment: string;
  subtotal: number;
  shipping: number;
  total: number;
  lines: OrderLine[];
  created: string;
}
let connection: DatabaseSync | undefined;
export function localDb() {
  if (isServerless()) throw new Error("SQLite requires a local Node host");
  if (connection) return connection;
  const path = resolve(
    /* turbopackIgnore: true */ process.env.AURAKICKS_DB_PATH || ".data/aurakicks.sqlite",
  );
  mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec(
    "PRAGMA busy_timeout = 8000; PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON",
  );
  db.exec(`
    create table if not exists variants (id text primary key, stock integer not null check(stock >= 0));
    create table if not exists orders (id text primary key, actor text not null, request_key text not null,
      receipt text not null, address text not null, unique (actor,request_key));
    create table if not exists rate_limits (id text primary key, count integer not null, expires integer not null);
  `);
  db.exec("begin immediate");
  try {
    const insert = db.prepare("insert or ignore into variants values (?, ?)");
    for (const p of seedCatalog)
      for (const v of p.variants) insert.run(v.id, v.stock);
    db.exec("commit");
  } catch (error) {
    db.exec("rollback");
    db.close();
    throw error;
  }
  connection = db;
  return db;
}

export function localRate(id: string, limit: number) {
  const db = localDb();
  const now = Math.floor(Date.now() / 1000);
  db.prepare("delete from rate_limits where expires <= ?").run(now);
  const hit = db
    .prepare(
      `insert into rate_limits values (?,1,?) on conflict (id) do update set count = count + 1 returning count`,
    )
    .get(id, now + 60);
  return Number(hit?.count) <= limit;
}
export function localSales() {
  const result = localDb().prepare(
    "select line.value ->> 'name' as name, sum(line.value ->> 'quantity') as quantity from orders, json_each(orders.receipt, '$.lines') as line group by name",
  ).all();
  return new Map(result.map(row => [String(row.name), Number(row.quantity)]));
}

export function localStock() {
  return new Map(
    localDb()
      .prepare("select id,stock from variants")
      .all()
      .map((row) => [String(row.id), Number(row.stock)]),
  );
}

const variants = new Map(
  seedCatalog.flatMap((product) =>
    product.variants.map(
      (variant) => [variant.id, { product, variant }] as const,
    ),
  ),
);
export function placeLocalOrder(actor: string, input: Checkout): Order {
  const db = localDb();
  db.exec("begin immediate");
  try {
    const previous = db
      .prepare("select receipt from orders where actor=? and request_key=?")
      .get(actor, input.key);
    if (previous) {
      db.exec("commit");
      return JSON.parse(String(previous.receipt)) as Order;
    }
    const decrement = db.prepare(
      "update variants set stock = stock - ? where id=? and stock >= ?",
    );
    const lines = input.items.map(({ variantId, quantity }) => {
      const row = variants.get(variantId);
      if (!row || !decrement.run(quantity, variantId, quantity).changes)
        throw new CheckoutError(
          "A selected size is no longer available in that quantity.",
        );
      return {
        name: row.product.name,
        size: row.variant.size,
        quantity,
        price: row.product.price,
      };
    });
    const subtotal = lines.reduce(
      (sum, row) => sum + row.quantity * row.price,
      0,
    );
    const shipping = shippingFee(input.method, subtotal);
    const order = {
      id: crypto.randomUUID(),
      status: "confirmed",
      payment: "mock",
      subtotal,
      shipping,
      total: subtotal + shipping,
      lines,
      created: new Date().toISOString(),
    };
    db.prepare("insert into orders values (?,?,?,?,?)").run(
      order.id,
      actor,
      input.key,
      JSON.stringify(order),
      JSON.stringify(input.address),
    );
    db.exec("commit");
    return order;
  } catch (error) {
    db.exec("rollback");
    throw error;
  }
}
export function localReceipt(actor: string, id: string) {
  const row = localDb()
    .prepare("select receipt from orders where id=? and actor=?")
    .get(id, actor);
  return row ? (JSON.parse(String(row.receipt)) as Order) : null;
}
