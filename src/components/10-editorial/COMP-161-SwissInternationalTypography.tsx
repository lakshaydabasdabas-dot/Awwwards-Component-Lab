import * as React from 'react';

/**
 * COMP-161 — Swiss International Typography
 *
 * Swiss Ivory (#f5f3ee) / Vermilion (#ff3b00) International Typographic Style
 * system. 12-column asymmetric grid, flush-left ragged-right composition,
 * variable-width clamp typography with optical sizing, and a reactive Canvas 2D
 * particle grid that responds to cursor. Mounts fully interactive at frame 0 —
 * no loading states.
 *
 * Palette (bespoke, zero showcase dark-lime cloning):
 *   bg:     #f5f3ee (Swiss Ivory)
 *   ink:    #1a1a1a (near-black)
 *   accent: #ff3b00 (Vermilion)
 *   rule:   #d9d5cf (stone rule)
 *
 * @owner sub_6_w3
 * @category 10-editorial
 */

interface COMP161Props {
  className?: string;
  /** Particle grid density. */
  density?: number;
  /** Ambient animation speed. */
  speed?: number;
}

type OpticalPreset = 'display' | 'editorial' | 'micro';

const OPTICAL_PRESETS: Record<
  OpticalPreset,
  { label: string; weight: number; tracking: string; sample: string; scaleNote: string }
> = {
  display: {
    label: 'Display',
    weight: 900,
    tracking: '-0.04em',
    sample: 'FORM FOLLOWS GRID',
    scaleNote: 'clamp(2.5rem, 10vw, 6rem) · optical headline',
  },
  editorial: {
    label: 'Editorial',
    weight: 600,
    tracking: '-0.015em',
    sample: 'ASYMMETRIC RHYTHM',
    scaleNote: 'clamp(1.1rem, 2.2vw, 1.5rem) · reading measure 45ch',
  },
  micro: {
    label: 'Micro',
    weight: 700,
    tracking: '0.2em',
    sample: 'ZÜRICH · 12-COL · 1957',
    scaleNote: '0.75rem · tabular uppercase metadata',
  },
};

