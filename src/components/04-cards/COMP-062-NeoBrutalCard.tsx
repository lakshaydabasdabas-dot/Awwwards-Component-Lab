import * as React from "react";
import { useRef, useEffect, useState, useCallback } from "react";

/**
 * COMP-062 — NeoBrutalCard
 * World: Neo-brutalism — Mineral Stone #EAE8E3 / Cinnabar #C85A32 / Ink Black #0D0D0D
 * Mechanics: Canvas 2D verlet particle spring mesh + cursor repulsion + radial shockwave
 * impulse, hard-edged drop shadows, thick stroke borders, high-contrast plaque typography,
 * zero-G / gravity toggle, full keyboard ARIA, prefers-reduced-motion.
 *
 * Zero-prop standalone mounting — rich defaults, instant interactive visuals at frame 0.
 */

const STONE = "#EAE8E3";
const CINNABAR = "#C85A32";
const INK = "#0D0D0D";

interface VerletPoint {
  x: number;
  y: number;
  oldx: number;
  oldy: number;
  pinned: boolean;
}

interface Spring {
  p1: VerletPoint;
  p2: VerletPoint;
  length: number;
  stiffness: number;
}

interface COMP_062_Props {
  className?: string;
  title?: string;
  subtitle?: string;
  body?: string;
  particleCount?: number;
  disabled?: boolean;
  reducedMotion?: boolean;
}

