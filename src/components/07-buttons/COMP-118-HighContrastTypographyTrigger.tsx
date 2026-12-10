import { useCallback, useEffect, useRef, useState } from "react";
import { useReducedMotion } from "../../motion/useReducedMotion";

// High-contrast typography world: Editorial Bone / Ink / Vermilion
const PAPER = "#F6F1E7";
const INK = "#0B0B09";
const VERMILION = "#FF3B00";
const FAINT = "#6E6458";

export interface COMP118HighContrastTypographyTriggerProps {
  label?: string;
  onClick?: () => void;
  size?: "sm" | "md" | "lg";
  disabled?: boolean;
}

// <----INSERT YOUR BUTTON / CTA DESIGN----->
const TYPE_REGISTERS = [
  { id: "roman", label: "Display Roman", tracking: "0.08em", italic: false },
  { id: "expanded", label: "Expanded Track", tracking: "0.24em", italic: false },
  { id: "editorial", label: "Editorial Italic", tracking: "0.14em", italic: true },
] as const;

/**
 * COMP-118 — HighContrastTypographyTrigger
 * Category: 07-buttons · High-contrast editorial typography
 *
 * Full-stage Editorial Bone / Ink / Vermilion typographic showcase with a single
 * unoccluded Canvas 2D kinetic Swiss hairline & registration field and one crisp,
 * non-overlapping interactive optical serif trigger.
 */