// <----INSERT YOUR TYPOGRAPHY / COPY----->
export function COMP161_SwissInternationalTypography({
  className = '',
  density = 1.0,
  speed = 1.0,
}: COMP161Props): React.ReactElement {
  const sectionRef = React.useRef<HTMLElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const animationRef = React.useRef<number>(0);

  const [showGrid, setShowGrid] = React.useState(true);
  const [preset, setPreset] = React.useState<OpticalPreset>('display');
  const [coords, setCoords] = React.useState<{ col: number; x: number; y: number }>({
    col: 4,
    x: 50,
    y: 50,
  });

  const showGridRef = React.useRef(showGrid);
  showGridRef.current = showGrid;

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
    let time = 0;
    let mouseX = 0.35;
    let mouseY = 0.45;
    let targetMouseX = 0.35;
    let targetMouseY = 0.45;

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
    };

    resize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(section);
    window.addEventListener('resize', resize);

    const handleMove = (e: PointerEvent) => {
      const rect = section.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
      targetMouseX = nx;
      targetMouseY = ny;
      const col = Math.min(12, Math.max(1, Math.floor(nx * 12) + 1));
      setCoords({ col, x: Math.round(nx * 100), y: Math.round(ny * 100) });
    };
    section.addEventListener('pointermove', handleMove);

    const draw = () => {
      if (disposed) return;
      if (!prefersReduced) {
        time += 0.012 * speed;
      }
      mouseX += (targetMouseX - mouseX) * 0.18;
      mouseY += (targetMouseY - mouseY) * 0.18;

      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = '#f5f3ee';
      ctx.fillRect(0, 0, width, height);

      const cols = 12;
      const marginX = width * 0.05;
      const usableW = width - marginX * 2;
      const gutter = usableW * 0.018;
      const colWidth = (usableW - gutter * (cols - 1)) / cols;

      if (showGridRef.current) {
        // 12-column Swiss structural guide lines
        ctx.strokeStyle = '#d9d5cf';
        ctx.lineWidth = 1;
        for (let i = 0; i < cols; i++) {
          const xLeft = marginX + i * (colWidth + gutter);
          const xRight = xLeft + colWidth;
          ctx.beginPath();
          ctx.moveTo(xLeft, 0);
          ctx.lineTo(xLeft, height);
          ctx.moveTo(xRight, 0);
          ctx.lineTo(xRight, height);
          ctx.stroke();
        }

        // Subtle baseline rhythm markers on right half only so body copy stays clean
        ctx.strokeStyle = 'rgba(200, 90, 50, 0.25)';
        ctx.lineWidth = 1;
        for (let i = 1; i <= 5; i++) {
          const y = (height / 6) * i;
          ctx.beginPath();
          ctx.moveTo(width * 0.52, y);
          ctx.lineTo(width - marginX, y);
          ctx.stroke();
        }
      }

      // Reactive crosshair at pointer
      const pxCursor = mouseX * width;
      const pyCursor = mouseY * height;
      ctx.strokeStyle = 'rgba(255, 59, 0, 0.22)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(pxCursor, 0);
      ctx.lineTo(pxCursor, height);
      ctx.moveTo(0, pyCursor);
      ctx.lineTo(width, pyCursor);
      ctx.stroke();

      // Reactive particle matrix aligned to the 12-column structure
      const rows = Math.max(4, Math.floor(7 * density));
      const colsP = Math.max(6, Math.floor(12 * density));
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < colsP; c++) {
          const px = marginX + (c / Math.max(1, colsP - 1)) * usableW;
          const py = height * 0.14 + (r / Math.max(1, rows - 1)) * height * 0.72;
          const dx = px - pxCursor;
          const dy = py - pyCursor;
          const dist = Math.hypot(dx, dy);
          const pull = Math.max(0, 1 - dist / 260);
          const waveX = prefersReduced ? 0 : Math.sin(time + c * 1.1 + r * 0.7) * 5 * pull;
          const waveY = prefersReduced ? 0 : Math.cos(time + c * 0.8 + r * 1.1) * 5 * pull;
          const pushX = dist > 1 ? (dx / dist) * pull * 10 : 0;
          const pushY = dist > 1 ? (dy / dist) * pull * 10 : 0;
          const size = 1.8 + pull * 3.2;
          const alpha = 0.22 + pull * 0.65;

          ctx.fillStyle = `rgba(255, 59, 0, ${alpha})`;
          ctx.beginPath();
          ctx.arc(px + waveX + pushX, py + waveY + pushY, size, 0, Math.PI * 2);
          ctx.fill();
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
      section.removeEventListener('pointermove', handleMove);
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [density, speed]);

  const activePreset = OPTICAL_PRESETS[preset];

  return (
    <section
      ref={sectionRef}
      className={[
        'relative w-full min-h-[680px] overflow-hidden rounded-3xl bg-[#f5f3ee] text-[#1a1a1a] border border-[#d9d5cf] shadow-2xl flex flex-col justify-between',
        className,
      ]
        .join(' ')
        .trim()}
      role="region"
      aria-label="Swiss International typography system with 12-column grid"
      aria-roledescription="interactive editorial typography"
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full block z-0 pointer-events-auto"
        aria-hidden="true"
      />

      {/* Top editorial grid composition */}
      <div className="relative z-10 pointer-events-none grid grid-cols-1 lg:grid-cols-12 gap-10 px-6 sm:px-10 pt-10 sm:pt-14 pb-8 flex-1 items-start">
        {/* Left 7 columns: Flush-left, ragged-right Swiss hero */}
        <div className="lg:col-span-7 pointer-events-auto">
          <div className="flex flex-wrap items-center gap-3 mb-5">
            <span className="inline-block px-3 py-1 bg-[#ff3b00] text-[#f5f3ee] text-xs font-black tracking-[0.2em] uppercase">
              01 // International Style
            </span>
            <span className="text-xs font-mono font-semibold tracking-wider text-[#1a1a1a]/75 uppercase">
              12-Col Asymmetric
            </span>
          </div>

          <h1
            className="text-[clamp(3rem,9vw,6.25rem)] font-black tracking-tighter text-[#1a1a1a] leading-[0.9] mb-6"
            style={{ fontVariationSettings: `'wght' 900` }}
          >
            SWISS
            <br />
            <span className="text-[#ff3b00]">ORDER</span>
          </h1>

          <p className="text-[clamp(0.95rem,1.6vw,1.125rem)] text-[#1a1a1a]/85 leading-relaxed max-w-[45ch] mb-7">
            Asymmetric layout on a rigorous 12-column grid. Flush left, ragged right.
            Variable-width clamp typography scales optically from mobile to desktop while
            the underlying point matrix tracks your cursor.
          </p>

          <div className="flex items-center gap-4">
            <div className="h-[2px] w-16 bg-[#ff3b00]" aria-hidden="true" />
            <span className="text-xs font-mono uppercase tracking-[0.18em] text-[#1a1a1a]/75">
              Col {String(coords.col).padStart(2, '0')} · X:{coords.x}% · Y:{coords.y}%
            </span>
          </div>
        </div>

        {/* Right 5 columns: Interactive Swiss Type Specimen & Grid Inspector */}
        <div className="lg:col-span-5 pointer-events-auto lg:mt-4">
          <div className="bg-[#f5f3ee]/92 backdrop-blur-sm border-2 border-[#1a1a1a] p-6 sm:p-7 shadow-[8px_8px_0_0_#ff3b00]">
            <div className="flex items-center justify-between gap-3 border-b border-[#1a1a1a]/20 pb-3 mb-5">
              <span className="text-xs font-black uppercase tracking-[0.2em] text-[#1a1a1a]">
                Specimen Inspector
              </span>
              <button
                type="button"
                onClick={() => setShowGrid((prev) => !prev)}
                className="px-3 py-1 text-xs font-bold uppercase tracking-wider border border-[#1a1a1a] bg-[#1a1a1a] text-[#f5f3ee] hover:bg-[#ff3b00] hover:border-[#ff3b00] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff3b00] focus-visible:ring-offset-2 focus-visible:ring-offset-[#f5f3ee]"
                aria-pressed={showGrid}
              >
                {showGrid ? 'Grid: On' : 'Grid: Off'}
              </button>
            </div>

            <div className="flex flex-wrap gap-2 mb-5" role="group" aria-label="Optical scale presets">
              {(Object.keys(OPTICAL_PRESETS) as OpticalPreset[]).map((key) => {
                const active = preset === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setPreset(key)}
                    aria-pressed={active}
                    className={[
                      'px-3 py-1.5 text-xs font-bold uppercase tracking-wider border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff3b00]',
                      active
                        ? 'bg-[#ff3b00] text-[#f5f3ee] border-[#ff3b00]'
                        : 'bg-transparent text-[#1a1a1a] border-[#1a1a1a]/35 hover:border-[#1a1a1a]',
                    ].join(' ')}
                  >
                    {OPTICAL_PRESETS[key].label}
                  </button>
                );
              })}
            </div>

            <div className="border-y border-[#d9d5cf] py-5 mb-4 min-h-[104px] flex flex-col justify-center">
              <p
                className="text-[#1a1a1a] leading-tight transition-all duration-300"
                style={{
                  fontWeight: activePreset.weight,
                  letterSpacing: activePreset.tracking,
                  fontSize:
                    preset === 'display'
                      ? 'clamp(1.65rem, 3vw, 2.25rem)'
                      : preset === 'editorial'
                        ? 'clamp(1.15rem, 2vw, 1.5rem)'
                        : '0.8rem',
                }}
              >
                {activePreset.sample}
              </p>
              <p className="mt-2 text-xs font-mono text-[#1a1a1a]/75">
                {activePreset.scaleNote}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3 text-xs font-mono">
              <div className="border border-[#d9d5cf] p-2.5 bg-[#f5f3ee]">
                <div className="text-[#1a1a1a]/60 uppercase text-[10px]">Weight</div>
                <div className="font-bold text-[#1a1a1a]">{activePreset.weight}</div>
              </div>
              <div className="border border-[#d9d5cf] p-2.5 bg-[#f5f3ee]">
                <div className="text-[#1a1a1a]/60 uppercase text-[10px]">Track</div>
                <div className="font-bold text-[#1a1a1a]">{activePreset.tracking}</div>
              </div>
              <div className="border border-[#d9d5cf] p-2.5 bg-[#f5f3ee]">
                <div className="text-[#1a1a1a]/60 uppercase text-[10px]">Columns</div>
                <div className="font-bold text-[#ff3b00]">12 / 12</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Swiss colophon strip */}
      <div className="relative z-10 pointer-events-auto border-t border-[#d9d5cf] bg-[#f5f3ee]/90 backdrop-blur-sm px-6 sm:px-10 py-4 flex flex-wrap items-center justify-between gap-4">
        <span className="text-xs font-bold tracking-[0.16em] text-[#1a1a1a] uppercase">
          Flush Left · Ragged Right · Clamp Typography · 12-Col Grid
        </span>
        <span className="text-xs font-mono text-[#1a1a1a]/75 uppercase">
          Move cursor to deflect grid matrix
        </span>
      </div>
    </section>
  );
}

export default COMP161_SwissInternationalTypography;
