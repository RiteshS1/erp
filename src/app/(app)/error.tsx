"use client";

import { ErrorPanel } from "@/components/ui/error-panel";

/** Fallback for a single screen; the navigation around it stays usable. */
export default function ScreenError(props: { error: unknown; retry: () => void }) {
  return <ErrorPanel {...props} />;
}
