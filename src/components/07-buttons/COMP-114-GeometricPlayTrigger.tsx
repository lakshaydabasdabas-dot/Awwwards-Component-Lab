import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

/**
 * COMP-114 — GeometricPlayTrigger
 * Category: 07-buttons · Playful geometric interfaces
 *
 * Playful geometric art-directed world — vibrant primaries over warm cream
 * (#FFFDF7 / #2563EB / #FF3B00 / #F59E0B). Full-stage reactive Canvas 2D spring
 * playground with crisp zero-gradient geometric nodes (high FPS, zero CPU bloat),
 * zero React state updates in RAF, and unoccluded canvas geometry.
 */

interface COMP_114_Props {
  label?: string;
  onPress?: () => void;
  className?: string;
}

interface Cell {
  x: number;
  y: number;
  ox: number;
  oy: number;
  vx: number;
  vy: number;
  radius: number;
  baseRadius: number;
  color: string;
}

const COLS = 8;
const ROWS = 5;
// <----INSERT YOUR BUTTON / CTA DESIGN----->
const PALETTE = ['#2563EB', '#FF3B00', '#F59E0B', '#10B981', '#C85A32', '#6366F1'];

// <----INSERT YOUR BUTTON / CTA DESIGN----->
const PLAY_MODES = [
  { id: 'attract', label: 'Attract', sign: 1 },
  { id: 'repel', label: 'Repel', sign: -1 },
] as const;

