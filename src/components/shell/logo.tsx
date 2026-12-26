import { PRODUCT } from "@/lib/brand";

/** A godown: gabled shed with a rolling shutter. Flat, one colour. */
export function Logo() {
  return (
    <span className="flex items-center gap-2.5">
      <svg viewBox="0 0 32 32" className="size-8 shrink-0" aria-hidden="true">
        <rect width="32" height="32" rx="6" className="fill-mark" />
        <path d="M5 14 16 6l11 8v12h-5V17H10v9H5z" className="fill-ink" />
        <path d="M12 19.5h8v2.2h-8zM12 23.8h8V26h-8z" className="fill-ink" />
      </svg>
      <span className="text-lg font-semibold font-stretch-expanded">{PRODUCT}</span>
    </span>
  );
}
