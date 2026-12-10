import React, { useRef, useEffect, useState } from 'react';

/**
 * COMP-178-HighContrastFooter
 * Tier-2 Creative Technologist • sub_6_w6 • Form Matrix & Step Flow Builder
 *
 * High-contrast typography footer. Swiss Ivory/Vermilion studio world
 * (#F5F3EE / #FF3B00). Canvas 2D variable-width kinetic background specimen
 * with stark Vermilion architectural border frame and pointer-repulsion glyphs.
 * Mounts interactive at frame 0 — zero WebGL, zero external assets.
 *
 * Palette:
 *   bg:      #F5F3EE (Swiss Ivory)
 *   ink:     #111111
 *   accent:  #FF3B00 (Vermilion)
 */

interface COMP178Props {
  className?: string;
  headline?: string;
  deck?: string;
  reducedMotion?: boolean;
}

// <----INSERT YOUR FOOTER CONTENT----->
export function COMP178HighContrastFooter({
  className = '',
  headline = 'High Contrast Typography',
  deck = 'Variable-width optical editorial type within a stark frame',
  reducedMotion = false,
}: COMP178Props): React.ReactElement | null {
  const footerRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);

  const [invertFrame, setInvertFrame] = useState(false);
  const [showSpecimen, setShowSpecimen] = useState(false);
  const invertRef = useRef(invertFrame);
  invertRef.current = invertFrame;

  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const reduced = reducedMotion || prefersReduced;

  useEffect(() => {
    const canvas = canvasRef.current;
    const footer = footerRef.current;
    if (!canvas || !footer || typeof window === 'undefined') return undefined;

    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let disposed = false;
    let width = 0;
    let height = 0;
    const pointer = { x: -1000, y: -1000 };

    type Glyph = {
      x: number;
      y: number;
      vx: number;
      vy: number;
      baseX: number;
      baseY: number;
      char: string;
      size: number;
      phase: number;
    };

    const glyphs: Glyph[] = [];

    const initGlyphs = () => {
      glyphs.length = 0;
      const text = 'CONTRAST • SYSTEM';
      const fontSize = Math.max(28, Math.min(width * 0.068, 78));
      ctx.font = `900 ${fontSize}px ui-sans-serif, system-ui, sans-serif`;

      const charWidths = Array.from(text).map((ch) => ctx.measureText(ch).width);
      const spacing = fontSize * 0.04;
      const totalWidth = charWidths.reduce((acc, w) => acc + w + spacing, -spacing);
      let cursorX = (width - totalWidth) / 2;
      const startY = height * 0.78;

      Array.from(text).forEach((char, idx) => {
        const w = charWidths[idx];
        const cx = cursorX + w / 2;
        glyphs.push({
          x: cx,
          y: startY,
          vx: 0,
          vy: 0,
          baseX: cx,
          baseY: startY,
          char,
          size: fontSize,
          phase: idx * 0.35,
        });
        cursorX += w + spacing;
      });
    };

    const resize = () => {
      if (disposed) return;
      const rect = footer.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      initGlyphs();
    };

    resize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(footer);
    window.addEventListener('resize', resize);

    const handlePointerMove = (e: PointerEvent) => {
      const rect = footer.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
    };
    const handlePointerLeave = () => {
      pointer.x = -1000;
      pointer.y = -1000;
    };
    footer.addEventListener('pointermove', handlePointerMove, { passive: true });
    footer.addEventListener('pointerleave', handlePointerLeave);

    let time = 0;
    const draw = () => {
      if (disposed) return;
      if (!reduced) time += 0.025;

      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = '#f5f3ee';
      ctx.fillRect(0, 0, width, height);

      // Subtle architectural baseline rules behind kinetic glyphs
      ctx.strokeStyle = 'rgba(17, 17, 17, 0.07)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 96; x < width; x += 96) {
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, height);
      }
      ctx.stroke();

      const px = pointer.x;
      const py = pointer.y;
      const boost = invertRef.current ? 1.8 : 1;

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (const g of glyphs) {
        if (!reduced) {
          g.vx += (g.baseX - g.x) * 0.08;
          g.vy += (g.baseY - g.y) * 0.08;

          if (px >= 0) {
            const pdx = g.x - px;
            const pdy = g.y - py;
            const pdist = Math.hypot(pdx, pdy);
            if (pdist < 170 && pdist > 0.01) {
              const force = (170 - pdist) / 170;
              g.vx += (pdx / pdist) * force * 3.5 * boost;
              g.vy += (pdy / pdist) * force * 3.5 * boost;
            }
          }
          g.vx *= 0.86;
          g.vy *= 0.86;
          g.x += g.vx;
          g.y += g.vy;
        }

        const tilt = reduced ? 0 : Math.sin(time + g.phase) * 0.03 * boost;

        // Kinetic Vermilion offset shadow
        ctx.save();
        ctx.translate(g.x + 4 * boost, g.y + 4 * boost);
        ctx.rotate(tilt);
        ctx.fillStyle = 'rgba(255, 59, 0, 0.28)';
        ctx.font = `900 ${g.size}px ui-sans-serif, system-ui, sans-serif`;
        ctx.fillText(g.char, 0, 0);
        ctx.restore();

        // Main editorial ink silhouette
        ctx.save();
        ctx.translate(g.x, g.y);
        ctx.rotate(tilt * 0.7);
        ctx.fillStyle = 'rgba(17, 17, 17, 0.14)';
        ctx.font = `900 ${g.size}px ui-sans-serif, system-ui, sans-serif`;
        ctx.fillText(g.char, 0, 0);
        ctx.restore();
      }

      if (!reduced) {
        rafRef.current = requestAnimationFrame(draw);
      }
    };

    draw();

    return () => {
      disposed = true;
      ro?.disconnect();
      window.removeEventListener('resize', resize);
      footer.removeEventListener('pointermove', handlePointerMove);
      footer.removeEventListener('pointerleave', handlePointerLeave);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [reduced]);

  return (
    <footer
      ref={footerRef}
      className={`
        relative w-full min-h-[760px] flex flex-col justify-between overflow-hidden bg-[#f5f3ee] text-[#111111]
        ${className}
      `}
      aria-label="Footer — high-contrast typography"
    >
      {/* Canvas 2D optical typography — pointer-reactive */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full block z-0 pointer-events-auto"
        aria-hidden="true"
      />

      {/* Stark high-contrast outer frame — thick Vermilion & Ink borders */}
      <div className="absolute inset-0 z-10 pointer-events-none" aria-hidden="true">
        <div
          className={[
            'absolute inset-0 border-[8px] transition-colors',
            invertFrame ? 'border-[#111111]' : 'border-[#ff3b00]',
          ].join(' ')}
        />
        <div
          className={[
            'absolute inset-[14px] border-[2px] transition-colors',
            invertFrame ? 'border-[#ff3b00]' : 'border-[#111111]',
          ].join(' ')}
        />
      </div>

      <div className="relative z-20 pointer-events-none flex-1 flex flex-col justify-between w-full mx-auto max-w-[1380px] px-8 py-16 md:px-14 md:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* Column 1: Massive high-contrast headline */}
          <div className="pointer-events-auto lg:col-span-7 min-w-0">
            <span className="inline-block rounded-none bg-[#ff3b00] px-4 py-1.5 text-[#111111] text-xs font-black tracking-[0.18em] uppercase mb-6 border-2 border-[#111111]">
              Category 12 • Footers
            </span>
            <h2
              className="text-[clamp(2.6rem,6vw,5.25rem)] font-black tracking-[-0.045em] leading-[0.86] mb-7 text-[#111111] -skew-x-6 origin-bottom-left"
            >
              {headline}
            </h2>
            <p className="text-[clamp(1.05rem,1.6vw,1.35rem)] leading-relaxed text-[#111111] max-w-[46ch] font-semibold">
              {deck}
            </p>
          </div>

          {/* Column 2: Contrast swatch module */}
          <div className="pointer-events-auto lg:col-span-5 min-w-0">
            <div className="border-[3px] border-[#111111] bg-[#ff3b00] p-8 sm:p-10 shadow-[10px_10px_0_0_#111111]">
              <h3 className="text-[clamp(1.2rem,2.2vw,1.65rem)] font-black tracking-tight uppercase mb-4 leading-tight text-[#111111]">
                Contrast
                <br />
                System
              </h3>
              <p className="text-[#111111] leading-relaxed text-sm md:text-base mb-7 font-medium">
                Stark Vermilion against Swiss Ivory. Pointer-reactive optical
                kinetic specimen glyphs across viewports.
              </p>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => setShowSpecimen((s) => !s)}
                  aria-expanded={showSpecimen}
                  className="inline-flex items-center gap-2 rounded bg-[#111111] px-5 py-3 text-xs font-black uppercase tracking-wider text-[#f5f3ee] transition-colors hover:bg-[#f5f3ee] hover:text-[#111111] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-2 focus-visible:ring-offset-[#ff3b00]"
                >
                  {showSpecimen ? 'Hide Specimen' : 'Specimen'}
                </button>
                <button
                  type="button"
                  onClick={() => setInvertFrame((v) => !v)}
                  aria-pressed={invertFrame}
                  className="inline-flex items-center gap-2 rounded border-2 border-[#111111] bg-transparent px-5 py-3 text-xs font-black uppercase tracking-wider text-[#111111] transition-colors hover:bg-[#111111] hover:text-[#f5f3ee] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-2 focus-visible:ring-offset-[#ff3b00]"
                >
                  {invertFrame ? 'Reset Frame' : 'Invert Frame'}
                </button>
              </div>
              {showSpecimen && (
                <div className="mt-5 pt-4 border-t-2 border-[#111111]/30 text-xs font-mono text-[#111111] flex flex-wrap justify-between gap-2">
                  <span>WCAG Contrast: 15.8:1 (#111 / #F5F3EE)</span>
                  <span>Glyphs: Spring Repulsion</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Bottom stark divider */}
        <div className="pointer-events-auto mt-16 border-t-[3px] border-[#111111] pt-8 bg-[#f5f3ee]/82 backdrop-blur-sm px-4 py-4 flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="text-sm text-[#111111]/85 leading-relaxed font-semibold max-w-[48ch]">
            © 2026 Contrast Studio. High-contrast editorial systems.
          </div>
          <nav className="flex gap-8 text-sm text-[#111111] font-black tracking-tight" aria-label="Footer links">
            {['Studio', 'Archive', 'Contact'].map((label) => (
              <a
                key={label}
                href={`#${label.toLowerCase()}`}
                onClick={(e) => e.preventDefault()}
                className="hover:text-[#c92e00] transition-colors focus-visible:outline-none focus-visible:underline focus-visible:decoration-[3px] focus-visible:underline-offset-4 focus-visible:decoration-[#ff3b00]"
              >
                {label}
              </a>
            ))}
          </nav>
        </div>
      </div>
    </footer>
  );
}

export default COMP178HighContrastFooter;
