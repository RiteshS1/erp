import type { ReactNode } from "react";
import type { Role } from "@/lib/rbac";
import { Carton, outline, Wheel } from "./scene";

/** The tool of each role. Drawn on a 160 by 120 field, standing on y = 112. */
const DRAWINGS: Record<Role, ReactNode> = {
  /* A key board. */
  admin: (
    <>
      <rect x="22" y="14" width="116" height="92" rx="4" className="fill-kraft" />
      {[44, 80, 116].map((x, i) => (
        <g key={x}>
          <path d={`M${x} 26v10`} />
          <circle cx={x} cy="46" r="10" className={i === 1 ? "fill-mark" : "fill-surface"} />
          <circle cx={x} cy="46" r="3" className="fill-ink" stroke="none" />
          <path d={`M${x} 56v32m0-6h9m-9-10h7`} />
        </g>
      ))}
    </>
  ),
  /* A wall map with a planned route. */
  ops_manager: (
    <>
      <path d="M14 22l44-10 44 10 44-10v86l-44 10-44-10-44 10z" className="fill-surface" />
      <path d="M58 12v86M102 22v86" className="stroke-line-strong" />
      <path d="M36 80c14-34 32-4 48-24s22-16 34-16" strokeDasharray="1 9" strokeWidth="4" />
      {(
        [
          [36, 80],
          [84, 56],
          [120, 40],
        ] as const
      ).map(([x, y], i) => (
        <path
          key={x}
          d={`M${x} ${y}c-14-15-10-27 0-27s14 12 0 27z`}
          className={i === 2 ? "fill-mark" : "fill-steel"}
        />
      ))}
    </>
  ),
  /* A hand pallet truck with cartons. */
  warehouse: (
    <>
      <path d="M26 14h16M34 14l10 82" strokeWidth="5" />
      <path d="M42 96h96" strokeWidth="6" />
      <g stroke="none">
        <Wheel x={46} y={104} r={8} />
        <Wheel x={130} y={106} r={6} />
      </g>
      <Carton x={54} y={53} size={40} />
      <Carton x={96} y={53} size={40} tagged />
      <Carton x={72} y={13} size={40} />
    </>
  ),
  /* A desk telephone and an order pad. */
  sales: (
    <>
      <path d="M100 28h44v82h-44z" className="fill-surface" />
      <path d="M100 28h44v14h-44z" className="fill-mark" />
      <path d="M108 56h28M108 70h28M108 84h16" className="stroke-line-strong" />
      <path d="M22 110l10-48h44l10 48z" className="fill-steel" />
      <circle cx="54" cy="86" r="14" className="fill-surface" />
      <circle cx="54" cy="86" r="4" className="fill-ink" stroke="none" />
      <path d="M10 58c0-34 88-34 88 0 0 8-24 8-24 0 0-10-40-10-40 0 0 8-24 8-24 0z" className="fill-ink" />
    </>
  ),
  /* A checklist on a clipboard. */
  purchasing: (
    <>
      <rect x="36" y="18" width="80" height="94" rx="4" className="fill-kraft" />
      <path d="M44 30h64v74H44z" className="fill-surface" />
      <rect x="60" y="10" width="32" height="16" rx="3" className="fill-steel" />
      <path d="M52 46l5 5 8-9M52 66l5 5 8-9" />
      <rect x="52" y="82" width="12" height="12" className="fill-mark" />
      <path d="M74 48h26M74 68h26M74 88h18" className="stroke-line-strong" />
      <path d="M124 104l6-70h10l-4 70-6 8z" className="fill-mark" />
    </>
  ),
  /* A rubber stamp and an approved document. */
  finance: (
    <>
      <path d="M14 66h92v46H14z" className="fill-surface" />
      <path d="M24 78h30M24 90h22" className="stroke-line-strong" />
      <rect x="62" y="80" width="34" height="20" rx="2" className="fill-mark" />
      <path d="M69 90l6 6 12-12" />
      <path d="M100 58h48v14h-48z" className="fill-ink" />
      <path d="M116 58c2-12-8-18-8-28a16 16 0 0132 0c0 10-10 16-8 28z" className="fill-kraft-dark" />
      <path d="M104 72h40v7h-40z" className="fill-steel" />
    </>
  ),
  /* Reading glasses on a report. */
  viewer: (
    <>
      <path d="M34 10h74l18 18v84H34z" className="fill-surface" />
      <path d="M108 10v18h18" />
      <g stroke="none">
        <path d="M48 62h12v-16H48zM68 62h12V34H68zM88 62h12V42H88z" className="fill-steel" />
        <path d="M88 62h12V42H88z" className="fill-mark" />
      </g>
      <circle cx="58" cy="88" r="15" className="fill-surface" />
      <circle cx="102" cy="88" r="15" className="fill-surface" />
      <path d="M73 86c4-4 10-4 14 0M43 84l-20-12M117 84l20-12" />
    </>
  ),
};

export function RoleArt({ role, className }: { role: Role; className?: string }) {
  return (
    <svg viewBox="0 0 160 120" className={className} aria-hidden="true" fill="none">
      <g {...outline} className="stroke-ink">
        {DRAWINGS[role]}
      </g>
    </svg>
  );
}
