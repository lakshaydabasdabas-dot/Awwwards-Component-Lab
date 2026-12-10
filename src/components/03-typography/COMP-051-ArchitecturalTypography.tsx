/**
 * COMP-051 — ArchitecturalTypography
 * Tier-2 Creative Technologist & Senior UI Engineer `sub_3_w3` (Expressive Type & Grid Architect)
 *
 * Architectural interfaces — Mineral Stone `#EAE8E3` / `#C85A32`.
 * CSS clamp() variable-width optical editorial typography + clip-path masks,
 * overlapping architectural grid columns, and interactive proportion system.
 * Zero-prop standalone mount. Full ARIA. prefers-reduced-motion aware.
 */
import type React from 'react';
import { useEffect, useState, type ReactElement } from "react";

type Props = {
  className?: string;
  heading?: string;
  subheading?: string;
  body?: string;
};

// <----INSERT YOUR TYPOGRAPHY / COPY----->
const RATIOS = [
  { id: "silver", label: "1 : 1.414", title: "Silver Section", shift: 0 },
  { id: "golden", label: "1 : 1.618", title: "Golden Ratio", shift: 24 },
  { id: "double", label: "1 : 2.000", title: "Double Cube", shift: 48 },
] as const;

// <----INSERT YOUR TYPOGRAPHY / COPY----->
export function COMP_051_ArchitecturalTypography({
  className = "",
  heading = "MONOLITH",
  subheading = "Structural form in stone and light",
  body = "A spatial composition built from restraint: column grids, optical weight, and the silence between mass and void.",
}: Props): ReactElement {
  const [ratioIdx, setRatioIdx] = useState(1);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mql.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);

  const activeRatio = RATIOS[ratioIdx];

  const handleStageCursorMove = (e: React.PointerEvent<HTMLElement>) => {
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    el.style.backgroundImage = `radial-gradient(540px circle at ${(nx * 100).toFixed(1)}% ${(ny * 100).toFixed(1)}%, rgba(217, 255, 63, 0.16), rgba(0, 212, 255, 0.08) 45%, transparent 75%)`;
    const rx = ((0.5 - ny) * 8).toFixed(2);
    const ry = ((nx - 0.5) * 10).toFixed(2);
    const tx = ((nx - 0.5) * 20).toFixed(1);
    const ty = ((ny - 0.5) * 16).toFixed(1);
    el.querySelectorAll<HTMLElement>(':scope > div, :scope > header, :scope > ul').forEach((child) => {
      if (getComputedStyle(child).position === 'fixed') return;
      child.style.transform = `perspective(1200px) rotateX(${rx}deg) rotateY(${ry}deg) translate3d(${tx}px, ${ty}px, 0)`;
      child.style.transition = 'transform 120ms ease-out';
    });
  };
  const handleStageCursorLeave = (e: React.PointerEvent<HTMLElement>) => {
    const el = e.currentTarget;
    el.style.backgroundImage = '';
    el.querySelectorAll<HTMLElement>(':scope > div, :scope > header, :scope > ul').forEach((child) => {
      child.style.transform = '';
      child.style.transition = 'transform 360ms ease-out';
    });
  };
  return (
    <section
      onPointerMove={handleStageCursorMove}
      onPointerLeave={handleStageCursorLeave}
      className={[
        "relative w-full min-h-[680px] flex flex-col justify-between p-8 md:p-14 lg:p-16 overflow-hidden bg-[#eae8e3] text-[#1a1817]",
        className,
      ]
        .join(" ")
        .trim()}
      role="region"
      aria-label="Architectural editorial typography — mineral stone grid composition"
      tabIndex={0}
    >
      {/* Visible architectural clip-path mask & perspective elevation lines */}
      <div
        className="absolute inset-0 z-0 overflow-hidden pointer-events-none"
        aria-hidden="true"
      >
        <svg
          className="w-full h-full block"
          preserveAspectRatio="none"
          viewBox="0 0 1440 680"
        >
          <defs>
            <clipPath id="archMask-051">
              <path
                d={`M 0 ${160 - activeRatio.shift} C 380 40 760 ${240 + activeRatio.shift} 1120 80 L 1440 20 L 1440 680 L 1060 680 C 720 620 340 540 0 420 Z`}
              />
            </clipPath>
            <filter id="stoneGrain-051" x="0%" y="0%" width="100%" height="100%">
              <feTurbulence
                type="fractalNoise"
                baseFrequency="0.02"
                numOctaves="3"
                stitchTiles="stitch"
                result="noise"
              />
              <feColorMatrix
                type="matrix"
                values="0 0 0 0 0.78  0 0 0 0 0.35  0 0 0 0 0.20  0 0 0 0.14 0"
                in="noise"
                result="coloredNoise"
              />
              <feBlend mode="multiply" in="coloredNoise" in2="SourceGraphic" />
            </filter>
          </defs>

          <rect
            width="1440"
            height="680"
            fill="#c85a32"
            opacity="0.11"
            clipPath="url(#archMask-051)"
            filter="url(#stoneGrain-051)"
          />

          {/* Vertical structural column lines */}
          {[180, 540, 900, 1260].map((x) => (
            <line
              key={x}
              x1={x}
              y1="0"
              x2={x}
              y2="680"
              stroke="#1a1817"
              strokeWidth="1"
              opacity="0.08"
            />
          ))}

          {/* Perspective elevation vectors */}
          <line
            x1="80"
            y1="560"
            x2="1360"
            y2={560 - activeRatio.shift * 1.4}
            stroke="#c85a32"
            strokeWidth="1.25"
            opacity="0.35"
          />
          <line
            x1="80"
            y1="430"
            x2="1360"
            y2={350 - activeRatio.shift}
            stroke="#c85a32"
            strokeWidth="1"
            opacity="0.24"
          />
          <line
            x1="80"
            y1="300"
            x2="1360"
            y2={170 - activeRatio.shift * 0.6}
            stroke="#c85a32"
            strokeWidth="1"
            opacity="0.18"
          />

          {/* Architectural monolithic arch silhouette on right field */}
          <path
            d={`M 1020 680 L 1020 ${260 - activeRatio.shift} A 140 140 0 0 1 1300 ${260 - activeRatio.shift} L 1300 680 Z`}
            fill="none"
            stroke="#c85a32"
            strokeWidth="1.5"
            opacity="0.32"
          />
        </svg>
      </div>

      {/* Top elevation metadata & proportion switcher */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 border-b border-[#1a1817]/15 pb-5">
        <div className="flex items-center gap-3">
          <span className="px-3 py-1 bg-[#c85a32] text-[#eae8e3] text-[11px] font-mono font-bold tracking-widest uppercase">
            ELEV. 051
          </span>
          <span className="text-xs font-mono uppercase tracking-[0.22em] text-[#3a342f]">
            {activeRatio.title}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {RATIOS.map((r, idx) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setRatioIdx(idx)}
              className={`px-3.5 py-1.5 text-xs font-mono uppercase tracking-wider border transition-colors cursor-pointer ${
                ratioIdx === idx
                  ? "bg-[#1a1817] text-[#eae8e3] border-[#1a1817]"
                  : "bg-[#eae8e3]/80 text-[#1a1817] border-[#1a1817]/25 hover:border-[#c85a32]"
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {/* Primary architectural composition */}
      <div className="relative z-10 my-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
        <div className="lg:col-span-8">
          <h1
            className="font-serif text-[clamp(3.25rem,10vw,8.5rem)] font-black tracking-[-0.03em] leading-[0.88] text-[#1a1817]"
            tabIndex={0}
          >
            {heading}
          </h1>

          <h2 className="mt-6 font-sans text-[clamp(1.15rem,2vw,1.75rem)] font-semibold tracking-wide text-[#c85a32] leading-snug">
            {subheading}
          </h2>

          <p className="mt-6 max-w-[clamp(280px,44vw,560px)] font-serif text-[clamp(1rem,1.35vw,1.2rem)] leading-relaxed text-[#2d2824]">
            {body}
          </p>
        </div>

        <div className="lg:col-span-4 grid grid-cols-3 lg:grid-cols-1 gap-4 border-l border-[#c85a32]/40 pl-5">
          {[
            { k: "MASS", v: "Travertine Matte" },
            { k: "SPAN", v: activeRatio.label },
            { k: "VOID", v: "Optical Rest" },
          ].map((stat) => (
            <div key={stat.k}>
              <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#c85a32] font-bold">
                {stat.k}
              </div>
              <div className="text-base font-serif font-semibold text-[#1a1817]">
                {stat.v}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom architectural rule & caption */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 border-t border-[#1a1817]/15 pt-5">
        <div
          className={[
            "w-[clamp(120px,18vw,260px)] h-[2px] bg-[#c85a32]",
            reducedMotion ? "" : "transition-all duration-500",
          ].join(" ")}
          style={{
            width: `${140 + ratioIdx * 60}px`,
          }}
          aria-hidden="true"
        />

        <div className="text-[11px] font-mono text-[#5c4f46] tracking-widest uppercase">
          CSS Clamp · Clip-Path Mask · Optical Editorial Type · Mineral Grid
        </div>
      </div>
    </section>
  );
}

export default COMP_051_ArchitecturalTypography;
