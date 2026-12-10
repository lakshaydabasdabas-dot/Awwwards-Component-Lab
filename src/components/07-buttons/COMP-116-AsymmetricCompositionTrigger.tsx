import { useCallback, useEffect, useRef, useState } from "react";
import { useReducedMotion } from "../../motion/useReducedMotion";

// Editorial Bone / Burgundy asymmetric world (#F6F1E7 / #8B2635)
const BONE = "#F6F1E7";
const BURGUNDY = "#8B2635";
const DEEP = "#2A1F1E";
const MUTED = "#A68C7E";

export interface COMP116AsymmetricCompositionTriggerProps {
  label?: string;
  onClick?: () => void;
  size?: "sm" | "md" | "lg";
  disabled?: boolean;
}

// <----INSERT YOUR BUTTON / CTA DESIGN----->
const COMPOSITION_MODES = [
  { id: "counterweight", label: "Counterweight", speed: 1, spread: 1 },
  { id: "orbit", label: "Orbit", speed: 1.55, spread: 1.18 },
  { id: "tension", label: "Tension", speed: 0.65, spread: 0.78 },
] as const;

interface ConstellationNode {
  bx: number;
  by: number;
  x: number;
  y: number;
  r: number;
  angle: number;
  speed: number;
  orbitR: number;
}

interface BurstPoint {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
}

/**
 * COMP-116 — AsymmetricCompositionTrigger
 * Category: 07-buttons · Asymmetric editorial composition
 *
 * Full-stage Editorial Bone / Burgundy studio framing an off-axis sculptural
 * trigger over a single unoccluded Canvas 2D constellation & counterweight mesh.
 * Zero required props; preserves optional label/onClick/size/disabled API.
 */
