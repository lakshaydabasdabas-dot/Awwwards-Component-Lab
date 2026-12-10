import * as React from 'react';

/**
 * COMP-014 GeoJouet — Playful geometric interfaces hero.
 * Palette: Bauhaus Cream #FFFDF7 / Cobalt #2563EB.
 * Canvas 2D verlet particle mesh with spring constraints, magnetic cursor,
 * dynamic Delaunay-style line web, tactile micro-interactions, full keyboard ARIA.
 */

interface Point {
  x: number;
  y: number;
  oldX: number;
  oldY: number;
  ax: number;
  ay: number;
  pinned: boolean;
}

interface Constraint {
  p1: number;
  p2: number;
  length: number;
  stiffness: number;
}

const COLS = 15;
const ROWS = 9;
const SPRING_STIFFNESS = 0.24;
const DAMPING = 0.94;
const GRAVITY = 0.08;

function createGrid(cols: number, rows: number, width: number, height: number) {
  const points: Point[] = [];
  const constraints: Constraint[] = [];
  const spacingX = width / (cols - 1);
  const spacingY = height / (rows - 1);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const px = c * spacingX;
      const py = r * spacingY;
      points.push({
        x: px,
        y: py,
        oldX: px,
        oldY: py,
        ax: px,
        ay: py,
        pinned: r === 0,
      });
    }
  }

  const idx = (r: number, c: number) => r * cols + c;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (c < cols - 1) {
        constraints.push({
          p1: idx(r, c),
          p2: idx(r, c + 1),
          length: spacingX,
          stiffness: SPRING_STIFFNESS,
        });
      }
      if (r < rows - 1) {
        constraints.push({
          p1: idx(r, c),
          p2: idx(r + 1, c),
          length: spacingY,
          stiffness: SPRING_STIFFNESS,
        });
      }
      if (c < cols - 1 && r < rows - 1) {
        const diag = Math.hypot(spacingX, spacingY);
        constraints.push({
          p1: idx(r, c),
          p2: idx(r + 1, c + 1),
          length: diag,
          stiffness: SPRING_STIFFNESS * 0.5,
        });
        constraints.push({
          p1: idx(r, c + 1),
          p2: idx(r + 1, c),
          length: diag,
          stiffness: SPRING_STIFFNESS * 0.5,
        });
      }
    }
  }
  return { points, constraints };
}

