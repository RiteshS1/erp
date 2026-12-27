import type { ReactNode } from "react";
import type { Industry } from "@/lib/industries";
import { outline } from "./scene";

/** Goods of each industry. Drawn on a 160 by 120 field, standing on y = 118. */
const DRAWINGS: Record<Industry, ReactNode> = {
  /* A packet of crisps and a bottle. */
  consumer_goods: (
    <>
      <path d="M26 24h64l-5 10 5 74-4 10H30l-4-10 5-74z" className="fill-mark" />
      <path d="M31 34h54M27 108h62" />
      <ellipse cx="58" cy="70" rx="18" ry="13" className="fill-surface" />
      <path d="M48 72c6-8 14-8 20-2" />
      <path
        d="M110 14h16v14c0 8 10 10 10 24v62a4 4 0 01-4 4h-28a4 4 0 01-4-4V52c0-14 10-16 10-24z"
        className="fill-steel"
      />
      <path d="M108 10h20v10h-20z" className="fill-ink" />
      <path d="M100 66h36v26h-36z" className="fill-surface" />
    </>
  ),
  /* A medicine bottle and a strip of tablets. */
  pharmacy: (
    <>
      <path d="M26 42h52v72a4 4 0 01-4 4H30a4 4 0 01-4-4z" className="fill-surface" />
      <path d="M22 22h60v20H22z" className="fill-mark" />
      <path d="M52 62v28M38 76h28" strokeWidth="8" />
      <path d="M98 26h44v92H98z" className="fill-steel" />
      {[42, 62, 82, 102].map((y) => (
        <g key={y}>
          <circle cx="110" cy={y} r="6" className="fill-surface" />
          <circle cx="130" cy={y} r="6" className="fill-surface" />
        </g>
      ))}
    </>
  ),
  /* Headphones on a stand and a phone. */
  electronics: (
    <>
      <path d="M58 40v72M36 116h44" strokeWidth="5" />
      <path d="M26 66c0-52 64-52 64 0" strokeWidth="6" />
      <rect x="18" y="60" width="17" height="32" rx="7" className="fill-mark" />
      <rect x="81" y="60" width="17" height="32" rx="7" className="fill-mark" />
      <rect x="108" y="34" width="38" height="84" rx="6" className="fill-ink" />
      <rect x="113" y="43" width="28" height="62" className="fill-steel" />
    </>
  ),
  /* A shirt on a hanger. */
  fashion: (
    <>
      <path d="M80 24c0-8 11-6 9-13-2-6-11-6-13 0M80 24L52 40h56z" />
      <path d="M58 34l-38 22 12 24 14-6v44h68V74l14 6 12-24-38-22c-8 12-36 12-44 0z" className="fill-mark" />
      <path d="M80 44v74M46 100h68" />
      <path d="M90 62h14v14H90z" className="fill-surface" />
    </>
  ),
  /* A sack of cement, a tin of paint and pipes. */
  building_materials: (
    <>
      <path
        d="M12 40c4-8 8-4 12-8h48c4 4 8 0 12 8-4 26-4 52 0 78H12c4-26 4-52 0-78z"
        className="fill-kraft"
      />
      <path d="M26 58h44v32H26z" className="fill-surface" />
      <path d="M36 74h24" strokeWidth="5" />
      <path d="M96 66h50v52H96z" className="fill-steel" />
      <path d="M92 58h58v10H92z" className="fill-ink" />
      <path d="M96 82h50v18H96z" className="fill-mark" />
      <path d="M98 58c0-38 46-38 46 0" />
    </>
  ),
};

export function IndustryArt({ industry, className }: { industry: Industry; className?: string }) {
  return (
    <svg viewBox="0 0 160 120" className={className} aria-hidden="true" fill="none">
      <g {...outline} className="stroke-ink">
        {DRAWINGS[industry]}
      </g>
    </svg>
  );
}
