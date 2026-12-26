"use client";

import { useEffect, useRef } from "react";
import { Button } from "./button";
import { Field, Input } from "./form";

/**
 * Asks "why?" before a consequential step. Native <dialog> traps focus, closes on
 * Escape and sits above everything, which window.prompt() did without any styling.
 */
export function ReasonDialog({
  title,
  body,
  confirmLabel,
  onConfirm,
  onClose,
}: {
  title: string;
  body: string;
  confirmLabel: string;
  onConfirm: (reason: string) => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => ref.current?.showModal(), []);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby="reason-title"
      className="bg-surface text-ink m-auto w-full max-w-md rounded-lg p-6 shadow-xl"
    >
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          onConfirm(String(new FormData(e.currentTarget).get("reason")));
          ref.current?.close();
        }}
      >
        <div>
          <h2 id="reason-title" className="text-lg font-semibold">
            {title}
          </h2>
          <p className="text-muted mt-1 leading-5">{body}</p>
        </div>
        <Field label="Reason" htmlFor="reason-text" hint="Saved in the history.">
          <Input id="reason-text" name="reason" required maxLength={200} autoFocus />
        </Field>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={() => ref.current?.close()}>
            Go back
          </Button>
          <Button type="submit" variant="danger">
            {confirmLabel}
          </Button>
        </div>
      </form>
    </dialog>
  );
}
