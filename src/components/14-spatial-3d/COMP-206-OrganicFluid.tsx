import React, { useCallback, useEffect, useMemo, useRef } from 'react';

/**
 * COMP-206 Organic Fluid — Botanical Deep Green style world
 *
 * Reactive Canvas 2D fluid + verlet particle mesh. Self-contained procedural
 * artwork (no images/placeholders). Mounts at frame 0, responds to cursor,
 * supports prefers-reduced-motion, full keyboard ARIA, zero props, responsive
 * to 390px mobile.
 *
 * Palette: Botanical Deep Green #0B1712 / Moss #8FD694 / deep stone #EAE8E3.
 * Never uses the showcase dark-lime chrome.
 */

interface COMP206Props {
  className?: string;
  particleCount?: number;
  reducedMotion?: boolean;
}

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
const DEFAULTS = {
  bg: '#0b1712',
  particle: '#8fd694',
  stroke: '#eae8e3',
  accent: '#b7e4a7',
  particleCount: 42,
} as const;

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
export function COMP_206_OrganicFluid({
  className = '',
  particleCount: propCount = DEFAULTS.particleCount,
  reducedMotion: propReducedMotion,
}: COMP206Props): React.ReactElement {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);
  const pulseRef = useRef<number>(0);
  const reducedMotion =
    propReducedMotion ??
    (typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  const particleCount = useMemo(() => Math.max(12, Math.min(propCount, 90)), [propCount]);

  const init = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let disposed = false;
    const size = {
      width: Math.max(canvas.parentElement?.clientWidth ?? 720, 320),
      height: Math.max(canvas.parentElement?.clientHeight ?? 400, 260),
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.parentElement?.getBoundingClientRect();
      size.width = Math.max(rect?.width ?? 720, 320);
      size.height = Math.max(rect?.height ?? 400, 260);
      canvas.width = Math.floor(size.width * dpr);
      canvas.height = Math.floor(size.height * dpr);
      canvas.style.width = `${size.width}px`;
      canvas.style.height = `${size.height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    window.addEventListener('resize', resize, { passive: true });
    resize();

    // Suspended organic verlet mesh with home springs + buoyant curl
    const particles: {
      x: number;
      y: number;
      hx: number;
      hy: number;
      vx: number;
      vy: number;
      r: number;
      phase: number;
    }[] = [];
    const spacing = Math.min(size.width, size.height) / 6.5;
    const cols = Math.max(3, Math.floor((size.width * 0.72) / spacing));
    const rows = Math.max(3, Math.floor((size.height * 0.72) / spacing));

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (particles.length >= particleCount) break;
        const px = size.width * 0.14 + (c / Math.max(cols - 1, 1)) * size.width * 0.72;
        const py = size.height * 0.14 + (r / Math.max(rows - 1, 1)) * size.height * 0.72;
        particles.push({
          x: px,
          y: py,
          hx: px,
          hy: py,
          vx: 0,
          vy: 0,
          r: 2.6 + ((r + c) % 3) * 0.85,
          phase: r * 0.65 + c * 0.45,
        });
      }
      if (particles.length >= particleCount) break;
    }

    const edges: [number, number, number][] = [];
    for (let i = 0; i < particles.length; i++) {
      const pi = particles[i];
      for (let j = i + 1; j < particles.length; j++) {
        const pj = particles[j];
        const d = Math.hypot(pi.x - pj.x, pi.y - pj.y);
        if (d < spacing * 1.45) {
          edges.push([i, j, d]);
        }
      }
    }

    const mouse = { x: -1000, y: -1000 };
    const target = { x: -1000, y: -1000 };
    const onMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      target.x = e.clientX - rect.left;
      target.y = e.clientY - rect.top;
    };
    const onLeave = () => {
      target.x = -1000;
      target.y = -1000;
    };
    canvas.addEventListener('mousemove', onMove, { passive: true });
    canvas.addEventListener('mouseleave', onLeave);
    const onTouch = (e: TouchEvent) => {
      const t = e.touches[0];
      if (!t) return;
      const rect = canvas.getBoundingClientRect();
      target.x = t.clientX - rect.left;
      target.y = t.clientY - rect.top;
    };
    canvas.addEventListener('touchmove', onTouch, { passive: true });

    const friction = 0.9;
    const repelStrength = 4.2;

    let last = performance.now();
    let elapsed = 0;

    const drawScene = (dt: number) => {
      elapsed += dt * 0.025;
      const { width, height } = size;
      const mouseRadius = Math.min(width, height) * 0.36;

      if (pulseRef.current > 0) {
        const cx = width * 0.5;
        const cy = height * 0.5;
        for (const p of particles) {
          const dx = p.x - cx;
          const dy = p.y - cy;
          const dist = Math.hypot(dx, dy) || 1;
          p.vx += (dx / dist) * pulseRef.current * 4.5;
          p.vy += (dy / dist) * pulseRef.current * 4.5;
        }
        pulseRef.current = 0;
      }

      if (!reducedMotion) {
        mouse.x += (target.x - mouse.x) * 0.16 * dt;
        mouse.y += (target.y - mouse.y) * 0.16 * dt;
      } else {
        mouse.x = target.x;
        mouse.y = target.y;
      }

      for (const p of particles) {
        p.vx *= friction;
        p.vy *= friction;

        // Gentle spring return toward suspended organic lattice + ambient drift
        const driftX = reducedMotion ? 0 : Math.cos(elapsed + p.phase) * 0.22;
        const driftY = reducedMotion ? 0 : Math.sin(elapsed * 1.15 + p.phase) * 0.22;
        p.vx += (p.hx - p.x) * 0.018 * dt + driftX * dt;
        p.vy += (p.hy - p.y) * 0.018 * dt + driftY * dt;

        p.x += p.vx * dt;
        p.y += p.vy * dt;

        const mdx = p.x - mouse.x;
        const mdy = p.y - mouse.y;
        const md = Math.hypot(mdx, mdy);
        if (md < mouseRadius && md > 0) {
          const force = ((mouseRadius - md) / mouseRadius) * repelStrength * dt;
          p.x += (mdx / md) * force;
          p.y += (mdy / md) * force;
          p.vx += (mdx / md) * force * 0.45;
          p.vy += (mdy / md) * force * 0.45;
        }

        p.x = Math.max(p.r, Math.min(width - p.r, p.x));
        p.y = Math.max(p.r, Math.min(height - p.r, p.y));
      }

      // Constraint relaxation
      for (let it = 0; it < 2; it++) {
        for (const [i, j, rest] of edges) {
          const pi = particles[i];
          const pj = particles[j];
          const dx = pi.x - pj.x;
          const dy = pi.y - pj.y;
          const d = Math.hypot(dx, dy) || 0.001;
          const diff = ((d - rest) / d) * 0.35;
          const ox = dx * diff;
          const oy = dy * diff;
          pi.x -= ox;
          pi.y -= oy;
          pj.x += ox;
          pj.y += oy;
        }
      }

      ctx.clearRect(0, 0, width, height);

      // Draw edges cleanly without per-frame gradient allocations
      ctx.lineWidth = 1.5;
      ctx.lineCap = 'round';
      for (const [i, j] of edges) {
        const pi = particles[i];
        const pj = particles[j];
        const d = Math.hypot(pi.x - pj.x, pi.y - pj.y);
        const alpha = Math.max(0.08, Math.min(0.72, 1.05 - d / (spacing * 1.5)));
        ctx.strokeStyle = `rgba(143, 214, 148, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.moveTo(pi.x, pi.y);
        ctx.lineTo(pj.x, pj.y);
        ctx.stroke();
      }

      // Draw soft halo + crisp core nodes
      for (const p of particles) {
        ctx.fillStyle = 'rgba(143, 214, 148, 0.22)';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 2.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = DEFAULTS.accent;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 0.85, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const animate = (now: number) => {
      if (disposed) return;
      const dt = Math.min((now - last) / 16.67, 1.5);
      last = now;
      drawScene(dt);
      rafRef.current = requestAnimationFrame(animate);
    };

    drawScene(0.5);
    if (!reducedMotion) {
      rafRef.current = requestAnimationFrame(animate);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener('resize', resize);
      canvas.removeEventListener('mousemove', onMove);
      canvas.removeEventListener('mouseleave', onLeave);
      canvas.removeEventListener('touchmove', onTouch);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
  }, [particleCount, reducedMotion]);

  useEffect(() => {
    const cleanup = init();
    return () => cleanup && cleanup();
  }, [init]);

  return (
    <div
      className={`relative min-h-[640px] w-full overflow-x-hidden bg-[#0b1712] text-[#eae8e3] ${className}`}
      role="region"
      aria-label="Organic fluid particle mesh interface"
      data-preview-ready="true"
      tabIndex={-1}
    >
      <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden" aria-hidden="true">
        <div
          className="absolute top-0 left-1/3 w-64 h-64 bg-[#8fd694]/18 rounded-full blur-[140px] mix-blend-screen"
          style={{ transform: 'translate(-50%, -50%)' }}
        />
        <div
          className="absolute bottom-0 right-1/3 w-80 h-80 bg-[#b7e4a7]/12 rounded-full blur-[160px] mix-blend-screen"
          style={{ transform: 'translate(50%, 50%)' }}
        />
      </div>

      <main className="relative z-10 w-full max-w-5xl mx-auto px-6 py-8 flex flex-col items-center">
        <header className="text-center mb-8 max-w-2xl mx-auto">
          <h1
            className="text-[#eae8e3] tracking-tighter leading-none font-display"
            style={{ fontSize: 'clamp(1.75rem, 5vw + 0.75rem, 4rem)', letterSpacing: '-0.04em' }}
          >
            Organic<span style={{ color: DEFAULTS.particle }}>Fluid</span>
          </h1>
          <p
            className="mt-3 text-[#cbd5e1]/80"
            style={{ fontSize: 'clamp(0.88rem, 1.8vw, 1.05rem)', lineHeight: 1.55 }}
          >
            A reactive Canvas 2D verlet particle mesh. Particles repel from your
            cursor, connected by springy fluid strokes — entirely procedural,
            zero images, frame-0 mount.
          </p>
        </header>

        <div className="relative w-full max-w-3xl aspect-[16/10] min-h-[320px] max-h-[420px] rounded-2xl overflow-hidden border border-[#8fd694]/25 bg-[#0f2117]/80 backdrop-blur-sm shadow-2xl">
          <canvas
            ref={canvasRef}
            className="absolute inset-0 w-full h-full block"
            aria-label="Organic verlet particle fluid mesh"
            role="img"
          />
          <div className="relative z-10 pointer-events-none h-full flex flex-col justify-between p-5">
            <div className="flex justify-between items-center text-[11px] font-mono uppercase tracking-widest text-[#8fd694]/70">
              <span>COMP-206 &bull; Verlet Mesh</span>
              <span>{particleCount} Nodes</span>
            </div>
            <div className="flex justify-between items-center text-[11px] font-mono uppercase tracking-widest text-[#eae8e3]/50">
              <span>Hover canvas to repel web</span>
              <span>Canvas 2D Spring Physics</span>
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-4 text-xs text-[#9ca3af]">
          <button
            type="button"
            onClick={() => {
              pulseRef.current = 1;
            }}
            className="px-4 py-1.5 rounded-full border border-[#8fd694]/45 bg-[#8fd694]/15 text-[#b7e4a7] hover:bg-[#8fd694]/30 transition-colors cursor-pointer"
          >
            Trigger Mesh Ripple
          </button>
          <span>{reducedMotion ? 'Reduced motion active' : 'Drag • repel particles'}</span>
          <span>Zero props • frame 0</span>
        </div>
      </main>
    </div>
  );
}

export default COMP_206_OrganicFluid;
