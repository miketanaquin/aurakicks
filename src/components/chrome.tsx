"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowRight,
  ChevronDown,
  Heart,
  Menu,
  Search,
  ShoppingBag,
  UserRound,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Drawer } from "@/components/dialog";
import { Bag } from "@/features/shopping";
import { useShopping, useUi } from "@/components/providers";
import { disclaimer } from "@/lib/catalog";

const links = [
  {
    label: "New & Featured",
    href: "/shop?new=1",
    items: [
      ["New arrivals", "/shop?new=1"],
      ["Trending", "/shop?sort=popular"],
      ["All sneakers", "/shop"],
    ],
  },
  ...["Men", "Women", "Kids"].map((label) => ({
    label,
    href: "/shop?audience=" + label,
    items: [
      ["Shop all " + label.toLowerCase(), "/shop?audience=" + label],
      ["Lifestyle", "/shop?audience=" + label + "&category=Lifestyle"],
      ["Running", "/shop?audience=" + label + "&category=Running"],
    ],
  })),
  {
    label: "Brands",
    href: "/brands",
    items: ["AuraKicks", "Form Division", "Pace Works", "District Atelier"].map(
      (brand) => [brand, "/shop?brand=" + encodeURIComponent(brand)],
    ),
  },
  {
    label: "Sale",
    href: "/shop?sale=1",
    items: [
      ["All sale styles", "/shop?sale=1"],
      ["Lifestyle sale", "/shop?sale=1&category=Lifestyle"],
    ],
  },
];
const suggestions = ["Running", "Velocity", "Streetwear", "Court"];
interface SearchResult {
  count: number;
  products: {
    name: string;
    slug: string;
    brand: string;
    image: string;
  }[];
}