// <----INSERT YOUR CARD DESIGN----->
export function COMP_062_NeoBrutalCard({
  className = "",
  title = "Brutalist Surface",
  subtitle = "Neo-Brutalism",
  body = "Hard edges, thick strokes, high contrast. A verlet-integrated particle mesh ripples under the cursor, translating physical tension into a tactile magnetic surface.",
  particleCount = 12,
  disabled = false,
  reducedMotion = false,
}: COMP_062_Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const meshRef = useRef<{ points: VerletPoint[]; springs: Spring[] } | null>(null);
  const pointerRef = useRef({ x: 0, y: 0, inside: false });
  const hoverRef = useRef(0);
  const zeroGRef = useRef(false);
  const drawOnceRef = useRef<(() => void) | null>(null);
  const [zeroG, setZeroG] = useState(false);
  const [impulses, setImpulses] = useState(0);
  const [prefersReduced, setPrefersReduced] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPrefersReduced(mql.matches);
    const onChange = () => setPrefersReduced(mql.matches);
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    zeroGRef.current = zeroG;
  }, [zeroG]);

  const reduced = reducedMotion || disabled || prefersReduced;

  const triggerShockwave = useCallback(() => {
    if (disabled) return;
    const m = meshRef.current;
    const el = wrapperRef.current;
    if (m && el) {
      const w = el.clientWidth || 600;
      const h = el.clientHeight || 420;
      const cx = pointerRef.current.inside ? w / 2 + pointerRef.current.x * w : w * 0.72;
      const cy = pointerRef.current.inside ? h / 2 + pointerRef.current.y * h : h * 0.5;
      for (const p of m.points) {
        if (p.pinned) continue;
        const dx = p.x - cx;
        const dy = p.y - cy;
        const d = Math.hypot(dx, dy) || 1;
        const kick = Math.max(4, 24 - d * 0.08);
        p.oldx = p.x - (dx / d) * kick;
        p.oldy = p.y - (dy / d) * kick;
      }
    }
    setImpulses((n) => n + 1);
  }, [disabled]);

  const handleMouseMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (reduced || !wrapperRef.current) return;
      const rect = wrapperRef.current.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      pointerRef.current = { x: nx, y: ny, inside: true };
      hoverRef.current = Math.min(Math.hypot(nx, ny) * 1.8, 1);
    },
    [reduced]
  );

  const handleMouseLeave = useCallback(() => {
    pointerRef.current = { x: 0, y: 0, inside: false };
    hoverRef.current = 0;
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrapper = wrapperRef.current;
    if (!canvas || !wrapper) return;
    // <----INSERT YOUR CARD DESIGN----->
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let disposed = false;
    let rafId = 0;
    let width = wrapper.clientWidth || 640;
    let height = wrapper.clientHeight || 440;

    const buildMesh = (w: number, h: number) => {
      const cols = Math.max(5, Math.min(particleCount, 14));
      const rows = Math.max(4, Math.min(Math.floor(particleCount * 0.7), 9));
      const padX = 28;
      const padY = 28;
      const sx = (w - padX * 2) / (cols - 1);
      const sy = (h - padY * 2) / (rows - 1);

      const points: VerletPoint[] = [];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const pinned = r === 0 || c === 0 || c === cols - 1 || r === rows - 1;
          const px = padX + c * sx;
          const py = padY + r * sy;
          points.push({ x: px, y: py, oldx: px, oldy: py, pinned });
        }
      }

      const springs: Spring[] = [];
      const idx = (r: number, c: number) => r * cols + c;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const p1 = points[idx(r, c)];
          if (c + 1 < cols) springs.push({ p1, p2: points[idx(r, c + 1)], length: sx, stiffness: 0.85 });
          if (r + 1 < rows) springs.push({ p1, p2: points[idx(r + 1, c)], length: sy, stiffness: 0.85 });
          if (c + 1 < cols && r + 1 < rows) {
            springs.push({ p1, p2: points[idx(r + 1, c + 1)], length: Math.hypot(sx, sy), stiffness: 0.5 });
          }
          if (c + 1 < cols && r > 0) {
            springs.push({ p1, p2: points[idx(r - 1, c + 1)], length: Math.hypot(sx, sy), stiffness: 0.5 });
          }
        }
      }

      meshRef.current = { points, springs };
    };

    const resize = () => {
      if (disposed || !wrapper || !canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = wrapper.getBoundingClientRect();
      width = Math.max(200, rect.width);
      height = Math.max(200, rect.height);
      canvas.width = Math.ceil(width * dpr);
      canvas.height = Math.ceil(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildMesh(width, height);
      if (reduced) drawOnceRef.current?.();
    };

    const ro = new ResizeObserver(resize);
    ro.observe(wrapper);
    resize();

    const friction = 0.9;
    const iterations = 6;
    const mouseRadius = 155;
    const mouseForce = 3.2;

    const animate = () => {
      if (disposed) return;
      const m = meshRef.current;
      if (m) {
        const { points, springs } = m;
        const ptr = pointerRef.current;
        const mx = width / 2 + ptr.x * width;
        const my = height / 2 + ptr.y * height;
        const gravity = zeroGRef.current ? 0 : 0.14;

        if (!reduced) {
          for (const p of points) {
            if (p.pinned) continue;
            let vx = (p.x - p.oldx) * friction;
            let vy = (p.y - p.oldy) * friction;
            if (ptr.inside) {
              const dx = p.x - mx;
              const dy = p.y - my;
              const d = Math.hypot(dx, dy) || 1;
              if (d < mouseRadius) {
                const force = (1 - d / mouseRadius) * mouseForce;
                vx += (dx / d) * force;
                vy += (dy / d) * force;
              }
            }
            vy += gravity;
            p.oldx = p.x;
            p.oldy = p.y;
            p.x += vx;
            p.y += vy;
          }

          for (let it = 0; it < iterations; it++) {
            for (const s of springs) {
              const dx = s.p2.x - s.p1.x;
              const dy = s.p2.y - s.p1.y;
              const dist = Math.hypot(dx, dy) || 0.001;
              const diff = (dist - s.length) / dist;
              const offsetX = dx * diff * 0.5 * s.stiffness;
              const offsetY = dy * diff * 0.5 * s.stiffness;
              if (!s.p1.pinned) {
                s.p1.x += offsetX;
                s.p1.y += offsetY;
              }
              if (!s.p2.pinned) {
                s.p2.x -= offsetX;
                s.p2.y -= offsetY;
              }
            }
            for (const p of points) {
              if (p.pinned) continue;
              if (p.x < 8) { p.x = 8; p.oldx = p.x; }
              if (p.x > width - 8) { p.x = width - 8; p.oldx = p.x; }
              if (p.y < 8) { p.y = 8; p.oldy = p.y; }
              if (p.y > height - 8) { p.y = height - 8; p.oldy = p.y; }
            }
          }
        }

        ctx.fillStyle = STONE;
        ctx.fillRect(0, 0, width, height);
        ctx.lineJoin = "round";
        ctx.lineCap = "round";

        for (const s of springs) {
          const dist = Math.hypot(s.p2.x - s.p1.x, s.p2.y - s.p1.y);
          const strain = Math.min(1, Math.abs(dist - s.length) / 14);
          ctx.strokeStyle = strain > 0.28 ? CINNABAR : `rgba(13,13,13,${0.48 + hoverRef.current * 0.3})`;
          ctx.lineWidth = 1.8 + strain * 1.6;
          ctx.beginPath();
          ctx.moveTo(s.p1.x, s.p1.y);
          ctx.lineTo(s.p2.x, s.p2.y);
          ctx.stroke();
        }

        for (const p of points) {
          const r = p.pinned ? 3.5 : 4.5;
          ctx.fillStyle = p.pinned ? CINNABAR : INK;
          ctx.beginPath();
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = STONE;
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }

        if (ptr.inside && !reduced) {
          const g = ctx.createRadialGradient(mx, my, 0, mx, my, mouseRadius);
          g.addColorStop(0, `rgba(200,90,50,${0.25 + hoverRef.current * 0.25})`);
          g.addColorStop(1, "rgba(200,90,50,0)");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(mx, my, mouseRadius, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (!reduced) {
        rafId = requestAnimationFrame(animate);
      }
    };

    drawOnceRef.current = animate;
    animate();

    return () => {
      disposed = true;
      drawOnceRef.current = null;
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [reduced, particleCount]);

  return (
    <section
      aria-label={`${title} showcase`}
      className="relative min-h-[680px] md:min-h-screen w-full flex items-center justify-center bg-[#D6D2C7] p-4 sm:p-8 md:p-12 overflow-hidden"
    >
      {/* Neo-brutalist drafting backdrop */}
      <div
        className="absolute inset-0 pointer-events-none opacity-30"
        style={{
          backgroundImage: "radial-gradient(#0D0D0D 1px, transparent 1px)",
          backgroundSize: "24px 24px",
        }}
        aria-hidden="true"
      />

      <div
        ref={wrapperRef}
        role="region"
        aria-label={title}
        tabIndex={0}
        onPointerMove={handleMouseMove}
        onPointerLeave={handleMouseLeave}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            triggerShockwave();
          }
        }}
        className={`
          relative w-full max-w-[780px] min-h-[470px] p-6 sm:p-8 md:p-10
          rounded-[1.25rem] border-[3px] border-[#0D0D0D] bg-transparent
          shadow-[12px_12px_0_0_#0D0D0D] flex items-center
          overflow-hidden transition-transform duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#C85A32]
          ${className}
        `}
      >
        <canvas
          ref={canvasRef}
          className="absolute inset-0 z-0 w-full h-full"
          style={reduced ? { opacity: 0.65 } : undefined}
          aria-hidden="true"
        />

        {/* High-contrast brutalist editorial plaque leaving right & perimeter mesh prominently visible */}
        <div className="relative z-10 w-full max-w-[405px] bg-[#F4F1EA]/82 backdrop-blur-[2px] border-[3px] border-[#0D0D0D] shadow-[6px_6px_0_0_#0D0D0D] p-6 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <span className="inline-flex w-fit items-center px-2.5 py-0.5 text-[0.7rem] font-black tracking-[0.28em] uppercase text-[#C85A32] bg-[#EAE8E3] border-[2px] border-[#0D0D0D] shadow-[2px_2px_0_0_#0D0D0D]">
              COMPONENT · 062
            </span>
            <span className="text-[0.68rem] font-mono font-bold tracking-[0.18em] uppercase text-[#0D0D0D]/70">
              VERLET · {zeroG ? "ZERO-G" : "1.0G"}
            </span>
          </div>

          <h2 className="text-[clamp(1.75rem,1.4rem+2vw,2.75rem)] font-[900] leading-[0.98] tracking-[-0.03em] mb-1.5 text-[#0D0D0D] uppercase">
            {title}
          </h2>
          <h3 className="text-[clamp(0.95rem,0.85rem+0.6vw,1.2rem)] font-extrabold tracking-[0.12em] mb-4 text-[#C85A32] uppercase">
            {subtitle}
          </h3>
          <p className="text-[clamp(0.88rem,0.82rem+0.35vw,1rem)] leading-[1.58] text-[#0D0D0D]/90 font-medium mb-6">
            {body}
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={disabled}
              onClick={triggerShockwave}
              className="px-3.5 py-2 text-[0.72rem] font-black tracking-[0.18em] uppercase bg-[#C85A32] text-[#FFFDF7] border-[2px] border-[#0D0D0D] shadow-[3px_3px_0_0_#0D0D0D] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D0D0D]"
            >
              SHOCKWAVE ({impulses})
            </button>
            <button
              type="button"
              disabled={disabled}
              aria-pressed={zeroG}
              onClick={() => setZeroG((g) => !g)}
              className={`px-3.5 py-2 text-[0.72rem] font-black tracking-[0.18em] uppercase border-[2px] border-[#0D0D0D] shadow-[3px_3px_0_0_#0D0D0D] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C85A32] ${
                zeroG ? "bg-[#0D0D0D] text-[#EAE8E3]" : "bg-[#EAE8E3] text-[#0D0D0D] hover:bg-[#DDD8CE]"
              }`}
            >
              {zeroG ? "GRAVITY: OFF" : "GRAVITY: ON"}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

export default COMP_062_NeoBrutalCard;
