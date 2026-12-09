import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { Providers } from "@/components/providers";
import { identity } from "@/lib/supabase";
import "./globals.css";

const origin = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
export const metadata: Metadata = {
  metadataBase: new URL(origin),
  title: { default: "AuraKicks — Own Your Aura.", template: "%s | AuraKicks" },
  description:
    "Discover sneaker culture with AuraKicks. Explore fresh silhouettes, iconic styles, and footwear that makes every step your statement.",
  icons: {
    icon: "/assets/branding/favicon.ico",
    apple: "/assets/branding/apple-touch-icon.png",
  },
  openGraph: {
    siteName: "AuraKicks",
    type: "website",
    images: ["/assets/social/open-graph.webp"],
  },
  twitter: {
    card: "summary_large_image",
    images: ["/assets/social/open-graph.webp"],
  },
  robots:
    process.env.ALLOW_INDEXING === "true"
      ? undefined
      : { index: false, follow: false },
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const account = await identity();
  return (
    <html lang="en-PH" data-scroll-behavior="smooth" className={GeistSans.variable}>
      <body>
        <Providers key={account?.id ?? "guest"} accountId={account?.id}>
          {children}
        </Providers>
      </body>
    </html>
  );
}
