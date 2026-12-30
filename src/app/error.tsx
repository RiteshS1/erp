"use client";

import { ErrorPanel } from "@/components/ui/error-panel";

/** Fallback for the public pages and for failures of the application shell. */
export default function PublicError(props: { error: unknown; retry: () => void }) {
  return <ErrorPanel {...props} />;
}
