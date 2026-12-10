import { useCallback, useEffect, useRef, useState } from "react";
import { useReducedMotion } from "../../motion/useReducedMotion";

// Botanical Deep Green / Sage liquid-material data viz (#0B1712 / #8FD694)
const SAGE = "#8FD694";
const SAGE_DIM = "#4E9A6E";

export interface COMP120LiquidMaterialDataVizProps {
  title?: string;
  value?: number;
  onClick?: () => void;
  disabled?: boolean;
}

// <----INSERT YOUR CHART DATA----->
const LEVEL_PRESETS = [
  { id: "low", label: "Reserve 28%", value: 0.28 },
  { id: "nominal", label: "Nominal 62%", value: 0.62 },
  { id: "peak", label: "Surge 88%", value: 0.88 },
] as const;

interface Bubble {
  x: number;
  y: number;
  r: number;
  vy: number;
  alpha: number;
}

function clamp01(n: number) {
  return Math.max(0, Math.min(1, n));
}

/**
 * COMP-120 — LiquidMaterialDataViz
 * Category: 08-data-viz · Botanical liquid-material telemetry
 *
 * Full-stage Botanical Deep Green / Sage studio rendering a single unoccluded
 * Canvas 2D multi-harmonic fluid vessel with meniscus specular rim, depth datum
 * ticks, interactive level presets, and a crisp centered telemetry readout.
 */
