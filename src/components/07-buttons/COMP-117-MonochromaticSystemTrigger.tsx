import { useCallback, useEffect, useRef, useState } from "react";
import { useReducedMotion } from "../../motion/useReducedMotion";

// Obsidian Indigo / Mercury monochromatic world (#06070A / #6366F1)
const MERCURY = "#6366F1";
const FAINT = "#4B5570";

export interface COMP117MonochromaticSystemTriggerProps {
  label?: string;
  onClick?: () => void;
  size?: "sm" | "md" | "lg";
  disabled?: boolean;
}

// <----INSERT YOUR BUTTON / CTA DESIGN----->
const SYSTEM_MODES = [
  { id: "harmonic", label: "Harmonic", speed: 1, tether: 185 },
  { id: "coalesce", label: "Coalesce", speed: 1.45, tether: 230 },
  { id: "surge", label: "Surge", speed: 2.0, tether: 155 },
] as const;

interface MercuryOrb {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  phase: number;
}

/**
 * COMP-117 — MonochromaticSystemTrigger
 * Category: 07-buttons · Monochromatic liquid-mercury systems
 *
 * Full-stage Obsidian Indigo / Mercury showcase featuring an unoccluded
 * Canvas 2D liquid-mercury orb field with cached radial glow sprite (zero
 * per-frame gradient allocations), fresnel outer rings, and centered tactile core.
 */
