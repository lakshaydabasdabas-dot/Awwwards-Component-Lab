import * as React from 'react';

/**
 * COMP-162 — Neo-Brutalism
 *
 * Mineral Stone (#eae8e3) / Copper (#c85a32) neo-brutalist system. Canvas 2D
 * verlet cloth simulation that can be clicked or dragged to "rip", thick hard
 * borders, hard drop shadows, skewed composition, high-contrast block typography.
 * Mounts fully interactive at frame 0 — no loading states.
 *
 * Palette (bespoke, zero showcase dark-lime cloning):
 *   bg:     #eae8e3 (Mineral Stone)
 *   ink:    #1a1a1a (near-black)
 *   accent: #c85a32 (Aperture copper)
 *   shadow: rgba(26,26,26,0.5)
 *
 * @owner sub_6_w3
 * @category 10-editorial
 */

interface COMP162Props {
  className?: string;
  /** Cloth resolution (grid size). */
  resolution?: number;
  /** Rip strength on click. */
  ripStrength?: number;
}

class VerletPoint {
  x: number;
  y: number;
  oldX: number;
  oldY: number;
  pinned = false;

  constructor(x: number, y: number, pinned = false) {
    this.x = x;
    this.y = y;
    this.oldX = x;
    this.oldY = y;
    this.pinned = pinned;
  }

  update(windX: number) {
    if (this.pinned) return;
    const vx = (this.x - this.oldX) * 0.988;
    const vy = (this.y - this.oldY) * 0.988;
    this.oldX = this.x;
    this.oldY = this.y;
    this.x += vx + windX;
    this.y += vy + 0.16; // gravity
  }

  constrain(w: number, h: number) {
    if (this.pinned) return;
    if (this.x < 4) {
      this.x = 4;
      this.oldX = this.x;
    }
    if (this.x > w - 4) {
      this.x = w - 4;
      this.oldX = this.x;
    }
    if (this.y < 4) {
      this.y = 4;
      this.oldY = this.y;
    }
    if (this.y > h - 4) {
      this.y = h - 4;
      this.oldY = this.y;
    }
  }
}

class DistanceConstraint {
  p1: VerletPoint;
  p2: VerletPoint;
  distance: number;
  torn = false;

  constructor(p1: VerletPoint, p2: VerletPoint) {
    this.p1 = p1;
    this.p2 = p2;
    this.distance = Math.hypot(p1.x - p2.x, p1.y - p2.y);
  }

  resolve() {
    if (this.torn) return;
    const dx = this.p2.x - this.p1.x;
    const dy = this.p2.y - this.p1.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 0.0001) return;
    const diff = (this.distance - dist) / dist;
    const offsetX = dx * diff * 0.5;
    const offsetY = dy * diff * 0.5;
    if (!this.p1.pinned) {
      this.p1.x -= offsetX;
      this.p1.y -= offsetY;
    }
    if (!this.p2.pinned) {
      this.p2.x += offsetX;
      this.p2.y += offsetY;
    }
  }
}

