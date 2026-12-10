import React, { useCallback, useEffect, useRef, useState } from "react";
import { useReducedMotion } from "../../motion/useReducedMotion";

type COMP_099_MagneticNavProps = {
  items?: string[];
  accentColor?: string;
  baseColor?: string;
  glowColor?: string;
  cursorRadius?: number;
  fieldStrength?: number;
  className?: string;
  style?: React.CSSProperties;
};

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
const DEFAULT_ITEMS = ["Home", "Work", "About", "Contact"];
const DEFAULT_ACCENT = "#8fd694";
const DEFAULT_BASE = "#0b1712";
const DEFAULT_GLOW = "#b8e6a8";

// <----INSERT YOUR NAV LINKS----->
const ROUTE_NOTES: Record<string, { slug: string; title: string; summary: string }> = {
  Home: { slug: "/index", title: "Spatial Field Overview", summary: "Spring-coupled cursor tether linking every primary route node in real time." },
  Work: { slug: "/work", title: "Kinetic Case Studies", summary: "Curated interactive systems across WebGL shaders, typography, and tactile physics." },
  About: { slug: "/about", title: "Studio & Methodology", summary: "Botanical minimalist architecture grounded in 60fps reduced-motion discipline." },
  Contact: { slug: "/contact", title: "Commission & Inquiry", summary: "Direct editorial collaborations and experimental web engineering." },
};

function findScrollContainer(el: HTMLElement | null): HTMLElement | null {
  if (!el) return null;
  const stage = el.closest<HTMLElement>('[data-showcase-scroll-stage="true"]');
  if (stage) return stage;
  let cur: HTMLElement | null = el.parentElement;
  while (cur && cur !== document.body && cur !== document.documentElement) {
    const oy = window.getComputedStyle(cur).overflowY;
    if ((oy === "auto" || oy === "scroll" || oy === "overlay") && cur.scrollHeight > cur.clientHeight + 4) {
      return cur;
    }
    cur = cur.parentElement;
  }
  return null;
}

function readScrollProgress(outer: HTMLElement, scroller: HTMLElement | null): { progress: number; scrollable: boolean } {
  const outerRect = outer.getBoundingClientRect();
  if (scroller) {
    const maxScroll = scroller.scrollHeight - scroller.clientHeight;
    if (maxScroll > 4) {
      if (scroller.scrollHeight <= outerRect.height + 260) {
        return { progress: Math.min(1, Math.max(0, scroller.scrollTop / maxScroll)), scrollable: true };
      }
      const scrollerRect = scroller.getBoundingClientRect();
      const travel = Math.max(1, outerRect.height - scrollerRect.height);
      return { progress: Math.min(1, Math.max(0, (scrollerRect.top - outerRect.top) / travel)), scrollable: true };
    }
  }
  const doc = document.scrollingElement || document.documentElement;
  const vh = window.innerHeight || 720;
  const maxDoc = doc.scrollHeight - vh;
  if (maxDoc > 4) {
    if (doc.scrollHeight <= outerRect.height + 260) {
      return { progress: Math.min(1, Math.max(0, (window.scrollY || doc.scrollTop) / maxDoc)), scrollable: true };
    }
    const travel = Math.max(1, outerRect.height - vh);
    return { progress: Math.min(1, Math.max(0, -outerRect.top / travel)), scrollable: true };
  }
  return { progress: 0, scrollable: false };
}

/**
 * COMP-099 — Magnetic Nav
 * Visual world: Botanical Deep Green #0b1712 / Sage #8fd694 / Dew #e8efea
 * Technique: Full-stage Canvas 2D magnetic flux lines & orbital nodes anchored directly
 * to live button bounding boxes, spring-pulled pill dock, and scroll-synced route navigation.
 */