// <----INSERT YOUR BUTTON / CTA DESIGN----->
export function COMP_117_MonochromaticSystemTrigger({
  label = "ACTIVATE",
  onClick,
  size = "md",
  disabled = false,
}: COMP117MonochromaticSystemTriggerProps = {}) {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hoveredRef = useRef(false);
  const activeRef = useRef(false);
  const pointerRef = useRef({ x: -9999, y: -9999 });
  const modeRef = useRef<(typeof SYSTEM_MODES)[number]>(SYSTEM_MODES[0]);
  const surgeRef = useRef(0);
  const reduced = useReducedMotion();
  const reducedRef = useRef(reduced);

  const [hovered, setHovered] = useState(false);
  const [active, setActive] = useState(false);
  const [modeIdx, setModeIdx] = useState(0);
  const [activations, setActivations] = useState(0);

  useEffect(() => {
    reducedRef.current = reduced;
  }, [reduced]);

  useEffect(() => {
    modeRef.current = SYSTEM_MODES[modeIdx];
  }, [modeIdx]);

  const dims = { sm: 176, md: 232, lg: 288 };
  const d = dims[size];

  // Single unoccluded JSX <canvas> initialized once per mount with cached offscreen glow sprite.
  useEffect(() => {
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    if (!section || !canvas) return;
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Offscreen sprite cached once (not attached to DOM) to avoid per-frame createRadialGradient.
    const sprite = document.createElement("canvas");
    sprite.width = 160;
    sprite.height = 160;
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const sCtx = sprite.getContext("2d");
    if (sCtx) {
      const grad = sCtx.createRadialGradient(80, 80, 0, 80, 80, 80);
      grad.addColorStop(0, "rgba(199, 210, 254, 0.92)");
      grad.addColorStop(0.32, "rgba(99, 102, 241, 0.65)");
      grad.addColorStop(0.7, "rgba(79, 70, 229, 0.18)");
      grad.addColorStop(1, "rgba(99, 102, 241, 0)");
      sCtx.fillStyle = grad;
      sCtx.fillRect(0, 0, 160, 160);
    }

    let disposed = false;
    let rafId = 0;
    let width = Math.max(360, section.clientWidth);
    let height = Math.max(480, section.clientHeight);
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const orbs: MercuryOrb[] = [];
    const seedOrbs = (w: number, h: number) => {
      orbs.length = 0;
      const presets = [
        { fx: 0.22, fy: 0.34, vx: 0.55, vy: 0.32, r: 54, phase: 0.2 },
        { fx: 0.76, fy: 0.32, vx: -0.45, vy: 0.42, r: 48, phase: 1.4 },
        { fx: 0.31, fy: 0.68, vx: 0.48, vy: -0.38, r: 62, phase: 2.3 },
        { fx: 0.72, fy: 0.66, vx: -0.52, vy: -0.36, r: 52, phase: 3.4 },
        { fx: 0.5, fy: 0.24, vx: 0.34, vy: 0.46, r: 44, phase: 4.1 },
        { fx: 0.16, fy: 0.55, vx: 0.38, vy: -0.25, r: 42, phase: 5.0 },
        { fx: 0.84, fy: 0.52, vx: -0.42, vy: 0.28, r: 46, phase: 5.8 },
      ];
      for (const p of presets) {
        orbs.push({
          x: p.fx * w,
          y: p.fy * h,
          vx: p.vx,
          vy: p.vy,
          r: p.r,
          phase: p.phase,
        });
      }
    };

    const resize = () => {
      if (!section || !canvas) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(360, section.clientWidth);
      height = Math.max(480, section.clientHeight);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seedOrbs(width, height);
    };
    resize();

    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
    ro?.observe(section);
    window.addEventListener("resize", resize);

    let last = performance.now();
    const draw = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, (now - last) * 0.001);
      last = now;

      ctx.clearRect(0, 0, width, height);

      // Subtle monochrome grid
      ctx.strokeStyle = "rgba(99, 102, 241, 0.07)";
      ctx.lineWidth = 1;
      for (let x = 48; x < width; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }

      const mode = modeRef.current;
      const speedMult = mode.speed * (hoveredRef.current ? 1.55 : 1) * (activeRef.current ? 2.1 : 1);

      for (const orb of orbs) {
        if (!reducedRef.current) {
          orb.x += orb.vx * speedMult;
          orb.y += orb.vy * speedMult;
          orb.phase += dt * 1.8;

          if (orb.x < orb.r * 0.5 || orb.x > width - orb.r * 0.5) orb.vx *= -1;
          if (orb.y < orb.r * 0.5 || orb.y > height - orb.r * 0.5) orb.vy *= -1;

          // Pointer gravity well
          const mdx = pointerRef.current.x - orb.x;
          const mdy = pointerRef.current.y - orb.y;
          const mDist = Math.hypot(mdx, mdy);
          if (mDist < 220 && mDist > 8) {
            const pull = ((220 - mDist) / 220) * 0.35;
            orb.x += (mdx / mDist) * pull;
            orb.y += (mdy / mDist) * pull;
          }
        }
      }

      // Harmonic tether lines between nearby mercury spheres
      ctx.lineWidth = 1;
      for (let i = 0; i < orbs.length; i++) {
        for (let j = i + 1; j < orbs.length; j++) {
          const a = orbs[i];
          const b = orbs[j];
          const dist = Math.hypot(a.x - b.x, a.y - b.y);
          if (dist < mode.tether) {
            const alpha = (1 - dist / mode.tether) * 0.35;
            ctx.strokeStyle = `rgba(147, 165, 255, ${alpha.toFixed(2)})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }

      // Additive mercury blobs + iridescent fresnel rim
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (const orb of orbs) {
        const pulse = 1 + Math.sin(orb.phase) * 0.12 + surgeRef.current * 0.25;
        const radius = orb.r * pulse;
        ctx.drawImage(sprite, orb.x - radius, orb.y - radius, radius * 2, radius * 2);

        ctx.strokeStyle = hoveredRef.current ? "rgba(199, 210, 254, 0.72)" : "rgba(99, 102, 241, 0.55)";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(orb.x, orb.y, radius * 0.78, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();

      // Expanding click shockwave ring
      if (surgeRef.current > 0.02) {
        const ringR = (1 - surgeRef.current) * Math.min(width, height) * 0.45 + 60;
        ctx.strokeStyle = `rgba(165, 180, 252, ${(surgeRef.current * 0.65).toFixed(2)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(width * 0.5, height * 0.5, ringR, 0, Math.PI * 2);
        ctx.stroke();
        surgeRef.current *= 0.92;
      } else {
        surgeRef.current = 0;
      }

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

  const handleActivate = useCallback(() => {
    if (disabled) return;
    surgeRef.current = 1;
    setActivations((n) => n + 1);
    onClick?.();
  }, [disabled, onClick]);

  return (
    <section
      ref={sectionRef}
      onPointerMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        pointerRef.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
      }}
      onPointerLeave={() => {
        pointerRef.current = { x: -9999, y: -9999 };
      }}
      className="relative w-full min-h-[680px] rounded-[2rem] overflow-hidden border border-[#2B3040] bg-[#06070A] text-[#E8EEFF] px-8 py-10 md:px-14 md:py-12 flex flex-col justify-between"
      data-component="COMP-117"
      role="region"
      aria-label="Monochromatic mercury system trigger studio"
    >
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full z-0 block" />

      <header className="relative z-10 pointer-events-none flex flex-wrap items-center justify-between gap-4 border-b border-[#6366F1]/20 pb-5">
        <div className="flex items-center gap-3">
          <span className="h-2.5 w-2.5 rounded-full bg-[#6366F1] shadow-[0_0_12px_#6366F1]" aria-hidden="true" />
          <span className="font-mono text-xs font-bold uppercase tracking-[0.22em] text-[#A5B4FC]">
            COMP-117 · MONOCHROMATIC SYSTEM
          </span>
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          {SYSTEM_MODES.map((m, idx) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setModeIdx(idx)}
              aria-pressed={modeIdx === idx}
              className="rounded-lg border px-3 py-1 font-mono text-[11px] uppercase tracking-wider transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6366F1]"
              style={{
                borderColor: modeIdx === idx ? MERCURY : "#2B3040",
                backgroundColor: modeIdx === idx ? "rgba(99,102,241,0.22)" : "rgba(10,13,20,0.85)",
                color: modeIdx === idx ? "#E8EEFF" : "#94A3B8",
              }}
            >
              {m.label}
            </button>
          ))}
        </div>
      </header>

      <div className="relative z-10 pointer-events-none my-auto flex items-center justify-center py-8">
        <div
          data-preview-ready="true"
          role="button"
          tabIndex={disabled ? -1 : 0}
          aria-label={label}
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
            handleActivate();
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              handleActivate();
            }
          }}
          className="pointer-events-auto relative inline-flex flex-col items-center justify-center gap-2.5 rounded-[24px] border border-[#6366F1]/55 bg-[#0A0D14]/82 backdrop-blur-md px-8 select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#818CF8]"
          style={{
            minWidth: d,
            height: Math.round(d * 0.62),
            cursor: disabled ? "not-allowed" : "pointer",
            transition: reduced ? "none" : "transform 0.22s cubic-bezier(0.23, 1, 0.32, 1), box-shadow 0.22s ease",
            transform: active ? "scale(0.95)" : hovered ? "scale(1.04)" : "scale(1)",
            boxShadow: hovered
              ? "0 0 0 1px rgba(147,165,255,0.65), 0 0 40px rgba(99,102,241,0.35)"
              : "0 24px 50px -12px rgba(6,7,10,0.9)",
          }}
        >
          <span
            className="h-2 w-2 rounded-full pointer-events-none"
            style={{
              backgroundColor: active || hovered ? "#C7D2FE" : MERCURY,
              boxShadow: "0 0 10px #6366F1",
            }}
            aria-hidden="true"
          />
          <span
            className="font-mono text-sm font-bold tracking-[0.2em] uppercase pointer-events-none"
            style={{
              color: disabled ? FAINT : "#E8EEFF",
              textShadow: hovered ? "0 0 14px rgba(99,102,241,0.75)" : "none",
            }}
          >
            {label}
          </span>
        </div>
      </div>

      <footer className="relative z-10 pointer-events-none border-t border-[#6366F1]/20 pt-5 flex flex-wrap items-center justify-between gap-4 text-xs font-mono text-[#94A3B8]">
        <span>Monochrome mercury metaballs · cached glow sprite</span>
        <span className="tabular-nums text-[#A5B4FC]">
          PULSES: {String(activations).padStart(2, "0")} · {SYSTEM_MODES[modeIdx].label.toUpperCase()}
        </span>
      </footer>
    </section>
  );
}

export default COMP_117_MonochromaticSystemTrigger;