// <----INSERT YOUR TYPOGRAPHY / COPY----->
export function COMP162_NeoBrutalism({
  className = '',
  resolution = 20,
  ripStrength = 34,
}: COMP162Props): React.ReactElement {
  const sectionRef = React.useRef<HTMLElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const animationRef = React.useRef<number>(0);

  const [integrity, setIntegrity] = React.useState(100);
  const [resetTick, setResetTick] = React.useState(0);
  const gustRef = React.useRef(0);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    const section = sectionRef.current;
    if (!canvas || !section) return undefined;

    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let disposed = false;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = 0;
    let height = 0;
    let dragging = false;
    let time = 0;
    const points: VerletPoint[][] = [];
    const constraints: DistanceConstraint[] = [];

    const initCloth = () => {
      points.length = 0;
      constraints.length = 0;
      if (width <= 0 || height <= 0) return;

      const padX = Math.max(24, width * 0.06);
      const padTop = 28;
      const clothW = Math.max(120, width - padX * 2);
      const clothH = Math.max(140, height * 0.68);
      const cols = Math.max(8, resolution);
      const rows = Math.max(6, Math.round(resolution * 0.6));
      const spacingX = clothW / cols;
      const spacingY = clothH / rows;

      for (let r = 0; r <= rows; r++) {
        const row: VerletPoint[] = [];
        for (let c = 0; c <= cols; c++) {
          const isPinned = r === 0 && (c === 0 || c === cols || c % 2 === 0);
          row.push(new VerletPoint(padX + c * spacingX, padTop + r * spacingY, isPinned));
        }
        points.push(row);
      }

      for (let r = 0; r <= rows; r++) {
        for (let c = 0; c <= cols; c++) {
          const p = points[r][c];
          if (c < cols) constraints.push(new DistanceConstraint(p, points[r][c + 1]));
          if (r < rows) constraints.push(new DistanceConstraint(p, points[r + 1][c]));
        }
      }
      setIntegrity(100);
    };

    const resize = () => {
      if (disposed) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = section.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      initCloth();
    };

    resize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(section);
    window.addEventListener('resize', resize);

    const tearAt = (cx: number, cy: number) => {
      let tornCount = 0;
      for (const con of constraints) {
        if (con.torn) {
          tornCount++;
          continue;
        }
        const mx = (con.p1.x + con.p2.x) * 0.5;
        const my = (con.p1.y + con.p2.y) * 0.5;
        const d = Math.hypot(mx - cx, my - cy);
        if (d < ripStrength) {
          con.torn = true;
          tornCount++;
        }
      }
      for (const row of points) {
        for (const p of row) {
          if (p.pinned) continue;
          const d = Math.hypot(p.x - cx, p.y - cy);
          if (d < ripStrength * 1.4 && d > 0.01) {
            const push = (1 - d / (ripStrength * 1.4)) * 8;
            p.x += ((p.x - cx) / d) * push;
            p.y += ((p.y - cy) / d) * push;
          }
        }
      }
      if (constraints.length > 0) {
        const pct = Math.max(0, Math.round(((constraints.length - tornCount) / constraints.length) * 100));
        setIntegrity(pct);
      }
    };

    const handleDown = (e: PointerEvent) => {
      dragging = true;
      const rect = canvas.getBoundingClientRect();
      tearAt(e.clientX - rect.left, e.clientY - rect.top);
    };

    const handleMove = (e: PointerEvent) => {
      if (!dragging) return;
      const rect = canvas.getBoundingClientRect();
      tearAt(e.clientX - rect.left, e.clientY - rect.top);
    };

    const handleUp = () => {
      dragging = false;
    };

    canvas.addEventListener('pointerdown', handleDown);
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);

    const draw = () => {
      if (disposed) return;
      if (!prefersReduced) {
        time += 0.025;
        const wind = Math.sin(time * 0.8) * 0.06 + gustRef.current;
        gustRef.current *= 0.92;

        for (const row of points) {
          for (const p of row) {
            p.update(wind);
            p.constrain(width, height - 12);
          }
        }
        for (let s = 0; s < 5; s++) {
          for (const con of constraints) con.resolve();
        }
      }

      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = '#eae8e3';
      ctx.fillRect(0, 0, width, height);

      // Subtle architectural grid under cloth
      ctx.strokeStyle = 'rgba(26, 26, 26, 0.07)';
      ctx.lineWidth = 1;
      for (let x = 0; x < width; x += 48) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 0; y < height; y += 48) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      // Draw cloth links
      ctx.strokeStyle = '#1a1a1a';
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'square';
      ctx.beginPath();
      for (const con of constraints) {
        if (con.torn) continue;
        ctx.moveTo(con.p1.x, con.p1.y);
        ctx.lineTo(con.p2.x, con.p2.y);
      }
      ctx.stroke();

      // Draw pinned anchors and Verlet nodes
      for (const row of points) {
        for (const p of row) {
          ctx.fillStyle = p.pinned ? '#1a1a1a' : '#c85a32';
          const r = p.pinned ? 5 : 3;
          ctx.fillRect(p.x - r, p.y - r, r * 2, r * 2);
        }
      }

      if (!prefersReduced) {
        animationRef.current = requestAnimationFrame(draw);
      }
    };

    draw();

    return () => {
      disposed = true;
      ro?.disconnect();
      window.removeEventListener('resize', resize);
      canvas.removeEventListener('pointerdown', handleDown);
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [resolution, ripStrength, resetTick]);

  return (
    <section
      ref={sectionRef}
      className={[
        'relative w-full min-h-[680px] overflow-hidden rounded-none bg-[#eae8e3] text-[#1a1a1a] border-[8px] border-[#1a1a1a] shadow-[12px_12px_0_0_rgba(26,26,26,0.5)] flex flex-col justify-between',
        className,
      ]
        .join(' ')
        .trim()}
      role="region"
      aria-label="Neo-brutalist verlet cloth with click-to-rip interaction"
      aria-roledescription="interactive neo-brutalist visual"
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full block z-0 pointer-events-auto cursor-crosshair"
        aria-hidden="true"
      />

      {/* Top brutalist telemetry bar */}
      <div className="relative z-10 pointer-events-none p-5 sm:p-8 flex flex-wrap items-start justify-between gap-4">
        <div className="pointer-events-auto inline-flex flex-wrap items-center gap-3 bg-[#eae8e3] border-[4px] border-[#1a1a1a] px-4 py-2 shadow-[6px_6px_0_0_#1a1a1a]">
          <span className="bg-[#1a1a1a] text-[#eae8e3] px-2.5 py-0.5 text-xs font-black tracking-widest uppercase">
            SPECIMEN // 162
          </span>
          <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#1a1a1a]">
            Mesh Integrity: <span className="text-[#c85a32]">{integrity}%</span>
          </span>
        </div>

        <div className="pointer-events-auto flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => {
              gustRef.current = 1.8;
            }}
            className="px-4 py-2 bg-[#eae8e3] text-[#1a1a1a] font-black text-xs uppercase tracking-wider border-[3px] border-[#1a1a1a] shadow-[4px_4px_0_0_#1a1a1a] hover:bg-[#c85a32] hover:text-[#eae8e3] active:translate-x-[2px] active:translate-y-[2px] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c85a32]"
          >
            Wind Gust
          </button>
          <button
            type="button"
            onClick={() => setResetTick((t) => t + 1)}
            className="px-4 py-2 bg-[#c85a32] text-[#eae8e3] font-black text-xs uppercase tracking-wider border-[3px] border-[#1a1a1a] shadow-[4px_4px_0_0_#1a1a1a] hover:bg-[#1a1a1a] active:translate-x-[2px] active:translate-y-[2px] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1a1a1a]"
          >
            Re-Stitch Cloth
          </button>
        </div>
      </div>

      {/* Bottom row: rip prompt + skewed brutalist card */}
      <div className="relative z-10 pointer-events-none p-5 sm:p-8 flex flex-col md:flex-row items-start md:items-end justify-between gap-6">
        <div className="pointer-events-auto">
          <span className="inline-block px-4 py-2 bg-[#c85a32] text-[#1a1a1a] font-black text-xs tracking-wider uppercase border-[3px] border-[#1a1a1a] shadow-[5px_5px_0_0_#1a1a1a]">
            Click or Drag Cloth to Rip · Verlet Physics
          </span>
        </div>

        <div className="pointer-events-auto w-full sm:w-[360px] p-7 bg-[#eae8e3] border-[6px] border-[#1a1a1a] shadow-[10px_10px_0_0_rgba(26,26,26,0.75)] md:rotate-[-2deg] hover:rotate-0 transition-transform duration-300">
          <span
            className="inline-block px-3 py-1 bg-[#1a1a1a] text-[#eae8e3] font-black text-xs tracking-wider uppercase mb-4"
            style={{ fontVariationSettings: `'wght' 950` }}
          >
            Neo-Brutalism
          </span>
          <h2
            className="text-[clamp(1.75rem,4vw,2.5rem)] font-black text-[#1a1a1a] leading-none mb-3"
            style={{ fontVariationSettings: `'wght' 900` }}
          >
            Hard
            <br />
            Edges
          </h2>
          <p className="text-[clamp(0.9rem,1.4vw,1rem)] text-[#1a1a1a]/90 leading-relaxed font-medium">
            Thick borders. Hard shadows. Skewed composition. Click or drag directly
            across the live Verlet grid above to tear open structural constraints.
          </p>
        </div>
      </div>
    </section>
  );
}

export default COMP162_NeoBrutalism;
