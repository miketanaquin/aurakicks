import { CheckoutForm } from "@/features/shopping";
import { canCheckout, checkoutMode } from "@/lib/orders";
import { identity } from "@/lib/supabase";
export const metadata = { title: "Checkout", robots: { index: false } };
export default async function CheckoutPage() {
  const user = await identity();
  return (
    <section className="shell section">
      <h1 className="page-title">Checkout</h1>
      <CheckoutForm
        mode={checkoutMode()}
        enabled={canCheckout()}
        email={user?.email}
      />
    </section>
  );
}
