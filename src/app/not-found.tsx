import { ButtonLink } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-md flex-col items-start justify-center gap-3 p-6">
      <h1 className="text-2xl font-semibold font-stretch-semi-expanded">This page doesn&apos;t exist</h1>
      <p className="text-muted leading-6">
        The link may be old, or the record may belong to another company.
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        <ButtonLink href="/dashboard">Go to Today</ButtonLink>
        <ButtonLink href="/" variant="secondary">
          Home page
        </ButtonLink>
      </div>
    </main>
  );
}