// <----INSERT YOUR BUTTON / CTA DESIGN----->
export function COMP_118_HighContrastTypographyTrigger({
  label = "READ",
  onClick,
  size = "md",
  disabled = false,
}: COMP118HighContrastTypographyTriggerProps = {}) {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hoveredRef = useRef(false);
  const activeRef = useRef(false);
  const pointerRef = useRef({ x: 0.5, y: 0.5 });
  const shockRef = useRef(0);
  const reduced = useReducedMotion();
  const reducedRef = useRef(reduced);

  const [hovered, setHovered] = useState(false);
  const [active, setActive] = useState(false);
  const [regIdx, setRegIdx] = useState(0);
  const [impressions, setImpressions] = useState(0);

  useEffect(() => {
    reducedRef.current = reduced;
  }, [reduced]);

  const sizeMap = {
    sm: { w: 220, h: 112, font: "clamp(1.6rem, 2.2vw, 2.1rem)" },
    md: { w: 320, h: 148, font: "clamp(2.2rem, 3.2vw, 3rem)" },
    lg: { w: 420, h: 180, font: "clamp(2.8rem, 4vw, 3.8rem)" },
  };
  const spec = sizeMap[size];
  const register = TYPE_REGISTERS[regIdx];

  // Single unoccluded JSX <canvas> initialized once per mount.
  useEffect(() => {
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    if (!section || !canvas) return;
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let disposed = false;
    let rafId = 0;
    let width = Math.max(360, section.clientWidth);
    let height = Math.max(480, section.clientHeight);
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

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
      ctx.clearRect(0, 0, width, height);

      const accent = hoveredRef.current || activeRef.current;

      // Swiss editorial vertical column hairlines
      ctx.strokeStyle = "rgba(11, 11, 9, 0.1)";
      ctx.lineWidth = 1;
      for (let i = 1; i < 6; i++) {
        const x = (width * i) / 6;
        ctx.beginPath();
        ctx.moveTo(x, height * 0.12);
        ctx.lineTo(x, height * 0.88);
        ctx.stroke();
      }

      // Kinetic undulating optical ink ribbons spanning full stage
      const bandCount = 5;
      for (let b = 0; b < bandCount; b++) {
        const baseY = height * (0.28 + b * 0.11);
        const amp = (8 + b * 2.5) * (accent ? 1.55 : 1) + shockRef.current * 18;
        ctx.beginPath();
        for (let x = 40; x <= width - 40; x += 14) {
          const nx = x / width;
          const y =
            baseY +
            Math.sin(nx * 9 + t * (1.2 + b * 0.25) + pointerRef.current.x * 2.2) *
              amp *
              Math.sin(nx * Math.PI);
          if (x === 40) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle =
          b === 2 && accent
            ? "rgba(255, 59, 0, 0.45)"
            : `rgba(11, 11, 9, ${(0.12 + (b === 2 ? 0.14 : 0)).toFixed(2)})`;
        ctx.lineWidth = b === 2 ? 1.8 : 1.1;
        ctx.stroke();
      }

      // Flanking dashed typographic rules
      ctx.strokeStyle = accent ? VERMILION : INK;
      ctx.lineWidth = 2;
      ctx.setLineDash([12, 10]);
      ctx.lineDashOffset = -t * 36;
      ctx.beginPath();
      ctx.moveTo(width * 0.12, height * 0.22);
      ctx.lineTo(width * 0.12, height * 0.78);
      ctx.moveTo(width * 0.88, height * 0.22);
      ctx.lineTo(width * 0.88, height * 0.78);
      ctx.stroke();
      ctx.setLineDash([]);

      // Stage registration corner marks
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = accent ? VERMILION : "rgba(11, 11, 9, 0.65)";
      const m = 24;
      const len = 26;
      const corners: Array<[number, number, number, number]> = [
        [width * 0.12 - m, height * 0.22, width * 0.12 - m, height * 0.22 + len],
        [width * 0.12 - m, height * 0.22, width * 0.12 - m + len, height * 0.22],
        [width * 0.88 + m, height * 0.78, width * 0.88 + m, height * 0.78 - len],
        [width * 0.88 + m, height * 0.78, width * 0.88 + m - len, height * 0.78],
      ];
      for (const [x1, y1, x2, y2] of corners) {
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }

      shockRef.current *= 0.9;
      if (shockRef.current < 0.01) shockRef.current = 0;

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

  const handlePress = useCallback(() => {
    if (disabled) return;
    shockRef.current = 1;
    setImpressions((n) => n + 1);
    onClick?.();
  }, [disabled, onClick]);

  return (
    <section
      ref={sectionRef}
      onPointerMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        pointerRef.current = {
          x: (e.clientX - rect.left) / Math.max(1, rect.width),
          y: (e.clientY - rect.top) / Math.max(1, rect.height),
        };
      }}
      className="relative w-full min-h-[680px] rounded-[2rem] overflow-hidden border-2 border-[#0B0B09] bg-[#F6F1E7] text-[#0B0B09] px-8 py-10 md:px-14 md:py-12 flex flex-col justify-between"
      data-component="COMP-118"
      role="region"
      aria-label="High-contrast editorial typography trigger studio"
    >
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full z-0 block" />

      <header className="relative z-10 pointer-events-none flex flex-wrap items-center justify-between gap-4 border-b-2 border-[#0B0B09]/15 pb-5">
        <div className="flex items-center gap-3">
          <span className="h-2.5 w-2.5 bg-[#FF3B00]" aria-hidden="true" />
          <span className="font-mono text-xs font-bold uppercase tracking-[0.22em] text-[#0B0B09]">
            COMP-118 · HIGH-CONTRAST TYPOGRAPHY
          </span>
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          {TYPE_REGISTERS.map((reg, idx) => (
            <button
              key={reg.id}
              type="button"
              onClick={() => setRegIdx(idx)}
              aria-pressed={regIdx === idx}
              className="border-2 px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF3B00]"
              style={{
                borderColor: INK,
                backgroundColor: regIdx === idx ? INK : PAPER,
                color: regIdx === idx ? PAPER : INK,
              }}
            >
              {reg.label}
            </button>
          ))}
        </div>
      </header>

      <div className="relative z-10 pointer-events-none my-auto flex flex-col items-center justify-center gap-6 py-8">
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
            handlePress();
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              handlePress();
            }
          }}
          className="pointer-events-auto relative inline-flex items-center justify-center rounded-[24px] border-[3px] border-[#0B0B09] bg-[#F6F1E7]/95 px-12 select-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B00]/40"
          style={{
            minWidth: spec.w,
            height: spec.h,
            cursor: disabled ? "not-allowed" : "pointer",
            transition: reduced ? "none" : "transform 0.18s cubic-bezier(0.25, 0.46, 0.45, 0.94), box-shadow 0.18s ease, border-color 0.18s ease",
            transform: active ? "translate(3px, 3px) scale(0.97)" : hovered ? "translate(-2px, -2px) scale(1.02)" : "scale(1)",
            borderColor: hovered ? VERMILION : INK,
            boxShadow: hovered
              ? "8px 8px 0px #FF3B00, 0 24px 48px -14px rgba(11,11,9,0.28)"
              : "6px 6px 0px #0B0B09, 0 24px 48px -14px rgba(11,11,9,0.22)",
          }}
        >
          <span
            className="font-serif font-black uppercase select-none pointer-events-none"
            style={{
              fontSize: spec.font,
              fontStyle: register.italic ? "italic" : "normal",
              letterSpacing: hovered ? "0.22em" : register.tracking,
              color: disabled ? FAINT : hovered ? VERMILION : INK,
              transition: reduced ? "none" : "letter-spacing 0.2s ease, color 0.15s ease",
            }}
          >
            {label}
          </span>
        </div>

        <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#6E6458] bg-[#F6F1E7]/85 px-3 py-1">
          Optical serif specimen · {register.label}
        </p>
      </div>

      <footer className="relative z-10 pointer-events-none border-t-2 border-[#0B0B09]/15 pt-5 flex flex-wrap items-center justify-between gap-4 text-xs font-mono text-[#6E6458]">
        <span>Kinetic ink waves · Swiss registration marks</span>
        <span className="font-bold text-[#0B0B09] tabular-nums">
          IMPRESSIONS: {String(impressions).padStart(2, "0")}
        </span>
      </footer>
    </section>
  );
}

export default COMP_118_HighContrastTypographyTrigger;
