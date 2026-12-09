import Link from "next/link";
import { redirect } from "next/navigation";
import { hasSupabase, identity } from "@/lib/supabase";
import { money } from "@/lib/catalog";
import { AccountForm } from "@/features/account-form";
import { signout } from "@/features/auth-actions";
import { addressSchema } from "@/lib/checkout";
export const metadata = { title: "My Account", robots: { index: false } };
export default async function Account() {
  if (!hasSupabase()) redirect("/auth/login");
  const user = await identity();
  if (!user) redirect("/auth/login");
  const [profile, addresses, orders] = await Promise.all([
    user.client
      .from("profiles")
      .select("display_name")
      .eq("id", user.id)
      .maybeSingle(),
    user.client
      .from("addresses")
      .select("id,data")
      .eq("user_id", user.id)
      .order("created_at"),
    user.client
      .from("orders")
      .select("id,status,total,created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(50),
  ]);
  return (
    <section className="shell section">
      <p className="eyebrow marker">MY AURAKICKS</p>
      <h1 className="page-title">My Account</h1>
      <nav className="toolbar">
        <Link className="button outline" href="/wishlist">
          Wishlist
        </Link>
        <Link className="button outline" href="/auth/reset">
          Change password
        </Link>
        <form action={signout}>
          <button className="button dark">Sign out</button>
        </form>
      </nav>
      <div className="account-grid">
        <section className="panel">
          <h2>Profile</h2>
          <p className="small-note">{user.email}</p>
          <AccountForm mode="profile" name={profile.data?.display_name} />
        </section>
        <section className="panel">
          <h2>Saved addresses</h2>
          {!addresses.data?.length && (
            <p className="small-note">You haven’t saved an address.</p>
          )}
          {addresses.data?.map((record) => {
            const value = addressSchema.safeParse(record.data);
            return (
              value.success && (
                <details key={record.id}>
                  <summary>
                    {value.data.name} · {value.data.city}
                  </summary>
                  <AccountForm
                    mode="address"
                    id={record.id}
                    address={value.data}
                  />
                  <AccountForm mode="delete" id={record.id} />
                </details>
              )
            );
          })}
          <details>
            <summary>Add an address</summary>
            <AccountForm mode="address" />
          </details>
        </section>
      </div>
      <section className="panel" style={{ marginTop: 16 }}>
        <h2>Order history</h2>
        {orders.error ? (
          <p role="alert">Could not load order history.</p>
        ) : !orders.data.length ? (
          <p>No orders yet.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Status</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                {orders.data.map((order) => (
                  <tr key={order.id}>
                    <td>
                      <Link
                        className="text-link"
                        href={"/checkout/confirmation/" + order.id}
                      >
                        {order.id.slice(0, 8).toUpperCase()}
                      </Link>
                    </td>
                    <td>{order.status}</td>
                    <td>{money(order.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </section>
  );
}
