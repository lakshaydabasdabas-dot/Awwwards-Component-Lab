/**
 * COMP-054 — GeometricPlayCard
 * Tier-2 Creative Technologist & Senior UI Engineer `sub_3_w3` (Expressive Type & Grid Architect)
 *
 * Playful geometric interfaces — Bauhaus Cream `#FFFDF7` / Cobalt `#2563EB`.
 * Full-stage Canvas 2D magnetic particle choreography + verlet connections
 * visible across the Bauhaus playground surrounding the interactive card.
 * Zero-prop standalone mount. Full ARIA. prefers-reduced-motion aware.
 */
import {
  useRef,
  useEffect,
  useState,
  type ReactElement,
} from "react";

type Props = {
  className?: string;
  title?: string;
  label?: string;
};

type VerletPoint = {
  x: number;
  y: number;
  ox: number;
  oy: number;
  vx: number;
  vy: number;
  pinned: boolean;
};

type VerletEdge = {
  p1: number;
  p2: number;
  length: number;
};

// <----INSERT YOUR CARD DESIGN----->
const PHYSICS_MODES = [
  { id: 1, name: "Elastic Web", gravity: 0.04, attract: 1.4, desc: "Spring lattice weaves gently toward pointer gravity." },
  { id: 2, name: "Zero-G Orbit", gravity: 0.0, attract: 2.2, desc: "Weightless Bauhaus constellation orbits pointer field." },
  { id: 3, name: "Magnetic Repel", gravity: 0.02, attract: -2.0, desc: "Pointer parts the verlet mesh like charged cobalt nodes." },
] as const;

