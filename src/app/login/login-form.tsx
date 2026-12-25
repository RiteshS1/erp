"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FormError, Input } from "@/components/ui/form";
import { login, type LoginState } from "./actions";

export function LoginForm({ demoUsers }: { demoUsers: { email: string; role: string }[] }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, {});

  return (
    <form action={action} className="flex flex-col gap-4">
      <FormError message={state.error} />
      <Field label="Work email" htmlFor="email">
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          required
          defaultValue={state.email}
        />
      </Field>
      <Field label="Password" htmlFor="password">
        <Input id="password" name="password" type="password" autoComplete="current-password" required />
      </Field>
      <Button type="submit" disabled={pending}>
        {pending ? "Signing in…" : "Sign in"}
      </Button>

      {demoUsers.length > 0 && (
        <div className="border-line-strong text-muted mt-2 rounded-md border border-dashed p-3 text-xs">
          <p className="text-ink mb-1.5 font-medium">Demo accounts (password: Aurora@2026!)</p>
          <ul className="grid grid-cols-1 gap-1 sm:grid-cols-2">
            {demoUsers.map((u) => (
              <li key={u.email}>
                <span className="font-mono">{u.email}</span> · {u.role.replace("_", " ")}
              </li>
            ))}
          </ul>
        </div>
      )}
    </form>
  );
}
