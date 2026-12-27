import type { ComponentProps, ReactNode } from "react";
import type { GlossaryId } from "@/lib/glossary";
import { cn } from "./cn";
import { Term } from "./term";

/** Shared look of text inputs and selects. The focus ring uses the "you are here" colour. */
export const controlClass =
  "h-9 w-full rounded-md border border-line-strong bg-surface px-3 text-sm text-ink transition-colors duration-150 placeholder:text-faint hover:border-faint focus:border-ink focus:ring-mark/45 focus:ring-3 outline-none disabled:bg-sunken disabled:text-faint";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(controlClass, className)} {...props} />;
}

export function Select({ className, ...props }: ComponentProps<"select">) {
  return <select className={cn(controlClass, "pr-8", className)} {...props} />;
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea className={cn(controlClass, "h-auto min-h-20 py-2", className)} {...props} />;
}

export function Field({
  label,
  htmlFor,
  hint,
  help,
  children,
}: {
  label: string;
  htmlFor: string;
  hint?: ReactNode;
  /** Glossary entry for the label. Rendered outside <label> so that opening it does not focus the field. */
  help?: GlossaryId;
  children: ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={htmlFor} className="font-medium">
          {label}
        </label>
        {help && (
          <Term id={help} className="text-faint text-xs">
            What is this?
          </Term>
        )}
      </div>
      {children}
      {hint && <p className="text-muted text-[13px] leading-5">{hint}</p>}
    </div>
  );
}

export function FormError({ message }: { message?: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="bg-bad-soft text-bad rounded-md px-3 py-2">
      {message}
    </p>
  );
}

export function FormSuccess({ message }: { message?: string | null }) {
  if (!message) return null;
  return (
    <p role="status" className="bg-ok-soft text-ok rounded-md px-3 py-2">
      {message}
    </p>
  );
}
