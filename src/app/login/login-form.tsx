"use client";

import { useActionState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Field, FormError, Input } from "@/components/ui/form";
import { login, type LoginState } from "./actions";

export function LoginForm({
  demoUsers,
  password,
}: {
  demoUsers: { email: string; role: string }[];
  password: string;
}) {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, {});
  const form = useRef<HTMLFormElement>(null);

  function fill(email: string) {
    const f = form.current!.elements;
    (f.namedItem("email") as HTMLInputElement).value = email;
    (f.namedItem("password") as HTMLInputElement).value = password;
    form.current!.requestSubmit();
  }

  return (
    <>
      <form ref={form} action={action} className="flex flex-col gap-4">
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
          {pending ? "Signing in" : "Sign in"}
        </Button>
      </form>

      <div className="border-line mt-8 border-t pt-6">
        <h2 className="font-semibold">Or open the demo as</h2>
        <p className="text-muted mt-1 leading-5">Each role sees different screens and buttons.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {demoUsers.map((u) => (
            <Button
              key={u.email}
              type="button"
              variant="secondary"
              size="sm"
              disabled={pending}
              onClick={() => fill(u.email)}
            >
              {u.role}
            </Button>
          ))}
        </div>
      </div>
    </>
  );
}
