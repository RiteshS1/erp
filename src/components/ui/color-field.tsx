"use client";

import { Check } from "lucide-react";
import { useState } from "react";
import { BRAND_COLORS, HEX_COLOR, readableInk } from "@/lib/theme";
import { Input } from "./form";

/** Brand colour: a preset, the system colour picker, or a typed #rrggbb value. */
export function ColorField({ value, onChange }: { value: string; onChange: (hex: string) => void }) {
  const [text, setText] = useState(value);
  const [shown, setShown] = useState(value);
  if (value !== shown) {
    setShown(value);
    setText(value);
  }
  const invalid = !HEX_COLOR.test(text.toLowerCase());

  function type(next: string) {
    setText(next);
    const hex = next.trim().toLowerCase();
    if (HEX_COLOR.test(hex)) onChange(hex);
  }

  return (
    <fieldset>
      <legend className="mb-1.5 font-medium">Brand colour</legend>
      <div className="flex flex-wrap items-center gap-2">
        {BRAND_COLORS.map((c) => (
          <button
            key={c.value}
            type="button"
            aria-label={c.label}
            aria-pressed={value === c.value}
            onClick={() => onChange(c.value)}
            className="grid size-9 place-items-center rounded-md"
            style={{ background: c.value, color: readableInk(c.value) }}
          >
            {value === c.value && <Check size={18} strokeWidth={2.25} />}
          </button>
        ))}
        <input
          type="color"
          aria-label="Pick another colour"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="border-line-strong bg-surface h-9 w-11 cursor-pointer rounded-md border p-1"
        />
        <div className="w-28">
          <Input
            aria-label="Colour code"
            aria-invalid={invalid}
            className="code"
            value={text}
            maxLength={7}
            onChange={(e) => type(e.target.value)}
            onBlur={() => setText(value)}
          />
        </div>
      </div>
      <p className="text-muted mt-1.5 text-[13px] leading-5">
        Marks where people are: the current page, stage and day. Text on it turns dark or white to stay
        readable.
      </p>
    </fieldset>
  );
}
