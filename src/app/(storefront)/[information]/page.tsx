import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { disclaimer } from "@/lib/catalog";
const pages = {
  about: {
    title: "More than a pair.",
    body: "AuraKicks is a footwear concept built around the way people move through the city. Track, pavement, and court each bring their own rhythm. Our original demonstration collection explores the shapes and colors that move between them.",
  },
  help: {
    title: "Shipping & returns",
    body: "Standard demo delivery is ₱150 and free on bags of ₱6,000 or more. Express demo delivery is ₱300. Orders and fulfillment are simulated, so there are no physical shipments or returns.",
  },
  privacy: {
    title: "Privacy",
    body: "Guest bag, wishlist and recent searches are stored in your browser. A session cookie protects guest receipts. Configured accounts store profiles, wishlists, addresses and orders in Supabase. Use fictional contact and delivery details during the demo.",
  },
  terms: { title: "Demo terms", body: disclaimer },
};

export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(pages).map((information) => ({ information }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ information: string }>;
}) {
  const key = (await params).information;
  if (!Object.hasOwn(pages, key)) return {};
  return {
    title: pages[key as keyof typeof pages].title,
    alternates: { canonical: "/" + key },
  };
}
export default async function Information({
  params,
}: {
  params: Promise<{ information: string }>;
}) {
  const key = (await params).information;
  if (!Object.hasOwn(pages, key)) notFound();
  const page = pages[key as keyof typeof pages];
  return (
    <article className="shell section information">
      <p className="eyebrow marker">AURAKICKS</p>
      <h1 className="page-title">{page.title}</h1>
      <p>{page.body}</p>
      {key === "about" && (
        <div className="information-image">
          <Image
            fill
            sizes="90vw"
            src="/assets/editorial/about.webp"
            alt="Footwear design studio with an original sneaker prototype"
          />
        </div>
      )}
      <Link className="button dark" href="/shop">
        Explore the collection <ArrowUpRight size={17} />
      </Link>
    </article>
  );
}
