"use client";

import { Button } from "./button";

/** Shown in place of a screen that failed to load. The reference matches the server log. */
export function ErrorPanel({ error, retry }: { error: unknown; retry: () => void }) {
  const digest = error instanceof Error && "digest" in error ? String(error.digest) : null;
  return (
    <div
      role="alert"
      className="mx-auto flex min-h-[60vh] max-w-md flex-col items-start justify-center gap-3 p-6"
    >
      <h1 className="text-2xl font-semibold font-stretch-semi-expanded">This page couldn&apos;t load</h1>
      <p className="text-muted leading-6">
        Nothing you saved is lost. Try again; if it keeps failing, wait a minute and reload the page.
      </p>
      {digest && <p className="text-muted text-[13px]">Reference {digest}</p>}
      <Button onClick={() => retry()} className="mt-2">
        Try again
      </Button>
    </div>
  );
}
