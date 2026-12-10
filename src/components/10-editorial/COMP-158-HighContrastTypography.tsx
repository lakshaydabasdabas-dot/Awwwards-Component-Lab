import * as React from 'react';

/**
 * COMP-158 — High Contrast Typography
 *
 * Swiss Ivory (#f5f3ee) / Vermilion (#ff3b00) high-contrast typography system.
 * Canvas 2D reactive ribbon underline that curves and distorts under cursor
 * movement, SVG <feTurbulence> displacement filter for living glyph edges,
 * and variable-width clamp optical typography. Mounts fully interactive at frame 0.
 *
 * Palette (bespoke, zero showcase dark-lime cloning):
 *   bg:     #f5f3ee (Swiss Ivory) / #141210 (Inverse Obsidian)
 *   ink:    #1a1a1a (near-black)
 *   accent: #ff3b00 (Vermilion)
 *
 * @owner sub_6_w3
 * @category 10-editorial
 */

interface COMP158Props {
  className?: string;
  /** Intensity of the reactive underline distortion (0-2). */
  intensity?: number;
  /** Speed of ambient idle animation. */
  speed?: number;
}

// <----INSERT YOUR TYPOGRAPHY / COPY----->
export function COMP158_HighContrastTypography({
  className = '',
  intensity = 1.0,
  speed = 1.0,
}: COMP158Props = {}): React.ReactElement {
  const sectionRef = React.useRef<HTMLElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const filterId = React.useId().replace(/:/g, '');

  const [warpActive, setWarpActive] = React.useState<boolean>(true);
  const [inverted, setInverted] = React.useState<boolean>(false);
  const [waveAmp, setWaveAmp] = React.useState<number>(intensity);

  const waveAmpRef = React.useRef(waveAmp);
  const speedRef = React.useRef(speed);
  const invertedRef = React.useRef(inverted);

  React.useEffect(() => {
    setWaveAmp(intensity);
  }, [intensity]);
  React.useEffect(() => {
    waveAmpRef.current = waveAmp;
  }, [waveAmp]);
  React.useEffect(() => {
    speedRef.current = speed;
  }, [speed]);
  React.useEffect(() => {
    invertedRef.current = inverted;
  }, [inverted]);

  const [reducedMotion, setReducedMotion] = React.useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );
  const reducedRef = React.useRef(reducedMotion);
  React.useEffect(() => {
    reducedRef.current = reducedMotion;
  }, [reducedMotion]);

  React.useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    const section = sectionRef.current;
    if (!canvas || !section) return undefined;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return undefined;

    let disposed = false;
    let rafId = 0;
    let width = 800;
    let height = 600;
    let time = 0;
    let mouseX = 0;
    let mouseY = 0;
    let targetMouseX = 0;
    let targetMouseY = 0;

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

    const handleMove = (e: PointerEvent | TouchEvent) => {
      const cx = 'touches' in e && e.touches.length > 0 ? e.touches[0].clientX : (e as PointerEvent).clientX;
      const cy = 'touches' in e && e.touches.length > 0 ? e.touches[0].clientY : (e as PointerEvent).clientY;
      const rect = section.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      targetMouseX = Math.max(-1, Math.min(1, ((cx - rect.left) / rect.width - 0.5) * 2));
      targetMouseY = Math.max(-1, Math.min(1, -((cy - rect.top) / rect.height - 0.5) * 2));
    };
    const handleLeave = () => {
      targetMouseX = 0;
      targetMouseY = 0;
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      const step = 0.14;
      if (e.key === 'ArrowLeft') targetMouseX = Math.max(-1, targetMouseX - step);
      if (e.key === 'ArrowRight') targetMouseX = Math.min(1, targetMouseX + step);
      if (e.key === 'ArrowUp') targetMouseY = Math.min(1, targetMouseY + step);
      if (e.key === 'ArrowDown') targetMouseY = Math.max(-1, targetMouseY - step);
    };

    section.addEventListener('pointermove', handleMove as EventListener, { passive: true });
    section.addEventListener('touchmove', handleMove as EventListener, { passive: true });
    section.addEventListener('pointerleave', handleLeave);
    section.addEventListener('keydown', handleKeyDown as EventListener);

    const draw = () => {
      if (disposed) return;
      if (!reducedRef.current) {
        time += 0.018 * speedRef.current;
      }
      mouseX += (targetMouseX - mouseX) * 0.19;
      mouseY += (targetMouseY - mouseY) * 0.19;

      const isDark = invertedRef.current;
      const amp = waveAmpRef.current;
      ctx.fillStyle = isDark ? '#141210' : '#f5f3ee';
      ctx.fillRect(0, 0, width, height);

      // Subtle architectural baseline grid
      ctx.strokeStyle = isDark ? 'rgba(245, 243, 238, 0.07)' : 'rgba(26, 26, 26, 0.06)';
      ctx.lineWidth = 1;
      for (let i = 1; i <= 5; i++) {
        const gy = (height / 6) * i;
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(width, gy);
        ctx.stroke();
      }

      // Reactive vermilion ribbon positioned cleanly below hero typography
      const ribbonY = height * 0.61;
      const segments = 64;
      const grad = ctx.createLinearGradient(0, ribbonY - 40, width, ribbonY + 40);
      grad.addColorStop(0, '#d93200');
      grad.addColorStop(0.5, '#ff4d1a');
      grad.addColorStop(1, '#d93200');

      ctx.beginPath();
      for (let i = 0; i <= segments; i++) {
        const t = i / segments;
        const x = t * width;
        const crest =
          (Math.sin(t * Math.PI * 3.5 + time * 1.9) * 16 +
            Math.cos(t * Math.PI * 6 - time * 1.3) * 7 +
            mouseX * 22 * Math.sin(t * Math.PI) +
            mouseY * 18 * Math.cos(t * Math.PI * 2)) *
          amp;
        const y = ribbonY + crest;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      for (let i = segments; i >= 0; i--) {
        const t = i / segments;
        const x = t * width;
        const trough =
          (Math.sin(t * Math.PI * 3.5 + time * 1.9 + 0.55) * 12 +
            mouseY * 14 * Math.sin(t * Math.PI)) *
          amp;
        ctx.lineTo(x, ribbonY + 14 + trough);
      }
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();

      // Secondary hairline resonance curve
      ctx.beginPath();
      for (let i = 0; i <= segments; i++) {
        const t = i / segments;
        const x = t * width;
        const y =
          ribbonY -
          16 +
          Math.sin(t * Math.PI * 4 - time * 1.4 + mouseX * 1.5) * 9 * amp;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = isDark ? 'rgba(255, 92, 43, 0.5)' : 'rgba(217, 50, 0, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Ambient cursor-reactive ink grain dots
      ctx.fillStyle = isDark ? '#f5f3ee' : '#1a1a1a';
      const cxCursor = width * (0.5 + mouseX * 0.35);
      const cyCursor = height * (0.5 - mouseY * 0.35);
      for (let i = 0; i < 84; i++) {
        const px = (((i * 0.61803398) % 1) + Math.sin(i * 1.7 + time * 0.4) * 0.025) * width;
        const py = (((i * 0.38196601) % 1) + Math.cos(i * 1.3 + time * 0.35) * 0.025) * height;
        const dist = Math.hypot(px - cxCursor, py - cyCursor);
        const proximity = Math.max(0, 1 - dist / 240);
        const radius = (1.1 + proximity * 2.2) * Math.max(0.4, Math.min(1.5, amp));
        ctx.globalAlpha = 0.14 + proximity * 0.45;
        ctx.beginPath();
        ctx.arc(px, py, radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      if (!reducedRef.current) {
        rafId = requestAnimationFrame(draw);
      }
    };

    rafId = requestAnimationFrame(draw);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener('resize', resize);
      section.removeEventListener('pointermove', handleMove as EventListener);
      section.removeEventListener('touchmove', handleMove as EventListener);
      section.removeEventListener('pointerleave', handleLeave);
      section.removeEventListener('keydown', handleKeyDown as EventListener);
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      className={[
        'relative w-full min-h-[680px] md:h-[80vh] overflow-hidden rounded-3xl border shadow-2xl transition-colors duration-300 flex flex-col',
        inverted
          ? 'bg-[#141210] text-[#f5f3ee] border-white/15'
          : 'bg-[#f5f3ee] text-[#1a1a1a] border-[#d9d5cf]',
        className,
      ]
        .join(' ')
        .trim()}
      data-preview-ready="true"
      role="region"
      aria-label="High contrast typography system with reactive canvas underline"
      aria-roledescription="interactive typography visual"
      tabIndex={0}
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full block z-0 pointer-events-auto"
        aria-hidden="true"
      />

      {/* Scoped SVG turbulence filter for optional organic glyph edge displacement */}
      <svg className="sr-only" aria-hidden="true">
        <defs>
          <filter id={filterId} x="-10%" y="-10%" width="120%" height="120%">
            <feTurbulence type="turbulence" baseFrequency="0.014" numOctaves="2" result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="4.5" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>
      </svg>

      <div className="relative z-10 flex-1 w-full mx-auto max-w-[1280px] p-6 sm:p-10 md:p-14 flex flex-col justify-between pointer-events-none">
        <div
          className={`flex flex-wrap items-center justify-between gap-4 border-b pb-4 ${
            inverted ? 'border-white/15' : 'border-black/15'
          }`}
        >
          <span className="text-xs font-mono font-bold tracking-[0.26em] uppercase text-[#ff3b00]">
            10 · EDITORIAL · HIGH CONTRAST
          </span>
          <span
            className={`text-xs font-mono uppercase tracking-widest ${
              inverted ? 'text-[#f5f3ee]/75' : 'text-[#1a1a1a]/75'
            }`}
          >
            SWISS IVORY · VERMILION · FETURBULENCE
          </span>
        </div>

        {/* Hero typography cleanly above reactive underline zone */}
        <div className="mt-4 mb-auto pt-4 sm:pt-8 text-center">
          <h1
            className={`m-0 font-black uppercase leading-[0.9] transition-all ${
              inverted ? 'text-[#f5f3ee]' : 'text-[#1a1a1a]'
            }`}
            style={{
              fontSize: 'clamp(2.75rem, 8.8vw, 6.25rem)',
              letterSpacing: '-0.05em',
              filter: warpActive ? `url(#${filterId})` : undefined,
            }}
          >
            HIGH <span className="text-[#ff3b00]">CONTRAST</span>
          </h1>
          <p className="mt-4 text-xs sm:text-sm font-mono font-bold tracking-[0.24em] uppercase text-[#ff3b00]">
            OPTICAL SCALE · REACTIVE CANVAS RIBBON
          </p>
        </div>

        {/* Bottom editorial colophon + interactive controls cleanly below ribbon */}
        <div className="flex flex-col lg:flex-row items-stretch lg:items-end justify-between gap-4 pt-12">
          <p
            className={`m-0 max-w-xl text-xs sm:text-sm leading-relaxed px-4 py-3 border backdrop-blur-md ${
              inverted
                ? 'bg-[#141210]/85 border-white/15 text-[#f5f3ee]/90'
                : 'bg-[#f5f3ee]/90 border-black/15 text-[#2b2623]'
            }`}
          >
            Variable-width clamp typography paired with a cursor-reactive Vermilion ribbon and
            real-time SVG <code className="font-mono font-bold">&lt;feTurbulence&gt;</code> edge displacement.
          </p>

          <div
            className={`pointer-events-auto flex flex-wrap items-center gap-3 border px-4 py-3 backdrop-blur-md ${
              inverted ? 'bg-[#141210]/90 border-white/15' : 'bg-[#f5f3ee]/92 border-black/15'
            }`}
          >
            <div className="flex items-center gap-2">
              <label
                htmlFor="comp158-amp"
                className="text-[11px] font-mono font-bold uppercase tracking-wider"
              >
                Ribbon
              </label>
              <input
                id="comp158-amp"
                type="range"
                min="0.2"
                max="1.8"
                step="0.1"
                value={waveAmp}
                onChange={(e) => setWaveAmp(parseFloat(e.target.value))}
                className="w-20 cursor-pointer"
                style={{ accentColor: '#ff3b00' }}
              />
            </div>

            <button
              type="button"
              onClick={() => setWarpActive((w) => !w)}
              aria-pressed={warpActive}
              className={`px-3 py-1.5 text-[11px] font-mono font-bold uppercase tracking-wider border transition-colors cursor-pointer ${
                warpActive
                  ? 'border-[#ff3b00] bg-[#ff3b00] text-[#f5f3ee]'
                  : inverted
                  ? 'border-white/25 bg-transparent text-[#f5f3ee] hover:border-[#ff3b00]'
                  : 'border-[#1a1a1a]/30 bg-transparent text-[#1a1a1a] hover:border-[#ff3b00]'
              }`}
            >
              {warpActive ? 'Warp: On' : 'Warp: Off'}
            </button>

            <button
              type="button"
              onClick={() => setInverted((v) => !v)}
              aria-pressed={inverted}
              className={`px-3 py-1.5 text-[11px] font-mono font-bold uppercase tracking-wider border transition-colors cursor-pointer ${
                inverted
                  ? 'border-[#f5f3ee] bg-[#f5f3ee] text-[#141210]'
                  : 'border-[#1a1a1a] bg-[#1a1a1a] text-[#f5f3ee]'
              }`}
            >
              {inverted ? 'Obsidian' : 'Ivory'}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

export default COMP158_HighContrastTypography;
