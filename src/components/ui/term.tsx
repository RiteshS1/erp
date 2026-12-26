"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { GLOSSARY, type GlossaryId } from "@/lib/glossary";
import { cn } from "./cn";

const WIDTH = 272;

/**
 * A word with its explanation attached. Opens on hover, keyboard focus or tap and
 * closes with Escape. It is a <button> so it works without a mouse, and it renders
 * into <body> because table wrappers scroll and would cut a nested tooltip off.
 */
export function Term({
  id,
  children,
  className,
}: {
  id: GlossaryId;
  children?: ReactNode;
  className?: string;
}) {
  const entry = GLOSSARY[id];
  const tipId = useId();
  const button = useRef<HTMLButtonElement>(null);
  const closing = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [pos, setPos] = useState<{ left: number; top?: number; bottom?: number } | null>(null);
  const open = pos !== null;

  function show() {
    clearTimeout(closing.current);
    const r = button.current!.getBoundingClientRect();
    const left = Math.max(8, Math.min(r.left, window.innerWidth - WIDTH - 8));
    // Flip above the word when there is no room underneath.
    setPos(
      r.bottom > window.innerHeight - 140
        ? { left, bottom: window.innerHeight - r.top + 6 }
        : { left, top: r.bottom + 6 },
    );
  }
  // A short delay lets the pointer travel onto the tooltip without it vanishing.
  const hideSoon = () => {
    closing.current = setTimeout(() => setPos(null), 120);
  };

  useEffect(() => {
    if (!open) return;
    const close = () => setPos(null);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    window.addEventListener("scroll", close, true);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", close, true);
    };
  }, [open]);

  return (
    <>
      <button
        ref={button}
        type="button"
        aria-describedby={open ? tipId : undefined}
        onPointerEnter={show}
        onPointerLeave={hideSoon}
        onFocus={show}
        onBlur={() => setPos(null)}
        onClick={show}
        className={cn(
          "decoration-line-strong hover:decoration-ink cursor-help text-inherit underline decoration-dotted decoration-1 underline-offset-4",
          className,
        )}
      >
        {children ?? entry.term}
      </button>
      {open &&
        createPortal(
          <div
            id={tipId}
            role="tooltip"
            style={{ ...pos, width: WIDTH }}
            onPointerEnter={() => clearTimeout(closing.current)}
            onPointerLeave={hideSoon}
            className="bg-ink fixed z-50 rounded-md px-3 py-2.5 text-left text-[13px] leading-5 font-normal text-white shadow-lg"
          >
            {children !== entry.term && <span className="block font-medium">{entry.term}</span>}
            <span className="text-white/85">{entry.text}</span>
          </div>,
          document.body,
        )}
    </>
  );
}
