import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import { useReducedMotion } from "../../motion/useReducedMotion";

type COMP_101_SwissGridProps = {
  columnCount?: number;
  gutterWidth?: number;
  headline?: string;
  subhead?: string;
  accentColor?: string;
  baseColor?: string;
  inkColor?: string;
  className?: string;
  style?: React.CSSProperties;
};

const DEFAULT_HEADLINE = "SWISS INTERNATIONAL TYPOGRAPHY";
const DEFAULT_SUBHEAD =
  "A modular, grid-driven editorial system built on rational typographic principles, flush left, ragged right, with optical scale and disciplined whitespace.";
const DEFAULT_ACCENT = "#2563eb";
const DEFAULT_BASE = "#fffdf7";
const DEFAULT_INK = "#111827";

interface GridModule {
  code: string;
  tag: string;
  title: string;
  copy: string;
  ratio: string;
}

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
const DEFAULT_MODULES: GridModule[] = [
  {
    code: "01",
    tag: "RATIONAL STRUCTURE",
    title: "Modular Column Cadence",
    copy: "Mathematical subdivisions govern vertical rhythm, aligning baseline increments to a strict 8px optical lattice.",
    ratio: "1 : 1.618",
  },
  {
    code: "02",
    tag: "FLUSH LEFT",
    title: "Asymmetric Tension",
    copy: "Deliberate negative space counterbalances dense grotesque headlines without ornamental chrome or drop shadows.",
    ratio: "3 : 5",
  },
  {
    code: "03",
    tag: "OPTICAL SCALE",
    title: "Typographic Hierarchy",
    copy: "Extreme scale contrast between display indices and micro-caption metadata directs attention effortlessly.",
    ratio: "4 : 1",
  },
  {
    code: "04",
    tag: "OBJECTIVE CLARITY",
    title: "Constructivist Rulework",
    copy: "1px hairlines partition content strata cleanly, establishing visual boundaries across dense technical copy.",
    ratio: "1px / 2px",
  },
  {
    code: "05",
    tag: "RAGGED RIGHT",
    title: "Editorial Breathability",
    copy: "Unjustified line endings eliminate typographic rivers while preserving crisp left-edge anchoring.",
    ratio: "62 ch",
  },
  {
    code: "06",
    tag: "MODULAR SYSTEM",
    title: "Responsive Elasticity",
    copy: "Columns reflow proportionally across viewports while holding constant visual proportion and gutter precision.",
    ratio: "12-COL",
  },
];

/**
 * COMP-101 — SwissGrid
 * Category: 06-scroll · International Typographic Style editorial layout.
 * Zero required props, container-scroll aware, crisp SVG modular scale & live grid controls.
 */
