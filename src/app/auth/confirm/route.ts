import { NextResponse } from "next/server";
import { origin, supabase } from "@/lib/supabase";
export async function GET(request: Request) {
  const query = new URL(request.url).searchParams;
  const client = await supabase();
  const token = query.get("token_hash");
  const code = query.get("code");
  const type = query.get("type");
  const recovery = type === "recovery" || query.get("next") === "reset";
  if (
    client &&
    token &&
    (type === "email" || type === "signup" || type === "recovery")
  ) {
    const { error } = await client.auth.verifyOtp({ token_hash: token, type });
    if (!error)
      return NextResponse.redirect(
        origin() + (recovery ? "/auth/reset" : "/account"),
      );
  }
  if (client && code) {
    const { error } = await client.auth.exchangeCodeForSession(code);
    if (!error)
      return NextResponse.redirect(
        origin() + (recovery ? "/auth/reset" : "/account"),
      );
  }
  return NextResponse.redirect(origin() + "/auth/login?link=invalid");
}
