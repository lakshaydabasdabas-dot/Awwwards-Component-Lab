import * as React from "react";

interface COMP069Props {
  title?: string;
  body?: string;
  accent?: string;
  className?: string;
}

/**
 * COMP-069 CyberneticCard — Obsidian Indigo / Mercury (#06070A / #6366F1)
 * Cybernetic interfaces: Canvas 2D neural telemetry trace, SVG <feTurbulence>
 * circuit-trace displacement, deep perspective grid, interactive HUD calibration,
 * variable-width clamp typography, prefers-reduced-motion safe, full ARIA.
 */
// <----INSERT YOUR CARD DESIGN----->
export function COMP069CyberneticCard({
  title = "CYBERNETIC INTERFACE",
  body = "Obsidian indigo depth with mercury telemetry: circuit-trace displacement, HUD readout, and a pulsing glitch core evoke a neural-linked control surface.",
  accent = "#6366F1",
  className = "",
}: COMP069Props): React.ReactElement {
  const sectionRef = React.useRef<HTMLElement>(null);
  const glowPrimaryRef = React.useRef<HTMLDivElement>(null);
  const glowSecondaryRef = React.useRef<HTMLDivElement>(null);
  const traceCanvasRef = React.useRef<HTMLCanvasElement>(null);
  const pointerTargetRef = React.useRef({ x: 0.5, y: 0.5, active: false });
  const smoothPointerRef = React.useRef({ x: 0.5, y: 0.5 });
  const glitchTimerRef = React.useRef<number | null>(null);
  const glitchRef = React.useRef(false);
  const gainRef = React.useRef(1);

  const [prefersReducedMotion, setPrefersReducedMotion] = React.useState(false);
  const [glitch, setGlitch] = React.useState(false);
  const [gainBoost, setGainBoost] = React.useState(false);

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPrefersReducedMotion(mql.matches);
    const onChange = () => setPrefersReducedMotion(mql.matches);
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);

  React.useEffect(() => {
    glitchRef.current = glitch;
  }, [glitch]);

  React.useEffect(() => {
    gainRef.current = gainBoost ? 1.85 : 1;
  }, [gainBoost]);

  const firePulse = React.useCallback(() => {
    if (prefersReducedMotion) return;
    if (glitchTimerRef.current !== null) window.clearTimeout(glitchTimerRef.current);
    setGlitch(true);
    glitchTimerRef.current = window.setTimeout(() => {
      setGlitch(false);
      glitchTimerRef.current = null;
    }, 200);
  }, [prefersReducedMotion]);

  React.useEffect(() => {
    if (prefersReducedMotion) return;
    const interval = window.setInterval(firePulse, 4200);
    return () => {
      window.clearInterval(interval);
      if (glitchTimerRef.current !== null) window.clearTimeout(glitchTimerRef.current);
    };
  }, [prefersReducedMotion, firePulse]);

  const updatePointer = React.useCallback((clientX: number, clientY: number) => {
    const el = sectionRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    pointerTargetRef.current.x = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    pointerTargetRef.current.y = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    pointerTargetRef.current.active = true;
  }, []);

  const clearPointer = React.useCallback(() => {
    pointerTargetRef.current.active = false;
  }, []);

  // Live Canvas 2D neural packet trace
  React.useEffect(() => {
    const canvas = traceCanvasRef.current;
    if (!canvas) return;
    // <----INSERT YOUR CARD DESIGN----->
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let disposed = false;
    let rafId = 0;

    const resize = () => {
      if (disposed || !canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth || 540;
      const h = canvas.clientHeight || 68;
      canvas.width = Math.ceil(w * dpr);
      canvas.height = Math.ceil(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();

    const start = performance.now();

    const draw = (now: number) => {
      if (disposed) return;
      const w = canvas.clientWidth || 540;
      const h = canvas.clientHeight || 68;
      const t = (now - start) * 0.001;
      const g = gainRef.current;

      const pTarget = pointerTargetRef.current;
      const pSmooth = smoothPointerRef.current;
      const tx = !prefersReducedMotion && pTarget.active ? pTarget.x : 0.5;
      const ty = !prefersReducedMotion && pTarget.active ? pTarget.y : 0.5;
      pSmooth.x += (tx - pSmooth.x) * 0.1;
      pSmooth.y += (ty - pSmooth.y) * 0.1;
      const px = prefersReducedMotion ? 0.5 : pSmooth.x;
      const py = prefersReducedMotion ? 0.5 : pSmooth.y;
      const ox = px - 0.5;
      const oy = py - 0.5;

      if (!prefersReducedMotion) {
        if (glowPrimaryRef.current) {
          glowPrimaryRef.current.style.transform = `translate3d(${(ox * 64).toFixed(1)}px, ${(oy * 48).toFixed(1)}px, 0)`;
        }
        if (glowSecondaryRef.current) {
          glowSecondaryRef.current.style.transform = `translate3d(${(-ox * 56).toFixed(1)}px, ${(-oy * 42).toFixed(1)}px, 0)`;
        }
      }

      ctx.clearRect(0, 0, w, h);

      const baseY = h / 2 + oy * 8;
      if (!prefersReducedMotion && pTarget.active) {
        const cx = px * w;
        const glow = ctx.createRadialGradient(cx, baseY, 0, cx, baseY, w * 0.24);
        glow.addColorStop(0, "rgba(168, 85, 247, 0.28)");
        glow.addColorStop(1, "rgba(99, 102, 241, 0)");
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, w, h);
      }

      // Circuit baseline
      ctx.strokeStyle = "rgba(99, 102, 241, 0.25)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, baseY);
      ctx.lineTo(w, baseY);
      ctx.stroke();

      // Neural pulse bars + curve
      const bars = 36;
      const step = w / bars;
      for (let i = 0; i < bars; i++) {
        const nx = (i + 0.5) / bars;
        const prox = pTarget.active && !prefersReducedMotion ? Math.max(0, 1 - Math.abs(nx - px) * 4.2) : 0;
        const phase = i * 0.38 - t * (3.2 * g) + ox * 2.4;
        const amp =
          (Math.sin(phase) * 0.5 + 0.5) * (0.4 + 0.6 * Math.cos(i * 0.7 + t * 2)) * (1 + prox * 0.5) +
          prox * 0.16;
        const bh = Math.max(4, Math.min(h * 0.9, amp * (h * 0.72)));
        ctx.fillStyle =
          glitchRef.current || prox > 0.35
            ? `rgba(168, 85, 247, ${(0.62 + prox * 0.3).toFixed(2)})`
            : "rgba(129, 140, 248, 0.55)";
        ctx.fillRect(i * step + 2, baseY - bh / 2, Math.max(2, step - 4), bh);
      }

      if (!prefersReducedMotion) {
        rafId = requestAnimationFrame(draw);
      }
    };

    rafId = requestAnimationFrame(draw);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [prefersReducedMotion]);

  return (
    <section
      ref={sectionRef}
      onPointerMove={(e) => updatePointer(e.clientX, e.clientY)}
      onMouseMove={(e) => updatePointer(e.clientX, e.clientY)}
      onPointerLeave={clearPointer}
      onMouseLeave={clearPointer}
      className={
        "relative min-h-[680px] md:min-h-screen w-full flex items-center justify-center bg-[#06070A] p-4 sm:p-8 md:p-12 overflow-hidden " +
        className
      }
      style={{ ["--accent" as string]: accent }}
      role="region"
      aria-label="Cybernetic interface card"
    >
      {/* SVG circuit-trace displacement filter */}
      <svg
        width="0"
        height="0"
        className="absolute w-0 h-0 overflow-hidden pointer-events-none"
        aria-hidden="true"
      >
        <defs>
          <filter id="cyDisplace069" x="-25%" y="-25%" width="150%" height="150%">
            <feTurbulence
              type="turbulence"
              baseFrequency="0.05 0.04"
              numOctaves="4"
              seed="17"
              result="cyNoise"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="cyNoise"
              scale="14"
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>
      </svg>

      {/* Deep perspective grid background */}
      <div className="absolute inset-0 z-0 pointer-events-none" aria-hidden="true">
        <svg width="100%" height="100%" viewBox="0 0 1440 900" preserveAspectRatio="none">
          <defs>
            <pattern id="cyGrid069" width="80" height="80" patternUnits="userSpaceOnUse">
              <path
                d="M 80 0 L 0 0 0 80 M 40 40 L 80 80"
                fill="none"
                stroke="rgba(99, 102, 241, 0.16)"
                strokeWidth="1.5"
              />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#cyGrid069)" />
          <line
            x1="0"
            y1="450"
            x2="1440"
            y2="450"
            stroke="rgba(99, 102, 241, 0.4)"
            strokeWidth="2.5"
            strokeDasharray="10,6"
          />
          <line
            x1="720"
            y1="0"
            x2="720"
            y2="900"
            stroke="rgba(99, 102, 241, 0.4)"
            strokeWidth="2.5"
            strokeDasharray="10,6"
          />
        </svg>
      </div>

      {/* Glow field */}
      <div
        ref={glowPrimaryRef}
        className="absolute -top-44 -left-44 w-[680px] h-[680px] rounded-full blur-[160px] pointer-events-none z-0"
        style={{ backgroundColor: accent, opacity: 0.34 }}
        aria-hidden="true"
      />
      <div
        ref={glowSecondaryRef}
        className="absolute -bottom-44 -right-44 w-[680px] h-[680px] rounded-full blur-[160px] pointer-events-none z-0"
        style={{ backgroundColor: "#A855F7", opacity: 0.28 }}
        aria-hidden="true"
      />

      {/* Cybernetic card container */}
      <article
        className="relative z-10 w-full max-w-[760px] p-7 sm:p-10 md:p-12 rounded-[24px] bg-[#0B0E18]/90 backdrop-blur-xl border-2 border-[#6366F1] shadow-[0_50px_120px_-20px_rgba(99,102,241,0.42)]"
        style={{
          filter: glitch && !prefersReducedMotion ? "url(#cyDisplace069)" : "none",
          transform: glitch && !prefersReducedMotion ? "translateX(2px) skewX(1deg)" : "none",
          transition: prefersReducedMotion ? "none" : "transform 0.14s ease",
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 mb-7">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded bg-[#6366F1] text-[0.72rem] font-black tracking-widest text-white uppercase shadow-[0_6px_20px_rgba(99,102,241,0.5)]">
            <span className="w-2 h-2 rounded-full bg-white animate-pulse" aria-hidden="true" />
            {glitch ? "SIGNAL_SYNC" : "CORE_ONLINE"}
          </div>
          <span className="text-[0.72rem] font-mono font-bold tracking-[0.22em] text-[#A5B4FC] uppercase">
            GAIN · {gainBoost ? "1.85X" : "1.00X"}
          </span>
        </div>

        <div className="mb-5 flex items-center gap-3">
          <span className="w-1.5 h-5 bg-[#6366F1] rounded-full" aria-hidden="true" />
          <span className="text-[0.78rem] font-black tracking-[0.34em] uppercase text-[#818CF8]">
            04 · Cards · Cybernetic Interfaces
          </span>
        </div>

        <h1
          className="mb-5 font-black tracking-tighter text-[#F8FAFC] leading-[0.98]"
          style={{ fontSize: "clamp(2.3rem, 5vw + 1rem, 4.3rem)" }}
        >
          {title}
        </h1>

        <p className="mb-7 text-[clamp(1rem,0.9rem+0.5vw,1.22rem)] leading-relaxed text-[#CBD5E1] max-w-[60ch]">
          {body}
        </p>

        {/* HUD telemetry panel */}
        <div className="relative p-[4px] bg-gradient-to-br from-[#6366F1] to-[#A855F7] rounded-[22px]">
          <div className="relative p-5 sm:p-6 bg-[#070912]/95 rounded-[18px] border border-[#6366F1]/40">
            <div className="mb-5 rounded-lg border border-[#6366F1]/30 bg-[#0D1120] p-2 overflow-hidden">
              <canvas
                ref={traceCanvasRef}
                className="w-full h-[58px] block"
                aria-hidden="true"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              {[
                { label: "NEURAL", value: gainBoost ? "99.1% SYNC" : "94.2% SYNC" },
                { label: "LATENCY", value: gainBoost ? "06ms" : "12ms" },
                { label: "TRACE", value: glitch ? "CALIBRATING" : "ACTIVE" },
              ].map((item) => (
                <div key={item.label} className="pt-3 border-t border-[#6366F1]/30">
                  <span className="block text-[0.7rem] font-black tracking-wider text-[#818CF8] uppercase">
                    {item.label}
                  </span>
                  <span className="block text-sm sm:text-base font-black text-[#F8FAFC] mt-0.5">
                    {item.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Interactive Cybernetic Controls + Seal */}
        <div className="mt-7 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={firePulse}
              className="px-4 py-2 rounded bg-[#6366F1] hover:bg-[#4F46E5] text-white text-[0.72rem] font-black tracking-[0.18em] uppercase transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E0E7FF]"
            >
              PULSE TRACE
            </button>
            <button
              type="button"
              aria-pressed={gainBoost}
              onClick={() => setGainBoost((b) => !b)}
              className={`px-4 py-2 rounded border border-[#6366F1] text-[0.72rem] font-black tracking-[0.18em] uppercase transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E0E7FF] ${
                gainBoost
                  ? "bg-[#A855F7]/25 text-[#F8FAFC]"
                  : "bg-[#0B0D14] text-[#A5B4FC] hover:text-white"
              }`}
            >
              {gainBoost ? "OVERCLOCK: ON" : "OVERCLOCK: OFF"}
            </button>
          </div>

          <div
            className="w-16 h-16 rounded-full border-4 border-[#6366F1] bg-[#0B0D14] flex items-center justify-center text-[0.68rem] font-black tracking-tight text-[#A5B4FC] uppercase rotate-[-10deg] shadow-[0_8px_20px_rgba(99,102,241,0.38)]"
            aria-hidden="true"
          >
            C·Y·B
          </div>
        </div>

        <div
          className="mt-7 h-2 w-full bg-gradient-to-r from-[#6366F1] via-[#1E1B4B] to-[#6366F1] rounded-full opacity-85"
          aria-hidden="true"
        />
      </article>
    </section>
  );
}

export default COMP069CyberneticCard;
