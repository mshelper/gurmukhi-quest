"use client";

import { useState } from "react";
import { LANDS } from "@/lib/curriculum";

const spots = [
  { level: 1, x: 220, y: 455, lx: 292, ly: 430 },
  { level: 2, x: 370, y: 350, lx: 250, ly: 292 },
  { level: 3, x: 200, y: 255, lx: 268, ly: 220 },
  { level: 4, x: 340, y: 168, lx: 150, ly: 118 },
  { level: 5, x: 540, y: 300, lx: 470, ly: 352 },
  { level: 6, x: 710, y: 390, lx: 630, ly: 300 },
  { level: 7, x: 890, y: 420, lx: 800, ly: 340 },
  { level: 8, x: 990, y: 270, lx: 900, ly: 190 },
  { level: 9, x: 1105, y: 345, lx: 1010, ly: 400 },
  { level: 10, x: 1025, y: 145, lx: 860, ly: 96 },
];

function smoothPath(points: { x: number; y: number }[]) {
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[i - 1] ?? points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] ?? p2;
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p2.x} ${p2.y}`;
  }
  return d;
}

function landState(level: number, passed: boolean) {
  if (level === 1) return passed ? "done" : "current";
  if (level === 2) return passed ? "open" : "locked";
  return "locked";
}

function Glyph({ level }: { level: number }) {
  const common = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  if (level === 1) return <path {...common} d="M6 18V8h4l4-3 4 3h4v10M10 18v-5h8v5" />;
  if (level === 2) return <><circle {...common} cx="12" cy="13" r="5" /><path {...common} d="M12 8c2-4 6-4 7-1" /></>;
  if (level === 3) return <path {...common} d="M4 10c2 2 4 2 6 0s4-2 6 0 4 2 6 0M4 15c2 2 4 2 6 0s4-2 6 0 4 2 6 0" />;
  if (level === 4) return <path {...common} d="M4 18V9h3V6h3v3h4V6h3v3h3v9" />;
  if (level === 5) return <path {...common} d="M12 3l5 9-5 9-5-9zM12 12v9" />;
  if (level === 6) return <path {...common} d="M4 16c3-6 6-6 8-2 2-5 6-6 8-2 2 2 2 6-2 6H6" />;
  if (level === 7) return <path {...common} d="M4 18V10h16v8M8 10V7l4-3 4 3v3" />;
  if (level === 8) return <path {...common} d="M7 18l4-10 4 10M13 18l4-8 4 8" />;
  if (level === 9) return <path {...common} d="M4 10h16l-2 3H6zM6 13v5h12v-5" />;
  return <path {...common} d="M9 20V8h6v12M9 8l3-4 3 4M15 6h4" />;
}

export function WorldMap({ passed, playHref }: { passed: boolean; playHref: string }) {
  const [note, setNote] = useState<string | null>(null);
  const d = smoothPath(spots);
  return (
    <div className="map-wrap">
      <svg className="desktop-map" viewBox="0 0 1200 640" role="img" aria-label="Map of ten lands">
        <ellipse cx="180" cy="560" rx="260" ry="90" fill="#1d6a4e" opacity="0.9" />
        <ellipse cx="620" cy="590" rx="340" ry="100" fill="#1a5c48" />
        <ellipse cx="1020" cy="540" rx="250" ry="90" fill="#237a58" />
        <path d="M430 80 C 470 200, 520 280, 500 420 S 560 560, 540 640" fill="none" stroke="#7ec8e8" strokeWidth="16" opacity="0.55" />
        <path d={d} fill="none" stroke="#c9a36a" strokeWidth="16" strokeLinecap="round" />
        <path d={d} fill="none" stroke="#f3e2c4" strokeWidth="8" strokeLinecap="round" strokeDasharray="2 14" />
        <circle cx="1140" cy="70" r="42" fill="#ffe3a3" />
        <circle cx="1140" cy="70" r="68" fill="#ffe3a3" opacity="0.28" />
        {spots.map((spot) => {
          const land = LANDS[spot.level - 1];
          const state = landState(spot.level, passed);
          const labelY = spot.ly;
          const noteText =
            state === "locked"
              ? "Clear the lands before this one first."
              : "You opened Mango Orchard. The lessons are on the way, and your reading is saved.";
          const inner = (
            <>
              <circle cx={spot.x} cy={spot.y} r="34" className={`node-ring ${state}`} />
              <circle cx={spot.x} cy={spot.y} r="28" className="node-face" />
              <g transform={`translate(${spot.x - 12} ${spot.y - 12})`} className="node-icon">
                <Glyph level={spot.level} />
              </g>
              <circle cx={spot.x - 24} cy={spot.y - 22} r="11" className="node-num" />
              <text x={spot.x - 24} y={spot.y - 18} textAnchor="middle" className="node-num-text">
                {spot.level}
              </text>
              {state === "locked" ? (
                <g transform={`translate(${spot.x + 16} ${spot.y + 14})`} className="lock-mark">
                  <rect x="0" y="4" width="10" height="8" rx="1.5" fill="#172033" />
                  <path d="M2 4V3a3 3 0 0 1 6 0v1" fill="none" stroke="#172033" strokeWidth="1.4" />
                </g>
              ) : null}
              {state === "done" ? (
                <text x={spot.x + 20} y={spot.y + 22} className="done-mark" textAnchor="middle">
                  ✓
                </text>
              ) : null}
            </>
          );
          return (
            <g key={spot.level}>
              <foreignObject x={spot.lx} y={labelY} width="156" height="52">
                <div className={`land-label ${state}`}>
                  <strong>{land.name}</strong>
                  <span className="pa" lang="pa">{land.namePa}</span>
                </div>
              </foreignObject>
              {state === "current" || state === "done" ? (
                <a href={state === "current" ? playHref : "/play"} aria-label={land.name}>
                  {inner}
                </a>
              ) : (
                <g
                  role="button"
                  tabIndex={0}
                  aria-label={`${land.name}, ${state === "open" ? "unlocked" : "locked"}`}
                  onClick={() => setNote(noteText)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      setNote(noteText);
                    }
                  }}
                >
                  {inner}
                </g>
              )}
            </g>
          );
        })}
      </svg>
      <ol className="mobile-trail">
        {[...LANDS].reverse().map((land) => {
          const state = landState(land.level, passed);
          const body = (
            <>
              <span className={`trail-num ${state}`}>{land.level}</span>
              <span>
                <strong>{land.name}</strong>
                <span className="pa" lang="pa">{land.namePa}</span>
              </span>
              <em>{state === "locked" ? "Locked" : state === "open" ? "Open" : state === "done" ? "Clear" : "Start"}</em>
            </>
          );
          if (state === "current") {
            return (
              <li key={land.level}>
                <a href={playHref}>{body}</a>
              </li>
            );
          }
          return (
            <li key={land.level}>
              <button
                type="button"
                onClick={() =>
                  setNote(
                    state === "open"
                      ? "You opened Mango Orchard. The lessons are on the way, and your reading is saved."
                      : state === "done"
                        ? "Village Gate is clear."
                        : "Clear the lands before this one first.",
                  )
                }
              >
                {body}
              </button>
            </li>
          );
        })}
      </ol>
      {note ? (
        <p className="map-note" role="status">
          {note}
          <button type="button" onClick={() => setNote(null)}>
            Close
          </button>
        </p>
      ) : null}
    </div>
  );
}
