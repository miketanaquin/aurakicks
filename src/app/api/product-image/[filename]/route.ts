import { service, hasSupabase } from "@/lib/supabase";
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ filename: string }> },
) {
  const name = (await params).filename;
  if (!hasSupabase() || !/^[0-9a-f-]{36}\.webp$/.test(name))
    return new Response(null, { status: 404 });
  const { data, error } = await service()
    .storage.from("product-images")
    .download(name);
  if (error || !data) return new Response(null, { status: 404 });
  return new Response(data, {
    headers: {
      "content-type": "image/webp",
      "cache-control": "public,max-age=31536000,immutable",
    },
  });
}
