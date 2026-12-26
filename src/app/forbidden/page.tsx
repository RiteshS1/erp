import { ButtonLink } from "@/components/ui/button";

export default function Forbidden() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-start justify-center gap-3 p-6">
      <h1 className="text-2xl font-semibold font-stretch-semi-expanded">
        Your role can&apos;t open this page
      </h1>
      <p className="text-muted leading-6">
        Each role sees only what its job needs. If yours needs this screen, ask an administrator to change
        your role.
      </p>
      <ButtonLink href="/dashboard" className="mt-2">
        Go to Today
      </ButtonLink>
    </main>
  );
}
