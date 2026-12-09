import { Wishlist } from "@/features/shopping";
import { catalog } from "@/lib/catalog-server";
export const dynamic = "force-dynamic";
export const metadata = { title: "Wishlist", robots: { index: false } };
export default async function WishlistPage() {
  return (
    <section className="shell section">
      <h1 className="page-title">Wishlist</h1>
      <Wishlist products={await catalog()} />
    </section>
  );
}
