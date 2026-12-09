import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { isServerless } from "@/lib/hosting";
import { hasSupabase, identity, service } from "@/lib/supabase";
import { localRate } from "@/lib/local-db";

const sessionName = "aurakicks_guest";
export async function guestSession(create = false) {
  const jar = await cookies();
  const existing = jar.get(sessionName)?.value;
  if (existing && /^[\da-f]{64}$/.test(existing)) return existing;
  if (!create) return null;
  const guest = randomBytes(32).toString("hex");
  jar.set(sessionName, guest, {
    httpOnly: true,
    sameSite: "lax",
    secure:
      process.env.NODE_ENV === "production" &&
      Boolean(
        isServerless() ||
        process.env.NEXT_PUBLIC_APP_URL?.startsWith("https:"),
      ),
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return guest;
}

export async function orderActor() {
  const user = await identity();
  if (user) return { actor: "user:" + user.id, userId: user.id };
  const session = await guestSession();
  return session
    ? {
        actor: "guest:" + createHash("sha256").update(session).digest("hex"),
        userId: null,
      }
    : null;
}
export async function rate(actor: string, action: string, limit: number) {
  const key = createHash("sha256")
    .update(action + ":" + actor)
    .digest("hex");
  if (!hasSupabase()) return localRate(key, limit);
  const { data, error } = await service().rpc("take_rate_limit", {
    bucket: key,
    max_hits: limit,
  });
  if (error) throw new Error("Could not validate request rate");
  return data === true;
}
