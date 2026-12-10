/// <reference types="vite/client" />
import * as React from 'react';

type COMP186Props = {
  deepColor?: string;
  mossColor?: string;
  reducedMotion?: boolean;
};

const DEFAULT_DEEP = '#0B1712';
const DEFAULT_MOSS = '#8FD694';

interface Blob {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  angle: number;
  speed: number;
}

export function COMP186_OrganicFluidFooter(props: COMP186Props = {}) {
  // <----INSERT YOUR CUSTOM CONTENT / INPUT----->
  const { deepColor = DEFAULT_DEEP, mossColor = DEFAULT_MOSS, reducedMotion: propReducedMotion } = props;

  const footerRef = React.useRef<HTMLElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const rafRef = React.useRef<number>(0);

  const [seasonFlow, setSeasonFlow] = React.useState<'bloom' | 'still'>('bloom');
  const seasonRef = React.useRef<'bloom' | 'still'>('bloom');
  const [selectedArchive, setSelectedArchive] = React.useState<string | null>(null);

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
  seasonRef.current = seasonFlow;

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

    // Pre-bake reusable radial sprite to avoid per-frame gradient allocations
    const sprite = document.createElement('canvas');
    sprite.width = 256;
    sprite.height = 256;
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const sctx = sprite.getContext('2d');
    if (sctx) {
      const g = sctx.createRadialGradient(128, 128, 0, 128, 128, 128);
      g.addColorStop(0, `${mossColor}44`);
      g.addColorStop(0.45, `${mossColor}1C`);
      g.addColorStop(1, `${mossColor}00`);
      sctx.fillStyle = g;
      sctx.fillRect(0, 0, 256, 256);
    }

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, footer.clientWidth || canvas.clientWidth || 720);
      height = Math.max(1, footer.clientHeight || canvas.clientHeight || 520);
      canvas.width = Math.ceil(width * dpr);
      canvas.height = Math.ceil(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const blobCount = motionReduced ? 4 : 9;
    const blobs: Blob[] = Array.from({ length: blobCount }, (_, i) => ({
      x: (0.2 + ((i * 0.6180339) % 1) * 0.72) * width,
      y: (0.15 + ((i * 0.7548777 + 0.19) % 1) * 0.72) * height,
      vx: Math.cos(i * 1.7) * 0.55,
      vy: Math.sin(i * 1.3) * 0.55,
      radius: 90 + (i % 4) * 35,
      angle: i * 1.1,
      speed: 0.35 + (i % 3) * 0.25,
    }));

    let mouseX = width * 0.7;
    let mouseY = height * 0.45;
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

    const onResize = () => {
      resize();
      if (motionReduced) renderFrame(0);
    };
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    ro?.observe(footer);
    window.addEventListener('resize', onResize);

    const startTime = performance.now();

    const renderFrame = (elapsed: number) => {
      if (disposed) return;
      ctx.clearRect(0, 0, width, height);

      const flowSpeed = motionReduced ? 0 : seasonRef.current === 'bloom' ? 0.55 : 0.16;

      blobs.forEach((b) => {
        if (!motionReduced) {
          b.x += b.vx * flowSpeed + Math.cos(b.angle + elapsed * b.speed) * 0.35 * flowSpeed;
          b.y += b.vy * flowSpeed + Math.sin(b.angle + elapsed * b.speed) * 0.35 * flowSpeed;

          if (pointerActive) {
            const dx = mouseX - b.x;
            const dy = mouseY - b.y;
            const dist = Math.hypot(dx, dy);
            if (dist > 1 && dist < 210) {
              const force = (210 - dist) / 210;
              b.x -= (dx / dist) * force * 1.3;
              b.y -= (dy / dist) * force * 1.3;
            }
          }

          if (b.x < -b.radius * 0.5) b.x = width + b.radius * 0.5;
          if (b.x > width + b.radius * 0.5) b.x = -b.radius * 0.5;
          if (b.y < -b.radius * 0.5) b.y = height + b.radius * 0.5;
          if (b.y > height + b.radius * 0.5) b.y = -b.radius * 0.5;
        }
      });

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      blobs.forEach((b) => {
        ctx.drawImage(sprite, b.x - b.radius, b.y - b.radius, b.radius * 2, b.radius * 2);
      });

      // Organic bezier botanical filaments connecting adjacent spores (no sharp arc wedges)
      ctx.lineWidth = 1.25;
      for (let i = 0; i < blobs.length; i++) {
        const a = blobs[i];
        const b = blobs[(i + 1) % blobs.length];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < 340) {
          const alpha = (1 - d / 340) * 0.36;
          ctx.strokeStyle = mossColor;
          ctx.globalAlpha = alpha;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          const cx = (a.x + b.x) * 0.5 + Math.sin(elapsed + i) * 28;
          const cy = (a.y + b.y) * 0.5 + Math.cos(elapsed + i) * 28;
          ctx.quadraticCurveTo(cx, cy, b.x, b.y);
          ctx.stroke();
        }
      }
      ctx.fillStyle = mossColor;
      ctx.globalAlpha = 0.4;
      blobs.forEach((b) => {
        ctx.beginPath();
        ctx.arc(b.x, b.y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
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
      window.removeEventListener('resize', onResize);
      ro?.disconnect();
      cancelAnimationFrame(rafRef.current);
    };
  }, [deepColor, mossColor, motionReduced]);

  return (
    <footer
      ref={footerRef}
      className="relative w-full overflow-hidden text-[#EAE8E3] font-serif border-t border-[#8FD694]/20"
      style={{ backgroundColor: deepColor }}
      role="contentinfo"
      aria-label="Site footer"
    >
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block z-0" aria-hidden="true" />
      <div
        className="absolute inset-0 z-[1] pointer-events-none"
        style={{ background: 'linear-gradient(120deg, rgba(11,23,18,0.82) 0%, rgba(11,23,18,0.45) 60%, rgba(5,10,7,0.75) 100%)' }}
        aria-hidden="true"
      />

      <div className="relative z-10 px-6 md:px-12 pt-12 pb-12">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-6 mb-10 border-b border-[#8FD694]/15 text-[11px] font-sans uppercase tracking-[0.2em] text-[#A4B5A4]">
            <span>Living Archive · Ecological Materiality</span>
            <button
              type="button"
              onClick={() => setSeasonFlow((s) => (s === 'bloom' ? 'still' : 'bloom'))}
              className="px-3 py-1 border border-[#8FD694]/40 text-[#8FD694] hover:bg-[#8FD694] hover:text-[#0B1712] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8FD694]"
            >
              Flow: {seasonFlow === 'bloom' ? 'Vernal Bloom' : 'Winter Still'}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-10 mb-14">
            <div className="md:col-span-5">
              <h2 className="text-5xl md:text-6xl font-extralight leading-[0.88] tracking-tighter text-[#EAE8E3] mb-5 italic">
                BOTANIC
                <span className="block text-[clamp(2rem,5vw,3.5rem)] font-medium not-italic mt-1 leading-none" style={{ color: mossColor }}>
                  STUDIO
                </span>
              </h2>
              <p className="text-sm md:text-base tracking-[0.06em] text-[#C8D3C8] font-normal leading-relaxed mb-7 max-w-[40ch]">
                Organic design rooted in living systems. Fluid forms, natural materials,
                and spaces that breathe with the seasons.
              </p>
              <button
                type="button"
                onClick={() => setSelectedArchive((v) => (v ? null : 'Herbarium Monograph — 18 Bio-Resin Specimens'))}
                className="inline-block px-7 py-3 text-[#0B1712] text-xs font-sans font-semibold tracking-[0.18em] uppercase cursor-pointer transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8FD694] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B1712]"
                style={{ backgroundColor: mossColor }}
              >
                {selectedArchive ? 'Close collection' : 'Explore collection'}
              </button>
              {selectedArchive && (
                <div className="mt-4 p-3.5 border border-[#8FD694]/30 bg-[#0B1712]/80 text-xs font-sans tracking-[0.1em] uppercase text-[#C8D3C8]">
                  {selectedArchive}
                </div>
              )}
            </div>

            <div className="md:col-span-2 space-y-4">
              <h3 className="text-xs font-sans tracking-[0.2em] uppercase text-[#EAE8E3] font-semibold">Collections</h3>
              <ul className="space-y-3 text-sm md:text-[15px] text-[#C8D3C8] font-light leading-relaxed">
                <li><a href="#flora" onClick={(e) => e.preventDefault()} className="hover:text-[#8FD694] transition-colors">Flora</a></li>
                <li><a href="#fauna" onClick={(e) => e.preventDefault()} className="hover:text-[#8FD694] transition-colors">Fauna</a></li>
                <li><a href="#mycology" onClick={(e) => e.preventDefault()} className="hover:text-[#8FD694] transition-colors">Mycology</a></li>
              </ul>
            </div>

            <div className="md:col-span-2 space-y-4">
              <h3 className="text-xs font-sans tracking-[0.2em] uppercase text-[#EAE8E3] font-semibold">Studio</h3>
              <ul className="space-y-3 text-sm md:text-[15px] text-[#C8D3C8] font-light leading-relaxed">
                <li><a href="#about" onClick={(e) => e.preventDefault()} className="hover:text-[#8FD694] transition-colors">About</a></li>
                <li><a href="#process" onClick={(e) => e.preventDefault()} className="hover:text-[#8FD694] transition-colors">Process</a></li>
                <li><a href="#sustainability" onClick={(e) => e.preventDefault()} className="hover:text-[#8FD694] transition-colors">Sustainability</a></li>
              </ul>
            </div>

            <div className="md:col-span-3 space-y-4">
              <h3 className="text-xs font-sans tracking-[0.2em] uppercase text-[#EAE8E3] font-semibold">Contact</h3>
              <ul className="space-y-3 text-sm md:text-[15px] text-[#C8D3C8] font-light leading-relaxed">
                <li><a href="mailto:hello@botanic.studio" className="hover:text-[#8FD694] transition-colors">hello@botanic.studio</a></li>
                <li><a href="#instagram" onClick={(e) => e.preventDefault()} className="hover:text-[#8FD694] transition-colors">Instagram</a></li>
                <li><a href="#studio" onClick={(e) => e.preventDefault()} className="hover:text-[#8FD694] transition-colors">Studio visit</a></li>
              </ul>
            </div>
          </div>

          <div className="border-t border-[#1A2E20] pt-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <p className="text-xs font-sans tracking-[0.18em] uppercase text-[#A4B5A4]">
              Botanic Studio © {new Date().getFullYear()}
            </p>
            <div className="flex items-center gap-6">
              <button
                type="button"
                onClick={() => window.scrollTo({ top: 0, behavior: motionReduced ? 'auto' : 'smooth' })}
                className="text-[#EAE8E3] hover:text-[#8FD694] transition-colors text-xs font-sans uppercase tracking-[0.14em] font-medium cursor-pointer"
              >
                Return to top ↑
              </button>
              <a href="#sitemap" onClick={(e) => e.preventDefault()} className="text-[#A4B5A4] hover:text-[#8FD694] transition-colors text-xs font-sans uppercase tracking-[0.14em] font-medium">
                Sitemap
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default COMP186_OrganicFluidFooter;
