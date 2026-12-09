import { z } from "zod";
import { identity, validOrigin } from "@/lib/supabase";

const input = z.union([
  z.object({ merge: z.array(z.string().max(80)).max(120) }),
  z.object({ productId: z.string().max(80), saved: z.boolean() }),
]);
export async function PUT(request: Request) {
  if (!validOrigin(request)) return new Response(null, { status: 403 });
  const user = await identity();
  if (!user) return new Response(null, { status: 401 });
  const payload = input.safeParse(await request.json().catch(() => null));
  if (!payload.success) return new Response(null, { status: 400 });
  const { client, id } = user;
  const value = payload.data;
  if ("merge" in value && value.merge.length) {
    const { data, error } = await client
      .from("products")
      .select("id")
      .eq("active", true)
      .in("id", [...new Set(value.merge)]);
    if (error) return new Response(null, { status: 503 });
    if (data.length) {
      const result = await client.from("wishlists").upsert(
        data.map((row) => ({ user_id: id, product_id: row.id })),
        { ignoreDuplicates: true },
      );
      if (result.error) return new Response(null, { status: 503 });
    }
  }
  if ("productId" in value) {
    const result = value.saved
      ? await client
          .from("wishlists")
          .upsert(
            { user_id: id, product_id: value.productId },
            { ignoreDuplicates: true },
          )
      : await client
          .from("wishlists")
          .delete()
          .eq("user_id", id)
          .eq("product_id", value.productId);
    if (result.error) return new Response(null, { status: 409 });
  }
  const { data, error } = await client
    .from("wishlists")
    .select("product_id")
    .eq("user_id", id);
  return error
    ? new Response(null, { status: 503 })
    : Response.json(data.map((row) => row.product_id));
}
