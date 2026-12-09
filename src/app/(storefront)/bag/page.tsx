import { Bag } from "@/features/shopping";
export const metadata = { title: "Shopping Bag", robots: { index: false } };
export default function BagPage() {
  return (
    <section className="shell section">
      <h1 className="page-title">Shopping Bag</h1>
      <Bag />
    </section>
  );
}
