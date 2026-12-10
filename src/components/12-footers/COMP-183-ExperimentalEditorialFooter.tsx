/// <reference types="vite/client" />
import * as React from 'react';

type COMP183Props = {
  boneColor?: string;
  burgundyColor?: string;
  reducedMotion?: boolean;
};

const DEFAULT_BONE = '#F6F1E7';
const DEFAULT_BURGUNDY = '#8B2635';

interface VerletPoint {
  x: number;
  y: number;
  oldX: number;
  oldY: number;
  restX: number;
  restY: number;
  pinned: boolean;
}

interface VerletStick {
  p0: number;
  p1: number;
  length: number;
}

export function COMP183_ExperimentalEditorialFooter(props: COMP183Props = {}) {
  // <----INSERT YOUR FOOTER CONTENT----->
  const { boneColor = DEFAULT_BONE, burgundyColor = DEFAULT_BURGUNDY, reducedMotion: propReducedMotion } = props;

  const footerRef = React.useRef<HTMLElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const rafRef = React.useRef<number>(0);

  const [weaveState, setWeaveState] = React.useState<'breeze' | 'calm'>('breeze');
  const weaveRef = React.useRef<'breeze' | 'calm'>('breeze');
  const [subscribed, setSubscribed] = React.useState(false);

  const [prefersReducedMotion, setPrefersReducedMotion] = React.useState(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  React.useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const motionReduced = propReducedMotion ?? prefersReducedMotion;
  weaveRef.current = weaveState;

  React.useEffect(() => {
    const footer = footerRef.current;
    const canvas = canvasRef.current;
    if (!footer || !canvas) return;

    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let disposed = false;
    let width = Math.max(1, footer.clientWidth || 720);
    let height = Math.max(1, footer.clientHeight || 520);

    const clothCols = motionReduced ? 12 : 20;
    const clothRows = motionReduced ? 8 : 12;

    const points: VerletPoint[] = [];
    const sticks: VerletStick[] = [];

    const buildMesh = () => {
      points.length = 0;
      sticks.length = 0;
      const stepX = width / (clothCols - 1);
      const stepY = height / (clothRows - 1);

      for (let row = 0; row < clothRows; row++) {
        for (let col = 0; col < clothCols; col++) {
          const restX = col * stepX;
          const restY = row * stepY;
          const pinned = row === 0 || col === 0 || col === clothCols - 1;
          const drape = !pinned && !motionReduced
            ? Math.sin(col * 0.55) * Math.sin((row / (clothRows - 1)) * Math.PI) * 9
            : 0;
          points.push({
            x: restX + drape * 0.4,
            y: restY + drape,
            oldX: restX + drape * 0.4,
            oldY: restY + drape,
            restX,
            restY,
            pinned,
          });
        }
      }

      const idx = (r: number, c: number) => r * clothCols + c;
      for (let row = 0; row < clothRows; row++) {
        for (let col = 0; col < clothCols; col++) {
          const i = idx(row, col);
          if (col < clothCols - 1) {
            sticks.push({ p0: i, p1: idx(row, col + 1), length: stepX });
          }
          if (row < clothRows - 1) {
            sticks.push({ p0: i, p1: idx(row + 1, col), length: stepY });
          }
        }
      }
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, footer.clientWidth || canvas.clientWidth || 720);
      height = Math.max(1, footer.clientHeight || canvas.clientHeight || 520);
      canvas.width = Math.ceil(width * dpr);
      canvas.height = Math.ceil(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildMesh();
    };
    resize();

    let mouseX = width * 0.65;
    let mouseY = height * 0.4;
    let pointerActive = false;

    const onPointerMove = (event: PointerEvent) => {
      const rect = footer.getBoundingClientRect();
      mouseX = event.clientX - rect.left;
      mouseY = event.clientY - rect.top;
      pointerActive = true;
    };
    const onPointerLeave = () => {
      pointerActive = false;
    };

    footer.addEventListener('pointermove', onPointerMove);
    footer.addEventListener('pointerleave', onPointerLeave);

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(footer);
    window.addEventListener('resize', resize);

    const friction = 0.94;
    const iterations = motionReduced ? 1 : 3;
    const startTime = performance.now();

    const renderFrame = (elapsed: number) => {
      if (disposed) return;
      ctx.clearRect(0, 0, width, height);

      if (!motionReduced) {
        const windAmp = weaveRef.current === 'breeze' ? 0.35 : 0.08;
        points.forEach((p, i) => {
          if (p.pinned) return;
          const vx = (p.x - p.oldX) * friction;
          const vy = (p.y - p.oldY) * friction;
          p.oldX = p.x;
          p.oldY = p.y;

          const wave = Math.sin(elapsed * 1.4 + p.restX * 0.015 + i * 0.05) * windAmp;
          p.x += vx + (p.restX - p.x) * 0.04 + wave;
          p.y += vy + (p.restY - p.y) * 0.04 + 0.12;

          if (pointerActive) {
            const dx = mouseX - p.x;
            const dy = mouseY - p.y;
            const dist = Math.hypot(dx, dy);
            if (dist > 1 && dist < 170) {
              const force = (170 - dist) / 170;
              p.x -= (dx / dist) * force * 3.2;
              p.y -= (dy / dist) * force * 3.2;
            }
          }
        });

        for (let iter = 0; iter < iterations; iter++) {
          for (let s = 0; s < sticks.length; s++) {
            const stick = sticks[s];
            const p0 = points[stick.p0];
            const p1 = points[stick.p1];
            const dx = p1.x - p0.x;
            const dy = p1.y - p0.y;
            const dist = Math.hypot(dx, dy);
            if (dist < 0.0001) continue;
            const diff = (dist - stick.length) / dist / 2;
            const offsetX = dx * diff;
            const offsetY = dy * diff;
            if (!p0.pinned) { p0.x += offsetX; p0.y += offsetY; }
            if (!p1.pinned) { p1.x -= offsetX; p1.y -= offsetY; }
          }
        }
      }

      ctx.lineWidth = 1;
      for (let s = 0; s < sticks.length; s++) {
        const stick = sticks[s];
        const p0 = points[stick.p0];
        const p1 = points[stick.p1];
        const midX = (p0.x + p1.x) * 0.5;
        const midY = (p0.y + p1.y) * 0.5;
        const dist = pointerActive ? Math.hypot(midX - mouseX, midY - mouseY) : 999;
        const highlight = dist < 170 ? 1 - dist / 170 : 0;

        ctx.strokeStyle = burgundyColor;
        ctx.globalAlpha = 0.14 + highlight * 0.28;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
      }

      ctx.globalAlpha = 0.22;
      ctx.fillStyle = burgundyColor;
      for (let i = 0; i < points.length; i++) {
        const p = points[i];
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.pinned ? 2 : 1.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    const draw = (time: number) => {
      if (disposed) return;
      renderFrame((time - startTime) / 1000);
      if (!motionReduced) {
        rafRef.current = requestAnimationFrame(draw);
      }
    };

    renderFrame(0);
    if (!motionReduced) {
      rafRef.current = requestAnimationFrame(draw);
    }

    return () => {
      disposed = true;
      footer.removeEventListener('pointermove', onPointerMove);
      footer.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('resize', resize);
      ro?.disconnect();
      cancelAnimationFrame(rafRef.current);
    };
  }, [boneColor, burgundyColor, motionReduced]);

  return (
    <footer
      ref={footerRef}
      className="relative w-full overflow-hidden text-[#1a1a1a] font-serif border-t border-[#8B2635]/20"
      style={{ backgroundColor: boneColor }}
      role="contentinfo"
      aria-label="Site footer"
    >
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block z-0" aria-hidden="true" />

      <div className="relative z-10 px-6 md:px-12 pt-12 pb-12">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-6 mb-10 border-b border-[#8B2635]/20 text-[11px] font-sans uppercase tracking-[0.2em] text-[#574D47]">
            <span>Vol. IV · Bookcloth Verlet Grid</span>
            <button
              type="button"
              onClick={() => setWeaveState((w) => (w === 'breeze' ? 'calm' : 'breeze'))}
              className="px-3 py-1 border border-[#8B2635]/40 text-[#8B2635] hover:bg-[#8B2635] hover:text-white transition-colors cursor-pointer bg-[#F6F1E7]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B2635]"
            >
              Tension: {weaveState === 'breeze' ? 'Breeze' : 'Taut'}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-10 mb-14">
            <div className="md:col-span-5">
              <h2 className="text-5xl md:text-6xl font-extralight leading-[0.88] tracking-tighter text-[#1a1a1a] mb-5 italic">
                EDITORIAL
                <span className="block text-[clamp(2rem,5vw,3.5rem)] font-medium not-italic mt-1 leading-none" style={{ color: burgundyColor }}>
                  PRESS
                </span>
              </h2>
              <p className="text-sm md:text-base tracking-[0.06em] text-[#3f3732] font-normal leading-relaxed mb-7 max-w-[40ch]">
                A quarterly journal of visual culture, experimental typography, and independent
                publishing. Printed on uncoated paper, bound by hand.
              </p>
              <button
                type="button"
                onClick={() => setSubscribed((s) => !s)}
                className="inline-block px-7 py-3 text-white text-xs font-sans font-semibold tracking-[0.18em] uppercase cursor-pointer transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B2635] focus-visible:ring-offset-2"
                style={{ backgroundColor: subscribed ? '#1a1a1a' : burgundyColor }}
              >
                {subscribed ? 'Subscribed to Issue 04 ✓' : 'Subscribe'}
              </button>
            </div>

            <div className="md:col-span-2 space-y-4">
              <h3 className="text-xs font-sans tracking-[0.2em] uppercase text-[#1a1a1a] font-semibold">Issues</h3>
              <ul className="space-y-3 text-sm md:text-[15px] text-[#2a2320] font-normal leading-relaxed">
                <li><a href="#issue-01" onClick={(e) => e.preventDefault()} className="hover:underline underline-offset-4">Issue 01 — Structure</a></li>
                <li><a href="#issue-02" onClick={(e) => e.preventDefault()} className="hover:underline underline-offset-4">Issue 02 — Surface</a></li>
                <li><a href="#issue-03" onClick={(e) => e.preventDefault()} className="hover:underline underline-offset-4">Issue 03 — Void</a></li>
              </ul>
            </div>

            <div className="md:col-span-2 space-y-4">
              <h3 className="text-xs font-sans tracking-[0.2em] uppercase text-[#1a1a1a] font-semibold">Journal</h3>
              <ul className="space-y-3 text-sm md:text-[15px] text-[#2a2320] font-normal leading-relaxed">
                <li><a href="#essays" onClick={(e) => e.preventDefault()} className="hover:underline underline-offset-4">Essays</a></li>
                <li><a href="#notes" onClick={(e) => e.preventDefault()} className="hover:underline underline-offset-4">Field notes</a></li>
                <li><a href="#archive" onClick={(e) => e.preventDefault()} className="hover:underline underline-offset-4">Archive</a></li>
              </ul>
            </div>

            <div className="md:col-span-3 space-y-4">
              <h3 className="text-xs font-sans tracking-[0.2em] uppercase text-[#1a1a1a] font-semibold">Contact</h3>
              <ul className="space-y-3 text-sm md:text-[15px] text-[#2a2320] font-normal leading-relaxed">
                <li><a href="mailto:info@editorialpress.ch" className="hover:underline underline-offset-4">info@editorialpress.ch</a></li>
                <li><a href="#studio" onClick={(e) => e.preventDefault()} className="hover:underline underline-offset-4">Studio visit</a></li>
                <li><a href="#distribution" onClick={(e) => e.preventDefault()} className="hover:underline underline-offset-4">Stockists</a></li>
              </ul>
            </div>
          </div>

          <div className="border-t border-[#8B2635]/20 pt-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <p className="text-xs font-sans tracking-[0.16em] uppercase text-[#574D47]">
              Editorial Press © {new Date().getFullYear()} · Printed sustainably
            </p>
            <div className="flex items-center gap-6">
              <button
                type="button"
                onClick={() => window.scrollTo({ top: 0, behavior: motionReduced ? 'auto' : 'smooth' })}
                className="text-[#1a1a1a] hover:opacity-70 transition-opacity text-xs font-sans uppercase tracking-[0.14em] font-semibold cursor-pointer"
              >
                Return to top ↑
              </button>
              <a href="#colophon" onClick={(e) => e.preventDefault()} className="text-[#574D47] hover:text-[#1a1a1a] transition-colors text-xs font-sans uppercase tracking-[0.14em] font-medium">
                Colophon
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default COMP183_ExperimentalEditorialFooter;
