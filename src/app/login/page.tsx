import type { Metadata } from "next";
import { USERS } from "@/db/seed-data";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="w-full max-w-md">
        <div className="mb-6 flex items-center gap-2.5">
          <div className="bg-brand grid size-9 place-items-center rounded-lg text-sm font-bold text-white">
            A
          </div>
          <div>
            <div className="text-base font-semibold">Aurora ERP</div>
            <div className="text-muted text-xs">Aurora Consumer Goods · demo company</div>
          </div>
        </div>
        <div className="border-line bg-surface rounded-xl border p-6 shadow-sm">
          <h1 className="mb-4 text-lg font-semibold">Sign in</h1>
          <LoginForm demoUsers={USERS.map((u) => ({ email: u.email, role: u.role }))} />
        </div>
      </div>
    </main>
  );
}
