import Image from "next/image";
import Link from "next/link";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { catalog } from "@/lib/catalog-server";
import { ProductCard } from "@/components/product-card";
import { Newsletter } from "@/components/chrome";
import type { Product } from "@/lib/catalog";

export const dynamic = "force-dynamic";
export const metadata = { alternates: { canonical: "/" } };

const banner = (name: string, mobile = false) =>
  "/assets/banners/" + (mobile ? "mobile" : "desktop") + "/" + name + ".webp";

function Products({
  title,
  note,
  items,
  href,
  id,
}: {
  title: string;
  note?: string;
  items: Product[];
  href: string;
  id?: string;
}) {
  return (
    <section className="shell section" id={id}>
      <div className="section-heading">
        <div>
          {note && <p className="eyebrow marker">{note}</p>}
          <h2>{title}</h2>
        </div>
        <Link className="text-link" href={href}>
          View all <ArrowUpRight size={17} />
        </Link>
      </div>
      <div className="product-rail">
        {items.map((product) => (
          <ProductCard product={product} key={product.id} />
        ))}
      </div>
    </section>
  );
}
function Editorial({
  title,
  copy,
  cta,
  href,
  name,
  reverse = false,
}: {
  title: string;
  copy?: string;
  cta: string;
  href: string;
  name: string;
  reverse?: boolean;
}) {
  return (
    <section className={"editorial " + (reverse ? "reverse" : "")}>
      <div className="editorial-photo">
        <picture>
          <source media="(max-width: 690px)" srcSet={banner(name, true)} />
          <Image
            src={banner(name)}
            alt=""
            fill
            unoptimized
            sizes="(max-width: 690px) 100vw, 66vw"
          />
        </picture>
      </div>
      <div className="editorial-copy">
        <h2>{title}</h2>
        {copy && <p>{copy}</p>}
        <Link href={href} className="button dark">
          {cta}
          <ArrowUpRight size={17} />
        </Link>
      </div>
    </section>
  );
}
const collections = [
  { name: "Men", image: "men", headline: "BUILT TO MOVE." },
  { name: "Women", image: "women", headline: "MOVE YOUR WAY." },
  { name: "Kids", image: "kids", headline: "SMALL STEPS. BIG ENERGY." },
];

export default async function Home() {
  const products = await catalog();
  return (
    <>
      <section className="hero" aria-labelledby="hero-title">
        <picture>
          <source media="(max-width: 690px)" srcSet={banner("hero", true)} />
          <Image
            src={banner("hero")}
            alt=""
            fill
            unoptimized
            loading="eager"
            fetchPriority="high"
            className="hero-photo"
          />
        </picture>
        <div className="hero-shade" />
        <div className="shell hero-inner">
          <div className="hero-content">
            <p className="eyebrow hero-kicker">
              <span /> THE AURAKICKS COLLECTION
            </p>
            <h1 id="hero-title">
              OWN YOUR
              <br />
              AURA<span>.</span>
            </h1>
            <p className="hero-desc">
              More than sneakers. A statement in every step.
            </p>
            <Link href="/shop" className="button volt">
              Explore Collection <ArrowUpRight size={19} />
            </Link>
          </div>
          <a
            href="#featured"
            className="hero-next"
            aria-label="Scroll to featured sneakers"
          >
            <ArrowDownRight size={22} />
          </a>
        </div>
      </section>
      <Products
        id="featured"
        note="THE AURAKICKS EDIT"
        title="Featured Sneakers"
        items={products.filter((p) => p.featured).slice(0, 4)}
        href="/shop"
      />
      <Editorial
        title="THE NEXT DROP."
        copy="Fresh silhouettes. New energy."
        cta="Shop New Arrivals"
        href="/shop?new=1"
        name="next-drop"
      />
      <section className="shell section">
        <div className="section-heading">
          <div>
            <h2>Shop by Category</h2>
          </div>
          <Link className="text-link" href="/shop">
            Shop all <ArrowUpRight size={17} />
          </Link>
        </div>
        <nav className="category-quick" aria-label="Sneaker categories">
          {["Lifestyle", "Running", "Streetwear", "Training", "Court"].map(
            (name) => (
              <Link key={name} href={"/shop?category=" + name}>
                {name}
                <ArrowUpRight size={15} />
              </Link>
            ),
          )}
        </nav>
        <div className="collection-grid">
          {collections.map(({ name, image, headline }) => (
            <Link
              className="collection-tile"
              href={"/shop?audience=" + name}
              key={name}
            >
              <Image
                src={"/assets/campaigns/" + image + ".webp"}
                alt=""
                fill
                unoptimized
                sizes="(max-width: 650px) 88vw, 33vw"
              />
              <div className="collection-caption">
                <div>
                  <p>{name}&apos;s collection</p>
                  <h3>{headline}</h3>
                </div>
                <span>
                  <ArrowUpRight size={22} />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>
      <Editorial
        title="IN THE ROTATION."
        cta="Shop Trending"
        href="/shop?sort=popular"
        name="trending"
        reverse
      />
      <Products
        title="Trending Sneakers"
        items={[...products]
          .sort((a, b) => b.popularity - a.popularity)
          .slice(4, 8)}
        href="/shop?sort=popular"
      />
      <Editorial
        title="BEYOND THE STREETS."
        copy="Made for wherever life takes you."
        cta="Explore Streetwear"
        href="/shop?category=Streetwear"
        name="streetwear"
      />
      <section className="shell section">
        <div className="section-heading">
          <h2>Shop by Brand</h2>
          <Link className="text-link" href="/brands">
            View brands <ArrowUpRight size={17} />
          </Link>
        </div>
        <div className="brand-grid">
          {Array.from(new Set(products.map((p) => p.brand))).map((brand) => (
            <Link href={"/shop?brand=" + encodeURIComponent(brand)} key={brand}>
              {brand}
              <ArrowUpRight size={18} />
            </Link>
          ))}
        </div>
      </section>
      <Editorial
        title="CHASE WHAT’S NEXT."
        cta="Explore Running"
        href="/shop?category=Running"
        name="running"
        reverse
      />
      <section className="shell section compact">
        <div className="section-heading">
          <h2>Popular Collections</h2>
        </div>
        <div className="category-quick">
          <Link href="/shop?category=Lifestyle">
            Everyday Rotation <ArrowUpRight size={15} />
          </Link>
          <Link href="/shop?category=Court">
            Court Classics <ArrowUpRight size={15} />
          </Link>
          <Link href="/shop?new=1">
            Fresh Silhouettes <ArrowUpRight size={15} />
          </Link>
        </div>
      </section>
      <Products
        title="Best Sellers"
        items={[...products]
          .sort((a, b) => b.popularity - a.popularity)
          .slice(0, 4)}
        href="/shop?sort=popular"
      />
      <Editorial
        title="HEAT FOR LESS."
        cta="Explore Sale"
        href="/shop?sale=1"
        name="sale"
      />
      <Editorial
        title="MORE THAN A PAIR."
        copy="Your style. Your movement. Your aura."
        cta="Discover AuraKicks"
        href="/about"
        name="story"
        reverse
      />
      <section className="newsletter">
        <div className="shell newsletter-inner">
          <div>
            <p className="eyebrow marker">THE AURAKICKS NEWSLETTER</p>
            <h2>Stay in the loop.</h2>
          </div>
          <Newsletter />
        </div>
      </section>
    </>
  );
}