function SearchPanel({ close }: { close: () => void }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [term, setTerm] = useState("");
  const [recent, setRecent] = useState<string[]>(() => {
    try {
      const stored: unknown = JSON.parse(
        localStorage.getItem("aurakicks-search") || "[]",
      );
      return Array.isArray(stored)
        ? stored
            .filter((value): value is string => typeof value === "string")
            .slice(0, 5)
        : [];
    } catch {
      return [];
    }
  });
  useEffect(() => {
    const timer = setTimeout(() => setTerm(query.trim()), 240);
    return () => clearTimeout(timer);
  }, [query]);
  const result = useQuery<SearchResult>({
    queryKey: ["search", term],
    enabled: term.length >= 2,
    staleTime: 60_000,
    queryFn: async ({ signal }) => {
      const r = await fetch("/api/catalog?q=" + encodeURIComponent(term), {
        signal,
      });
      if (!r.ok) throw new Error("Search unavailable");
      return r.json();
    },
  });
  const remember = () => {
    if (query.trim()) {
      const values = [...new Set([query.trim(), ...recent])].slice(0, 5);
      setRecent(values);
      try {
        localStorage.setItem("aurakicks-search", JSON.stringify(values));
      } catch {}
    }
    close();
  };
  return (
    <div className="drawer-body">
      <form
        action="/shop"
        role="search"
        className="search-form"
        onSubmit={(event) => {
          event.preventDefault();
          if (!query.trim()) return;
          remember();
          router.push("/shop?q=" + encodeURIComponent(query.trim()));
        }}
      >
        <input
          type="search"
          aria-label="Search sneakers"
          name="q"
          placeholder="Try ‘Velocity’"
          value={query}
          maxLength={100}
          onChange={(event) => setQuery(event.target.value)}
        />
        <button className="icon-button" aria-label="Submit search">
          <Search size={22} />
        </button>
      </form>
      {term.length < 2 ? (
        <>
          <p className="eyebrow">Popular searches</p>
          <div className="chips">
            {suggestions.map((label) => (
              <button
                type="button"
                className="chip"
                key={label}
                onClick={() => setQuery(label)}
              >
                {label}
              </button>
            ))}
          </div>
          {!!recent.length && (
            <>
              <p className="eyebrow">Recent searches</p>
              <div className="chips">
                {recent.map((label) => (
                  <button
                    type="button"
                    className="chip"
                    key={label}
                    onClick={() => setQuery(label)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </>
          )}
        </>
      ) : result.isFetching ? (
        <p role="status">Searching…</p>
      ) : result.isError ? (
        <p role="alert">Search is temporarily unavailable.</p>
      ) : (
        <>
          <p className="eyebrow" role="status">
            {result.data?.count ?? 0} results
          </p>
          {!result.data?.count && (
            <p>Try a different name, brand, or colorway.</p>
          )}
          {result.data?.products.map((item) => (
            <Link
              className="search-result"
              key={item.slug}
              href={"/product/" + item.slug}
              onClick={remember}
            >
              <Image src={item.image} width={60} height={60} alt="" />
              <span>
                {item.name}
                <small>{item.brand}</small>
              </span>
              <ArrowRight size={17} />
            </Link>
          ))}
        </>
      )}
    </div>
  );
}

export function Header() {
  const { bagOpen, setBagOpen } = useUi();
  const { bag, wishlist } = useShopping();
  const [panel, setPanel] = useState<"search" | "menu" | null>(null);
  const [active, setActive] = useState<number | null>(null);
  const header = useRef<HTMLElement>(null);
  const bagButton = useRef<HTMLButtonElement>(null);
  const searchButton = useRef<HTMLButtonElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const count = bag.reduce((sum, item) => sum + item.quantity, 0);
  useEffect(() => {
    const close = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !header.current?.contains(event.target)
      )
        setActive(null);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, []);
  return (
    <>
      <div className="announcement">
        <span className="announcement-dot" />
        <span>THE NEXT DROP IS HERE</span>
        <Link href="/shop?new=1">
          Shop new arrivals <ArrowRight size={12} />
        </Link>
      </div>
      <header
        className="site-header"
        ref={header}
        onKeyDown={(event) => {
          if (event.key === "Escape" && active !== null) {
            header.current
              ?.querySelector<HTMLButtonElement>('[aria-expanded="true"]')
              ?.focus();
            setActive(null);
          }
        }}
      >
        <div className="header-inner shell">
          <Link href="/" aria-label="AuraKicks home" className="brand">
            <Image
              src="/assets/branding/aurakicks-logo-primary.svg"
              width={162}
              height={30}
              alt="AuraKicks"
            />
          </Link>
          <nav className="desktop-nav" aria-label="Main navigation">
            {links.map((entry, index) => (
              <div
                key={entry.label}
                className={"nav-item" + (active === index ? " active" : "")}
              >
                <Link href={entry.href} onClick={() => setActive(null)}>
                  {entry.label}
                </Link>
                <button
                  type="button"
                  aria-label={"Browse " + entry.label + " categories"}
                  aria-expanded={active === index}
                  aria-controls="mega-menu"
                  className="nav-expand"
                  onClick={() => setActive(active === index ? null : index)}
                >
                  <ChevronDown size={12} />
                </button>
              </div>
            ))}
          </nav>
          <div className="header-actions">
            <button
              ref={searchButton}
              type="button"
              aria-label="Search"
              className="icon-button"
              onClick={() => {
                setActive(null);
                setPanel("search");
              }}
            >
              <Search size={20} />
            </button>
            <Link
              href="/account"
              aria-label="Account"
              className="icon-button desktop-utility"
            >
              <UserRound size={20} />
            </Link>
            <Link
              href="/wishlist"
              aria-label={"Wishlist, " + wishlist.length + " saved"}
              className="icon-button desktop-utility"
            >
              <Heart size={20} />
            </Link>
            <button
              ref={bagButton}
              type="button"
              aria-label={"Shopping bag, " + count + " items"}
              className="icon-button bag-icon"
              onClick={() => {
                setActive(null);
                setBagOpen(true);
              }}
            >
              <ShoppingBag size={20} />
              <span aria-hidden="true">{count}</span>
            </button>
            <button
              ref={menuButton}
              type="button"
              aria-label="Open menu"
              className="icon-button mobile-menu"
              onClick={() => setPanel("menu")}
            >
              <Menu size={23} />
            </button>
          </div>
        </div>
        {active !== null && (
          <div className="mega-menu" id="mega-menu">
            <div className="shell mega-inner">
              <div>
                <p className="eyebrow">Explore</p>
                <h2>{links[active].label}</h2>
              </div>
              <div className="mega-links">
                {links[active].items.map(([label, href]) => (
                  <Link href={href} key={href} onClick={() => setActive(null)}>
                    {label}
                    <ArrowRight size={16} />
                  </Link>
                ))}
              </div>
              <Link
                className="mega-feature"
                href="/shop?new=1"
                onClick={() => setActive(null)}
              >
                The Next Drop <ArrowDown size={18} />
              </Link>
            </div>
          </div>
        )}
      </header>
      <Drawer
        open={panel === "menu"}
        onOpenChange={(open) => {
          if (!open) setPanel(null);
        }}
        title="Menu"
        placement="left"
        restoreFocus={() => menuButton.current?.focus()}
      >
        <nav className="drawer-body mobile-nav" aria-label="Mobile navigation">
          {links.map((entry) => (
            <details key={entry.label}>
              <summary>
                {entry.label}
                <ChevronDown size={17} />
              </summary>
              {entry.items.map(([label, href]) => (
                <Link href={href} key={href} onClick={() => setPanel(null)}>
                  {label}
                </Link>
              ))}
            </details>
          ))}
          <Link href="/account" onClick={() => setPanel(null)}>
            <UserRound size={18} /> Account
          </Link>
          <Link href="/wishlist" onClick={() => setPanel(null)}>
            <Heart size={18} /> Wishlist
          </Link>
        </nav>
      </Drawer>
      <Drawer
        open={panel === "search"}
        onOpenChange={(open) => {
          if (!open) setPanel(null);
        }}
        title="Find your next pair"
        restoreFocus={() => searchButton.current?.focus()}
      >
        {panel === "search" && <SearchPanel close={() => setPanel(null)} />}
      </Drawer>
      <Drawer
        open={bagOpen}
        onOpenChange={setBagOpen}
        title="Shopping bag"
        restoreFocus={() => bagButton.current?.focus()}
      >
        <Bag compact />
      </Drawer>
    </>
  );
}

export function Newsletter() {
  const [done, setDone] = useState(false);
  return (
    <form
      className="newsletter-form"
      onSubmit={(event) => {
        event.preventDefault();
        setDone(true);
      }}
    >
      {done ? (
        <p role="status">You’re on the demo list. No email will be sent.</p>
      ) : (
        <>
          <label className="sr-only" htmlFor="newsletter-email">
            Email address
          </label>
          <input
            id="newsletter-email"
            type="email"
            name="email"
            placeholder="Your email address"
            required
            maxLength={160}
          />
          <button className="button volt" type="submit">
            Sign up <ArrowRight size={17} />
          </button>
        </>
      )}
    </form>
  );
}

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="shell footer-inner">
        <div className="footer-columns">
          <div>
            <Link href="/" aria-label="AuraKicks home">
              <Image
                src="/assets/branding/aurakicks-logo-white.svg"
                width={178}
                height={34}
                alt="AuraKicks"
              />
            </Link>
            <p>Every Step. Your Statement.</p>
          </div>
          <div>
            <h2>Shop</h2>
            <Link href="/shop?new=1">New arrivals</Link>
            <Link href="/shop?category=Running">Running</Link>
            <Link href="/shop?category=Streetwear">Streetwear</Link>
            <Link href="/shop?sale=1">Sale</Link>
          </div>
          <div>
            <h2>Support</h2>
            <Link href="/help">Shipping &amp; returns</Link>
            <Link href="/account">My account</Link>
            <Link href="/wishlist">Wishlist</Link>
          </div>
          <div>
            <h2>AuraKicks</h2>
            <Link href="/about">Our story</Link>
            <Link href="/privacy">Privacy</Link>
            <Link href="/terms">Terms</Link>
          </div>
        </div>
        <div className="footer-legal">
          <div className="footer-attribution">
            <span>© {new Date().getFullYear()} AuraKicks</span>
            <span>Developed by Mike Louie Tanaquin</span>
          </div>
          <p>{disclaimer}</p>
        </div>
      </div>
    </footer>
  );
}
