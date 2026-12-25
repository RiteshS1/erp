import { ButtonLink } from "@/components/ui/button";

export default function Forbidden() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-3 p-6 text-center">
      <p className="text-bad text-sm font-medium">403 · Not allowed</p>
      <h1 className="text-xl font-semibold">Your role doesn&apos;t have access to this page</h1>
      <p className="text-muted max-w-md text-sm">Ask an administrator if you need it for your job.</p>
      <ButtonLink href="/dashboard" variant="secondary">
        Back to dashboard
      </ButtonLink>
    </main>
  );
}