function COMP_101_SwissGrid(props: COMP_101_SwissGridProps = {}) {
  const {
    columnCount = 6,
    gutterWidth = 24,
    headline = DEFAULT_HEADLINE,
    subhead = DEFAULT_SUBHEAD,
    accentColor = DEFAULT_ACCENT,
    baseColor = DEFAULT_BASE,
    inkColor = DEFAULT_INK,
    className = "",
    style,
  } = props;

  const uid = useId().replace(/:/g, "");
  const containerRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  const [cols, setCols] = useState<number>(Math.max(1, Math.min(6, columnCount)));
  const [showGrid, setShowGrid] = useState<boolean>(true);
  const [scrollRatio, setScrollRatio] = useState<number>(0.24);
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [revealedCount, setRevealedCount] = useState<number>(DEFAULT_MODULES.length);

  useEffect(() => {
    setCols(Math.max(1, Math.min(6, columnCount)));
  }, [columnCount]);

  // Observe scroll on window and nearest scrollable parent without ever hiding above-the-fold copy.
  const updateScroll = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const vh = window.innerHeight || 720;
    const progress = Math.max(0, Math.min(1, (vh - rect.top) / (rect.height + vh * 0.45)));
    setScrollRatio(Number(progress.toFixed(2)));
    const visible = Math.max(
      3,
      Math.min(DEFAULT_MODULES.length, Math.ceil(progress * DEFAULT_MODULES.length + 2))
    );
    setRevealedCount(visible);
  }, []);

  useEffect(() => {
    updateScroll();
    window.addEventListener("scroll", updateScroll, { passive: true, capture: true });
    return () => window.removeEventListener("scroll", updateScroll, { capture: true });
  }, [updateScroll]);

  const modules = Array.from({ length: Math.max(cols, DEFAULT_MODULES.length) }, (_, i) => {
    const base = DEFAULT_MODULES[i % DEFAULT_MODULES.length];
    return i === 0 && headline !== DEFAULT_HEADLINE
      ? { ...base, title: headline, copy: subhead }
      : base;
  }).slice(0, Math.max(3, Math.min(6, cols === 1 ? 3 : 6)));

  const effectiveCols = Math.max(1, Math.min(3, cols > 3 ? 3 : cols));

  return (
    <section
      ref={containerRef}
      className={`relative w-full min-h-[680px] overflow-hidden border border-black/10 px-6 py-8 md:px-12 md:py-12 ${className}`.trim()}
      style={{
        backgroundColor: baseColor,
        color: inkColor,
        ...style,
      }}
      data-preview-ready="true"
      data-component="COMP-101"
      role="region"
      aria-label="Swiss international typography editorial grid"
    >
      {/* Toggleable International Style column construction overlay */}
      {showGrid && (
        <div
          className="pointer-events-none absolute inset-0 mx-auto max-w-6xl px-6 md:px-12"
          aria-hidden="true"
        >
          <div
            className="grid h-full w-full"
            style={{
              gridTemplateColumns: `repeat(${effectiveCols}, minmax(0, 1fr))`,
              gap: `${gutterWidth}px`,
            }}
          >
            {Array.from({ length: effectiveCols }).map((_, i) => (
              <div
                key={i}
                className="h-full border-x"
                style={{ borderColor: `${accentColor}1c` }}
              />
            ))}
          </div>
        </div>
      )}

      <div className="relative z-10 mx-auto max-w-6xl">
        {/* Top Swiss Masthead & Interactive Grid Controls */}
        <header
          className="flex flex-wrap items-center justify-between gap-4 border-b pb-5"
          style={{ borderColor: `${inkColor}24` }}
        >
          <div className="flex items-center gap-3">
            <span
              className="inline-block h-3 w-3"
              style={{ backgroundColor: accentColor }}
              aria-hidden="true"
            />
            <span className="font-mono text-xs font-bold tracking-[0.2em] uppercase">
              SYSTEM 101 · ZÜRICH GRID
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[11px] uppercase tracking-widest opacity-65 mr-1">
              Cols
            </span>
            {[1, 2, 3].map((n) => {
              const selected = effectiveCols === n;
              return (
                <button
                  key={n}
                  type="button"
                  onClick={() => setCols(n)}
                  aria-pressed={selected}
                  className="px-2.5 py-1 font-mono text-xs font-bold border transition-colors focus-visible:outline-none focus-visible:ring-2"
                  style={{
                    borderColor: selected ? accentColor : `${inkColor}33`,
                    backgroundColor: selected ? accentColor : "transparent",
                    color: selected ? "#ffffff" : inkColor,
                  }}
                >
                  0{n}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setShowGrid((g) => !g)}
              aria-pressed={showGrid}
              className="ml-2 px-3 py-1 font-mono text-xs font-semibold uppercase tracking-wider border transition-colors focus-visible:outline-none focus-visible:ring-2"
              style={{
                borderColor: showGrid ? inkColor : `${inkColor}33`,
                backgroundColor: showGrid ? inkColor : "transparent",
                color: showGrid ? baseColor : inkColor,
              }}
            >
              {showGrid ? "Guides On" : "Guides Off"}
            </button>
          </div>
        </header>

        {/* Crisp Vector Typographic Hero & Modular Rule Diagram */}
        <div
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 py-8 border-b"
          style={{ borderColor: `${inkColor}24` }}
        >
          <div className="lg:col-span-8 flex flex-col justify-between">
            <p
              className="font-mono text-xs font-bold uppercase tracking-[0.22em] mb-3"
              style={{ color: accentColor }}
            >
              NO. 06 / EDITORIAL MODULAR SYSTEM
            </p>
            <h1
              className="font-sans font-black uppercase tracking-[-0.04em] leading-[0.94] m-0"
              style={{
                fontSize: "clamp(2.1rem, 4.4vw, 3.85rem)",
                color: inkColor,
              }}
            >
              {headline}
            </h1>
            <p
              className="mt-5 max-w-2xl text-base md:text-lg leading-relaxed"
              style={{ color: `${inkColor}cc` }}
            >
              {subhead}
            </p>
          </div>

          {/* Swiss Constructivist Proportional SVG Diagram */}
          <div className="lg:col-span-4 flex flex-col justify-between">
            <svg
              viewBox="0 0 320 180"
              className="w-full h-auto border"
              style={{ borderColor: `${inkColor}26`, backgroundColor: "#ffffff" }}
              role="img"
              aria-label="Modular typographic proportion diagram"
            >
              <defs>
                <pattern
                  id={`swiss-dots-${uid}`}
                  width="16"
                  height="16"
                  patternUnits="userSpaceOnUse"
                >
                  <circle cx="2" cy="2" r="0.9" fill={inkColor} opacity="0.18" />
                </pattern>
              </defs>
              <rect width="320" height="180" fill={`url(#swiss-dots-${uid})`} />
              <line x1="0" y1="90" x2="320" y2="90" stroke={inkColor} strokeOpacity="0.2" />
              <line x1="120" y1="0" x2="120" y2="180" stroke={inkColor} strokeOpacity="0.2" />
              <circle
                cx="120"
                cy="90"
                r={36 + scrollRatio * 24}
                fill="none"
                stroke={accentColor}
                strokeWidth="2.5"
              />
              <rect
                x="120"
                y="34"
                width={Math.max(32, scrollRatio * 150)}
                height="56"
                fill={accentColor}
                fillOpacity="0.14"
                stroke={accentColor}
                strokeWidth="1.5"
              />
              <text
                x="16"
                y="26"
                fill={inkColor}
                fontSize="10"
                fontFamily="ui-monospace, monospace"
                fontWeight="700"
              >
                SCALE {(1 + scrollRatio * 0.618).toFixed(3)}
              </text>
              <text
                x="16"
                y="162"
                fill={accentColor}
                fontSize="10"
                fontFamily="ui-monospace, monospace"
                fontWeight="700"
              >
                GUTTER {gutterWidth}PX · COLS 0{effectiveCols}
              </text>
            </svg>

            {/* Interactive Scroll Scrub Bar for instant preview inspection */}
            <div className="mt-4 flex items-center gap-3">
              <label
                htmlFor={`scrub-${uid}`}
                className="font-mono text-[11px] font-bold uppercase tracking-wider shrink-0"
              >
                Depth
              </label>
              <input
                id={`scrub-${uid}`}
                type="range"
                min={0}
                max={100}
                value={Math.round(scrollRatio * 100)}
                onChange={(e) => {
                  const ratio = Number(e.target.value) / 100;
                  setScrollRatio(ratio);
                  setActiveIndex(
                    Math.min(modules.length - 1, Math.floor(ratio * modules.length))
                  );
                }}
                className="w-full accent-blue-600 cursor-pointer"
                aria-label="Scroll cadence depth"
              />
              <span className="font-mono text-xs font-bold tabular-nums w-10 text-right">
                {Math.round(scrollRatio * 100)}%
              </span>
            </div>
          </div>
        </div>

        {/* Modular Typographic Cards */}
        <div
          className="mt-8 grid text-left"
          style={{
            gridTemplateColumns: `repeat(${effectiveCols}, minmax(0, 1fr))`,
            gap: `${gutterWidth}px`,
          }}
        >
          {modules.map((mod, idx) => {
            const isActive = idx === activeIndex;
            const isRevealed = reduced || idx < revealedCount;
            return (
              <button
                key={mod.code}
                type="button"
                onClick={() => setActiveIndex(idx)}
                aria-pressed={isActive}
                className="group text-left border-t-2 pt-4 pb-5 px-3 transition-all focus-visible:outline-none focus-visible:ring-2"
                style={{
                  borderTopColor: isActive ? accentColor : inkColor,
                  backgroundColor: isActive ? `${accentColor}0d` : "transparent",
                  opacity: isRevealed ? 1 : 0.45,
                  transform:
                    reduced || isRevealed ? "translateY(0)" : "translateY(12px)",
                }}
              >
                <div className="flex items-center justify-between font-mono text-[11px] font-bold tracking-widest">
                  <span style={{ color: isActive ? accentColor : `${inkColor}99` }}>
                    {mod.code} / {mod.tag}
                  </span>
                  <span className="tabular-nums opacity-65">{mod.ratio}</span>
                </div>
                <h2
                  className="mt-3 text-xl md:text-2xl font-extrabold tracking-tight leading-snug"
                  style={{ color: inkColor }}
                >
                  {mod.title}
                </h2>
                <p
                  className="mt-2.5 text-sm leading-relaxed"
                  style={{ color: `${inkColor}bf` }}
                >
                  {mod.copy}
                </p>
                <div
                  className="mt-4 h-[2px] transition-all duration-300"
                  style={{
                    width: isActive ? "100%" : "28%",
                    backgroundColor: isActive ? accentColor : `${inkColor}33`,
                  }}
                />
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default COMP_101_SwissGrid;