function COMP_099_MagneticNav(props: COMP_099_MagneticNavProps = {}) {
  const {
    items = DEFAULT_ITEMS,
    accentColor = DEFAULT_ACCENT,
    baseColor = DEFAULT_BASE,
    glowColor = DEFAULT_GLOW,
    cursorRadius = 190,
    fieldStrength = 0.55,
    className = "",
    style,
  } = props;

  const containerRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const rafRef = useRef<number>(0);
  const timeRef = useRef(0);
  const targetProgressRef = useRef(0);
  const progressRef = useRef(0);
  const wheelVelRef = useRef(0);
  const lastPctRef = useRef(0);
  const activeIndexRef = useRef(0);
  const pointerRef = useRef({ x: -9999, y: -9999, active: false });
  const pullOffsetsRef = useRef<Array<{ x: number; y: number }>>([]);
  const trailsRef = useRef<Array<{ x: number; y: number; life: number }>>([]);

  const reducedMotion = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [progressPct, setProgressPct] = useState<number>(0);
  const [strengthPreset, setStrengthPreset] = useState<"low" | "nominal" | "high">("nominal");

  const effectiveStrength =
    strengthPreset === "low" ? fieldStrength * 0.5 : strengthPreset === "high" ? fieldStrength * 1.55 : fieldStrength;

  const configRef = useRef({
    accentColor,
    baseColor,
    glowColor,
    cursorRadius,
    effectiveStrength,
    activeIndex,
    itemCount: items.length,
    reducedMotion,
  });

  useEffect(() => {
    activeIndexRef.current = activeIndex;
    configRef.current = {
      accentColor,
      baseColor,
      glowColor,
      cursorRadius,
      effectiveStrength,
      activeIndex,
      itemCount: items.length,
      reducedMotion,
    };
  }, [accentColor, baseColor, glowColor, cursorRadius, effectiveStrength, activeIndex, items.length, reducedMotion]);

  const applyProgress = useCallback((next: number) => {
    const clamped = Math.min(1, Math.max(0, next));
    targetProgressRef.current = clamped;
    const pct = Math.round(clamped * 100);
    if (pct !== lastPctRef.current) {
      lastPctRef.current = pct;
      setProgressPct(pct);
    }
    const count = configRef.current.itemCount;
    const nextIdx = count > 1 ? Math.min(count - 1, Math.floor(clamped * count * 0.999)) : 0;
    if (nextIdx !== activeIndexRef.current) {
      activeIndexRef.current = nextIdx;
      setActiveIndex(nextIdx);
    }
  }, []);

  const scrollToProgress = useCallback(
    (target: number) => {
      const clamped = Math.min(1, Math.max(0, target));
      const outer = containerRef.current;
      const behavior: ScrollBehavior = configRef.current.reducedMotion ? "auto" : "smooth";
      if (outer) {
        const scroller = findScrollContainer(outer);
        if (scroller) {
          const maxScroll = scroller.scrollHeight - scroller.clientHeight;
          if (maxScroll > 4) {
            const outerRect = outer.getBoundingClientRect();
            const top =
              scroller.scrollHeight <= outerRect.height + 260
                ? clamped * maxScroll
                : scroller.scrollTop +
                  (outerRect.top - scroller.getBoundingClientRect().top) +
                  clamped * Math.max(1, outerRect.height - scroller.clientHeight);
            scroller.scrollTo({ top, behavior });
            return;
          }
        }
        const doc = document.scrollingElement || document.documentElement;
        const vh = window.innerHeight || 720;
        const maxDoc = doc.scrollHeight - vh;
        if (maxDoc > 4) {
          const outerRect = outer.getBoundingClientRect();
          const top =
            doc.scrollHeight <= outerRect.height + 260
              ? clamped * maxDoc
              : (window.scrollY || doc.scrollTop) + outerRect.top + clamped * Math.max(1, outerRect.height - vh);
          window.scrollTo({ top, behavior });
          return;
        }
      }
      applyProgress(clamped);
    },
    [applyProgress]
  );

  useEffect(() => {
    const outer = containerRef.current;
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!outer || !stage || !canvas) return undefined;

    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;

    let disposed = false;
    let width = 1;
    let heightPx = 1;

    const scroller = findScrollContainer(outer);

    const onScroll = () => {
      if (disposed) return;
      const { progress, scrollable } = readScrollProgress(outer, scroller ?? findScrollContainer(outer));
      if (scrollable) applyProgress(progress);
    };

    const onWheel = (e: WheelEvent) => {
      if (disposed || Math.abs(e.deltaY) < 0.01) return;
      const impulse = (Math.sign(e.deltaY) * Math.min(Math.abs(e.deltaY), 160)) / 420;
      wheelVelRef.current = Math.max(-1.2, Math.min(1.2, wheelVelRef.current + impulse));
      const { scrollable } = readScrollProgress(outer, scroller ?? findScrollContainer(outer));
      if (!scrollable || !e.isTrusted) {
        applyProgress(targetProgressRef.current + e.deltaY / 1100);
      }
    };

    const resize = () => {
      if (disposed) return;
      const rect = stage.getBoundingClientRect();
      width = Math.max(320, rect.width);
      heightPx = Math.max(480, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(heightPx * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      onScroll();
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = stage.getBoundingClientRect();
      pointerRef.current.x = e.clientX - rect.left;
      pointerRef.current.y = e.clientY - rect.top;
      pointerRef.current.active = true;
    };

    const onPointerLeave = () => {
      pointerRef.current.active = false;
    };

    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
    ro?.observe(stage);
    ro?.observe(outer);
    const wheelTarget: EventTarget = scroller?.dataset.showcaseScrollStage === "true" ? scroller : outer;
    scroller?.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("scroll", onScroll, { passive: true, capture: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    wheelTarget.addEventListener("wheel", onWheel as EventListener, { passive: true });
    window.addEventListener("resize", resize);
    stage.addEventListener("pointermove", onPointerMove);
    stage.addEventListener("pointerleave", onPointerLeave);
    resize();

    const animate = () => {
      if (disposed) return;
      rafRef.current = requestAnimationFrame(animate);

      const cfg = configRef.current;
      if (!cfg.reducedMotion) {
        timeRef.current += 0.018;
      }

      progressRef.current += (targetProgressRef.current - progressRef.current) * (cfg.reducedMotion ? 1 : 0.14);
      wheelVelRef.current *= 0.9;
      const p = progressRef.current;
      const vel = wheelVelRef.current;

      const stageRect = stage.getBoundingClientRect();
      ctx.clearRect(0, 0, width, heightPx);

      // Subtle botanical field grid dots with scroll depth parallax
      ctx.fillStyle = "rgba(143, 214, 148, 0.14)";
      const gap = 36;
      const gridShiftY = (((-p * 180) % gap) + gap) % gap;
      for (let gx = gap; gx < width; gx += gap) {
        for (let gy = gridShiftY; gy < heightPx; gy += gap) {
          ctx.fillRect(gx - 0.8, gy - 0.8, 1.6, 1.6);
        }
      }

      // Compute anchor coordinates directly from rendered nav pills relative to sticky stage
      const anchors: Array<{ x: number; y: number; active: boolean }> = [];
      for (let i = 0; i < cfg.itemCount; i++) {
        const btn = buttonRefs.current[i];
        if (!btn) continue;
        const bRect = btn.getBoundingClientRect();
        const cx = bRect.left - stageRect.left + bRect.width * 0.5;
        const cy = bRect.top - stageRect.top + bRect.height * 0.5;
        anchors.push({ x: cx, y: cy, active: i === cfg.activeIndex });

        // Magnetic DOM spring pull on hovered button + subtle scroll phase harmonic
        if (!pullOffsetsRef.current[i]) pullOffsetsRef.current[i] = { x: 0, y: 0 };
        const off = pullOffsetsRef.current[i];
        let tx = 0;
        let ty = cfg.reducedMotion ? 0 : Math.sin(p * Math.PI * 2 + i * 1.1) * cfg.effectiveStrength * 6;
        if (pointerRef.current.active && !cfg.reducedMotion) {
          const dx = pointerRef.current.x - cx;
          const dy = pointerRef.current.y - cy;
          const dist = Math.hypot(dx, dy);
          if (dist < cfg.cursorRadius) {
            const pull = (1 - dist / cfg.cursorRadius) * cfg.effectiveStrength * 0.28;
            tx += dx * pull;
            ty += dy * pull;
          }
        }
        off.x += (tx - off.x) * 0.16;
        off.y += (ty - off.y) * 0.16;
        btn.style.transform = `translate3d(${off.x.toFixed(2)}px, ${off.y.toFixed(2)}px, 0)`;
      }

      // Active node orbital resonance rings (zero gradient allocation)
      const activeAnchor = anchors[cfg.activeIndex];
      if (activeAnchor) {
        for (let r = 0; r < 3; r++) {
          const pulse = cfg.reducedMotion ? p * 10 : Math.sin(timeRef.current * 2 + r * 1.1) * 6 + p * 12;
          const radius = 58 + r * 36 + pulse + Math.abs(vel) * 14;
          ctx.beginPath();
          ctx.arc(activeAnchor.x, activeAnchor.y, radius, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(143, 214, 148, ${(0.28 - r * 0.08).toFixed(2)})`;
          ctx.lineWidth = 1.25;
          ctx.stroke();
        }
      }

      // Connect nav anchors with delicate curved magnetic tether arcs
      if (anchors.length > 1) {
        ctx.beginPath();
        for (let i = 0; i < anchors.length - 1; i++) {
          const a = anchors[i];
          const b = anchors[i + 1];
          const mx = (a.x + b.x) * 0.5;
          const bend = 18 + Math.sin(p * Math.PI) * 14 + Math.abs(vel) * 24;
          const my = (a.y + b.y) * 0.5 - bend - (cfg.reducedMotion ? 0 : Math.sin(timeRef.current * 1.5 + i) * 6);
          ctx.moveTo(a.x, a.y);
          ctx.quadraticCurveTo(mx, my, b.x, b.y);
        }
        ctx.strokeStyle = "rgba(143, 214, 148, 0.32)";
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }

      // Pointer magnetic flux lines to nearby nav buttons + particle trails
      if (pointerRef.current.active) {
        const px = pointerRef.current.x;
        const py = pointerRef.current.y;

        ctx.beginPath();
        ctx.arc(px, py, 26, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(184, 230, 168, 0.48)";
        ctx.lineWidth = 1.5;
        ctx.stroke();

        for (let i = 0; i < anchors.length; i++) {
          const a = anchors[i];
          const d = Math.hypot(px - a.x, py - a.y);
          if (d < cfg.cursorRadius * 1.35) {
            const strength = 1 - d / (cfg.cursorRadius * 1.35);
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.lineTo(a.x, a.y);
            ctx.strokeStyle = `rgba(143, 214, 148, ${(strength * 0.55).toFixed(2)})`;
            ctx.lineWidth = 1 + strength * 1.6;
            ctx.stroke();
          }
        }

        if (!cfg.reducedMotion) {
          trailsRef.current.push({ x: px, y: py, life: 1 });
          if (trailsRef.current.length > 48) trailsRef.current.shift();
        }
      }

      for (let i = trailsRef.current.length - 1; i >= 0; i--) {
        const tr = trailsRef.current[i];
        tr.life -= 0.04;
        if (tr.life <= 0) {
          trailsRef.current.splice(i, 1);
          continue;
        }
        ctx.beginPath();
        ctx.arc(tr.x, tr.y, 3.2 * tr.life, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(184, 230, 168, ${(tr.life * 0.5).toFixed(2)})`;
        ctx.fill();
      }
    };
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafRef.current);
      ro?.disconnect();
      scroller?.removeEventListener("scroll", onScroll);
      document.removeEventListener("scroll", onScroll, { capture: true });
      window.removeEventListener("scroll", onScroll);
      wheelTarget.removeEventListener("wheel", onWheel as EventListener);
      window.removeEventListener("resize", resize);
      stage.removeEventListener("pointermove", onPointerMove);
      stage.removeEventListener("pointerleave", onPointerLeave);
    };
  }, [applyProgress]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "ArrowRight") {
        e.preventDefault();
        const next = (activeIndex + 1) % items.length;
        setActiveIndex(next);
        scrollToProgress(items.length > 1 ? next / (items.length - 1) : 0);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        const next = (activeIndex - 1 + items.length) % items.length;
        setActiveIndex(next);
        scrollToProgress(items.length > 1 ? next / (items.length - 1) : 0);
      }
    },
    [activeIndex, items.length, scrollToProgress]
  );

  const activeLabel = items[activeIndex] ?? items[0] ?? "Home";
  const note = ROUTE_NOTES[activeLabel] ?? {
    slug: `/${activeLabel.toLowerCase()}`,
    title: `${activeLabel} Destination`,
    summary: "Magnetic spring-coupled navigation node aligned to the active field vector.",
  };

  return (
    <section
      ref={containerRef}
      className={`relative w-full min-h-[240vh] overflow-x-clip text-[#e8efea] ${className}`.trim()}
      style={{ backgroundColor: baseColor, ...style }}
      data-preview-ready="true"
      data-component="COMP-099"
      role="region"
      aria-label="Experimental magnetic spring navigation field"
      onKeyDown={handleKeyDown}
      tabIndex={0}
    >
      {/* Sticky Magnetic Field Stage */}
      <div
        ref={stageRef}
        className="sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full flex flex-col justify-between overflow-hidden p-6 md:p-10"
      >
        {/* Full-stage Canvas 2D magnetic flux & tether overlay (z-0, unoccluded) */}
        <canvas ref={canvasRef} className="absolute inset-0 block w-full h-full z-0" aria-hidden="true" />

        {/* Top Navigation Telemetry Bar */}
        <header className="relative z-10 pointer-events-none flex flex-wrap items-center justify-between gap-4 border-b border-[#8fd694]/20 pb-4">
          <div className="flex items-center gap-3">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: accentColor, boxShadow: `0 0 12px ${glowColor}` }}
              aria-hidden="true"
            />
            <span className="font-mono text-xs font-bold uppercase tracking-[0.24em] text-[#8fd694]">
              NAVIGATION 099 · MAGNETIC FIELD
            </span>
          </div>

          <div className="pointer-events-auto flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2 font-mono text-[11px] text-[#cde6d3]">
              <div className="w-20 h-1.5 bg-[#8fd694]/15 rounded-full overflow-hidden" aria-hidden="true">
                <div
                  className="h-full transition-[width] duration-75"
                  style={{ width: `${progressPct}%`, backgroundColor: accentColor }}
                />
              </div>
              <span className="tabular-nums w-9 text-right">{progressPct}%</span>
            </div>

            <div className="flex items-center gap-1.5 border border-[#8fd694]/25 bg-[#0b1712]/80 p-1">
              {(["low", "nominal", "high"] as const).map((level) => {
                const active = strengthPreset === level;
                return (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setStrengthPreset(level)}
                    aria-pressed={active}
                    className="px-2.5 py-1 font-mono text-[11px] uppercase tracking-wider transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8fd694]"
                    style={{
                      backgroundColor: active ? accentColor : "transparent",
                      color: active ? baseColor : "#cde6d3",
                      fontWeight: active ? 700 : 500,
                    }}
                  >
                    {level}
                  </button>
                );
              })}
            </div>
          </div>
        </header>

        {/* Center Magnetic Navigation Pill Dock + Active Route Context */}
        <div className="relative z-10 pointer-events-none my-auto flex flex-col items-center gap-8 py-6">
          <nav
            aria-label="Magnetic primary navigation"
            className="pointer-events-auto flex flex-wrap items-center justify-center gap-3 rounded-full border border-[#8fd694]/25 bg-[#0b1712]/75 px-4 py-3 backdrop-blur-md"
          >
            {items.map((label, i) => {
              const isActive = i === activeIndex;
              return (
                <button
                  key={label}
                  ref={(el) => {
                    buttonRefs.current[i] = el;
                  }}
                  type="button"
                  onClick={() => {
                    setActiveIndex(i);
                    scrollToProgress(items.length > 1 ? i / (items.length - 1) : 0);
                  }}
                  onFocus={() => setActiveIndex(i)}
                  className="relative px-6 py-2.5 rounded-full font-mono text-xs font-bold uppercase tracking-wider transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8fd694]"
                  style={{
                    backgroundColor: isActive ? accentColor : "rgba(255, 255, 255, 0.06)",
                    color: isActive ? baseColor : "#e8efea",
                    border: `1px solid ${isActive ? accentColor : "rgba(143, 214, 148, 0.24)"}`,
                    boxShadow: isActive ? `0 0 24px ${glowColor}55` : "none",
                  }}
                  aria-current={isActive ? "page" : undefined}
                >
                  {label}
                </button>
              );
            })}
          </nav>

          <div className="max-w-lg w-full border border-[#8fd694]/25 bg-[#0b1712]/80 backdrop-blur-xs p-5 text-center">
            <div className="font-mono text-[11px] uppercase tracking-[0.24em] text-[#8fd694]">
              ACTIVE ROUTE · {note.slug} · SCROLL {progressPct}%
            </div>
            <h2 className="mt-1.5 text-2xl font-serif italic font-semibold text-[#e8efea]">{note.title}</h2>
            <p className="mt-2 text-sm text-[#cde6d3]/85 leading-relaxed">{note.summary}</p>
          </div>
        </div>

        {/* Bottom Interaction Hints */}
        <footer className="relative z-10 pointer-events-none flex flex-wrap items-center justify-between gap-4 border-t border-[#8fd694]/20 pt-4 text-xs font-mono">
          <span className="text-[#8fd694] uppercase tracking-widest">
            {reducedMotion
              ? "reduced motion · scroll to step nodes"
              : "scroll or move pointer across dock · click or arrow keys"}
          </span>
          <span className="text-[#cde6d3]/75 uppercase tracking-wider tabular-nums">
            FIELD RADIUS {cursorRadius}PX · {items.length} NODES · {progressPct}%
          </span>
        </footer>
      </div>

      {/* Scrolled Route Field Waypoints */}
      <div className="relative z-10 pointer-events-none px-6 md:px-10 py-[10vh] pb-[18vh] space-y-[18vh]">
        {items.map((label, idx) => {
          const itemNote = ROUTE_NOTES[label] ?? {
            slug: `/${label.toLowerCase()}`,
            title: `${label} Destination`,
            summary: "Magnetic spring-coupled navigation node aligned to the active field vector.",
          };
          const active = idx === activeIndex;
          const target = items.length > 1 ? idx / (items.length - 1) : 0;
          return (
            <article
              key={label}
              className="pointer-events-auto max-w-sm ml-auto border p-5 backdrop-blur-md transition-colors"
              style={{
                borderColor: active ? accentColor : "rgba(143, 214, 148, 0.22)",
                backgroundColor: active ? "rgba(15, 34, 26, 0.9)" : "rgba(11, 23, 18, 0.8)",
              }}
            >
              <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.2em]" style={{ color: accentColor }}>
                <span>
                  0{idx + 1} · {itemNote.slug}
                </span>
                <span className="tabular-nums">{Math.round(target * 100)}%</span>
              </div>
              <h3 className="mt-1.5 font-serif italic text-lg font-semibold text-[#e8efea]">{itemNote.title}</h3>
              <p className="mt-1 text-xs text-[#cde6d3]/85 leading-relaxed">{itemNote.summary}</p>
              <button
                type="button"
                onClick={() => {
                  setActiveIndex(idx);
                  scrollToProgress(target);
                }}
                className="mt-3 px-3 py-1 font-mono text-[11px] uppercase tracking-wider border border-[#8fd694]/35 text-[#e8efea] hover:bg-[#8fd694] hover:text-[#0b1712] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8fd694]"
              >
                Tune Node
              </button>
            </article>
          );
        })}
      </div>
    </section>
  );
}

export default COMP_099_MagneticNav;
