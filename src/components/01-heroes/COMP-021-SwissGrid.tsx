import React, { useCallback, useEffect, useRef, useState } from 'react';

export interface COMP021SwissGridProps {
  className?: string;
  title?: string;
  kicker?: string;
  body?: string;
  accent?: string;
  ink?: string;
}

interface Particle {
  x: number;
  y: number;
  oldX: number;
  oldY: number;
  restX: number;
  restY: number;
  pinned: boolean;
}

// <----INSERT YOUR TYPOGRAPHY / COPY----->
export function COMP021SwissGrid({
  className = '',
  title = 'SWISS GRID',
  kicker = 'INTERNATIONAL TYPOGRAPHIC STYLE',
  body = 'Variable-width optical editorial typography with clamp fluid scaling, set against a reactive Canvas 2D verlet particle mesh that responds to cursor, impulse, and time.',
  accent = '#FF3B00',
  ink = '#111111',
}: COMP021SwissGridProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);

  const [windOn, setWindOn] = useState(true);
  const [pulseCount, setPulseCount] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  );
  const [cursorInfo, setCursorInfo] = useState({ x: 0, y: 0 });

  const windRef = useRef(windOn);
  windRef.current = windOn;

  const impulseRef = useRef<{ x: number; y: number; power: number }>({
    x: 0.5,
    y: 0.5,
    power: 0,
  });
  const resetFlagRef = useRef(false);

  useEffect(() => {
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    setReducedMotion(mql.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  const triggerPulse = useCallback(() => {
    impulseRef.current = { x: 0.5, y: 0.48, power: 24 };
    setPulseCount((c) => c + 1);
  }, []);

  const resetMesh = useCallback(() => {
    resetFlagRef.current = true;
    setPulseCount(0);
  }, []);

  // Canvas mounts in DOM at frame 0 — Verlet cloth physics + static reduced-motion fallback.
  useEffect(() => {
    const canvas = canvasRef.current;
    const section = sectionRef.current;
    if (!canvas || !section) return;
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let disposed = false;
    const cols = 18;
    const rows = 11;
    let width = 0;
    let height = 0;
    let spacingX = 60;
    let spacingY = 60;
    const particles: Particle[] = [];

    const buildGrid = (w: number, h: number) => {
      particles.length = 0;
      spacingX = w / (cols - 1);
      spacingY = h / (rows - 1);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const px = c * spacingX;
          const py = r * spacingY;
          particles.push({
            x: px,
            y: py,
            oldX: px,
            oldY: py,
            restX: px,
            restY: py,
            pinned: r === 0,
          });
        }
      }
    };

    const resize = () => {
      const rect = section.getBoundingClientRect();
      width = Math.max(300, Math.floor(rect.width || window.innerWidth));
      height = Math.max(400, Math.floor(rect.height || window.innerHeight));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildGrid(width, height);
    };

    resize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(section);
    window.addEventListener('resize', resize);

    const get = (r: number, c: number) => particles[r * cols + c];
    const stick = (p1: Particle, p2: Particle, d: number) => {
      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const dist = Math.hypot(dx, dy) || 1;
      const diff = (dist - d) / dist;
      const offX = dx * diff * 0.48;
      const offY = dy * diff * 0.48;
      if (!p1.pinned) {
        p1.x += offX;
        p1.y += offY;
      }
      if (!p2.pinned) {
        p2.x -= offX;
        p2.y -= offY;
      }
    };

    let mx = -1000;
    let my = -1000;
    const onPointerMove = (e: PointerEvent) => {
      const r = section.getBoundingClientRect();
      mx = e.clientX - r.left;
      my = e.clientY - r.top;
      setCursorInfo({
        x: Math.round((mx / Math.max(1, width)) * 100),
        y: Math.round((my / Math.max(1, height)) * 100),
      });
    };
    const onPointerLeave = () => {
      mx = -1000;
      my = -1000;
    };
    const onPointerDown = (e: PointerEvent) => {
      if ((e.target as HTMLElement)?.closest('button, a')) return;
      const r = section.getBoundingClientRect();
      impulseRef.current = {
        x: (e.clientX - r.left) / Math.max(1, width),
        y: (e.clientY - r.top) / Math.max(1, height),
        power: 22,
      };
      setPulseCount((c) => c + 1);
    };

    section.addEventListener('pointermove', onPointerMove);
    section.addEventListener('pointerleave', onPointerLeave);
    section.addEventListener('pointerdown', onPointerDown);

    const renderMesh = () => {
      ctx.clearRect(0, 0, width, height);

      // Subtle structural diagonal grid guide
      ctx.save();
      ctx.strokeStyle = ink;
      ctx.globalAlpha = 0.05;
      ctx.lineWidth = 1;
      for (let c = 0; c < cols; c += 3) {
        ctx.beginPath();
        ctx.moveTo(c * spacingX, 0);
        ctx.lineTo(c * spacingX, height);
        ctx.stroke();
      }
      ctx.restore();

      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.35;
      ctx.globalAlpha = 0.45;
      ctx.beginPath();
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const p = get(r, c);
          if (c > 0) {
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(get(r, c - 1).x, get(r, c - 1).y);
          }
          if (r > 0) {
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(get(r - 1, c).x, get(r - 1, c).y);
          }
        }
      }
      ctx.stroke();

      ctx.fillStyle = ink;
      ctx.globalAlpha = 0.45;
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.pinned ? 2.6 : 1.9, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    if (reducedMotion) {
      renderMesh();
      return () => {
        disposed = true;
        ro?.disconnect();
        window.removeEventListener('resize', resize);
        section.removeEventListener('pointermove', onPointerMove);
        section.removeEventListener('pointerleave', onPointerLeave);
        section.removeEventListener('pointerdown', onPointerDown);
      };
    }

    const draw = (now: number) => {
      if (disposed) return;

      if (resetFlagRef.current) {
        resetFlagRef.current = false;
        buildGrid(width, height);
      }

      const t = now * 0.0016;
      const gravity = 0.18;
      const friction = 0.965;
      const windStrength = windRef.current ? 0.14 : 0;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (p.pinned) continue;
        const vx = (p.x - p.oldX) * friction;
        const vy = (p.y - p.oldY) * friction + gravity;
        p.oldX = p.x;
        p.oldY = p.y;
        const breeze = windStrength * (Math.sin(t * 1.4 + p.restY * 0.012) + 0.35);
        p.x += vx + breeze + (p.restX - p.x) * 0.004;
        p.y += vy + (p.restY - p.y) * 0.004;
      }

      // Cursor magnetic field
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (p.pinned) continue;
        const dx = p.x - mx;
        const dy = p.y - my;
        const d = Math.hypot(dx, dy);
        if (d < 165 && d > 0.01) {
          const force = (165 - d) / 165;
          p.x += (dx / d) * force * 2.1;
          p.y += (dy / d) * force * 2.1;
        }
      }

      // Radial click / button impulse
      if (impulseRef.current.power > 0.1) {
        const ix = impulseRef.current.x * width;
        const iy = impulseRef.current.y * height;
        const pwr = impulseRef.current.power;
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          if (p.pinned) continue;
          const dx = p.x - ix;
          const dy = p.y - iy;
          const d = Math.hypot(dx, dy);
          if (d < 320 && d > 0.01) {
            const f = ((320 - d) / 320) * pwr * 0.18;
            p.x += (dx / d) * f;
            p.y += (dy / d) * f;
          }
        }
        impulseRef.current.power *= 0.8;
      }

      for (let iter = 0; iter < 4; iter++) {
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const p = get(r, c);
            if (c > 0) stick(p, get(r, c - 1), spacingX);
            if (r > 0) stick(p, get(r - 1, c), spacingY);
          }
        }
        for (let c = 0; c < cols; c++) {
          const p = get(0, c);
          p.x = c * spacingX + Math.sin(t + c * 0.45) * 14;
          p.y = Math.cos(t * 0.85 + c * 0.35) * 9 + 10;
        }
      }

      renderMesh();
      rafRef.current = requestAnimationFrame(draw);
    };

    rafRef.current = requestAnimationFrame(draw);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafRef.current);
      ro?.disconnect();
      window.removeEventListener('resize', resize);
      section.removeEventListener('pointermove', onPointerMove);
      section.removeEventListener('pointerleave', onPointerLeave);
      section.removeEventListener('pointerdown', onPointerDown);
    };
  }, [accent, ink, reducedMotion]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === ' ') {
        e.preventDefault();
        triggerPulse();
      } else if (e.key.toLowerCase() === 'r') {
        resetMesh();
      }
    },
    [resetMesh, triggerPulse],
  );

  return (
    <section
      ref={sectionRef}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      className={`relative min-h-screen w-full overflow-hidden bg-[#F5F3EE] flex flex-col justify-between focus:outline-none ${className}`}
      style={{ color: ink }}
      aria-label={title}
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 z-0 w-full h-full block"
        aria-hidden="true"
      />

      {/* Foreground modular Swiss layout */}
      <div className="relative z-10 flex flex-col justify-between min-h-screen w-full px-6 py-8 md:px-14 md:py-12 pointer-events-none">
        {/* Top Swiss index bar */}
        <header
          className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b"
          style={{ borderColor: `${ink}26` }}
        >
          <div className="flex items-center gap-3 pointer-events-auto">
            <span
              className="inline-flex items-center px-3 py-1 text-[11px] font-bold tracking-[0.22em] uppercase border bg-[#F5F3EE]/90"
              style={{ borderColor: accent, color: accent }}
            >
              {kicker}
            </span>
            <span className="hidden sm:inline font-mono text-[11px] tracking-[0.18em] uppercase opacity-65">
              ZÜRICH · 1957 / 2025
            </span>
          </div>

          <div className="flex items-center gap-2 font-mono text-[11px] tracking-[0.14em] uppercase pointer-events-auto">
            <span className="px-2.5 py-1 bg-[#F5F3EE]/85 border" style={{ borderColor: `${ink}22` }}>
              MESH {String(cursorInfo.x).padStart(2, '0')},{String(cursorInfo.y).padStart(2, '0')}
            </span>
            <span className="px-2.5 py-1 bg-[#F5F3EE]/85 border" style={{ borderColor: `${ink}22` }}>
              IMPULSES {String(pulseCount).padStart(2, '0')}
            </span>
          </div>
        </header>

        {/* Primary monumental Swiss typographic block */}
        <div className="my-auto py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
          <div className="lg:col-span-8">
            <p
              className="font-mono text-xs tracking-[0.26em] uppercase mb-3 font-semibold"
              style={{ color: accent }}
            >
              01 // KINETIC VERLET TOPOLOGY
            </p>
            <h1 className="text-[clamp(3.25rem,10vw,7.5rem)] font-black tracking-[-0.045em] leading-[0.86] uppercase select-none">
              {title}
            </h1>
          </div>

          <div className="lg:col-span-4 bg-[#F5F3EE]/92 backdrop-blur-xs p-5 md:p-6 border pointer-events-auto" style={{ borderColor: `${ink}28` }}>
            <p className="text-[clamp(0.95rem,1.35vw,1.1rem)] leading-relaxed opacity-85">
              {body}
            </p>
            <div className="mt-5 pt-4 border-t flex flex-wrap gap-2.5" style={{ borderColor: `${ink}20` }}>
              <button
                type="button"
                onClick={() => setWindOn((v) => !v)}
                className="px-3.5 py-2 text-xs font-mono font-bold tracking-[0.14em] uppercase border transition-colors cursor-pointer"
                style={{
                  borderColor: windOn ? accent : `${ink}44`,
                  backgroundColor: windOn ? accent : 'transparent',
                  color: windOn ? '#F5F3EE' : ink,
                }}
                aria-pressed={windOn}
              >
                Wind: {windOn ? 'On' : 'Off'}
              </button>
              <button
                type="button"
                onClick={triggerPulse}
                className="px-3.5 py-2 text-xs font-mono font-bold tracking-[0.14em] uppercase border transition-colors hover:opacity-85 cursor-pointer"
                style={{ borderColor: ink, color: ink }}
              >
                Pulse Mesh
              </button>
              <button
                type="button"
                onClick={resetMesh}
                className="px-3.5 py-2 text-xs font-mono tracking-[0.14em] uppercase border transition-colors hover:opacity-85 cursor-pointer opacity-75"
                style={{ borderColor: `${ink}44`, color: ink }}
              >
                Reset
              </button>
            </div>
          </div>
        </div>

        {/* Bottom Swiss modular footer */}
        <footer
          className="pt-4 border-t flex flex-wrap items-center justify-between gap-4 font-mono text-[11px] tracking-[0.16em] uppercase opacity-75"
          style={{ borderColor: `${ink}26` }}
        >
          <span>18×11 VERLET CLOTH · CLICK STAGE OR PRESS SPACE FOR IMPULSE</span>
          <span>{reducedMotion ? 'REDUCED MOTION: STATIC LATTICE' : '60FPS REALTIME SOLVER'}</span>
        </footer>
      </div>
    </section>
  );
}

export default COMP021SwissGrid;