// <----INSERT YOUR CHART DATA----->
export function COMP_120_LiquidMaterialDataViz({
  title = "LIQUID STATE",
  value = 0.62,
  onClick,
  disabled = false,
}: COMP120LiquidMaterialDataVizProps = {}) {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hoveredRef = useRef(false);
  const activeRef = useRef(false);
  const rippleRef = useRef(0);
  const targetLevelRef = useRef(clamp01(value));
  const displayLevelRef = useRef(clamp01(value));
  const pointerTargetRef = useRef({ x: 0.5, y: 0.5, active: false });
  const smoothPointerRef = useRef({ x: 0.5, y: 0.5 });
  const reduced = useReducedMotion();
  const reducedRef = useRef(reduced);

  const [level, setLevel] = useState(() => clamp01(value));
  const [hovered, setHovered] = useState(false);
  const [active, setActive] = useState(false);

  useEffect(() => {
    reducedRef.current = reduced;
  }, [reduced]);

  useEffect(() => {
    const next = clamp01(value);
    setLevel(next);
    targetLevelRef.current = next;
  }, [value]);

  const updateLevel = useCallback((next: number) => {
    const clamped = clamp01(next);
    setLevel(clamped);
    targetLevelRef.current = clamped;
    rippleRef.current = Math.max(rippleRef.current, 0.7);
  }, []);

  const updatePointer = useCallback((clientX: number, clientY: number) => {
    const el = sectionRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    pointerTargetRef.current.x = clamp01((clientX - rect.left) / rect.width);
    pointerTargetRef.current.y = clamp01((clientY - rect.top) / rect.height);
    pointerTargetRef.current.active = true;
  }, []);

  const clearPointer = useCallback(() => {
    pointerTargetRef.current.active = false;
  }, []);

  // Single unoccluded JSX <canvas> initialized once per mount.
  useEffect(() => {
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    if (!section || !canvas) return;
    // <----INSERT YOUR CHART DATA----->
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let disposed = false;
    let rafId = 0;
    let width = Math.max(360, section.clientWidth);
    let height = Math.max(480, section.clientHeight);
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const bubbles: Bubble[] = Array.from({ length: 24 }, (_, i) => ({
      x: ((i + 0.5) / 24) * width,
      y: height * (0.45 + Math.random() * 0.5),
      r: 1.5 + Math.random() * 3,
      vy: 0.35 + Math.random() * 0.75,
      alpha: 0.25 + Math.random() * 0.4,
    }));

    const resize = () => {
      if (!section || !canvas) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(360, section.clientWidth);
      height = Math.max(480, section.clientHeight);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
    ro?.observe(section);
    window.addEventListener("resize", resize);

    const start = performance.now();
    const draw = (now: number) => {
      if (disposed) return;
      const t = reducedRef.current ? 0 : (now - start) * 0.001;

      const pTarget = pointerTargetRef.current;
      const pSmooth = smoothPointerRef.current;
      const tx = !reducedRef.current && pTarget.active ? pTarget.x : 0.5;
      const ty = !reducedRef.current && pTarget.active ? pTarget.y : 0.5;
      pSmooth.x += (tx - pSmooth.x) * 0.08;
      pSmooth.y += (ty - pSmooth.y) * 0.08;
      const px = reducedRef.current ? 0.5 : pSmooth.x;
      const py = reducedRef.current ? 0.5 : pSmooth.y;
      const ox = px - 0.5;
      const oy = py - 0.5;

      displayLevelRef.current += (targetLevelRef.current - displayLevelRef.current) * 0.19;
      const fill = displayLevelRef.current;

      ctx.clearRect(0, 0, width, height);

      // Calibrated depth datum lines (18%..88% of viewport height)
      const topBound = height * 0.16;
      const bottomBound = height * 0.88;
      const span = bottomBound - topBound;

      ctx.font = "700 11px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      for (const tick of [0, 0.25, 0.5, 0.75, 1]) {
        const ty = bottomBound - tick * span;
        ctx.strokeStyle = "rgba(143, 214, 148, 0.1)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(40, ty);
        ctx.lineTo(width - 64, ty);
        ctx.stroke();

        ctx.fillStyle = "rgba(143, 214, 148, 0.65)";
        ctx.fillText(`${Math.round(tick * 100)}%`, width - 20, ty);
      }

      const horizonY = bottomBound - fill * span;
      const ampScale = (hoveredRef.current ? 1.35 : 1) * (activeRef.current ? 1.5 : 1) + rippleRef.current * 1.4;

      // Back translucent sage harmonic wave
      ctx.beginPath();
      ctx.moveTo(0, height);
      for (let x = 0; x <= width; x += 12) {
        const nx = x / width;
        const pointerDip = !reducedRef.current ? Math.exp(-Math.pow((nx - px) * 4.5, 2)) * oy * 24 : 0;
        const wy =
          horizonY -
          8 +
          Math.sin(nx * 6.5 - t * 1.35 + ox * 1.4) * 14 * ampScale +
          Math.cos(nx * 11 + t * 0.9) * 6 * ampScale +
          (nx - 0.5) * ox * 14 +
          pointerDip;
        ctx.lineTo(x, wy);
      }
      ctx.lineTo(width, height);
      ctx.closePath();
      ctx.fillStyle = "rgba(78, 154, 110, 0.28)";
      ctx.fill();

      // Front primary liquid material wave with vertical botanical gradient
      ctx.beginPath();
      ctx.moveTo(0, height);
      const crestPoints: Array<{ x: number; y: number }> = [];
      for (let x = 0; x <= width; x += 10) {
        const nx = x / width;
        const localCrest =
          !reducedRef.current && pTarget.active
            ? Math.exp(-Math.pow((nx - px) * 5.2, 2)) * (oy * 28 - 6)
            : 0;
        const wy =
          horizonY +
          Math.sin(nx * 5.2 + t * 1.7 + ox * 1.8) * 15 * ampScale +
          Math.sin(nx * 12.5 - t * 2.3) * 5 * ampScale +
          (nx - 0.5) * ox * 18 +
          localCrest;
        crestPoints.push({ x, y: wy });
        ctx.lineTo(x, wy);
      }
      ctx.lineTo(width, height);
      ctx.closePath();

      const liquidGrad = ctx.createLinearGradient(0, horizonY - 24, 0, height);
      liquidGrad.addColorStop(0, "rgba(143, 214, 148, 0.78)");
      liquidGrad.addColorStop(0.35, "rgba(78, 154, 110, 0.56)");
      liquidGrad.addColorStop(1, "rgba(16, 34, 26, 0.92)");
      ctx.fillStyle = liquidGrad;
      ctx.fill();

      if (!reducedRef.current && pTarget.active) {
        const hx = px * width;
        const hy = horizonY + oy * 14;
        const halo = ctx.createRadialGradient(hx, hy, 0, hx, hy, 160);
        halo.addColorStop(0, "rgba(220, 252, 231, 0.22)");
        halo.addColorStop(1, "rgba(143, 214, 148, 0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(hx, hy, 160, 0, Math.PI * 2);
        ctx.fill();
      }

      // Specular liquid meniscus highlight stroke
      ctx.beginPath();
      for (let i = 0; i < crestPoints.length; i++) {
        const pt = crestPoints[i];
        if (i === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.strokeStyle = hoveredRef.current ? "rgba(220, 252, 231, 0.88)" : "rgba(143, 214, 148, 0.82)";
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Rising micro-bubbles inside submerged region
      for (const b of bubbles) {
        if (!reducedRef.current) {
          b.y -= b.vy * (hoveredRef.current ? 1.5 : 1);
          if (pTarget.active) {
            const dx = px * width - b.x;
            b.x = Math.max(24, Math.min(width - 64, b.x + Math.sign(dx) * Math.min(0.65, Math.abs(dx) * 0.008)));
          }
          if (b.y < horizonY + 12) {
            b.y = height - 16;
            b.x = 32 + Math.random() * Math.max(80, width - 96);
          }
        }
        if (b.y > horizonY + 10) {
          ctx.fillStyle = `rgba(220, 252, 231, ${b.alpha.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      rippleRef.current *= 0.92;
      if (rippleRef.current < 0.01) rippleRef.current = 0;

      if (!reducedRef.current) {
        rafId = requestAnimationFrame(draw);
      }
    };
    rafId = requestAnimationFrame(draw);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener("resize", resize);
    };
  }, [reduced]);

  const handlePulse = useCallback(() => {
    if (disabled) return;
    rippleRef.current = 1.25;
    onClick?.();
  }, [disabled, onClick]);

  const pct = Math.round(level * 100);

  return (
    <section
      ref={sectionRef}
      onPointerMove={(e) => updatePointer(e.clientX, e.clientY)}
      onMouseMove={(e) => updatePointer(e.clientX, e.clientY)}
      onPointerLeave={clearPointer}
      onMouseLeave={clearPointer}
      className="relative w-full min-h-[680px] rounded-[2rem] overflow-hidden border border-[#8FD694]/30 bg-[#0B1712] text-[#D8E6DC] px-8 py-10 md:px-14 md:py-12 flex flex-col justify-between"
      data-component="COMP-120"
      role="region"
      aria-label="Botanical liquid material data visualization studio"
    >
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full z-0 block" />

      <header className="relative z-10 pointer-events-none flex flex-wrap items-center justify-between gap-4 border-b border-[#8FD694]/20 pb-5">
        <div className="flex items-center gap-3">
          <span className="h-2.5 w-2.5 rounded-full bg-[#8FD694] shadow-[0_0_10px_#8FD694]" aria-hidden="true" />
          <span className="font-mono text-xs font-bold uppercase tracking-[0.22em] text-[#8FD694]">
            COMP-120 · LIQUID MATERIAL DATA VIZ
          </span>
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          {LEVEL_PRESETS.map((preset) => {
            const selected = Math.abs(level - preset.value) < 0.02;
            return (
              <button
                key={preset.id}
                type="button"
                disabled={disabled}
                onClick={() => updateLevel(preset.value)}
                aria-pressed={selected}
                className="rounded-lg border px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8FD694]"
                style={{
                  borderColor: selected ? SAGE : "rgba(143,214,148,0.28)",
                  backgroundColor: selected ? "rgba(143,214,148,0.22)" : "rgba(11,23,18,0.85)",
                  color: selected ? "#ECFDF5" : SAGE,
                }}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </header>

      <div className="relative z-10 pointer-events-none my-auto flex flex-col items-center gap-6 py-8">
        <div
          data-preview-ready="true"
          role="button"
          tabIndex={disabled ? -1 : 0}
          aria-label={title}
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-disabled={disabled || undefined}
          aria-pressed={active || undefined}
          onPointerEnter={() => {
            hoveredRef.current = true;
            setHovered(true);
          }}
          onPointerLeave={() => {
            hoveredRef.current = false;
            activeRef.current = false;
            setHovered(false);
            setActive(false);
          }}
          onPointerDown={() => {
            if (disabled) return;
            activeRef.current = true;
            setActive(true);
          }}
          onPointerUp={() => {
            activeRef.current = false;
            setActive(false);
          }}
          onClick={(e) => {
            e.preventDefault();
            handlePulse();
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              handlePulse();
            }
          }}
          className="pointer-events-auto relative inline-flex min-w-[260px] flex-col items-center justify-center gap-2 rounded-[24px] border border-[#8FD694]/40 bg-[#0B1712]/72 backdrop-blur-md px-10 py-7 select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8FD694]"
          style={{
            cursor: disabled ? "not-allowed" : "pointer",
            transition: reduced ? "none" : "transform 0.2s cubic-bezier(0.23, 1, 0.32, 1), box-shadow 0.2s ease",
            transform: active ? "scale(0.97)" : hovered ? "scale(1.03)" : "scale(1)",
            boxShadow: hovered
              ? "0 0 0 1px rgba(143,214,148,0.55), 0 26px 52px -13px rgba(11,23,18,0.85)"
              : "0 24px 48px -13px rgba(11,23,18,0.8)",
          }}
        >
          <span
            className="pointer-events-none font-mono text-xs font-bold uppercase tracking-[0.22em]"
            style={{ color: "#D8E6DC" }}
          >
            {title}
          </span>
          <span
            className="pointer-events-none font-mono text-4xl md:text-5xl font-bold tabular-nums"
            style={{ color: disabled ? "#5A6B5F" : SAGE }}
          >
            {pct}%
          </span>
          <span className="pointer-events-none font-mono text-[11px] text-[#8FD694]/80">
            Click vessel to excite meniscus
          </span>
        </div>

        <div className="pointer-events-auto flex items-center gap-3 rounded-full border border-[#8FD694]/25 bg-[#0B1712]/80 px-5 py-2">
          <span className="font-mono text-xs uppercase tracking-wider text-[#8FD694]">Volume</span>
          <input
            type="range"
            min={5}
            max={95}
            value={pct}
            disabled={disabled}
            onChange={(e) => updateLevel(Number(e.target.value) / 100)}
            aria-label="Liquid level percentage"
            className="w-36 accent-[#8FD694] cursor-pointer"
          />
          <span className="font-mono text-xs font-bold tabular-nums text-[#D8E6DC] w-9 text-right">
            {pct}%
          </span>
        </div>
      </div>

      <footer className="relative z-10 pointer-events-none border-t border-[#8FD694]/20 pt-5 flex flex-wrap items-center justify-between gap-4 text-xs font-mono text-[#8FD694]/80">
        <span>Dual-harmonic liquid meniscus · rising micro-bubbles</span>
        <span style={{ color: SAGE_DIM }}>BOTANICAL VESSEL // TELEMETRY LIVE</span>
      </footer>
    </section>
  );
}

export default COMP_120_LiquidMaterialDataViz;