// <----INSERT YOUR CARD DESIGN----->
export function COMP_054_GeometricPlayCard({
  className = "",
  title = "PLAY",
  label = "GEOMETRIC INTERFACE",
}: Props): ReactElement {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [modeIdx, setModeIdx] = useState(0);
  const modeRef = useRef(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    modeRef.current = modeIdx;
  }, [modeIdx]);

  useEffect(() => {
    const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mql.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);

  // --- Full-stage Canvas 2D verlet particle mesh ---
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    // <----INSERT YOUR CARD DESIGN----->
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let disposed = false;
    let rafId = 0;
    let width = 1;
    let height = 1;

    const cols = reducedMotion ? 7 : 12;
    const rows = reducedMotion ? 5 : 8;
    const points: VerletPoint[] = [];
    const edges: VerletEdge[] = [];

    const idx = (c: number, r: number) => r * cols + c;

    const initGrid = (w: number, h: number) => {
      points.length = 0;
      edges.length = 0;
      const spacingX = w / (cols - 1);
      const spacingY = h / (rows - 1);

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = c * spacingX;
          const y = r * spacingY;
          points.push({
            x,
            y,
            ox: x,
            oy: y,
            vx: 0,
            vy: 0,
            pinned: r === 0 || r === rows - 1 || c === 0 || c === cols - 1,
          });
        }
      }

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const i = idx(c, r);
          if (c + 1 < cols) edges.push({ p1: i, p2: idx(c + 1, r), length: spacingX });
          if (r + 1 < rows) edges.push({ p1: i, p2: idx(c, r + 1), length: spacingY });
        }
      }
    };

    const resize = () => {
      if (disposed) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      width = rect.width || 1;
      height = rect.height || 1;
      canvas.width = Math.ceil(width * dpr);
      canvas.height = Math.ceil(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      initGrid(width, height);
    };

    resize();
    window.addEventListener("resize", resize);

    const mouse = { x: width * 0.5, y: height * 0.5, active: false };
    const onPointerMove = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouse.x = event.clientX - rect.left;
      mouse.y = event.clientY - rect.top;
      mouse.active = true;
    };
    const onPointerLeave = () => {
      mouse.active = false;
    };

    const section = sectionRef.current;
    section?.addEventListener("pointermove", onPointerMove, { passive: true });
    section?.addEventListener("pointerleave", onPointerLeave);

    const animate = (time: number) => {
      if (disposed) return;
      const mode = PHYSICS_MODES[modeRef.current];
      const t = time / 1000;

      if (!reducedMotion) {
        for (const p of points) {
          if (p.pinned) continue;
          p.vx *= 0.91;
          p.vy *= 0.91;
          p.vy += mode.gravity;
          // Gentle ambient harmonic drift + anchor spring back toward home grid position
          p.vx += Math.sin(t * 1.4 + p.oy * 0.02) * 0.055;
          p.vy += Math.cos(t * 1.1 + p.ox * 0.02) * 0.045;
          p.vx += (p.ox - p.x) * 0.015;
          p.vy += (p.oy - p.y) * 0.015;
          p.x += p.vx;
          p.y += p.vy;
        }

        if (mouse.active) {
          for (const p of points) {
            if (p.pinned) continue;
            const dx = mouse.x - p.x;
            const dy = mouse.y - p.y;
            const dist = Math.hypot(dx, dy);
            if (dist < 220 && dist > 0.5) {
              const force = ((220 - dist) / 220) * mode.attract;
              p.vx += (dx / dist) * force;
              p.vy += (dy / dist) * force;
            }
          }
        }

        for (let iter = 0; iter < 4; iter++) {
          for (const e of edges) {
            const p1 = points[e.p1];
            const p2 = points[e.p2];
            const dx = p2.x - p1.x;
            const dy = p2.y - p1.y;
            const dist = Math.hypot(dx, dy);
            if (dist < 0.001) continue;
            const diff = (dist - e.length) / dist;
            const offsetX = dx * diff * 0.45;
            const offsetY = dy * diff * 0.45;
            if (!p1.pinned) {
              p1.x += offsetX;
              p1.y += offsetY;
            }
            if (!p2.pinned) {
              p2.x -= offsetX;
              p2.y -= offsetY;
            }
          }
        }
      }

      ctx.clearRect(0, 0, width, height);

      // Draw Verlet grid connections across entire stage
      ctx.strokeStyle = "rgba(37, 99, 235, 0.28)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (const e of edges) {
        const p1 = points[e.p1];
        const p2 = points[e.p2];
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
      }
      ctx.stroke();

      // Draw interactive cobalt nodes
      for (const p of points) {
        const dist = mouse.active ? Math.hypot(mouse.x - p.x, mouse.y - p.y) : 999;
        const pulse = Math.sin((time / 1000) * 2.5 + p.ox * 0.02) * 0.5 + 0.5;
        const radius = p.pinned ? 2.5 : 2.2 + pulse * 2.2;
        const alpha = dist < 200 ? 0.85 : 0.42;
        ctx.fillStyle = `rgba(37, 99, 235, ${alpha})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!reducedMotion) {
        rafId = requestAnimationFrame(animate);
      }
    };

    animate(performance.now());

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      section?.removeEventListener("pointermove", onPointerMove);
      section?.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("resize", resize);
    };
  }, [reducedMotion]);

  const currentMode = PHYSICS_MODES[modeIdx];

  return (
    <section
      ref={sectionRef}
      className={[
        "relative w-full min-h-[680px] flex flex-col items-center justify-center p-6 sm:p-12 overflow-hidden bg-[#fffdf7] text-[#1a1817]",
        className,
      ]
        .join(" ")
        .trim()}
      role="region"
      aria-label="Playful geometric card — canvas verlet particle mesh with magnetic pointer"
      tabIndex={0}
    >
      {/* Geometric Bauhaus backdrop rings */}
      <svg
        className="absolute inset-0 w-full h-full z-0 pointer-events-none opacity-45"
        preserveAspectRatio="xMidYMid slice"
        viewBox="0 0 1200 680"
        aria-hidden="true"
      >
        <circle cx="600" cy="340" r="290" fill="#2563eb" opacity="0.06" />
        <circle cx="600" cy="340" r="280" fill="none" stroke="#2563eb" strokeWidth="1.5" opacity="0.25" />
        <circle cx="600" cy="340" r="190" fill="none" stroke="#2563eb" strokeWidth="1.5" opacity="0.2" strokeDasharray="6 8" />
      </svg>

      {/* Full-stage Canvas verlet mesh clearly visible around card */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full z-0 block"
        aria-hidden="true"
      />

      {/* Centered compact card face leaving generous surrounding mesh stage */}
      <div
        className="relative z-10 w-full max-w-md rounded-[28px] border-2 border-[#2563eb]/30 bg-[#fffdf7]/90 shadow-[0_28px_60px_-15px_rgba(37,99,235,0.16)] p-8 sm:p-10 backdrop-blur-sm"
        aria-roledescription="card"
      >
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2.5">
            <div className="w-3 h-3 rounded-full bg-[#2563eb]" aria-hidden="true" />
            <div className="w-3 h-3 rounded-full bg-[#2563eb]/50" aria-hidden="true" />
            <div className="w-3 h-3 rounded-full bg-[#2563eb]/25" aria-hidden="true" />
          </div>
          <span className="text-[11px] font-mono font-bold uppercase tracking-widest text-[#2563eb]">
            {label}
          </span>
        </div>

        <h3
          className="font-sans text-[clamp(2.25rem,5vw,3.25rem)] font-black tracking-tighter leading-none text-[#1a1817] mb-3"
          aria-live="polite"
        >
          {title}
        </h3>

        <p className="font-sans text-sm sm:text-base leading-relaxed text-[#4b453f] mb-5">
          {currentMode.desc}
        </p>

        <div className="mb-4 text-xs font-mono uppercase tracking-wider text-[#2563eb] font-semibold">
          Mode 0{currentMode.id} · {currentMode.name}
        </div>

        <div className="flex items-center gap-3">
          {PHYSICS_MODES.map((m, idx) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setModeIdx(idx)}
              aria-pressed={modeIdx === idx}
              className={`w-11 h-11 rounded-full border-2 font-bold text-xs uppercase transition-all duration-200 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#2563eb]/40 ${
                modeIdx === idx
                  ? "bg-[#2563eb] border-[#2563eb] text-white shadow-[0_6px_16px_rgba(37,99,235,0.35)]"
                  : "bg-white border-[#2563eb]/40 text-[#2563eb] hover:border-[#2563eb]"
              }`}
              aria-label={`Select physics mode ${m.name}`}
            >
              {m.id}
            </button>
          ))}
        </div>
      </div>

      <div
        className="relative z-10 mt-8 text-[11px] font-mono text-[#2563eb]/75 tracking-widest uppercase text-center pointer-events-none"
        aria-hidden="true"
      >
        Canvas 2D · Verlet Mesh · Magnetic Particles · Bauhaus Geometry
      </div>
    </section>
  );
}

export default COMP_054_GeometricPlayCard;
