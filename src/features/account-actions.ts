"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { identity } from "@/lib/supabase";
import { addressSchema } from "@/lib/checkout";

export type AccountState = { message: string; ok?: boolean };
export async function accountAction(
  _previous: AccountState,
  form: FormData,
): Promise<AccountState> {
  const user = await identity();
  if (!user) return { message: "Sign in to update your account." };
  const mode = form.get("mode");
  let error;
  if (mode === "profile") {
    const name = z
      .string()
      .trim()
      .min(2)
      .max(80)
      .safeParse(form.get("display_name"));
    if (!name.success) return { message: "Enter your name." };
    ({ error } = await user.client
      .from("profiles")
      .update({ display_name: name.data })
      .eq("id", user.id));
  } else if (mode === "address") {
    const values = addressSchema.safeParse({
      ...Object.fromEntries(form),
      email: user.email,
    });
    if (!values.success)
      return { message: "Enter a complete Philippine address." };
    const id = z.uuid().safeParse(form.get("id"));
    if (id.success) {
      ({ error } = await user.client
        .from("addresses")
        .update({ data: values.data })
        .eq("id", id.data)
        .eq("user_id", user.id));
    } else {
      ({ error } = await user.client
        .from("addresses")
        .insert({ data: values.data, user_id: user.id }));
    }
  } else if (mode === "delete") {
    const id = z.uuid().safeParse(form.get("id"));
    if (!id.success) return { message: "Invalid address." };
    ({ error } = await user.client
      .from("addresses")
      .delete()
      .eq("id", id.data)
      .eq("user_id", user.id));
  } else return { message: "Invalid account action." };
  if (error) return { message: "Could not save your changes." };
  revalidatePath("/account");
  return { message: "Changes saved.", ok: true };
}