// <----INSERT YOUR BUTTON / CTA DESIGN----->
export function COMP_116_AsymmetricCompositionTrigger({
  label = "EXPLORE",
  onClick,
  size = "md",
  disabled = false,
}: COMP116AsymmetricCompositionTriggerProps = {}) {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hoveredRef = useRef(false);
  const activeRef = useRef(false);
  const pointerRef = useRef({ x: -9999, y: -9999 });
  const modeRef = useRef<(typeof COMPOSITION_MODES)[number]>(COMPOSITION_MODES[0]);
  const pointsRef = useRef<BurstPoint[]>([]);
  const reduced = useReducedMotion();
  const reducedRef = useRef(reduced);

  const [hovered, setHovered] = useState(false);
  const [active, setActive] = useState(false);
  const [modeIdx, setModeIdx] = useState(0);
  const [pulseCount, setPulseCount] = useState(0);

  useEffect(() => {
    reducedRef.current = reduced;
  }, [reduced]);

  useEffect(() => {
    modeRef.current = COMPOSITION_MODES[modeIdx];
  }, [modeIdx]);

  const sizeMap = {
    sm: { w: 200, h: 108 },
    md: { w: 280, h: 140 },
    lg: { w: 360, h: 172 },
  };
  const triggerBox = sizeMap[size];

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

    const nodes: ConstellationNode[] = [];
    const seedNodes = (w: number, h: number) => {
      nodes.length = 0;
      const anchors = [
        { bx: 0.19, by: 0.66, r: 28, angle: 0.2, speed: 0.52, orbitR: 38 },
        { bx: 0.74, by: 0.31, r: 21, angle: 2.1, speed: -0.68, orbitR: 46 },
        { bx: 0.42, by: 0.21, r: 16, angle: 4.3, speed: 0.84, orbitR: 32 },
        { bx: 0.82, by: 0.74, r: 14, angle: 1.1, speed: -0.44, orbitR: 28 },
        { bx: 0.14, by: 0.28, r: 11, angle: 5.4, speed: 0.96, orbitR: 24 },
        { bx: 0.62, by: 0.72, r: 18, angle: 3.1, speed: -0.58, orbitR: 34 },
      ];
      for (const a of anchors) {
        const x = a.bx * w;
        const y = a.by * h;
        nodes.push({ ...a, x, y });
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
      seedNodes(width, height);
    };
    resize();

    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
    ro?.observe(section);
    window.addEventListener("resize", resize);

    const pairs = [
      [0, 1],
      [1, 3],
      [0, 2],
      [2, 4],
      [3, 5],
      [0, 5],
      [1, 2],
    ];

    let last = performance.now();
    const draw = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, (now - last) * 0.001);
      last = now;

      ctx.clearRect(0, 0, width, height);

      // Asymmetric editorial datum axes
      ctx.strokeStyle = "rgba(166, 140, 126, 0.22)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(width * 0.34, height * 0.12);
      ctx.lineTo(width * 0.34, height * 0.88);
      ctx.moveTo(width * 0.08, height * 0.56);
      ctx.lineTo(width * 0.92, height * 0.56);
      ctx.stroke();

      const mode = modeRef.current;
      const speedMult = mode.speed * (hoveredRef.current ? 1.75 : 1) * (activeRef.current ? 2.2 : 1);

      for (const n of nodes) {
        if (!reducedRef.current) {
          n.angle += n.speed * speedMult * dt;
        }
        const tx = n.bx * width + Math.cos(n.angle) * n.orbitR * mode.spread;
        const ty = n.by * height + Math.sin(n.angle * 1.15) * n.orbitR * 0.8 * mode.spread;

        // Subtle pointer repulsion/counterweight shift
        const mdx = tx - pointerRef.current.x;
        const mdy = ty - pointerRef.current.y;
        const mDist = Math.hypot(mdx, mdy);
        let px = 0;
        let py = 0;
        if (mDist < 180 && mDist > 1) {
          const pull = ((180 - mDist) / 180) * 26;
          px = (mdx / mDist) * pull;
          py = (mdy / mDist) * pull;
        }

        n.x += (tx + px - n.x) * 0.14;
        n.y += (ty + py - n.y) * 0.14;
      }

      // Asymmetric triangulation struts
      ctx.lineCap = "round";
      for (const [aIdx, bIdx] of pairs) {
        const na = nodes[aIdx];
        const nb = nodes[bIdx];
        if (!na || !nb) continue;
        const dist = Math.hypot(na.x - nb.x, na.y - nb.y);
        const alpha = Math.max(0.1, 0.58 - dist / Math.max(width, height));
        ctx.strokeStyle = `rgba(139, 38, 53, ${alpha.toFixed(2)})`;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(na.x, na.y);
        ctx.lineTo(nb.x, nb.y);
        ctx.stroke();
      }

      // Counterweight burgundy nodes + halo rings
      for (const n of nodes) {
        ctx.fillStyle = hoveredRef.current ? "rgba(200, 90, 50, 0.16)" : "rgba(139, 38, 53, 0.11)";
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r * 1.75, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = "rgba(139, 38, 53, 0.35)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r * 1.4, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = hoveredRef.current ? "#A83244" : BURGUNDY;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Click burst particles
      const pts = pointsRef.current;
      for (let i = pts.length - 1; i >= 0; i--) {
        const p = pts[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.95;
        p.vy *= 0.95;
        p.life -= 0.025;
        if (p.life <= 0) {
          pts.splice(i, 1);
          continue;
        }
        ctx.fillStyle = `rgba(139, 38, 53, ${p.life.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.8 * p.life, 0, Math.PI * 2);
        ctx.fill();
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

  const burst = useCallback(() => {
    if (reducedRef.current) return;
    const section = sectionRef.current;
    const w = section?.clientWidth ?? 800;
    const h = section?.clientHeight ?? 680;
    const cx = w * 0.5;
    const cy = h * 0.5;
    for (let i = 0; i < 28; i++) {
      const ang = (i / 28) * Math.PI * 2 + Math.random() * 0.25;
      const sp = 2.5 + Math.random() * 6.5;
      pointsRef.current.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * sp,
        vy: Math.sin(ang) * sp,
        life: 1,
      });
    }
  }, []);

  const handleTrigger = useCallback(() => {
    if (disabled) return;
    setPulseCount((c) => c + 1);
    burst();
    onClick?.();
  }, [burst, disabled, onClick]);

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
      className="relative w-full min-h-[680px] rounded-[2rem] overflow-hidden border border-[#C9B9A8] bg-[#F6F1E7] text-[#2A1F1E] px-8 py-10 md:px-14 md:py-12 flex flex-col justify-between"
      data-component="COMP-116"
      role="region"
      aria-label="Asymmetric editorial composition trigger studio"
    >
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full z-0 block" />

      <header className="relative z-10 pointer-events-none flex flex-wrap items-center justify-between gap-4 border-b border-[#8B2635]/20 pb-5">
        <div className="flex items-center gap-3">
          <span className="h-2.5 w-2.5 rounded-full bg-[#8B2635]" aria-hidden="true" />
          <span className="font-mono text-xs font-bold uppercase tracking-[0.22em] text-[#8B2635]">
            COMP-116 · ASYMMETRIC COMPOSITION
          </span>
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          {COMPOSITION_MODES.map((m, idx) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setModeIdx(idx)}
              aria-pressed={modeIdx === idx}
              className="rounded-full border px-3.5 py-1 font-mono text-[11px] font-bold uppercase tracking-wider transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B2635]"
              style={{
                borderColor: modeIdx === idx ? BURGUNDY : "rgba(139,38,53,0.28)",
                backgroundColor: modeIdx === idx ? BURGUNDY : "rgba(246,241,231,0.92)",
                color: modeIdx === idx ? BONE : DEEP,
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
            handleTrigger();
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              handleTrigger();
            }
          }}
          className="pointer-events-auto relative inline-flex items-center justify-between gap-4 rounded-[24px] border-2 border-[#8B2635]/60 bg-[#F6F1E7]/92 backdrop-blur-sm px-8 select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B2635]"
          style={{
            minWidth: triggerBox.w,
            height: triggerBox.h,
            cursor: disabled ? "not-allowed" : "pointer",
            transition: reduced ? "none" : "transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.2s ease",
            transform: active ? "scale(0.96) rotate(-1deg)" : hovered ? "scale(1.02) rotate(1deg)" : "scale(1)",
            boxShadow: active
              ? "0 10px 22px -6px rgba(139,38,53,0.32)"
              : "0 24px 48px -14px rgba(139,38,53,0.22)",
          }}
        >
          <div className="flex flex-col items-start gap-1 pointer-events-none">
            <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#8B2635]">
              AXIS · 01
            </span>
            <span
              className="font-serif text-xl md:text-2xl font-semibold italic tracking-tight"
              style={{ color: disabled ? MUTED : DEEP }}
            >
              {label}
            </span>
          </div>
          <span
            className="pointer-events-none inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#8B2635]/40 font-mono text-sm font-bold text-[#8B2635]"
            aria-hidden="true"
          >
            ↗
          </span>
        </div>
      </div>

      <footer className="relative z-10 pointer-events-none border-t border-[#8B2635]/20 pt-5 flex flex-wrap items-center justify-between gap-4 text-xs font-mono text-[#5C4D44]">
        <span>Off-axis triangulation mesh · pointer counterweight field</span>
        <span className="tabular-nums font-bold text-[#8B2635]">
          IMPULSES: {String(pulseCount).padStart(2, "0")} · {COMPOSITION_MODES[modeIdx].label.toUpperCase()}
        </span>
      </footer>
    </section>
  );
}

export default COMP_116_AsymmetricCompositionTrigger;
