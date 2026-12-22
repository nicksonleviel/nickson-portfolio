import type { ReactNode } from "react";

/**
 * Abstract technical illustration: orbital rings, a restrained node graph and
 * registration marks. Pure SVG, colors from tokens only, no external imagery.
 * An optional portrait can sit inside the central ring. The drawing itself is decoration, so it is not announced.
 */
const NODES: [number, number][] = [
  [86, 312],
  [150, 214],
  [236, 262],
  [318, 150],
  [392, 224],
  [352, 346],
];

export function HeroVisual({ children }: { children?: ReactNode }) {
  return (
    <div className="relative h-full min-h-[18rem] w-full">
      <svg viewBox="0 0 480 480" fill="none" aria-hidden preserveAspectRatio="xMidYMid meet" className="absolute inset-0 h-full w-full text-border-strong">
        <defs>
          <pattern id="hv-grid" width="24" height="24" patternUnits="userSpaceOnUse">
            <path d="M24 0H0V24" stroke="currentColor" strokeOpacity="0.22" strokeWidth="0.5" />
          </pattern>
          <radialGradient id="hv-fade" cx="50%" cy="50%" r="50%">
            <stop offset="55%" stopColor="white" />
            <stop offset="100%" stopColor="black" />
          </radialGradient>
          <mask id="hv-mask">
            <rect width="480" height="480" fill="url(#hv-fade)" />
          </mask>
        </defs>

        <rect width="480" height="480" fill="url(#hv-grid)" mask="url(#hv-mask)" />

        {/* Registration marks */}
        {[
          "M8 28V8H28",
          "M452 8H472V28",
          "M472 452V472H452",
          "M28 472H8V452",
        ].map((d) => (
          <path key={d} d={d} stroke="currentColor" strokeOpacity="0.6" strokeWidth="1" />
        ))}

        {/* Orbits */}
        <circle cx="240" cy="240" r="196" stroke="currentColor" strokeOpacity="0.35" strokeDasharray="2 6" />
        <circle cx="240" cy="240" r="140" stroke="currentColor" strokeOpacity="0.5" />
        <circle cx="240" cy="240" r="84" stroke="currentColor" strokeOpacity="0.35" strokeDasharray="1 4" />

        {/* Node graph */}
        <polyline
          points={NODES.map((n) => n.join(",")).join(" ")}
          stroke="currentColor"
          strokeOpacity="0.7"
          strokeWidth="1"
          strokeLinejoin="round"
        />
        <path
          d="M236 262 L240 240 L318 150"
          stroke="currentColor"
          strokeOpacity="0.4"
          strokeDasharray="3 5"
        />
        <polyline
          className="motion-decor animate-[pulse-line_6s_ease-in-out_infinite] stroke-accent"
          points="150,214 236,262 318,150"
          strokeWidth="1.25"
          strokeLinejoin="round"
        />

        {NODES.map(([x, y], i) => (
          <g key={`${x}-${y}`}>
            <circle cx={x} cy={y} r="9" className="stroke-border-strong" strokeOpacity="0.5" />
            <circle
              cx={x}
              cy={y}
              r="4"
              className={i === 2 || i === 3 ? "fill-accent" : "fill-background stroke-muted"}
              strokeWidth="1.25"
            />
          </g>
        ))}

        {/* Axis ticks */}
        {Array.from({ length: 24 }, (_, i) => {
          const a = (i / 24) * Math.PI * 2;
          const r1 = 196;
          const r2 = i % 6 === 0 ? 184 : 190;
          return (
            <line
              key={i}
              x1={240 + Math.cos(a) * r1}
              y1={240 + Math.sin(a) * r1}
              x2={240 + Math.cos(a) * r2}
              y2={240 + Math.sin(a) * r2}
              stroke="currentColor"
              strokeOpacity="0.6"
            />
          );
        })}
      </svg>
      {children && (
        // 75% of the frame height ends just inside the outer tick ring (radius 196 of 240), so the clock-style ring frames the portrait.
        <div className="absolute left-1/2 top-1/2 aspect-square h-[75%] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-full border border-[var(--glass-border)] bg-surface shadow-[var(--glass-shadow)]">
          {children}
        </div>
      )}
    </div>
  );
}
