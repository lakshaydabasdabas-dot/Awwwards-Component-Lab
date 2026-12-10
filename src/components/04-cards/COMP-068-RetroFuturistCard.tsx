import * as React from "react";

interface COMP068Props {
  title?: string;
  body?: string;
  accent?: string;
  className?: string;
}

/**
 * COMP-068 RetroFuturistCard — Bauhaus Cream / Cobalt (#FFFDF7 / #2563EB)
 * Retro-futurism: Canvas 2D CRT oscilloscope signal waveform, repeating-linear-gradient
 * scanline overlay, SVG <feTurbulence> signal displacement on interactive frame,
 * variable-width clamp typography, prefers-reduced-motion safe, full ARIA, zero-props.
 */
// <----INSERT YOUR CARD DESIGN----->
export function COMP068RetroFuturistCard({
  title = "RETRO-FUTURIST INTERFACE",
  body = "Cobalt neon against warm cream: CRT scanlines, signal-turbulence displacement, and a pulsing glitch core evoke a 1980s vision of tomorrow.",
  accent = "#2563EB",
  className = "",
}: COMP068Props): React.ReactElement {
  const scopeCanvasRef = React.useRef<HTMLCanvasElement>(null);
  const glitchTimerRef = React.useRef<number | null>(null);
  const glitchRef = React.useRef(false);
  const scanDensityRef = React.useRef<"FINE" | "WIDE">("FINE");
  const pointerTargetRef = React.useRef({ x: 0.5, y: 0.5, active: false });
  const smoothPointerRef = React.useRef({ x: 0.5, y: 0.5 });

  const [prefersReducedMotion, setPrefersReducedMotion] = React.useState(false);
  const [glitch, setGlitch] = React.useState(false);
  const [scanDensity, setScanDensity] = React.useState<"FINE" | "WIDE">("FINE");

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
    scanDensityRef.current = scanDensity;
  }, [scanDensity]);

  const fireGlitch = React.useCallback(() => {
    if (prefersReducedMotion) return;
    if (glitchTimerRef.current !== null) window.clearTimeout(glitchTimerRef.current);
    setGlitch(true);
    glitchTimerRef.current = window.setTimeout(() => {
      setGlitch(false);
      glitchTimerRef.current = null;
    }, 220);
  }, [prefersReducedMotion]);

  React.useEffect(() => {
    if (prefersReducedMotion) return;
    const interval = window.setInterval(fireGlitch, 3800);
    return () => {
      window.clearInterval(interval);
      if (glitchTimerRef.current !== null) window.clearTimeout(glitchTimerRef.current);
    };
  }, [prefersReducedMotion, fireGlitch]);

  // Live Canvas 2D CRT Oscilloscope Signal Strip
  React.useEffect(() => {
    const canvas = scopeCanvasRef.current;
    if (!canvas) return;
    // <----INSERT YOUR CARD DESIGN----->
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let disposed = false;
    let rafId = 0;

    const resize = () => {
      if (disposed || !canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth || 520;
      const h = canvas.clientHeight || 72;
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
      const w = canvas.clientWidth || 520;
      const h = canvas.clientHeight || 72;
      const t = (now - start) * 0.001;
      const isGlitching = glitchRef.current && !prefersReducedMotion;

      const pTarget = pointerTargetRef.current;
      const pSmooth = smoothPointerRef.current;
      const tx = pTarget.active ? pTarget.x : 0.5;
      const ty = pTarget.active ? pTarget.y : 0.5;
      const lerp = prefersReducedMotion ? 1 : 0.14;
      pSmooth.x += (tx - pSmooth.x) * lerp;
      pSmooth.y += (ty - pSmooth.y) * lerp;
      const px = prefersReducedMotion ? 0 : pSmooth.x - 0.5;
      const py = prefersReducedMotion ? 0 : pSmooth.y - 0.5;

      ctx.clearRect(0, 0, w, h);

      // Subtle scope graticule
      ctx.strokeStyle = "rgba(37, 99, 235, 0.16)";
      ctx.lineWidth = 1;
      for (let gx = 0; gx < w; gx += 36) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, h);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(0, h / 2);
      ctx.lineTo(w, h / 2);
      ctx.stroke();

      const focusX = pSmooth.x * w;
      if (pTarget.active && !prefersReducedMotion) {
        const probeY = h / 2 + py * h * 0.3;
        const probeGrad = ctx.createRadialGradient(focusX, probeY, 0, focusX, probeY, 34);
        probeGrad.addColorStop(0, "rgba(37, 99, 235, 0.26)");
        probeGrad.addColorStop(1, "rgba(37, 99, 235, 0)");
        ctx.fillStyle = probeGrad;
        ctx.fillRect(focusX - 34, 0, 68, h);
      }

      // Carrier sine + harmonic signal
      ctx.strokeStyle = isGlitching ? "#7E2F8E" : accent;
      ctx.lineWidth = isGlitching ? 2.6 : 2;
      ctx.beginPath();
      const freq = (scanDensityRef.current === "FINE" ? 0.045 : 0.025) * (1 + px * 0.35);
      const ampScale = 1 + Math.abs(py) * 0.35;
      for (let x = 0; x <= w; x += 3) {
        const dxNorm = (x - focusX) / Math.max(w * 0.16, 1);
        const pull =
          pTarget.active && !prefersReducedMotion
            ? Math.exp(-dxNorm * dxNorm) * py * (h * 0.34)
            : 0;
        const carrier = Math.sin(x * freq + t * 4.5 + px * 5.0) * (h * 0.24 * ampScale);
        const harmonic = Math.cos(x * freq * 2.3 - t * 2.8 - px * 3.0) * (h * 0.1);
        const jitter = isGlitching ? (Math.sin(x * 0.9 + t * 50) * 6) : 0;
        const y = h / 2 + carrier + harmonic + jitter + pull;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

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
  }, [accent, prefersReducedMotion]);

  const handlePointerMove = React.useCallback((e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    pointerTargetRef.current.x = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    pointerTargetRef.current.y = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
    pointerTargetRef.current.active = true;
  }, []);

  const handlePointerLeave = React.useCallback(() => {
    pointerTargetRef.current.active = false;
  }, []);

  return (
    <section
      className={
        "relative min-h-[680px] md:min-h-screen w-full flex items-center justify-center bg-[#FFFDF7] p-4 sm:p-8 md:p-12 overflow-hidden " +
        className
      }
      style={{ ["--accent" as string]: accent }}
      role="region"
      aria-label="Retro-futurist interface card"
      onPointerMove={handlePointerMove}
      onMouseMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onMouseLeave={handlePointerLeave}
    >
      {/* Non-hidden SVG filter definition */}
      <svg
        width="0"
        height="0"
        className="absolute w-0 h-0 overflow-hidden pointer-events-none"
        aria-hidden="true"
      >
        <defs>
          <filter id="rtDisplace068" x="-25%" y="-25%" width="150%" height="150%">
            <feTurbulence
              type="turbulence"
              baseFrequency="0.06 0.03"
              numOctaves="4"
              seed="13"
              result="rtNoise"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="rtNoise"
              scale="14"
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>
      </svg>

      {/* Bold CRT scanline overlay */}
      <div
        className="absolute inset-0 z-0 pointer-events-none"
        style={{
          backgroundImage:
            scanDensity === "FINE"
              ? "repeating-linear-gradient(0deg, rgba(37, 99, 235, 0.14) 0, rgba(37, 99, 235, 0.14) 1px, transparent 1px, transparent 4px)"
              : "repeating-linear-gradient(0deg, rgba(37, 99, 235, 0.18) 0, rgba(37, 99, 235, 0.18) 2px, transparent 2px, transparent 8px)",
          mixBlendMode: "multiply",
          opacity: glitch && !prefersReducedMotion ? 0.95 : 0.65,
        }}
        aria-hidden="true"
      />

      {/* Layered neon glow field */}
      <div
        className="absolute -top-44 -left-44 w-[680px] h-[680px] rounded-full blur-[160px] pointer-events-none z-0"
        style={{ backgroundColor: accent, opacity: 0.34 }}
        aria-hidden="true"
      />
      <div
        className="absolute -bottom-44 -right-44 w-[680px] h-[680px] rounded-full blur-[160px] pointer-events-none z-0"
        style={{ backgroundColor: "#7E2F8E", opacity: 0.28 }}
        aria-hidden="true"
      />

      {/* Retro-futurist card container */}
      <article
        className="relative z-10 w-full max-w-[760px] p-7 sm:p-10 md:p-12 rounded-[28px] bg-white/94 backdrop-blur-2xl border-4 border-[#2563EB] shadow-[0_50px_120px_-20px_rgba(37,99,235,0.32)]"
        style={{
          filter: glitch && !prefersReducedMotion ? "url(#rtDisplace068)" : "none",
          transform: glitch && !prefersReducedMotion ? "skewX(-1.2deg) translateX(2px)" : "none",
          transition: prefersReducedMotion ? "none" : "transform 0.14s ease",
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 mb-7">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded bg-[#2563EB] text-[0.72rem] font-black tracking-widest text-white uppercase shadow-[0_6px_20px_rgba(37,99,235,0.45)]">
            <span className="w-2 h-2 rounded-full bg-white animate-pulse" aria-hidden="true" />
            {glitch ? "GLITCH_CORE" : "NEON_CORE"}
          </div>
          <span className="text-[0.72rem] font-mono font-bold tracking-[0.22em] text-[#2563EB] uppercase">
            CRT · {scanDensity} MODE
          </span>
        </div>

        <div className="mb-5 flex items-center gap-3">
          <span className="w-1.5 h-5 bg-[#2563EB] rounded-full" aria-hidden="true" />
          <span className="text-[0.78rem] font-black tracking-[0.34em] uppercase text-[#2563EB]">
            04 · Cards · Retro-Futurism
          </span>
        </div>

        <h1
          className="mb-5 font-black tracking-tighter text-[#1A1A1A] leading-[0.98]"
          style={{ fontSize: "clamp(2.3rem, 5vw + 1rem, 4.3rem)" }}
        >
          {title}
        </h1>

        <p className="mb-7 text-[clamp(1rem,0.9rem+0.5vw,1.22rem)] leading-relaxed text-[#4E473D] max-w-[60ch]">
          {body}
        </p>

        {/* Live CRT Oscilloscope + Spec Panel */}
        <div className="relative p-[4px] bg-gradient-to-br from-[#2563EB] to-[#7E2F8E] rounded-[24px]">
          <div className="relative p-5 sm:p-6 bg-[#FFFDF7] rounded-[20px]">
            <div className="mb-5 rounded-xl border border-[#2563EB]/25 bg-[#EFF6FF]/60 p-2 overflow-hidden">
              <canvas
                ref={scopeCanvasRef}
                className="w-full h-[64px] block"
                aria-hidden="true"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              {[
                { label: "SIGNAL", value: glitch ? "DISPLACED 14PX" : "TURBULENCE 04" },
                { label: "SCANLINE", value: scanDensity === "FINE" ? "CRT · 4PX" : "CRT · 8PX" },
                { label: "GLOW", value: "NEON COBALT" },
              ].map((item) => (
                <div key={item.label} className="pt-3 border-t border-[#2563EB]/20">
                  <span className="block text-[0.7rem] font-black tracking-wider text-[#2563EB] uppercase">
                    {item.label}
                  </span>
                  <span className="block text-sm sm:text-base font-black text-[#1A1A1A] mt-0.5">
                    {item.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Interactive Retro-Futurist Controls + Seal */}
        <div className="mt-7 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={fireGlitch}
              className="px-4 py-2 rounded bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[0.72rem] font-black tracking-[0.18em] uppercase transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1A1A1A]"
            >
              PULSE GLITCH
            </button>
            <button
              type="button"
              aria-pressed={scanDensity === "WIDE"}
              onClick={() => setScanDensity((d) => (d === "FINE" ? "WIDE" : "FINE"))}
              className="px-4 py-2 rounded border-2 border-[#2563EB] bg-white text-[#2563EB] hover:bg-[#EFF6FF] text-[0.72rem] font-black tracking-[0.18em] uppercase transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
            >
              SCANLINE: {scanDensity}
            </button>
          </div>

          <div
            className="w-16 h-16 rounded-full border-4 border-[#2563EB] bg-white flex items-center justify-center text-[0.68rem] font-black tracking-tight text-[#2563EB] uppercase rotate-[-12deg] shadow-[0_8px_20px_rgba(37,99,235,0.3)]"
            aria-hidden="true"
          >
            R·T·F
          </div>
        </div>

        <div
          className="mt-7 h-2 w-full bg-gradient-to-r from-[#2563EB] via-[#FFFDF7] to-[#2563EB] rounded-full opacity-85"
          aria-hidden="true"
        />
      </article>
    </section>
  );
}

export default COMP068RetroFuturistCard;
