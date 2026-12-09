import Link from "next/link";
import { notFound } from "next/navigation";
import { catalog } from "@/lib/catalog-server";
import { ProductDetails } from "@/features/product-details";
import { ProductCard } from "@/components/product-card";
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const slug = (await params).slug;
  const product = (await catalog()).find((p) => p.slug === slug);
  if (!product) return {};
  return {
    title: product.name + " — " + product.color,
    description: product.description,
    alternates: { canonical: "/product/" + product.slug },
    openGraph: { images: [product.image] },
  };
}
export default async function Details({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const slug = (await params).slug;
  const products = await catalog();
  const product = products.find((p) => p.slug === slug);
  if (!product) notFound();
  const related = products
    .filter((p) => p.id !== product.id && p.category === product.category)
    .slice(0, 4);
  return (
    <section className="shell section">
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <Link href="/">Home</Link>
        <span>/</span>
        <Link href="/shop">Shop</Link>
        <span>/</span>
        <span aria-current="page">{product.name}</span>
      </nav>
      <ProductDetails product={product} />
      <div className="section compact">
        <div className="section-heading">
          <h2>You may also like</h2>
        </div>
        <div className="product-rail">
          {related.map((p) => (
            <ProductCard product={p} key={p.id} />
          ))}
        </div>
      </div>
    </section>
  );
}
