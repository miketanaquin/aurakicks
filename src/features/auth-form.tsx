"use client";
import { useActionState } from "react";
import Link from "next/link";
import { authAction } from "@/features/auth-actions";

export function AuthForm({
  mode,
}: {
  mode: "login" | "register" | "forgot" | "reset";
}) {
  const [state, action, pending] = useActionState(authAction, { message: "" });
  return (
    <form className="form-grid" action={action}>
      <input type="hidden" name="mode" value={mode} />
      {mode === "register" && (
        <label>
          Name
          <input
            className="control"
            name="name"
            autoComplete="name"
            required
            maxLength={80}
          />
        </label>
      )}
      {mode !== "reset" && (
        <label>
          Email
          <input
            className="control"
            type="email"
            name="email"
            autoComplete="email"
            required
            maxLength={160}
          />
        </label>
      )}
      {mode !== "forgot" && (
        <label>
          {mode === "reset" ? "New password" : "Password"}
          <input
            className="control"
            type="password"
            name="password"
            autoComplete={
              mode === "login" ? "current-password" : "new-password"
            }
            required
            minLength={8}
            maxLength={128}
          />
        </label>
      )}
      {state.message && (
        <p
          role={state.ok ? "status" : "alert"}
          className={state.ok ? "form-success" : "form-error"}
        >
          {state.message}
        </p>
      )}
      <button className="button dark" disabled={pending}>
        {pending
          ? "Please wait…"
          : {
              login: "Sign in",
              register: "Create account",
              forgot: "Send reset link",
              reset: "Update password",
            }[mode]}
      </button>
      <div className="chips">
        {mode !== "login" && (
          <Link href="/auth/login" className="text-link">
            Sign in
          </Link>
        )}
        {mode === "login" && (
          <>
            <Link href="/auth/register" className="text-link">
              Create an account
            </Link>
            <Link href="/auth/forgot" className="text-link">
              Forgot password?
            </Link>
          </>
        )}
      </div>
    </form>
  );
}
