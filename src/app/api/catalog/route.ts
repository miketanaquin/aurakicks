import { catalog } from "@/lib/catalog-server";
import { filterCatalog, type Filters } from "@/lib/catalog";

export async function GET(request: Request) {
  const query =
    new URL(request.url).searchParams.get("q")?.trim().slice(0, 100) || "";
  const filters: Filters = { q: query };
  try {
    const matched = filterCatalog(await catalog(), filters);
    return Response.json({
      count: matched.length,
      products: matched
        .slice(0, 6)
        .map(({ name, slug, brand, image }) => ({ name, slug, brand, image })),
    });
  } catch {
    return Response.json(
      { message: "Search is temporarily unavailable." },
      { status: 503 },
    );
  }
}
