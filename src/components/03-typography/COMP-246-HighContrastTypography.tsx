import * as React from 'react';

/**
 * COMP-246 — High-Contrast Typography
 * Stark noir/ivory optical kinetics with full-stage reactive Canvas 2D
 * glyph particles, optical rule lines, polarity inversion toggle,
 * keyboard navigation, and prefers-reduced-motion support.
 */

interface HighContrastTypographyProps {
  headline?: string;
  subhead?: string;
  invert?: boolean;
  className?: string;
}

const DEFAULT_HEADLINE = 'HIGH CONTRAST';
const DEFAULT_SUBHEAD = 'Optical typography at the edge of legibility.';
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/+-*';

function randomChar() {
  return LETTERS[Math.floor(Math.random() * LETTERS.length)];
}

// <----INSERT YOUR TYPOGRAPHY / COPY----->
export function HighContrastTypography({
  headline = DEFAULT_HEADLINE,
  subhead = DEFAULT_SUBHEAD,
  invert: invertProp = false,
  className = '',
}: HighContrastTypographyProps) {
  const [reducedMotion, setReducedMotion] = React.useState(false);
  const [sceneState, setSceneState] = React.useState<'idle' | 'loading' | 'empty' | 'error'>('idle');
  const [inverted, setInverted] = React.useState(invertProp);
  const [glitch, setGlitch] = React.useState(false);

  const containerRef = React.useRef<HTMLElement | null>(null);
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const pointerRef = React.useRef({ x: -9999, y: -9999 });
  const invertedRef = React.useRef(inverted);
  invertedRef.current = inverted;

  React.useEffect(() => {
    setInverted(invertProp);
  }, [invertProp]);

  React.useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Full-stage responsive Canvas 2D optical glyph & axis field
  React.useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return undefined;
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let disposed = false;
    let raf: number | null = null;
    let width = Math.max(container.clientWidth, 1);
    let height = Math.max(container.clientHeight, 1);

    const resize = () => {
      width = Math.max(container.clientWidth, 1);
      height = Math.max(container.clientHeight, 1);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(container);
    window.addEventListener('resize', resize);

    const particles: Array<{ x: number; y: number; vx: number; vy: number; alpha: number; char: string }> = [];
    const count = 48;
    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.6,
        vy: -0.4 - Math.random() * 0.9,
        alpha: 0.16 + Math.random() * 0.34,
        char: randomChar(),
      });
    }

    const renderFrame = () => {
      if (disposed) return;
      ctx.clearRect(0, 0, width, height);

      const ink = invertedRef.current ? '#0a0a0a' : '#f8f8f6';
      ctx.strokeStyle = ink;
      ctx.fillStyle = ink;

      // Crisp optical calibration crosshair & margin rules
      ctx.globalAlpha = 0.09;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(width * 0.5, 0);
      ctx.lineTo(width * 0.5, height);
      ctx.moveTo(0, height * 0.5);
      ctx.lineTo(width, height * 0.5);
      ctx.stroke();

      // Kinetic floating optical glyphs
      ctx.font = '700 13px "IBM Plex Mono", ui-monospace, monospace';
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'center';

      const mx = pointerRef.current.x;
      const my = pointerRef.current.y;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (!reducedMotion && sceneState === 'idle') {
          p.x += p.vx;
          p.y += p.vy;

          const dx = p.x - mx;
          const dy = p.y - my;
          const dist = Math.hypot(dx, dy);
          if (dist < 140 && dist > 1) {
            const push = (1 - dist / 140) * 2.2;
            p.x += (dx / dist) * push;
            p.y += (dy / dist) * push;
          }

          if (p.y < -20) {
            p.y = height + 20;
            p.x = Math.random() * width;
            p.char = randomChar();
          }
          if (p.x < -20) p.x = width + 20;
          if (p.x > width + 20) p.x = -20;
        }

        ctx.globalAlpha = p.alpha;
        ctx.fillText(p.char, p.x, p.y);
      }

      ctx.globalAlpha = 1;

      if (!reducedMotion && !disposed) {
        raf = requestAnimationFrame(renderFrame);
      }
    };

    renderFrame();

    return () => {
      disposed = true;
      if (raf !== null) cancelAnimationFrame(raf);
      ro?.disconnect();
      window.removeEventListener('resize', resize);
    };
  }, [reducedMotion, sceneState]);

  const handlePointerMove = React.useCallback((e: React.PointerEvent<HTMLElement>) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    pointerRef.current.x = e.clientX - rect.left;
    pointerRef.current.y = e.clientY - rect.top;
  }, []);

  const handlePointerLeave = React.useCallback(() => {
    pointerRef.current.x = -9999;
    pointerRef.current.y = -9999;
  }, []);

  const handleKeyDown = React.useCallback((e: React.KeyboardEvent<HTMLElement>) => {
    if (e.key === '1') setSceneState('idle');
    if (e.key === '2') setSceneState('loading');
    if (e.key === '3') setSceneState('empty');
    if (e.key === '4') setSceneState('error');
    if (e.key === 'g' || e.key === 'G') setGlitch((g) => !g);
    if (e.key === 'i' || e.key === 'I') setInverted((v) => !v);
  }, []);

  const bg = inverted ? '#f7f5f0' : '#050505';
  const fg = inverted ? '#0a0a0a' : '#fafafa';

  const stateLabels = [
    { key: 'idle', label: '01 LIVE' },
    { key: 'loading', label: '02 LOAD' },
    { key: 'empty', label: '03 VOID' },
    { key: 'error', label: '04 FAULT' },
  ] as const;

  const stateText =
    sceneState === 'loading'
      ? 'CALIBRATING OPTICS…'
      : sceneState === 'empty'
        ? 'NULL GLYPH BUFFER'
        : sceneState === 'error'
          ? 'CONTRAST FAULT — PRESS 1 OR 01 LIVE'
          : null;

  return (
    <section
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="region"
      aria-label="High-contrast typography"
      aria-live="polite"
      className={`relative w-full min-h-[680px] flex flex-col justify-between overflow-hidden transition-colors duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-current ${className}`}
      style={{ backgroundColor: bg, color: fg }}
    >
      {/* Full-bleed high-contrast Canvas 2D glyph field */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full z-0 block" aria-hidden="true" />

      {/* Top optical strip */}
      <header className="relative z-10 pointer-events-none flex items-center justify-between px-6 md:px-12 pt-7 pb-4 border-b border-current/15 font-mono text-[11px] tracking-[0.25em] uppercase">
        <span>Optical Scale // 21:1 Luminance</span>
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => setInverted((v) => !v)}
            aria-pressed={inverted}
            className="px-3 py-1 border border-current/40 hover:border-current text-[10px] tracking-[0.2em] uppercase transition-colors"
          >
            Invert [I]
          </button>
          <button
            type="button"
            onClick={() => setGlitch((g) => !g)}
            aria-pressed={glitch}
            className="px-3 py-1 border border-current/40 hover:border-current text-[10px] tracking-[0.2em] uppercase transition-colors"
          >
            Contrast [G]
          </button>
        </div>
      </header>

      {/* Center stark display headline */}
      <div className="relative z-10 pointer-events-none flex-1 flex flex-col items-center justify-center px-6 md:px-12 py-12 text-center">
        <h1
          className="text-[clamp(2.75rem,10vw,8.25rem)] font-black tracking-tighter leading-[0.92] uppercase select-none max-w-full break-words transition-transform duration-200"
          style={{
            color: fg,
            transform: glitch ? 'skewX(-6deg) scale(1.02)' : 'none',
            textShadow: glitch
              ? inverted
                ? '4px 0 0 rgba(0,0,0,0.35), -4px 0 0 rgba(0,0,0,0.18)'
                : '4px 0 0 rgba(255,255,255,0.45), -4px 0 0 rgba(255,255,255,0.2)'
              : 'none',
          }}
        >
          {headline}
        </h1>

        <p className="mt-6 text-[clamp(0.8rem,1.4vw,1.05rem)] tracking-[0.28em] uppercase font-medium opacity-80 max-w-2xl">
          {subhead}
        </p>

        {/* Visible labeled optical state switcher */}
        <div className="pointer-events-auto mt-10 flex flex-wrap items-center justify-center gap-3 border-t border-current/25 pt-6">
          {stateLabels.map((item) => {
            const active = sceneState === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setSceneState(item.key)}
                aria-pressed={active}
                className="px-3.5 py-2 font-mono text-[11px] tracking-[0.2em] uppercase border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current cursor-pointer"
                style={{
                  borderColor: active ? fg : 'currentColor',
                  backgroundColor: active ? fg : 'transparent',
                  color: active ? bg : fg,
                  opacity: active ? 1 : 0.72,
                }}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {stateText && (
          <div className="mt-6 px-4 py-2 border border-current/40 font-mono text-xs tracking-widest uppercase">
            {stateText}
          </div>
        )}
      </div>

      {/* Bottom edge telemetry */}
      <footer className="relative z-10 pointer-events-none flex items-center justify-between px-6 md:px-12 py-4 border-t border-current/15 font-mono text-[10px] tracking-[0.22em] uppercase opacity-75">
        <span>Polarity: {inverted ? 'Paper / Ink' : 'Noir / Chalk'}</span>
        <span>{reducedMotion ? 'Static glyphs' : 'Live cursor repulsion'}</span>
      </footer>
    </section>
  );
}

HighContrastTypography.displayName = 'COMP-246 HighContrastTypography';

export default HighContrastTypography;
