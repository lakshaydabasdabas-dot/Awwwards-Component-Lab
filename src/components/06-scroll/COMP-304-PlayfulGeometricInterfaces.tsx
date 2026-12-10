import * as React from "react";

/**
 * COMP-094 — Playful Geometric Interfaces
 *
 * Scroll-driven composition of overlapping geometric cards that fan out and
 * rotate as you scroll. Circles, squares, and triangles in a vivid Bauhaus
 * palette on deep midnight indigo. Keyboard-navigable, responsive,
 * honours prefers-reduced-motion.
 */
interface PlayfulGeometricInterfacesProps {
  className?: string;
  shapes?: Array<{ id: string; kind: "circle" | "square" | "triangle"; label: string; color: string }>;
  state?: "idle" | "loading" | "empty" | "error";
}

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
const DEFAULT_SHAPES: Array<{ id: string; kind: "circle" | "square" | "triangle"; label: string; color: string }> = [
  { id: "s1", kind: "circle", label: "Orbit", color: "#fbbf24" },
  { id: "s2", kind: "square", label: "Frame", color: "#ff6b6b" },
  { id: "s3", kind: "triangle", label: "Point", color: "#38bdf8" },
  { id: "s4", kind: "circle", label: "Loop", color: "#c084fc" },
  { id: "s5", kind: "square", label: "Grid", color: "#fb7185" },
  { id: "s6", kind: "triangle", label: "Span", color: "#34d399" },
];

function findScrollHost(el: HTMLElement | null): HTMLElement | null {
  if (!el) return null;
  const stage = el.closest('[data-showcase-scroll-stage="true"]');
  if (stage instanceof HTMLElement) return stage;
  let parent = el.parentElement;
  while (parent) {
    const oy = window.getComputedStyle(parent).overflowY;
    if ((oy === "auto" || oy === "scroll") && parent.scrollHeight > parent.clientHeight + 1) {
      return parent;
    }
    parent = parent.parentElement;
  }
  return null;
}

function readHostProgress(host: HTMLElement | null): number {
  if (host) {
    const max = Math.max(1, host.scrollHeight - host.clientHeight);
    return Math.min(1, Math.max(0, host.scrollTop / max));
  }
  const doc = document.documentElement;
  const max = Math.max(1, doc.scrollHeight - window.innerHeight);
  const top = window.scrollY || doc.scrollTop || 0;
  return Math.min(1, Math.max(0, top / max));
}

