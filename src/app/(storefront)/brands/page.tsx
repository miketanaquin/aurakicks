import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { catalog } from "@/lib/catalog-server";
export const metadata = {
  title: "Brands",
  alternates: { canonical: "/brands" },
};
export default async function Brands() {
  const names = [
    ...new Set((await catalog()).map((product) => product.brand)),
  ].sort();
  return (
    <section className="shell section">
      <p className="eyebrow marker">THE AURAKICKS DEMO CATALOG</p>
      <h1 className="page-title">Shop by Brand</h1>
      <div className="brand-grid">
        {names.map((name) => (
          <Link key={name} href={"/shop?brand=" + encodeURIComponent(name)}>
            {name}
            <ArrowUpRight size={18} />
          </Link>
        ))}
      </div>
    </section>
  );
}
