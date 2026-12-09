import type { MetadataRoute } from "next";
import { catalog } from "@/lib/catalog-server";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  return [
    "",
    "/shop",
    "/about",
    ...(await catalog()).map((product) => "/product/" + product.slug),
  ].map((path) => ({ url: origin + path }));
}
