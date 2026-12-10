import * as React from 'react';

/**
 * COMP-003 — Experimental Editorial Hero
 *
 * World: Experimental editorial — asymmetric clip-path polygon mask,
 * SVG <feTurbulence> / <feDisplacementMap> liquid distortion overlay,
 * and a full-stage reactive Canvas 2D particle mesh that ripples under
 * the pointer. Rich burgundy editorial bone palette.
 *
 * Palette: Editorial Bone #F6F1E7 / Ink #1A1715 / Burgundy #8B2635
 */

interface COMP003Props {
  className?: string;
  headline?: string;
  subhead?: string;
  ctaLabel?: string;
}

// <----INSERT YOUR CARD DESIGN----->
const EDITIONS = [
  { id: '07', label: 'Issue 07 — Feature', note: 'Typographic anatomy under liquid turbulence & pointer elasticity.' },
  { id: '08', label: 'Issue 08 — Monograph', note: 'Asymmetric polygon masks with spring-coupled 24 × 14 field.' },
  { id: '09', label: 'Issue 09 — Folio', note: 'Editorial bone paper surface tension · reduced-motion ready.' },
];

// <----INSERT YOUR TYPOGRAPHY / COPY----->
export function COMP003_ExperimentalEditorialHero({
  className = '',
  headline = 'EDITORIAL',
  subhead = 'Type as image, image as type.',
  ctaLabel = 'Read the issue',
}: COMP003Props): React.JSX.Element {
  const containerRef = React.useRef<HTMLElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const [editionIdx, setEditionIdx] = React.useState(0);
  const [issueOpen, setIssueOpen] = React.useState(false);
  const distortionRef = React.useRef(1);

  const prefersReduced = React.useMemo(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    []
  );

  React.useEffect(() => {
    distortionRef.current = issueOpen ? 1.85 : 1.0;
  }, [issueOpen, editionIdx]);

  // ---- Canvas 2D full-stage reactive particle mesh ----
  React.useEffect(() => {
    const el = containerRef.current;
    const canvas = canvasRef.current;
    if (!el || !canvas) return;

    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let disposed = false;
    let rafId = 0;

    const cols = 22;
    const rows = 13;
    let width = el.clientWidth || 1280;
    let height = el.clientHeight || 720;

    interface MeshNode {
      nx: number;
      ny: number;
      x: number;
      y: number;
      tx: number;
      ty: number;
      vx: number;
      vy: number;
    }

    const points: MeshNode[] = [];
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const nx = i / (cols - 1);
        const ny = j / (rows - 1);
        const px = nx * width;
        const py = ny * height;
        points.push({ nx, ny, x: px, y: py, tx: px, ty: py, vx: 0, vy: 0 });
      }
    }

    const resize = () => {
      if (disposed) return;
      const r = el.getBoundingClientRect();
      width = r.width || el.clientWidth || 1280;
      height = r.height || el.clientHeight || 720;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      for (const p of points) {
        p.tx = p.nx * width;
        p.ty = p.ny * height;
        if (prefersReduced) {
          p.x = p.tx;
          p.y = p.ty;
        }
      }
    };
    resize();
    window.addEventListener('resize', resize);

    let mx = width * 0.72;
    let my = height * 0.38;
    let pointerActive = false;

    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      mx = e.clientX - r.left;
      my = e.clientY - r.top;
      pointerActive = true;
    };
    const onLeave = () => {
      pointerActive = false;
    };
    el.addEventListener('pointermove', onMove, { passive: true });
    el.addEventListener('pointerleave', onLeave);

    const draw = (now: number) => {
      if (disposed) return;
      ctx.clearRect(0, 0, width, height);

      const t = prefersReduced ? 0 : now * 0.0012;
      const amp = distortionRef.current;
      const radius = Math.min(width, height) * 0.52;
      const activeX = pointerActive ? mx : width * (0.68 + Math.sin(t * 0.6) * 0.14);
      const activeY = pointerActive ? my : height * (0.4 + Math.cos(t * 0.5) * 0.12);

      const spring = 0.12;
      const friction = 0.82;

      for (let idx = 0; idx < points.length; idx++) {
        const p = points[idx];
        const waveX = prefersReduced ? 0 : Math.sin(t + p.ny * 4.5 + p.nx * 3.0) * 10 * amp;
        const waveY = prefersReduced ? 0 : Math.cos(t * 0.85 + p.nx * 5.0) * 9 * amp;
        const targetX = p.tx + waveX;
        const targetY = p.ty + waveY;

        const dx = p.x - activeX;
        const dy = p.y - activeY;
        const dist = Math.hypot(dx, dy) || 1;
        const influence = Math.max(0, 1 - dist / radius);
        const push = influence * influence * 68 * amp;

        p.vx += (targetX - p.x) * spring + (dx / dist) * push * 0.26;
        p.vy += (targetY - p.y) * spring + (dy / dist) * push * 0.26;
        p.vx *= friction;
        p.vy *= friction;
        p.x += p.vx;
        p.y += p.vy;
      }

      // Draw editorial grid curves
      ctx.lineWidth = 1.35;
      ctx.strokeStyle = pointerActive ? 'rgba(139, 38, 53, 0.42)' : 'rgba(139, 38, 53, 0.28)';
      for (let j = 0; j < rows; j++) {
        ctx.beginPath();
        for (let i = 0; i < cols; i++) {
          const p = points[j * cols + i];
          if (i === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        }
        ctx.stroke();
      }
      for (let i = 0; i < cols; i++) {
        ctx.beginPath();
        for (let j = 0; j < rows; j++) {
          const p = points[j * cols + i];
          if (j === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        }
        ctx.stroke();
      }

      // Burgundy node markers with proximity highlight
      for (const p of points) {
        const d = Math.hypot(p.x - activeX, p.y - activeY);
        const near = Math.max(0, 1 - d / (radius * 0.9));
        ctx.fillStyle = near > 0.25 ? 'rgba(139, 38, 53, 0.78)' : 'rgba(26, 23, 21, 0.28)';
        ctx.beginPath();
        ctx.arc(p.x, p.y, 1.4 + near * 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!prefersReduced) {
        rafId = requestAnimationFrame(draw);
      }
    };

    draw(performance.now());

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('resize', resize);
    };
  }, [prefersReduced]);

  const activeEdition = EDITIONS[editionIdx];

  return (
    <section
      ref={containerRef}
      className={[
        'relative isolate overflow-hidden bg-[#F6F1E7] text-[#1A1715] min-h-screen',
        'w-full flex items-center',
        className,
      ].join(' ')}
      aria-label="Hero section — Experimental editorial"
    >
      {/* Hidden SVG feTurbulence + feDisplacementMap distortion filter */}
      <svg width="0" height="0" className="absolute pointer-events-none" aria-hidden="true">
        <defs>
          <filter id="comp003-liquid" x="-10%" y="-10%" width="120%" height="120%">
            <feTurbulence
              type="turbulence"
              baseFrequency="0.008"
              numOctaves="2"
              result="noise"
              seed={2 + editionIdx}
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="noise"
              scale={issueOpen ? 10 : 3}
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>
      </svg>

      {/* Full-stage Canvas 2D reactive particle mesh */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 z-0 block w-full h-full pointer-events-none"
        aria-hidden="true"
      />

      <div className="relative z-10 w-full mx-auto max-w-[1280px] px-6 lg:px-12 py-16 lg:py-20 pointer-events-none">
        {/* Asymmetric polygon clip-path editorial frame */}
        <div
          className="pointer-events-auto relative bg-[#F6F1E7]/85 backdrop-blur-[2px] border border-[#1A1715]/30 p-8 sm:p-10 lg:p-16 shadow-[16px_16px_0px_#8B2635]"
          style={{
            clipPath: 'polygon(0% 0%, 100% 0%, 94% 100%, 4% 100%)',
            WebkitClipPath: 'polygon(0% 0%, 100% 0%, 94% 100%, 4% 100%)',
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
            <span className="inline-block border border-[#8B2635] bg-[#8B2635] text-[#F6F1E7] px-3 py-1 text-xs font-mono font-bold uppercase tracking-widest">
              {activeEdition.label}
            </span>
            <div className="flex items-center gap-2" role="tablist" aria-label="Editorial issue selector">
              {EDITIONS.map((ed, idx) => (
                <button
                  key={ed.id}
                  type="button"
                  role="tab"
                  aria-selected={editionIdx === idx}
                  onClick={() => setEditionIdx(idx)}
                  className={`px-2.5 py-1 text-xs font-mono font-bold uppercase tracking-wider border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B2635] ${
                    editionIdx === idx
                      ? 'border-[#1A1715] bg-[#1A1715] text-[#F6F1E7]'
                      : 'border-[#1A1715]/30 bg-transparent text-[#1A1715]/80 hover:border-[#8B2635] hover:text-[#8B2635]'
                  }`}
                >
                  {ed.id}
                </button>
              ))}
            </div>
          </div>

          <h1
            className={`text-[#1A1715] font-serif font-bold leading-none ${prefersReduced ? '' : 'italic'}`}
            style={{
              fontSize: 'clamp(2.6rem, 9.5vw, 8.75rem)',
              lineHeight: 0.9,
              letterSpacing: '-0.05em',
              fontFamily:
                'ui-serif, "Playfair Display", Georgia, Cambria, "Times New Roman", Times, serif',
              filter: !prefersReduced && issueOpen ? 'url(#comp003-liquid)' : undefined,
            }}
            aria-label={headline}
          >
            {headline}
          </h1>

          <p
            className="mt-6 text-[#1A1715]/85 leading-relaxed max-w-[45ch]"
            style={{ fontSize: 'clamp(1rem, 1.5vw, 1.25rem)' }}
          >
            {subhead}
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center pointer-events-auto">
          <div className="lg:col-span-6 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => setIssueOpen((v) => !v)}
              aria-expanded={issueOpen}
              className="relative inline-flex items-center gap-3 border border-[#1A1715] bg-[#F6F1E7]/90 text-[#1A1715] font-serif font-semibold px-8 py-4 text-lg transition-colors hover:bg-[#1A1715] hover:text-[#F6F1E7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B2635]"
              aria-label={ctaLabel}
            >
              {issueOpen ? 'Close colophon' : ctaLabel}
              <span
                className={`w-1.5 h-1.5 bg-[#8B2635] rotate-45 ${
                  prefersReduced ? '' : 'animate-pulse'
                }`}
                aria-hidden="true"
              />
            </button>
          </div>

          <div className="lg:col-span-6 border-l-2 border-[#8B2635] bg-[#F6F1E7]/85 backdrop-blur-sm pl-5 pr-4 py-3">
            <p className="text-[#1A1715]/85 text-xs font-mono leading-relaxed">
              {issueOpen
                ? activeEdition.note
                : 'Set in experimental editorial polygon grid · Reactive 22 × 13 particle mesh tracks pointer · SVG turbulence active.'}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

export default COMP003_ExperimentalEditorialHero;
