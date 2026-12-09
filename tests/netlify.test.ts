import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { GET } from "@/app/api/catalog/route";
import { POST, PUT } from "@/app/api/checkout/route";
import { clientIp, isServerless } from "@/lib/hosting";
import { localDb } from "@/lib/local-db";
import { canCheckout, receipt } from "@/lib/orders";

const site = "https://aurakicks.example";

beforeEach(() => {
  for (const name of [
    "AURAKICKS_NETLIFY_BUILD",
    "NETLIFY",
    "SITE_ID",
    "URL",
    "VERCEL",
    "NEXT_PUBLIC_APP_URL",
    "NEXT_PUBLIC_SUPABASE_URL",
    "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
    "SUPABASE_SECRET_KEY",
  ]) {
    vi.stubEnv(name, undefined);
  }
});

afterEach(() => vi.unstubAllEnvs());

it("serves the bundled catalog and disables orders on Netlify without Supabase", async () => {
  vi.stubEnv("SITE_ID", "test-site");
  vi.stubEnv("URL", site);
  expect(isServerless()).toBe(true);
  expect(() => localDb()).toThrow("SQLite requires a local Node host");
  expect(await receipt("guest:test", crypto.randomUUID())).toBeNull();

  const catalog = await GET(new Request(site + "/api/catalog"));
  expect(catalog.status).toBe(200);
  expect(await catalog.json()).toMatchObject({
    count: 120,
    products: expect.arrayContaining([
      expect.objectContaining({ slug: expect.any(String) }),
    ]),
  });

  for (const [method, handler] of [["PUT", PUT], ["POST", POST]] as const) {
    const request = (origin: string) =>
      new Request(site + "/api/checkout", {
        method,
        headers: { origin },
      });
    expect((await handler(request(site))).status).toBe(503);
    expect((await handler(request("http://localhost:3000"))).status).toBe(403);
  }
});

it("requires the complete hosted checkout configuration and uses Netlify's client IP", () => {
  expect(canCheckout()).toBe(true);
  vi.stubEnv("AURAKICKS_NETLIFY_BUILD", "true");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://test.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test");
  expect(canCheckout()).toBe(false);
  vi.stubEnv("SUPABASE_SECRET_KEY", "sb_secret_test");
  expect(canCheckout()).toBe(true);

  const headers = new Headers({
    "x-forwarded-for": "192.0.2.1",
    "x-vercel-forwarded-for": "192.0.2.2",
  });
  expect(clientIp(headers)).toBeNull();
  headers.set("x-nf-client-connection-ip", "192.0.2.3");
  expect(clientIp(headers)).toBe("192.0.2.3");
});