function useHostScrollProgress(ref: React.RefObject<HTMLElement | null>, resetKey: string) {
  const [progress, setProgress] = React.useState(0);

  React.useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const host = findScrollHost(node);
    let wheelRaf = 0;

    const update = () => {
      const p = readHostProgress(host);
      setProgress((prev) => (Math.abs(prev - p) >= 0.002 ? p : prev));
    };

    const onWheel = () => {
      cancelAnimationFrame(wheelRaf);
      wheelRaf = requestAnimationFrame(update);
    };

    update();
    host?.addEventListener("scroll", update, { passive: true });
    host?.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("scroll", update, { passive: true, capture: true });
    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("resize", update, { passive: true });
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(update) : null;
    ro?.observe(node);
    if (host) ro?.observe(host);

    return () => {
      cancelAnimationFrame(wheelRaf);
      host?.removeEventListener("scroll", update);
      host?.removeEventListener("wheel", onWheel);
      window.removeEventListener("scroll", update, { capture: true });
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("resize", update);
      ro?.disconnect();
    };
  }, [ref, resetKey]);

  return progress;
}

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
export function PlayfulGeometricInterfaces({
  className,
  shapes: propsShapes,
  state: forcedState = "idle",
}: PlayfulGeometricInterfacesProps) {
  const shapes = propsShapes ?? DEFAULT_SHAPES;
  const [error, setError] = React.useState<Error | null>(null);
  const [selectedId, setSelectedId] = React.useState<string>(shapes[0]?.id ?? "");
  const [reducedMotion, setReducedMotion] = React.useState<boolean>(() =>
    typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false
  );
  React.useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const sectionRef = React.useRef<HTMLElement>(null);
  const progress = useHostScrollProgress(sectionRef, `${forcedState}:${Boolean(error)}:${shapes.length}`);
  const lastScrollShapeIdxRef = React.useRef(0);

  React.useEffect(() => {
    if (shapes.length === 0) return;
    const idx = Math.min(shapes.length - 1, Math.floor(progress * shapes.length));
    if (idx !== lastScrollShapeIdxRef.current) {
      lastScrollShapeIdxRef.current = idx;
      setSelectedId(shapes[idx].id);
    }
  }, [progress, shapes]);

  if (forcedState === "loading") {
    return (
      <section
        ref={sectionRef}
        className={`relative min-h-[70vh] w-full bg-[#0c0d16] flex flex-col items-center justify-center ${className ?? ""}`}
        aria-busy="true"
        aria-label="Loading geometric interface"
      >
        <div className="flex flex-col items-center gap-4 text-[#94a3b8]">
          <span className="text-[11px] font-mono tracking-[0.3em] uppercase text-[#fbbf24]">
            Assembling shapes&hellip;
          </span>
          <div className="w-28 h-1 bg-[#fbbf24]/20 rounded-full overflow-hidden relative">
            <div className="absolute left-0 top-0 h-full w-1/3 bg-[#fbbf24] animate-pulse" />
          </div>
        </div>
      </section>
    );
  }
  if (forcedState === "error" || error) {
    return (
      <section
        ref={sectionRef}
        className={`min-h-[70vh] w-full bg-[#0c0d16] flex items-center justify-center p-8 text-center ${className ?? ""}`}
        role="alert"
        aria-live="polite"
      >
        <div className="max-w-md">
          <h2 className="text-2xl font-semibold tracking-tight text-[#f8fafc]">Geometry failed to load</h2>
          <p className="mt-2 text-[#cbd5e1]">{error?.message ?? "The shapes could not be composed."}</p>
          <button
            type="button"
            onClick={() => setError(null)}
            className="mt-6 inline-flex items-center gap-2 rounded border border-[#fbbf24]/40 bg-[#fbbf24]/10 px-4 py-2 text-[#fbbf24] text-sm font-medium transition-colors hover:bg-[#fbbf24]/20 focus:outline-none focus:ring-2 focus:ring-[#fbbf24]"
            aria-label="Retry geometric interface"
          >
            Retry
          </button>
        </div>
      </section>
    );
  }
  if (forcedState === "empty" || shapes.length === 0) {
    return (
      <section
        ref={sectionRef}
        className={`min-h-[70vh] w-full bg-[#0c0d16] flex items-center justify-center p-8 text-center ${className ?? ""}`}
      >
        <div className="max-w-md">
          <h2 className="text-2xl font-semibold tracking-tight text-[#f8fafc]">Empty canvas</h2>
          <p className="mt-2 text-[#cbd5e1]">There are no shapes to arrange.</p>
        </div>
      </section>
    );
  }

  const activeShape = shapes.find((s) => s.id === selectedId) ?? shapes[0];
  const pct = Math.round(progress * 100);

  return (
    <section
      ref={sectionRef}
      className={`relative min-h-[260vh] w-full bg-[#0c0d16] text-[#f8fafc] overflow-x-clip ${className ?? ""}`}
      aria-label="Playful geometric interfaces scroll"
    >
      <div className="sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-x-clip flex flex-col justify-between">
        {/* Ambient architectural geometry + color wash */}
        <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none" aria-hidden="true">
          <div
            className="absolute top-1/4 left-1/4 w-[45vw] h-[45vw] rounded-full bg-[#38bdf8]/12 blur-[130px]"
            style={{
              transform: reducedMotion
                ? undefined
                : `translate(${(progress - 0.5) * -140}px, ${(progress - 0.5) * 90}px) scale(${0.85 + progress * 0.45})`,
            }}
          />
          <div
            className="absolute bottom-0 right-1/5 w-[40vw] h-[40vw] rounded-full bg-[#fbbf24]/12 blur-[130px]"
            style={{
              transform: reducedMotion
                ? undefined
                : `translate(${(progress - 0.5) * 130}px, ${(progress - 0.5) * -100}px) scale(${1.15 - progress * 0.3})`,
            }}
          />
          <svg
            className="absolute inset-0 w-full h-full opacity-[0.14]"
            viewBox="0 0 1200 800"
            preserveAspectRatio="xMidYMid slice"
            style={{
              transform: reducedMotion ? undefined : `rotate(${progress * 55}deg) scale(${0.92 + progress * 0.25})`,
            }}
          >
            <circle cx="960" cy="220" r="220" fill="none" stroke="#38bdf8" strokeWidth="1.2" strokeDasharray="6 8" />
            <rect x="80" y="420" width="260" height="260" fill="none" stroke="#fbbf24" strokeWidth="1.2" transform="rotate(-12 210 550)" />
            <polygon points="600,120 740,380 460,380" fill="none" stroke="#c084fc" strokeWidth="1" strokeDasharray="4 6" />
          </svg>
        </div>

        <div className="relative z-10 mx-auto w-full max-w-6xl px-6 py-6 md:px-10 md:py-8 flex-1 flex flex-col justify-center">
          <header className="mb-5 md:mb-6 flex flex-col md:flex-row md:items-end md:justify-between gap-4">
            <div>
              <div
                className="inline-block rounded border border-[#fbbf24]/35 bg-[#fbbf24]/10 px-3 py-1 text-[11px] font-mono tracking-[0.28em] uppercase text-[#fde68a] font-medium mb-3"
                style={{
                  transform: reducedMotion
                    ? 'skewX(-6deg)'
                    : `skewX(${-6 - progress * 12}deg) translateX(${progress * 32}px)`,
                }}
              >
                02 · Playground · {activeShape?.label}
              </div>
              <h2
                className="text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight text-[#f8fafc] leading-tight"
                style={{
                  transform: reducedMotion
                    ? undefined
                    : `translateY(${(progress - 0.5) * -18}px)`,
                }}
              >
                Playful geometry
              </h2>
              <p className="mt-2.5 text-[#cbd5e1] text-sm md:text-base max-w-xl">
                Overlapping circles, squares, and triangles that fan out, counter-rotate, and lock into harmonic formation as you scroll.
              </p>
            </div>
            {activeShape && (
              <div className="self-start md:self-auto rounded-lg border border-white/15 bg-white/[0.04] px-4 py-2.5 text-xs font-mono uppercase tracking-[0.2em] text-[#e2e8f0] flex items-center gap-3">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: activeShape.color }} aria-hidden="true" />
                <span>Active: {activeShape.label} ({activeShape.kind})</span>
              </div>
            )}
          </header>

          <div
            className="relative grid grid-cols-2 md:grid-cols-3 gap-4 md:gap-6"
            role="list"
            aria-label="Geometric shapes"
          >
            {shapes.map((shape, i) => {
              const isSelected = shape.id === selectedId;
              const baseTilt = (i % 2 === 0 ? 1 : -1) * (2.5 + i * 0.6);
              const rotate = reducedMotion
                ? 0
                : baseTilt + (progress - 0.5) * (i % 2 === 0 ? 52 : -52) + (isSelected ? 7 : 0);
              const scale = reducedMotion
                ? 1
                : isSelected
                  ? 1.06
                  : 0.86 + Math.sin(progress * Math.PI) * 0.14 + progress * 0.08;
              const translateX = reducedMotion ? 0 : ((i % 3) - 1) * ((progress - 0.5) * 28);
              const translateY = reducedMotion ? 0 : (progress - 0.5) * (i < 3 ? -26 : 26);
              const glyphSpin = reducedMotion ? 0 : progress * (i % 2 === 0 ? 220 : -220);
              const cornerClass = shape.kind === "circle" ? "rounded-full" : "rounded-2xl";

              return (
                <div
                  key={shape.id}
                  role="listitem"
                  className="relative"
                >
                  <button
                    type="button"
                    onClick={() => setSelectedId(shape.id)}
                    aria-pressed={isSelected}
                    aria-label={`${shape.label} ${shape.kind}`}
                    className="w-full relative group flex flex-col items-center justify-center rounded-2xl border p-3.5 md:p-4 transition-all focus:outline-none focus:ring-2 focus:ring-[#38bdf8] bg-[#131624]/85 hover:bg-[#191d30] cursor-pointer"
                    style={{
                      color: shape.color,
                      borderColor: isSelected ? shape.color : "rgba(255,255,255,0.12)",
                      transform: `translate(${translateX}px, ${translateY}px) rotate(${rotate}deg) scale(${scale})`,
                      boxShadow: isSelected ? `0 18px 40px ${shape.color}36` : `0 12px 28px rgba(0,0,0,0.35)`,
                      transition: reducedMotion ? "none" : "transform 0.35s cubic-bezier(0.22,1,0.36,1), border-color 0.25s ease, box-shadow 0.3s ease",
                    }}
                  >
                    <div
                      className={`relative w-20 h-20 sm:w-24 sm:h-24 ${cornerClass} border-2 bg-[#0c0d16]/85 flex items-center justify-center overflow-hidden transition-transform group-hover:scale-105`}
                      style={{
                        borderColor: shape.color,
                        boxShadow: `inset 0 0 28px ${shape.color}24`,
                      }}
                      aria-hidden="true"
                    >
                      <div style={{ transform: `rotate(${glyphSpin}deg)` }}>
                        {shape.kind === "circle" ? (
                          <div
                            className="w-12 h-12 rounded-full border-2 flex items-center justify-center"
                            style={{ borderColor: shape.color, backgroundColor: `${shape.color}1a` }}
                          >
                            <div className="w-3.5 h-3.5 rounded-full" style={{ backgroundColor: shape.color }} />
                          </div>
                        ) : shape.kind === "triangle" ? (
                          <svg className="w-12 h-12" viewBox="0 0 24 24" aria-hidden="true">
                            <polygon
                              points="12,3 22,20 2,20"
                              fill={`${shape.color}33`}
                              stroke={shape.color}
                              strokeWidth="1.8"
                              strokeLinejoin="round"
                            />
                          </svg>
                        ) : (
                          <div
                            className="w-12 h-12 border-2 rotate-12 flex items-center justify-center"
                            style={{ borderColor: shape.color, backgroundColor: `${shape.color}1a` }}
                          >
                            <div className="w-3.5 h-3.5" style={{ backgroundColor: shape.color }} />
                          </div>
                        )}
                      </div>
                    </div>
                    <span
                      className="mt-3 text-xs tracking-[0.22em] uppercase font-mono font-semibold"
                      style={{ color: shape.color }}
                    >
                      {shape.label}
                    </span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        <footer className="relative z-10 mx-auto w-full max-w-6xl px-6 py-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-4 text-[11px] font-mono tracking-[0.2em] uppercase text-[#94a3b8]">
          <span>Canvas formation · {activeShape?.label}</span>
          <div className="flex items-center gap-3">
            <span className="text-[#fbbf24]">SCROLL {String(pct).padStart(2, "0")}%</span>
            <div className="w-28 h-1.5 bg-white/10 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${pct}%`,
                  background: `linear-gradient(90deg, #fbbf24, ${activeShape?.color ?? "#38bdf8"})`,
                }}
              />
            </div>
          </div>
        </footer>
      </div>

      {/* Scrolled Bauhaus formation chapters */}
      <div className="relative z-20 mx-auto w-full max-w-6xl px-6 md:px-10 pt-8 pb-24 pointer-events-none">
        <div className="max-w-xs ml-auto space-y-[18vh]">
          {shapes.map((shape, idx) => {
            const active = shape.id === selectedId;
            return (
              <article
                key={shape.id}
                className="pointer-events-auto rounded-xl border p-4 backdrop-blur-md transition-colors"
                style={{
                  backgroundColor: active ? "rgba(19,22,36,0.92)" : "rgba(12,13,22,0.82)",
                  borderColor: active ? shape.color : "rgba(255,255,255,0.12)",
                }}
              >
                <div className="flex items-center justify-between text-[10px] font-mono tracking-[0.22em] uppercase mb-1.5" style={{ color: shape.color }}>
                  <span>SHAPE 0{idx + 1}</span>
                  <span>{shape.kind}</span>
                </div>
                <h3 className="text-sm font-bold text-white">{shape.label} Formation</h3>
                <p className="mt-1 text-xs text-slate-300 leading-relaxed">
                  Scroll-linked rotation and radial offset lock {shape.label.toLowerCase()} into Bauhaus balance.
                </p>
                <button
                  type="button"
                  onClick={() => setSelectedId(shape.id)}
                  className="mt-2.5 text-[10px] font-mono uppercase tracking-[0.2em] hover:underline cursor-pointer"
                  style={{ color: shape.color }}
                >
                  Select {shape.label}
                </button>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

PlayfulGeometricInterfaces.displayName = "PlayfulGeometricInterfaces";
