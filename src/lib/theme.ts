/** Text colours used on top of a brand colour; the more legible one is chosen. */
const INK = "#18191b";
const WHITE = "#ffffff";

export const BRAND_COLORS = [
  { value: "#ffc717", label: "Yellow" },
  { value: "#c2410c", label: "Rust" },
  { value: "#b91c1c", label: "Red" },
  { value: "#be185d", label: "Pink" },
  { value: "#6d28d9", label: "Violet" },
  { value: "#1d4ed8", label: "Blue" },
  { value: "#0f766e", label: "Teal" },
  { value: "#15803d", label: "Green" },
] as const;

export const HEX_COLOR = /^#[0-9a-f]{6}$/;

/** Relative luminance as defined by WCAG 2. */
function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

export function readableInk(background: string): string {
  return contrast(background, INK) >= contrast(background, WHITE) ? INK : WHITE;
}

/** CSS custom properties consumed by the `mark` tokens in globals.css. */
export function brandVariables(color: string) {
  return { "--brand": color, "--brand-ink": readableInk(color) };
}

/** First letters of the first two words: "Harvest Pantry" -> "HP". */
export function monogram(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  return (
    words
      .slice(0, 2)
      .map((w) => [...w][0])
      .join("")
      .toUpperCase() || "?"
  );
}
