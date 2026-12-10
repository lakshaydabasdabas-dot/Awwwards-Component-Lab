import * as React from "react";
import { CursorReticle } from "../../motion/legacy-cursor";
import { usePrefersReducedMotion } from "../../motion/reduced-motion";

/**
 * COMP-294 — Playful Geometric Interfaces
 *
 * Scroll & wheel reactive Canvas 2D geometric particle web: polygons, circles, and rings
 * reacting to vertical scroll depth, wheel velocity bursts, pointer attraction, and
 * 6 interactive geometric modes (Grid / Orbit / Wave / Vortex / Burst / Lattice).
 */
interface PlayfulGeometricInterfacesProps {
  className?: string;
  state?: "idle" | "loading" | "empty" | "error";
}

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
const MODES = [
  { id: 1, label: "Grid", color: "#ff6b4a", note: "Orthogonal spring lattice locks primitives into crisp matrix intervals." },
  { id: 2, label: "Orbit", color: "#38bdf8", note: "Scroll pressure opens orbital trajectories around each anchor node." },
  { id: 3, label: "Wave", color: "#fbbf24", note: "Transverse sine currents ripple across all 132 web primitives." },
  { id: 4, label: "Vortex", color: "#a78bfa", note: "Torsional field rotation twists geometric rings along scroll depth." },
  { id: 5, label: "Burst", color: "#34d399", note: "Radial kinetic expansion scatters nodes under wheel momentum." },
  { id: 6, label: "Lattice", color: "#f472b6", note: "Hexagonal diamond shear aligns the web at full scroll completion." },
] as const;

function findScrollContainer(el: HTMLElement): HTMLElement | null {
  const modalStage = el.closest('[data-showcase-scroll-stage="true"]');
  if (modalStage instanceof HTMLElement) return modalStage;
  let parent = el.parentElement;
  while (parent && parent !== document.body && parent !== document.documentElement) {
    const cs = window.getComputedStyle(parent);
    if ((cs.overflowY === "auto" || cs.overflowY === "scroll") && parent.scrollHeight > parent.clientHeight + 2) {
      return parent;
    }
    parent = parent.parentElement;
  }
  return null;
}

