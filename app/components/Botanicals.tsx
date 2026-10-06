/**
 * Hand-drawn-feeling botanical line work for the collage layers. Everything is generated
 * from a seeded random so the "imperfections" are stable between renders and builds.
 */
import type { CSSProperties } from "react";

function seeded(seed: number) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

const f = (n: number) => n.toFixed(1);

/** A narrow leaf from (x, y) pointing along `angle`, with a midrib. */
function leaflet(x: number, y: number, angle: number, len: number, width: number) {
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  const tipX = x + dx * len;
  const tipY = y + dy * len;
  const midX = x + dx * len * 0.45;
  const midY = y + dy * len * 0.45;
  const nx = -dy * width;
  const ny = dx * width;
  const outline =
    `M${f(x)} ${f(y)} Q${f(midX + nx)} ${f(midY + ny)} ${f(tipX)} ${f(tipY)} ` +
    `Q${f(midX - nx * 0.8)} ${f(midY - ny * 0.8)} ${f(x)} ${f(y)}Z`;
  const rib = `M${f(x)} ${f(y)} L${f(x + dx * len * 0.85)} ${f(y + dy * len * 0.85)}`;
  return { outline, rib };
}

type ArtProps = { className?: string; style?: CSSProperties; seed?: number };

/** A fern frond: curved stem, paired pinnae shrinking toward the tip. */
export function Fern({ className, style, seed = 7 }: ArtProps) {
  const rand = seeded(seed);
  const pairs = 17;
  const parts: { outline: string; rib: string }[] = [];
  // Stem: quadratic from base (60, 400) bowing right to tip (150, 20).
  const p0 = [60, 400], c = [150, 260], p2 = [150, 20];
  const at = (t: number) => [
    (1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * c[0] + t ** 2 * p2[0],
    (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * c[1] + t ** 2 * p2[1],
  ];
  const tangent = (t: number) =>
    Math.atan2(
      2 * (1 - t) * (c[1] - p0[1]) + 2 * t * (p2[1] - c[1]),
      2 * (1 - t) * (c[0] - p0[0]) + 2 * t * (p2[0] - c[0]),
    );
  for (let i = 0; i < pairs; i++) {
    const t = 0.08 + (i / pairs) * 0.88;
    const [x, y] = at(t);
    const dir = tangent(t);
    const len = (1 - t) * 105 + 12 + rand() * 8;
    const width = len * 0.22;
    const spread = 1.05 + rand() * 0.15;
    parts.push(leaflet(x, y, dir - spread, len, width));
    parts.push(leaflet(x, y, dir + spread, len * (0.92 + rand() * 0.1), width));
  }
  return (
    <svg viewBox="0 0 300 420" className={className} style={style} aria-hidden>
      <g fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="1.1"
         strokeLinecap="round" strokeLinejoin="round">
        {parts.map((p, i) => (
          <path key={i} d={p.outline} />
        ))}
      </g>
      <g fill="none" stroke="currentColor" strokeWidth="0.6" strokeLinecap="round" opacity="0.7">
        {parts.map((p, i) => (
          <path key={i} d={p.rib} />
        ))}
      </g>
      <path d={`M${p0[0]} ${p0[1]} Q${c[0]} ${c[1]} ${p2[0]} ${p2[1]}`} fill="none"
            stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

/** A single broad leaf with branching veins, like a botanical scan. */
export function LeafScan({ className, style, seed = 3 }: ArtProps) {
  const rand = seeded(seed);
  const veins: string[] = [];
  for (let i = 1; i < 11; i++) {
    const y = 470 - i * 38;
    const reach = Math.sin((i / 11) * Math.PI) * 120 + 20;
    const lift = 40 + rand() * 18;
    veins.push(`M150 ${y} Q${f(150 + reach * 0.5)} ${f(y - lift * 0.4)} ${f(150 + reach)} ${f(y - lift)}`);
    veins.push(`M150 ${y + 6} Q${f(150 - reach * 0.5)} ${f(y + 6 - lift * 0.4)} ${f(150 - reach)} ${f(y + 6 - lift)}`);
  }
  return (
    <svg viewBox="0 0 300 520" className={className} style={style} aria-hidden>
      <path d="M150 505 C40 420 10 250 70 130 C100 70 130 35 150 12 C170 35 200 70 230 130 C290 250 260 420 150 505Z"
            fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth="1.2" />
      <path d="M150 515 L150 30" stroke="currentColor" strokeWidth="1.4" fill="none" />
      <g fill="none" stroke="currentColor" strokeWidth="0.8" opacity="0.75">
        {veins.map((d, i) => (
          <path key={i} d={d} />
        ))}
      </g>
    </svg>
  );
}

/** A small sprig with alternating leaves, for margins and markers. */
export function Sprig({ className, style, seed = 11 }: ArtProps) {
  const rand = seeded(seed);
  const parts: { outline: string; rib: string }[] = [];
  for (let i = 0; i < 6; i++) {
    const y = 180 - i * 27;
    const x = 40 + Math.sin(i * 0.8) * 4;
    const side = i % 2 === 0 ? -1 : 1;
    const angle = -Math.PI / 2 + side * (0.9 + rand() * 0.25);
    parts.push(leaflet(x, y, angle, 34 - i * 3, 9 - i * 0.6));
  }
  return (
    <svg viewBox="0 0 80 200" className={className} style={style} aria-hidden>
      <path d="M40 198 C44 150 36 100 41 26" fill="none" stroke="currentColor"
            strokeWidth="1.3" strokeLinecap="round" />
      <g fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="1"
         strokeLinejoin="round">
        {parts.map((p, i) => (
          <path key={i} d={p.outline} />
        ))}
      </g>
    </svg>
  );
}

/** A clip-path polygon with torn, irregular top and bottom edges. */
export function tornEdges(seed: number, depth = 7, edges: "both" | "top" | "bottom" = "both") {
  const rand = seeded(seed);
  const top: string[] = [];
  const bottom: string[] = [];
  for (let x = 0; x <= 100; x += 1.6 + rand() * 1.8) {
    const xx = Math.min(100, x).toFixed(1);
    top.push(`${xx}% ${edges === "bottom" ? 0 : f(rand() * depth)}px`);
    bottom.push(`${xx}% calc(100% - ${edges === "top" ? 0 : f(rand() * depth)}px)`);
  }
  top.push(`100% ${edges === "bottom" ? 0 : f(rand() * depth)}px`);
  bottom.push(`100% calc(100% - ${edges === "top" ? 0 : f(rand() * depth)}px)`);
  return `polygon(${[...top, ...bottom.reverse()].join(", ")})`;
}

/** Thin six-spoke frost mark. */
export function FrostMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={className} aria-hidden fill="none"
         stroke="currentColor" strokeWidth="1.1" strokeLinecap="round">
      <path d="M8 1.5v13M2.4 4.75l11.2 6.5M2.4 11.25l11.2-6.5" />
      <path d="M6.6 2.6 8 4l1.4-1.4M6.6 13.4 8 12l1.4 1.4" />
    </svg>
  );
}

export function Arrow({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 12" className={className} aria-hidden fill="none"
         stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
      <path d="M1 6h17M13 1.5 18 6l-5 4.5" />
    </svg>
  );
}
