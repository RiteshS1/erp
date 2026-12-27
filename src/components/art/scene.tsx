/**
 * Shared parts of the illustrations. Drawings use flat fills and ink outlines; the `mark`
 * colour is the paint on them, so they follow the brand colour of the company.
 */
export const outline = { strokeWidth: 3, strokeLinejoin: "round", strokeLinecap: "round" } as const;

/** A sealed carton with a strip of tape and a label. */
export function Carton({
  x = 0,
  y = 0,
  size = 46,
  tagged,
}: {
  x?: number;
  y?: number;
  size?: number;
  tagged?: boolean;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size / 46})`}>
      <rect width="46" height="46" rx="2" className="fill-kraft stroke-ink" strokeWidth="2.5" />
      <rect x="18" y="1.5" width="10" height="17" className="fill-kraft-dark" />
      <rect
        x="7"
        y="25"
        width={tagged ? 32 : 18}
        height="13"
        rx="1"
        className={tagged ? "fill-mark stroke-ink" : "fill-surface"}
        strokeWidth="2"
      />
    </g>
  );
}

export function Wheel({ x, y, r = 15 }: { x: number; y: number; r?: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} className="fill-ink" />
      <circle cx={x} cy={y} r={r * 0.4} className="fill-steel" />
    </g>
  );
}

/** Delivery van with its rear at x = 0 and its wheels on y = 201. */
export function Van() {
  return (
    <g {...outline} className="stroke-ink">
      <path d="M150 104h38l24 38v44h-62z" className="fill-surface" />
      <path d="M162 116h20l15 26h-35z" className="fill-steel" />
      <path d="M2 74h148v112H2z" className="fill-surface" />
      <path d="M2 150h148v14H2z" className="fill-mark" />
      <path d="M212 168h6" />
      <g stroke="none">
        <Wheel x={38} y={186} />
        <Wheel x={176} y={186} />
      </g>
    </g>
  );
}

/** Supplier lorry with an open side, large enough for nine cartons. */
export function Lorry() {
  return (
    <g {...outline} className="stroke-ink">
      <path d="M160 84h44l22 42v60h-66z" className="fill-steel" />
      <path d="M172 96h26l14 28h-40z" className="fill-surface" />
      <path d="M2 34h158v152H2z" className="fill-sunken" />
      <path d="M2 34h158" strokeWidth="6" />
      <g stroke="none">
        <Wheel x={40} y={186} />
        <Wheel x={190} y={186} />
      </g>
    </g>
  );
}