// <----INSERT YOUR BUTTON / CTA DESIGN----->
export function COMP_114_GeometricPlayTrigger({
  label = 'PLAY',
  onPress,
  className = '',
}: COMP_114_Props = {}) {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const onPressRef = useRef(onPress);
  const mouseRef = useRef({ x: -9999, y: -9999 });
  const scatterRef = useRef(0);
  const modeSignRef = useRef(1);
  const reducedRef = useRef(false);

  const [isPressed, setIsPressed] = useState(false);
  const [modeIdx, setModeIdx] = useState(0);
  const [playCount, setPlayCount] = useState(0);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    onPressRef.current = onPress;
  }, [onPress]);

  useEffect(() => {
    modeSignRef.current = PLAY_MODES[modeIdx].sign;
  }, [modeIdx]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      reducedRef.current = mq.matches;
      setPrefersReducedMotion(mq.matches);
    };
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  // Stage-wide Canvas 2D spring grid — initialized once, zero setState in RAF.
  useEffect(() => {
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    if (!section || !canvas) return;
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let disposed = false;
    let rafId = 0;
    let width = Math.max(360, section.clientWidth);
    let height = Math.max(480, section.clientHeight);
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const cells: Cell[] = [];
    const buildGrid = (w: number, h: number) => {
      cells.length = 0;
      const cellW = w / COLS;
      const cellH = h / ROWS;
      const rBase = Math.min(cellW, cellH) * 0.24;
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const ox = c * cellW + cellW / 2;
          const oy = r * cellH + cellH / 2;
          cells.push({
            x: ox,
            y: oy,
            ox,
            oy,
            vx: 0,
            vy: 0,
            radius: rBase,
            baseRadius: rBase,
            color: PALETTE[(r * COLS + c) % PALETTE.length],
          });
        }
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
      buildGrid(width, height);
    };
    resize();

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(section);
    window.addEventListener('resize', resize);

    const animate = () => {
      if (disposed) return;

      if (!reducedRef.current) {
        if (scatterRef.current > 0.1) {
          for (const cell of cells) {
            const ang = Math.random() * Math.PI * 2;
            const spd = (4 + Math.random() * 8) * scatterRef.current;
            cell.vx += Math.cos(ang) * spd;
            cell.vy += Math.sin(ang) * spd;
          }
          scatterRef.current = 0;
        }

        for (const cell of cells) {
          cell.vx += (cell.ox - cell.x) * 0.11;
          cell.vy += (cell.oy - cell.y) * 0.11;

          const mdx = mouseRef.current.x - cell.x;
          const mdy = mouseRef.current.y - cell.y;
          const dist = Math.hypot(mdx, mdy);
          let targetR = cell.baseRadius;
          if (dist < 170 && dist > 1) {
            const force = (170 - dist) / 170;
            cell.vx += (mdx / dist) * force * 2.4 * modeSignRef.current;
            cell.vy += (mdy / dist) * force * 2.4 * modeSignRef.current;
            targetR = cell.baseRadius * (1 + force * 0.45);
          }

          cell.vx *= 0.86;
          cell.vy *= 0.86;
          cell.x += cell.vx;
          cell.y += cell.vy;
          cell.radius += (targetR - cell.radius) * 0.18;
        }
      }

      ctx.clearRect(0, 0, width, height);

      // Connecting elastic chords
      ctx.lineWidth = 1.4;
      for (let i = 0; i < cells.length; i++) {
        const a = cells[i];
        for (let j = i + 1; j < cells.length; j++) {
          const b = cells[j];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < 130) {
            ctx.strokeStyle = `rgba(17, 24, 39, ${(0.16 * (1 - d / 130)).toFixed(2)})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }

      // Crisp colorful geometric circles
      for (const cell of cells) {
        ctx.globalAlpha = 0.84;
        ctx.fillStyle = cell.color;
        ctx.beginPath();
        ctx.arc(cell.x, cell.y, cell.radius, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = 0.25;
        ctx.strokeStyle = '#111827';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      if (!reducedRef.current) {
        rafId = requestAnimationFrame(animate);
      }
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener('resize', resize);
    };
  }, [prefersReducedMotion]);

  const handlePress = useCallback(() => {
    scatterRef.current = 1.2;
    setIsPressed(true);
    setPlayCount((c) => c + 1);
    onPressRef.current?.();
  }, []);

  const handleRelease = useCallback(() => {
    setIsPressed(false);
  }, []);

  return (
    <section
      ref={sectionRef}
      onPointerMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        mouseRef.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
      }}
      onPointerLeave={() => {
        mouseRef.current = { x: -9999, y: -9999 };
      }}
      className={[
        'relative w-full min-h-[680px] rounded-[2rem] overflow-hidden border-2 border-[#111827] bg-[#FFFDF7] text-[#111827] px-8 py-10 md:px-14 md:py-12 flex flex-col justify-between',
        className,
      ]
        .join(' ')
        .trim()}
      data-component="COMP-114"
      role="region"
      aria-label="Playful geometric spring trigger playground"
    >
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full z-0 block" />

      <header className="relative z-10 pointer-events-none flex flex-wrap items-center justify-between gap-4 border-b-2 border-[#111827]/15 pb-5">
        <div className="inline-flex items-center gap-3 rounded-full border-2 border-[#111827] bg-[#FFFDF7] px-4 py-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#FF3B00]" aria-hidden="true" />
          <span className="font-mono text-xs font-bold uppercase tracking-[0.18em]">
            COMP-114 · GEOMETRIC PLAYGROUND
          </span>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          {PLAY_MODES.map((m, idx) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setModeIdx(idx)}
              aria-pressed={modeIdx === idx}
              className="rounded-full border-2 border-[#111827] px-4 py-1 font-mono text-xs font-bold uppercase transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
              style={{
                backgroundColor: modeIdx === idx ? '#2563EB' : '#FFFDF7',
                color: modeIdx === idx ? '#FFFDF7' : '#111827',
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
          data-reduced-motion={prefersReducedMotion ? 'true' : 'false'}
          role="button"
          tabIndex={0}
          aria-label={label}
          aria-pressed={isPressed}
          onPointerDown={handlePress}
          onPointerUp={handleRelease}
          onPointerLeave={handleRelease}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handlePress();
            }
          }}
          onKeyUp={handleRelease}
          className="pointer-events-auto inline-flex items-center justify-center gap-3 rounded-full border-[3px] border-[#111827] bg-[#FFFDF7] px-12 py-5 cursor-pointer select-none shadow-[6px_6px_0px_#111827] transition-transform duration-150 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#2563EB]/40"
          style={{
            transform: isPressed ? 'translate(3px, 3px) scale(0.96)' : 'scale(1)',
          }}
        >
          <span
            className="h-3.5 w-3.5 rounded-full"
            style={{ backgroundColor: isPressed ? '#FF3B00' : '#2563EB' }}
            aria-hidden="true"
          />
          <span className="font-sans text-base font-black tracking-[0.2em] uppercase text-[#111827]">
            {label}
          </span>
        </div>
      </div>

      <footer className="relative z-10 pointer-events-none border-t-2 border-[#111827]/15 pt-5 flex flex-wrap items-center justify-between gap-4 text-xs font-mono">
        <span className="rounded bg-[#FFFDF7]/90 px-2.5 py-1 font-bold">
          40-node spring lattice · click PLAY to scatter
        </span>
        <span className="rounded border border-[#111827] bg-[#F59E0B] px-3 py-1 font-bold text-[#111827] tabular-nums">
          SCATTERS: {String(playCount).padStart(2, '0')}
        </span>
      </footer>
    </section>
  );
}

export default COMP_114_GeometricPlayTrigger;
