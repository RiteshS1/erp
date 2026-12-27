import { outline } from "@/components/art/scene";

const BOOKS = [
  { name: "Sales", count: "864", x: 14, y: 22, turn: -5 },
  { name: "Website", count: "824", x: 150, y: 8, turn: 4 },
  { name: "Warehouse", count: "859", x: 20, y: 150, turn: 3 },
  { name: "Finance", count: "900", x: 156, y: 144, turn: -4 },
];

/** Four notebooks that disagree about the same stock, beside one shared ledger. */
export function Notebooks() {
  return (
    <svg
      viewBox="0 0 620 290"
      className="w-full"
      role="img"
      aria-label="Four notebooks give four different stock counts: 864, 824, 859 and 900. One shared ledger says 768."
      fill="none"
    >
      {BOOKS.map((b) => (
        <g key={b.name} transform={`translate(${b.x} ${b.y}) rotate(${b.turn} 60 60)`}>
          <g {...outline} className="stroke-ink">
            <rect width="122" height="118" rx="4" className="fill-kraft" />
            <rect x="16" y="8" width="98" height="102" className="fill-surface" />
            <path d="M8 18h12M8 38h12M8 58h12M8 78h12M8 98h12" strokeWidth="3" />
          </g>
          <text x="69" y="40" textAnchor="middle" className="fill-muted text-[15px]">
            {b.name}
          </text>
          <text x="69" y="80" textAnchor="middle" className="fill-ink text-[32px] font-semibold">
            {b.count}
          </text>
        </g>
      ))}
      <path d="M306 145h42m-13-12l13 12-13 12" {...outline} className="stroke-ink" />
      <g {...outline} className="stroke-ink">
        <path d="M374 62h232v176H374z" className="fill-mark" />
        <path
          d="M490 74c-30-16-72-14-104-6v150c32-8 74-8 104 8 30-16 72-16 104-8V68c-32-8-74-10-104 6z"
          className="fill-surface"
        />
        <path d="M490 74v152" />
        <path d="M402 98h64M402 118h64M402 138h50" className="stroke-line-strong" />
      </g>
      <text x="542" y="112" textAnchor="middle" className="fill-muted text-[17px]">
        On hand
      </text>
      <text x="542" y="156" textAnchor="middle" className="fill-ink text-[38px] font-semibold">
        768
      </text>
      <path d="M514 172h56" className="stroke-mark" strokeWidth="8" />
    </svg>
  );
}