function clamp01(v: number): number {
  return Math.min(1, Math.max(0, Number.isFinite(v) ? v : 0));
}

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
function PlayfulGeometricInterfacesGod({
  className,
  state: propState = "idle",
}: PlayfulGeometricInterfacesProps) {
  const reduced = usePrefersReducedMotion();
  const sectionRef = React.useRef<HTMLElement>(null);
  const stageRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const progressBarRef = React.useRef<HTMLDivElement>(null);
  const [activeMode, setActiveMode] = React.useState(0);
  const [scrollPct, setScrollPct] = React.useState(0);
  const activeModeRef = React.useRef(0);
  activeModeRef.current = activeMode;
  const reducedRef = React.useRef(reduced);
  reducedRef.current = reduced;
  const scrollStateRef = React.useRef({ target: 0, current: 0, velocity: 0, wheelVirtual: 0, lastMode: 0 });
  const drawStaticRef = React.useRef<() => void>(() => {});

  const [error, setError] = React.useState(propState === "error");
  const [loading, setLoading] = React.useState(propState === "loading");

  React.useEffect(() => {
    setLoading(propState === "loading");
    setError(propState === "error");
  }, [propState]);

  const pointer = React.useRef({ x: 320, y: 260, active: false });

  React.useEffect(() => {
    if (propState !== "idle") return;
    const canvas = canvasRef.current;
    const section = sectionRef.current;
    const stage = stageRef.current;
    if (!canvas || !section || !stage) return;
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let disposed = false;
    let rafId = 0;
    let width = Math.max(stage.clientWidth, 320);
    let height = Math.max(stage.clientHeight, 480);
    let lastPct = -1;

    const particles: Array<{
      x: number;
      y: number;
      vx: number;
      vy: number;
      ox: number;
      oy: number;
      r: number;
      phase: number;
      shape: number;
      colorIdx: number;
    }> = [];

    const buildParticles = () => {
      particles.length = 0;
      const count = 132;
      const cols = 12;
      const rows = Math.ceil(count / cols);
      const padX = width / (cols + 1);
      const padY = height / (rows + 1);
      let n = 0;
      for (let r = 0; r < rows && n < count; r++) {
        for (let c = 0; c < cols && n < count; c++, n++) {
          const ox = padX * (c + 1);
          const oy = padY * (r + 1);
          particles.push({
            x: ox,
            y: oy,
            vx: 0,
            vy: 0,
            ox,
            oy,
            r: 3 + (n % 4) * 1.4,
            phase: n * 0.45,
            shape: n % 3,
            colorIdx: n % MODES.length,
          });
        }
      }
    };

    const getScrollContext = () => {
      const scroller = findScrollContainer(section);
      const scrollerTop = scroller ? scroller.getBoundingClientRect().top : 0;
      const clientH = scroller ? scroller.clientHeight : window.innerHeight;
      const scrollH = scroller
        ? scroller.scrollHeight
        : Math.max(document.body?.scrollHeight || 0, document.documentElement.scrollHeight);
      const scrollTop = scroller
        ? scroller.scrollTop
        : window.scrollY || document.documentElement.scrollTop || 0;
      const maxScroll = Math.max(0, scrollH - clientH);
      return { scroller, scrollerTop, clientH, scrollH, scrollTop, maxScroll };
    };

    const syncStickyPin = (scroller: HTMLElement | null, scrollerTop: number) => {
      let stickyTrapped = false;
      let anc = section.parentElement;
      const stopAt = scroller || document.documentElement;
      while (anc && anc !== stopAt) {
        const cs = window.getComputedStyle(anc);
        if (cs.overflowY !== "visible" && cs.overflowY !== "clip") {
          stickyTrapped = true;
          break;
        }
        anc = anc.parentElement;
      }
      if (stickyTrapped) {
        const maxPin = Math.max(0, section.offsetHeight - stage.offsetHeight);
        const pinY = Math.min(maxPin, Math.max(0, scrollerTop - section.getBoundingClientRect().top));
        stage.style.transform = `translate3d(0, ${pinY}px, 0)`;
      } else if (stage.style.transform) {
        stage.style.transform = "";
      }
    };

    const renderFrame = (t: number, dt: number, scrollOnly: boolean) => {
      const mode = activeModeRef.current;
      const accent = MODES[mode].color;
      const cx = pointer.current.x;
      const cy = pointer.current.y;
      const active = pointer.current.active;
      const scr = scrollStateRef.current;
      scr.current += (scr.target - scr.current) * (scrollOnly ? 1 : 0.14);
      scr.velocity *= 0.87;

      const sp = scr.current;
      const vel = scr.velocity;
      const centerX = width * 0.5;
      const centerY = height * 0.5;
      const depthScale = 0.88 + Math.sin(sp * Math.PI) * 0.22;
      const twist = (sp - 0.5) * 0.35;
      const cosT = Math.cos(twist);
      const sinT = Math.sin(twist);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const relX = (p.ox - centerX) * depthScale;
        const relY = (p.oy - centerY) * depthScale;
        let tx = centerX + relX * cosT - relY * sinT;
        let ty = centerY + relX * sinT + relY * cosT + Math.sin(sp * Math.PI * 2 + p.phase) * 18;

        if (!scrollOnly) {
          if (mode === 1) {
            const ang = t * 0.001 + p.phase;
            tx += Math.cos(ang) * 18;
            ty += Math.sin(ang) * 18;
          } else if (mode === 2) {
            ty += Math.sin(t * 0.002 + p.ox * 0.015) * 26;
          } else if (mode === 3) {
            const dxC = tx - centerX;
            const dyC = ty - centerY;
            const rot = 0.25 * Math.sin(t * 0.001);
            tx = centerX + dxC * Math.cos(rot) - dyC * Math.sin(rot);
            ty = centerY + dxC * Math.sin(rot) + dyC * Math.cos(rot);
          } else if (mode === 4) {
            tx += Math.sin(t * 0.0015 + i) * 28;
            ty += Math.cos(t * 0.0015 + i) * 28;
          } else if (mode === 5) {
            tx += ((i % 2 === 0 ? 1 : -1) * Math.cos(t * 0.0014 + p.oy * 0.02)) * 16;
            ty += Math.sin(t * 0.0014 + p.ox * 0.02) * 16;
          }
        }

        if (scrollOnly) {
          p.x = tx;
          p.y = ty;
          p.vx = 0;
          p.vy = 0;
          continue;
        }

        if (active) {
          const dx = cx - p.x;
          const dy = cy - p.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 1 && dist < 240) {
            const force = (240 - dist) / 240;
            p.vx += (dx / dist) * force * 1.2 * dt;
            p.vy += (dy / dist) * force * 1.2 * dt;
          }
        }

        p.vx += ((tx - p.x) * 0.07 + vel * (p.ox - centerX) * 0.04) * dt;
        p.vy += ((ty - p.y) * 0.07 - vel * 18) * dt;
        p.vx *= 0.89;
        p.vy *= 0.89;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }

      ctx.clearRect(0, 0, width, height);

      // Geometric web connections (fast squared-distance check)
      ctx.strokeStyle = `rgba(148, 163, 184, ${(0.16 + Math.min(0.18, Math.abs(vel) * 0.55 + sp * 0.08)).toFixed(3)})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      const maxDistSq = 128 * 128;
      for (let i = 0; i < particles.length; i++) {
        const a = particles[i];
        for (let j = i + 1; j < particles.length; j++) {
          const b = particles[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          if (dx * dx + dy * dy < maxDistSq) {
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
          }
        }
      }
      ctx.stroke();

      // Draw playful geometric shapes
      for (const p of particles) {
        const pulse = scrollOnly ? 1 : 0.78 + 0.28 * Math.sin(t * 0.0025 + p.phase);
        const radius = p.r * pulse;
        ctx.fillStyle = active ? accent : MODES[p.colorIdx].color;
        ctx.globalAlpha = active ? 0.85 : 0.64;

        if (p.shape === 0) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.shape === 1) {
          ctx.fillRect(p.x - radius, p.y - radius, radius * 2, radius * 2);
        } else {
          ctx.beginPath();
          ctx.moveTo(p.x, p.y - radius * 1.3);
          ctx.lineTo(p.x + radius * 1.15, p.y + radius);
          ctx.lineTo(p.x - radius * 1.15, p.y + radius);
          ctx.closePath();
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    };

    const updateScroll = () => {
      if (disposed) return;
      const { scroller, scrollerTop, clientH, scrollH, scrollTop, maxScroll } = getScrollContext();
      syncStickyPin(scroller, scrollerTop);

      let progress = scrollStateRef.current.wheelVirtual;
      if (maxScroll > 4) {
        const rootH = section.offsetHeight;
        if (rootH > 0 && rootH < scrollH * 0.72) {
          const travel = Math.max(1, rootH - clientH);
          progress = clamp01((scrollerTop - section.getBoundingClientRect().top) / travel);
        } else {
          progress = clamp01(scrollTop / maxScroll);
        }
        scrollStateRef.current.wheelVirtual = progress;
      }

      const delta = progress - scrollStateRef.current.target;
      if (Math.abs(delta) > 0.0001) {
        scrollStateRef.current.velocity = Math.max(-0.3, Math.min(0.3, scrollStateRef.current.velocity + delta * 1.8));
      }
      scrollStateRef.current.target = progress;

      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${progress})`;
      }
      const pct = Math.round(progress * 100);
      if (pct !== lastPct) {
        lastPct = pct;
        setScrollPct(pct);
      }

      const nextMode = Math.min(MODES.length - 1, Math.floor(progress * MODES.length));
      if (nextMode !== scrollStateRef.current.lastMode) {
        scrollStateRef.current.lastMode = nextMode;
        setActiveMode(nextMode);
      }

      if (reducedRef.current) {
        renderFrame(0, 1, true);
      }
    };

    const onWheel = (e: WheelEvent) => {
      const { scroller, maxScroll } = getScrollContext();
      const clampedDelta = Math.max(-180, Math.min(180, e.deltaY));
      scrollStateRef.current.velocity = Math.max(
        -0.3,
        Math.min(0.3, scrollStateRef.current.velocity + clampedDelta * 0.001),
      );
      if (maxScroll > 4) {
        if (!e.isTrusted) {
          if (scroller) scroller.scrollTop += e.deltaY;
          else window.scrollBy(0, e.deltaY);
          updateScroll();
        }
      } else {
        scrollStateRef.current.wheelVirtual = clamp01(scrollStateRef.current.wheelVirtual + e.deltaY / 900);
        updateScroll();
      }
    };

    const resize = () => {
      if (disposed) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(stage.clientWidth, 320);
      height = Math.max(stage.clientHeight, 480);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildParticles();
      updateScroll();
      if (reducedRef.current) {
        renderFrame(0, 1, true);
      }
    };

    const initialScroller = findScrollContainer(section);
    initialScroller?.addEventListener("scroll", updateScroll, { passive: true });
    window.addEventListener("scroll", updateScroll, { passive: true });
    section.addEventListener("wheel", onWheel, { passive: true });
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
    ro?.observe(stage);
    ro?.observe(section);
    resize();
    window.addEventListener("resize", resize, { passive: true });

    const onPointerMove = (e: PointerEvent) => {
      const rect = stage.getBoundingClientRect();
      pointer.current.x = e.clientX - rect.left;
      pointer.current.y = e.clientY - rect.top;
      pointer.current.active = true;
    };
    const onPointerLeave = () => {
      pointer.current.active = false;
    };

    section.addEventListener("pointermove", onPointerMove, { passive: true });
    section.addEventListener("pointerleave", onPointerLeave, { passive: true });

    let last = performance.now();
    const animate = (t: number) => {
      if (disposed) return;
      const dt = Math.min((t - last) / 16.67, 2.5);
      last = t;
      renderFrame(t, dt, false);
      rafId = requestAnimationFrame(animate);
    };

    if (!reduced) {
      rafId = requestAnimationFrame(animate);
    } else {
      renderFrame(0, 1, true);
    }
    drawStaticRef.current = () => {
      if (!disposed) renderFrame(0, 1, true);
    };

    return () => {
      disposed = true;
      drawStaticRef.current = () => {};
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      initialScroller?.removeEventListener("scroll", updateScroll);
      window.removeEventListener("scroll", updateScroll);
      window.removeEventListener("resize", resize);
      section.removeEventListener("wheel", onWheel);
      section.removeEventListener("pointermove", onPointerMove);
      section.removeEventListener("pointerleave", onPointerLeave);
    };
  }, [reduced, propState]);

  React.useEffect(() => {
    if (reduced && propState === "idle") {
      drawStaticRef.current();
    }
  }, [activeMode, reduced, propState]);

  const scrollToMode = React.useCallback(
    (idx: number) => {
      setActiveMode(idx);
      const section = sectionRef.current;
      if (!section) return;
      const scroller = findScrollContainer(section);
      const fraction = idx / Math.max(1, MODES.length - 1);
      const clientH = scroller ? scroller.clientHeight : window.innerHeight;
      const scrollH = scroller
        ? scroller.scrollHeight
        : Math.max(document.body?.scrollHeight || 0, document.documentElement.scrollHeight);
      const maxScroll = Math.max(0, scrollH - clientH);
      const behavior: ScrollBehavior = reduced ? "auto" : "smooth";

      if (maxScroll > 4) {
        const rootH = section.offsetHeight;
        if (rootH > 0 && rootH < scrollH * 0.72) {
          const scrollerTop = scroller ? scroller.getBoundingClientRect().top : 0;
          const currentScroll = scroller
            ? scroller.scrollTop
            : window.scrollY || document.documentElement.scrollTop || 0;
          const rootDocTop = currentScroll + (section.getBoundingClientRect().top - scrollerTop);
          const targetTop = rootDocTop + fraction * Math.max(1, rootH - clientH);
          if (scroller) scroller.scrollTo({ top: targetTop, behavior });
          else window.scrollTo({ top: targetTop, behavior });
        } else {
          const targetTop = fraction * maxScroll;
          if (scroller) scroller.scrollTo({ top: targetTop, behavior });
          else window.scrollTo({ top: targetTop, behavior });
        }
      } else {
        scrollStateRef.current.wheelVirtual = fraction;
        scrollStateRef.current.target = fraction;
        if (progressBarRef.current) {
          progressBarRef.current.style.transform = `scaleX(${fraction})`;
        }
        setScrollPct(Math.round(fraction * 100));
      }
    },
    [reduced],
  );

  if (propState === "empty") {
    return (
      <section className="relative w-full min-h-[680px] bg-[#0a0f1c] text-white flex items-center justify-center p-8">
        <p className="font-mono text-sm text-slate-400">No geometric nodes initialised.</p>
      </section>
    );
  }

  return (
    <section
      ref={sectionRef}
      data-preview-ready="true"
      data-component="COMP-294"
      className={[
        "relative w-full min-h-[260vh] bg-[#0a0f1c] text-white",
        className ?? "",
      ].join(" ").trim()}
      aria-label="Playful Geometric Interfaces"
    >
      {/* SVG gooey filter */}
      <svg style={{ position: "absolute", width: 0, height: 0, overflow: "hidden" }} aria-hidden="true">
        <defs>
          <filter id="gooey" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="12" result="blur" />
            <feColorMatrix
              in="blur"
              mode="matrix"
              values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 19 -9"
              result="gooey"
            />
            <feComposite in="SourceGraphic" in2="gooey" operator="atop" />
          </filter>
        </defs>
      </svg>

      {/* Sticky full-viewport geometric field */}
      <div
        ref={stageRef}
        className="sticky top-0 z-20 pointer-events-none h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-hidden flex flex-col justify-between"
      >
        {/* Top live scroll progress rail */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-white/10 z-30" aria-hidden="true">
          <div
            ref={progressBarRef}
            className="h-full w-full origin-left transition-transform duration-75"
            style={{ backgroundColor: MODES[activeMode].color, transform: `scaleX(${scrollPct / 100})` }}
          />
        </div>

        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full z-0 block pointer-events-none"
          aria-hidden="true"
        />

        <div className="relative z-10 w-full max-w-6xl mx-auto pt-12 md:pt-16 px-6 md:px-10 pb-10 flex-1 flex flex-col justify-between pointer-events-none">
          <div className="flex flex-col lg:flex-row gap-8 lg:gap-12 items-start justify-between">
            <div className="lg:w-5/12 bg-[#0a0f1c]/75 backdrop-blur-sm border border-white/10 p-6 md:p-8">
              <div className="flex flex-wrap items-center gap-2.5 mb-3">
                <span className="text-[10px] font-mono uppercase tracking-[0.35em] text-[#38bdf8]">
                  GEOMETRIC FIELD · MODE {MODES[activeMode].label.toUpperCase()}
                </span>
                <span
                  className="px-2 py-0.5 border font-mono text-[10px] font-bold uppercase tracking-wider"
                  style={{ borderColor: MODES[activeMode].color, color: MODES[activeMode].color }}
                >
                  SCROLL {String(scrollPct).padStart(2, "0")}%
                </span>
              </div>
              <h2 className="text-5xl lg:text-7xl font-mono font-bold text-white tracking-tighter leading-none">
                Geometry
              </h2>
              <div className="mt-4 flex gap-2" aria-hidden="true">
                <span className="h-1.5 w-10 bg-[#ff6b4a]" />
                <span className="h-1.5 w-6 bg-[#38bdf8]" />
                <span className="h-1.5 w-3 bg-[#fbbf24]" />
              </div>
              <p className="mt-6 text-sm text-slate-300 font-mono leading-relaxed max-w-md">
                A reactive field of circles, squares, and triangles bends with scroll depth and flows toward your pointer. Scroll or select a node to morph choreography.
              </p>
            </div>

            <div className="lg:w-7/12 grid grid-cols-2 sm:grid-cols-3 gap-4 w-full pointer-events-auto">
              {MODES.map((m, idx) => {
                const selected = idx === activeMode;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setActiveMode(idx)}
                    aria-pressed={selected}
                    className={`relative h-24 border backdrop-blur-sm flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                      selected
                        ? "bg-[#11192e]/90 border-white shadow-[0_0_24px_rgba(56,189,248,0.22)]"
                        : "bg-[#0a0f1c]/75 border-white/15 hover:border-white/45"
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: m.color }}
                      aria-hidden="true"
                    />
                    <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-white">
                      Node {m.id}
                    </span>
                    <span className="text-[10px] font-mono text-slate-400">{m.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-8 pt-5 border-t border-white/10 flex flex-wrap justify-between gap-4 text-[11px] font-mono text-slate-400">
            <span>132 SPRING PRIMITIVES · NODE {activeMode + 1}/6</span>
            <span>SCROLL {scrollPct}% TO MORPH · MOVE POINTER TO ATTRACT</span>
          </div>
        </div>
      </div>

      {/* Scrolled geometric choreography checkpoints */}
      <div className="relative z-10 pointer-events-none max-w-6xl mx-auto px-6 md:px-10 pb-24 space-y-[18vh]">
        {MODES.map((m, idx) => {
          const active = idx === activeMode;
          const alignClass = idx % 2 === 0 ? "mr-auto" : "ml-auto";
          return (
            <div key={m.id} className={`max-w-sm ${alignClass}`}>
              <button
                type="button"
                onClick={() => scrollToMode(idx)}
                className={`pointer-events-auto w-full text-left border p-5 backdrop-blur-sm transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                  active
                    ? "bg-[#11192e]/90 border-white"
                    : "bg-[#0a0f1c]/80 border-white/15 hover:border-white/45"
                }`}
              >
                <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.2em]">
                  <span style={{ color: m.color }}>Node 0{m.id} · {m.label}</span>
                  <span className="text-slate-400">{Math.round((idx / (MODES.length - 1)) * 100)}%</span>
                </div>
                <p className="mt-2 font-mono text-xs leading-relaxed text-slate-300">
                  {m.note}
                </p>
              </button>
            </div>
          );
        })}
      </div>

      <CursorReticle color={MODES[activeMode].color} variant="crosshair" />

      {loading && (
        <div className="absolute inset-0 z-50 flex items-start justify-center pt-64 bg-[#0a0f1c]/95 backdrop-blur">
          <p className="text-lg text-white/80 font-mono animate-pulse">Spinning up the field…</p>
        </div>
      )}
      {error && (
        <div className="absolute inset-0 z-50 flex items-start justify-center pt-64 bg-[#0a0f1c]/90 backdrop-blur">
          <div className="text-center text-white/80 font-mono">
            <p className="text-lg">Scene unavailable</p>
            <button
              type="button"
              onClick={() => setError(false)}
              className="mt-4 inline-block text-sm text-[#38bdf8] underline cursor-pointer"
            >
              Retry
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

export default PlayfulGeometricInterfacesGod;
