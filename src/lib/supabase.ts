import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { isNetlify } from "@/lib/hosting";

export function hasSupabase() {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );
}

export async function supabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  const store = await cookies();
  return createServerClient(url, key, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (values) => {
        try {
          values.forEach(({ name, value, options }) =>
            store.set(name, value, options),
          );
        } catch {}
      },
    },
  });
}

export function service() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key)
    throw new Error("Supabase service configuration is missing");
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function identity() {
  const client = await supabase();
  if (!client) return null;
  const { data, error } = await client.auth.getClaims();
  const id = data?.claims.sub;
  if (error || !id) return null;
  return {
    client,
    id,
    email: typeof data.claims.email === "string" ? data.claims.email : "",
  };
}

export function origin() {
  return (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(
    /\/$/,
    "",
  );
}

export function validOrigin(request: Request) {
  const value = request.headers.get("origin");
  if (!value) return false;
  if (value === new URL(request.url).origin) return true;
  const netlify = isNetlify();
  if (value === origin() && (!netlify || process.env.NEXT_PUBLIC_APP_URL))
    return true;
  if (netlify) return false;
  if (process.env.VERCEL) {
    return [process.env.VERCEL_URL, process.env.VERCEL_BRANCH_URL].some(host => host && value === "https://" + host);
  }
  try {
    const candidate = new URL(value);
    return candidate.origin === value
      && ["http:", "https:"].includes(candidate.protocol)
      && ["localhost", "127.0.0.1", "[::1]"].includes(candidate.hostname)
      && candidate.host === request.headers.get("host");
  } catch { return false; }
}
