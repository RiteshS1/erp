"use server";

import { APIError } from "better-auth/api";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { clearLimit, clientAddress, LOGIN_LIMIT, withinLimit } from "@/lib/rate-limit";

const schema = z.object({ email: z.email(), password: z.string().min(1) });

export type LoginState = { error?: string; email?: string };

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "Enter a valid email and password." };

  const requestHeaders = await headers();
  const subject = `${clientAddress(requestHeaders)}|${parsed.data.email.toLowerCase()}`;
  if (!(await withinLimit(LOGIN_LIMIT, subject))) {
    return {
      error: `Too many attempts. Try again in ${LOGIN_LIMIT.windowMinutes} minutes.`,
      email: parsed.data.email,
    };
  }

  try {
    await auth.api.signInEmail({ body: parsed.data, headers: requestHeaders });
  } catch (err) {
    /* Identical response for unknown users and wrong passwords, to prevent account enumeration. */
    if (err instanceof APIError) return { error: "Invalid email or password.", email: parsed.data.email };
    throw err;
  }
  await clearLimit(LOGIN_LIMIT, subject);
  redirect("/dashboard");
}

export async function logout() {
  await auth.api.signOut({ headers: await headers() });
  redirect("/login");
}
