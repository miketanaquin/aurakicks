"use server";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { z } from "zod";
import { origin, supabase, identity, hasSupabase } from "@/lib/supabase";
import { guestSession, rate } from "@/lib/session";
import { clientIp } from "@/lib/hosting";

const emailInput = z.email().max(160);
const passwordInput = z.string().min(8).max(128);
export type AuthState = { message: string; ok?: boolean };
export async function authAction(
  _previous: AuthState,
  form: FormData,
): Promise<AuthState> {
  const client = await supabase();
  if (!client) return { message: "Connect Supabase to enable accounts." };
  const mode = form.get("mode");
  if (!["login", "register", "forgot", "reset"].some((value) => value === mode))
    return { message: "Invalid account action." };
  const email = emailInput.safeParse(form.get("email"));
  const password = passwordInput.safeParse(form.get("password"));
  const address = clientIp(await headers());
  try {
    const guest = await guestSession(true);
    if (
      (address && !(await rate(address, "auth-ip", 20))) ||
      !(await rate(guest || "auth", "auth", 8)) ||
      (email.success &&
        !(await rate(email.data.toLowerCase(), "auth-email", 8)))
    )
      return { message: "Too many attempts. Try again in a minute." };
  } catch {
    return { message: "Account services are temporarily unavailable." };
  }
  if (mode === "reset") {
    if (!password.success)
      return { message: "Use a password with at least eight characters." };
    if (!(await identity()))
      return { message: "Open a valid password reset link or sign in first." };
    const { error } = await client.auth.updateUser({ password: password.data });
    return error
      ? { message: "Could not update password." }
      : { message: "Password updated.", ok: true };
  }
  if (!email.success) return { message: "Enter a valid email address." };
  if (mode === "forgot") {
    await client.auth.resetPasswordForEmail(email.data, {
      redirectTo: origin() + "/auth/confirm?next=reset",
    });
    return {
      message:
        "If this address has an account, a reset link will arrive shortly.",
      ok: true,
    };
  }
  if (!password.success)
    return { message: "Use a password with at least eight characters." };
  if (mode === "register") {
    const name = z.string().trim().min(2).max(80).safeParse(form.get("name"));
    if (!name.success) return { message: "Enter your name." };
    const { data, error } = await client.auth.signUp({
      email: email.data,
      password: password.data,
      options: {
        data: { name: name.data },
        emailRedirectTo: origin() + "/auth/confirm",
      },
    });
    if (error)
      return {
        message:
          "Could not create the account. Confirm your details or try signing in.",
      };
    if (data.session) redirect("/account");
    return { message: "Check your email to verify your account.", ok: true };
  }
  const { error } = await client.auth.signInWithPassword({
    email: email.data,
    password: password.data,
  });
  if (error)
    return {
      message:
        "Sign-in failed. Check your email and password or verify your account.",
    };
  redirect("/account");
}
export async function signout() {
  if (hasSupabase()) await (await supabase())?.auth.signOut();
  redirect("/");
}
