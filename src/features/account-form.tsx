"use client";
import { useActionState } from "react";
import { accountAction } from "@/features/account-actions";
type Address = Record<
  "name" | "street" | "city" | "province" | "postalCode",
  string
>;
const fields = [
  ["name", "Recipient"],
  ["street", "Street address"],
  ["city", "City"],
  ["province", "Province"],
  ["postalCode", "Postal code"],
] as const;
export function AccountForm({
  mode,
  name,
  id,
  address,
}: {
  mode: "profile" | "address" | "delete";
  name?: string;
  id?: string;
  address?: Address;
}) {
  const [state, action, pending] = useActionState(accountAction, {
    message: "",
  });
  return (
    <form action={action} className="form-grid">
      <input type="hidden" name="mode" value={mode} />
      {id && <input type="hidden" name="id" value={id} />}
      {mode === "profile" && (
        <label>
          Display name
          <input
            className="control"
            name="display_name"
            required
            defaultValue={name}
            maxLength={80}
          />
        </label>
      )}
      {mode === "address" &&
        fields.map(([key, label]) => (
          <label key={key}>
            {label}
            <input
              className="control"
              name={key}
              defaultValue={address?.[key]}
              required
              maxLength={key === "street" ? 180 : 80}
            />
          </label>
        ))}
      {state.message && (
        <p
          className={state.ok ? "form-success" : "form-error"}
          role={state.ok ? "status" : "alert"}
        >
          {state.message}
        </p>
      )}
      <button
        className={"button " + (mode === "delete" ? "outline" : "dark")}
        disabled={pending}
      >
        {pending
          ? "Saving…"
          : mode === "delete"
            ? "Remove address"
            : "Save changes"}
      </button>
    </form>
  );
}
