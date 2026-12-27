import { Carton, Lorry, outline, Van } from "./scene";

/** An open, empty carton for lists without results. */
export function EmptyCarton({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 84" className={className} aria-hidden="true" fill="none">
      <g {...outline} className="stroke-ink">
        <path d="M26 34h68v46H26z" className="fill-kraft" />
        <path d="M26 34L10 18h28l16 16zM94 34l16-16H82L66 34z" className="fill-kraft-dark" />
        <path d="M36 56h22v14H36z" className="fill-surface" />
      </g>
    </svg>
  );
}

/** A closed shutter with a padlock, for pages a role may not open. */
export function LockedShutter({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 150" className={className} aria-hidden="true" fill="none">
      <g {...outline} className="stroke-ink">
        <path d="M10 28h180v118H10z" className="fill-steel" />
        <path d="M10 46h180M10 64h180M10 82h180M10 100h180M10 118h180" strokeWidth="2" />
        <path d="M4 6h192v22H4z" className="fill-mark" />
        <path d="M88 96V84a12 12 0 0124 0v12" strokeWidth="5" />
        <rect x="80" y="96" width="40" height="32" rx="4" className="fill-surface" />
        <circle cx="100" cy="110" r="4" className="fill-ink" stroke="none" />
        <path d="M100 112v7" />
      </g>
    </svg>
  );
}

/** Goods arriving, moving or leaving, for the three journeys. */
export function JourneyArt({ kind, className }: { kind: "buy" | "move" | "sell"; className?: string }) {
  return (
    <svg viewBox="0 0 320 204" className={className} aria-hidden="true" fill="none">
      {kind === "buy" && (
        <>
          <g transform="translate(6 0)">
            <Lorry />
          </g>
          <Carton x={16} y={134} size={50} />
          <Carton x={68} y={134} size={50} />
          <Carton x={42} y={83} size={50} />
          <Carton x={256} y={151} size={50} tagged />
        </>
      )}
      {kind === "move" && (
        <>
          {[4, 214].map((x) => (
            <g key={x} {...outline} className="stroke-ink">
              <path d={`M${x} 88l50-34 50 34v113H${x}z`} className="fill-surface" />
              <path d={`M${x + 22} 124h56v77h-56z`} className="fill-steel" />
              <path d={`M${x + 22} 142h56M${x + 22} 160h56M${x + 22} 178h56`} strokeWidth="2" />
            </g>
          ))}
          <Carton x={136} y={151} size={50} tagged />
          <path d="M126 128h62m-14-12l14 12-14 12" {...outline} className="stroke-ink" />
        </>
      )}
      {kind === "sell" && (
        <>
          <Carton x={6} y={151} size={50} />
          <Carton x={6} y={100} size={50} tagged />
          <g transform="translate(88 0)">
            <Van />
          </g>
        </>
      )}
      <path d="M0 202h320" className="stroke-ink" strokeWidth="3" />
    </svg>
  );
}
