import Link from "next/link";
import Image from "next/image";
export default function NotFound() {
  return (
    <main className="shell section empty">
      <Image
        src="/assets/illustrations/concrete-fork.webp"
        width={250}
        height={136}
        loading="eager"
        alt=""
      />
      <h1>Wrong turn.</h1>
      <p>We couldn’t find that page.</p>
      <Link className="button dark" href="/">
        Back to AuraKicks
      </Link>
    </main>
  );
}