function verletStep(
  points: Point[],
  constraints: Constraint[],
  mouseX: number,
  mouseY: number,
  width: number,
  height: number,
  impulse: number
) {
  for (const p of points) {
    if (p.pinned) continue;
    const vx = (p.x - p.oldX) * DAMPING;
    const vy = (p.y - p.oldY) * DAMPING;
    p.oldX = p.x;
    p.oldY = p.y;

    // Velocity damping + soft anchor recall so grid never drifts off-canvas
    p.x += vx + (p.ax - p.x) * 0.015;
    p.y += vy + GRAVITY + (p.ay - p.y) * 0.015;

    if (impulse > 0.01) {
      const dxC = p.x - width * 0.5;
      const dyC = p.y - height * 0.5;
      const distC = Math.hypot(dxC, dyC) || 1;
      p.x += (dxC / distC) * impulse * 5.5;
      p.y += (dyC / distC) * impulse * 5.5;
    }

    if (p.x < 0) {
      p.x = 0;
      p.oldX = p.x;
    }
    if (p.x > width) {
      p.x = width;
      p.oldX = p.x;
    }
    if (p.y > height) {
      p.y = height;
      p.oldY = p.y;
    }
  }

  const influence = 190;
  for (const p of points) {
    if (p.pinned) continue;
    const dx = p.x - mouseX;
    const dy = p.y - mouseY;
    const dist = Math.hypot(dx, dy);
    if (dist < influence && dist > 0) {
      const force = (1 - dist / influence) * 2.4;
      p.x += (dx / dist) * force;
      p.y += (dy / dist) * force;
    }
  }

  const iterations = 4;
  for (let it = 0; it < iterations; it++) {
    for (const con of constraints) {
      const p1 = points[con.p1];
      const p2 = points[con.p2];
      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const dist = Math.hypot(dx, dy) || 0.0001;
      const diff = (dist - con.length) / dist;
      const offsetX = dx * diff * 0.5 * con.stiffness;
      const offsetY = dy * diff * 0.5 * con.stiffness;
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

export function COMP_014_GeoJouet() {
  const containerRef = React.useRef<HTMLElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);

  const [snapCount, setSnapCount] = React.useState(0);
  const [sourceOpen, setSourceOpen] = React.useState(false);

  const mouseRef = React.useRef({ x: -9999, y: -9999, active: false });
  const impulseRef = React.useRef(0);

  const reduced = React.useMemo(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    []
  );

  // Single-init Canvas 2D verlet physics loop (pointer coords stored in ref)
  React.useEffect(() => {
    const el = containerRef.current;
    const canvas = canvasRef.current;
    if (!el || !canvas) return undefined;

    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let disposed = false;
    let rafId = 0;
    let width = el.clientWidth || 1280;
    let height = el.clientHeight || 720;
    let sim = createGrid(COLS, ROWS, width, height);

    const resize = () => {
      if (disposed) return;
      const r = el.getBoundingClientRect();
      width = r.width || el.clientWidth || 1280;
      height = r.height || el.clientHeight || 720;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      sim = createGrid(COLS, ROWS, width, height);
    };
    resize();
    window.addEventListener('resize', resize);

    const updatePointer = (clientX: number, clientY: number) => {
      const r = el.getBoundingClientRect();
      mouseRef.current.x = clientX - r.left;
      mouseRef.current.y = clientY - r.top;
      mouseRef.current.active = true;
    };

    const onPointerMove = (e: PointerEvent) => updatePointer(e.clientX, e.clientY);
    const onPointerLeave = () => {
      mouseRef.current.active = false;
    };
    const onTouchMove = (e: TouchEvent) => {
      const t = e.touches[0];
      if (t) updatePointer(t.clientX, t.clientY);
    };

    el.addEventListener('pointermove', onPointerMove, { passive: true });
    el.addEventListener('pointerleave', onPointerLeave);
    el.addEventListener('touchmove', onTouchMove, { passive: true });

    const draw = (now: number) => {
      if (disposed) return;
      ctx.fillStyle = '#FFFDF7';
      ctx.fillRect(0, 0, width, height);

      const mx = mouseRef.current.active
        ? mouseRef.current.x
        : width * (0.68 + Math.sin(now * 0.001) * 0.08);
      const my = mouseRef.current.active
        ? mouseRef.current.y
        : height * (0.48 + Math.cos(now * 0.0008) * 0.08);

      if (!reduced) {
        impulseRef.current *= 0.86;
        verletStep(sim.points, sim.constraints, mx, my, width, height, impulseRef.current);
      }

      // Draw constraint web
      ctx.save();
      ctx.beginPath();
      ctx.strokeStyle = '#2563EB';
      ctx.globalAlpha = 0.28;
      ctx.lineWidth = 1.25;
      for (const con of sim.constraints) {
        const p1 = sim.points[con.p1];
        const p2 = sim.points[con.p2];
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
      }
      ctx.stroke();
      ctx.restore();

      // Draw nodes
      for (const p of sim.points) {
        const r = p.pinned ? 3.5 : 2.3;
        ctx.beginPath();
        ctx.fillStyle = p.pinned ? '#2563EB' : '#FFFDF7';
        ctx.strokeStyle = '#2563EB';
        ctx.lineWidth = p.pinned ? 2 : 1.5;
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Highlight nearest node to active field
      let nearest: Point | null = null;
      let nearestDist = Infinity;
      for (const p of sim.points) {
        const d = Math.hypot(p.x - mx, p.y - my);
        if (d < nearestDist) {
          nearestDist = d;
          nearest = p;
        }
      }
      if (nearest && nearestDist < 160 && !nearest.pinned) {
        ctx.beginPath();
        ctx.fillStyle = 'rgba(37, 99, 235, 0.14)';
        ctx.arc(nearest.x, nearest.y, 44, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!reduced) {
        rafId = requestAnimationFrame(draw);
      }
    };
    draw(performance.now());

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      el.removeEventListener('pointermove', onPointerMove);
      el.removeEventListener('pointerleave', onPointerLeave);
      el.removeEventListener('touchmove', onTouchMove);
    };
  }, [reduced]);

  const handlePlayMesh = () => {
    impulseRef.current = 1.0;
    setSnapCount((c) => c + 1);
  };

  return (
    <section
      ref={containerRef}
      className="relative isolate w-full min-h-screen bg-[#FFFDF7] text-[#1A1A1A] overflow-hidden selection:bg-[#2563EB] selection:text-white flex items-center"
      role="region"
      aria-label="GeoJouet — playful geometric interface hero with verlet particle mesh"
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 z-0 block w-full h-full pointer-events-none"
        aria-hidden="true"
      />

      <div className="sr-only" aria-live="polite">
        GeoJouet — playful geometric hero. Bauhaus cream and cobalt verlet particle mesh. Move your cursor to pull the spring web.
      </div>

      <div className="relative z-10 w-full mx-auto max-w-5xl px-6 lg:px-12 py-16 lg:py-24 pointer-events-none">
        <div className="max-w-2xl pointer-events-auto bg-[#FFFDF7]/85 backdrop-blur-sm border border-[#2563EB]/25 p-8 sm:p-10 shadow-[10px_10px_0px_rgba(37,99,235,0.18)]">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <span className="inline-block rounded px-3 py-1 text-xs font-mono font-bold tracking-widest uppercase text-[#1D4ED8] bg-[#EFF6FF] border border-[#2563EB]/40">
              Interface as material
            </span>
            <span className="text-xs font-mono font-semibold text-[#1D4ED8] uppercase tracking-wider">
              IMPULSES: {String(snapCount).padStart(2, '0')}
            </span>
          </div>

          <h1
            className="text-[#111111] font-serif italic tracking-tighter leading-none mb-6"
            style={{
              fontSize: 'clamp(2.5rem, 6vw, 4.75rem)',
              lineHeight: 0.95,
              letterSpacing: '-0.03em',
            }}
          >
            Geometry <span className="text-[#2563EB] not-italic font-bold">behaves</span>
          </h1>

          <p className="text-base sm:text-lg text-[#3F3B36] leading-relaxed mb-8">
            A verlet-integrated particle grid with spring constraints and cross-bracing. Your cursor
            repels the mesh like a magnetic field; nodes snap back with damped spring physics. No
            images, no video — pure Canvas 2D procedural geometry at 60fps.
          </p>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handlePlayMesh}
              className="rounded-full px-7 py-3.5 text-xs sm:text-sm font-mono font-bold uppercase tracking-widest text-[#FFFDF7] bg-[#2563EB] hover:bg-[#1D4ED8] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FFFDF7]"
            >
              Play with the mesh
            </button>
            <button
              type="button"
              onClick={() => setSourceOpen((v) => !v)}
              aria-expanded={sourceOpen}
              className="rounded-full px-7 py-3.5 text-xs sm:text-sm font-mono font-bold uppercase tracking-widest text-[#1D4ED8] bg-[#FFFDF7] border border-[#2563EB] hover:bg-[#EFF6FF] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
            >
              {sourceOpen ? 'Hide physics spec' : 'View source'}
            </button>
          </div>

          {sourceOpen && (
            <pre className="mt-6 p-4 bg-[#0F172A] text-[#DBEAFE] text-xs font-mono rounded overflow-x-auto leading-relaxed">
              {`// ${COLS}x${ROWS} Verlet Truss (${COLS * ROWS} nodes)\nvx = (x - oldX) * ${DAMPING};\nx += vx + (anchorX - x) * 0.015;\n// 4-iteration spring relaxation (k = ${SPRING_STIFFNESS})`}
            </pre>
          )}
        </div>
      </div>
    </section>
  );
}

export default COMP_014_GeoJouet;
