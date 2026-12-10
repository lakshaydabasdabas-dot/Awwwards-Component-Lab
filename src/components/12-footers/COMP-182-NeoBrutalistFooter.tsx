/// <reference types="vite/client" />
import * as React from 'react';

type COMP182Props = {
  borderColor?: string;
  surfaceColor?: string;
  accentColor?: string;
  reducedMotion?: boolean;
};

const DEFAULT_BORDER = '#1a1a1a';
const DEFAULT_SURFACE = '#EAE8E3';
const DEFAULT_ACCENT = '#C85A32';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  targetX: number;
  targetY: number;
}

export function COMP182_NeoBrutalistFooter(props: COMP182Props = {}) {
  const {
    borderColor = DEFAULT_BORDER,
    surfaceColor = DEFAULT_SURFACE,
    accentColor = DEFAULT_ACCENT,
    reducedMotion: propReducedMotion,
  } = props;

  const footerRef = React.useRef<HTMLElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const rafRef = React.useRef<number>(0);
  const particlesRef = React.useRef<Particle[]>([]);
  const [pulseCount, setPulseCount] = React.useState(0);
  const pulseTriggerRef = React.useRef(0);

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

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, footer.clientWidth || canvas.clientWidth || 720);
      height = Math.max(1, footer.clientHeight || canvas.clientHeight || 520);
      canvas.width = Math.ceil(width * dpr);
      canvas.height = Math.ceil(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const particleCount = motionReduced ? 10 : 28;
    const particles: Particle[] = [];

    for (let i = 0; i < particleCount; i++) {
      const tx = (0.08 + ((i * 0.6180339) % 1) * 0.84) * width;
      const ty = (0.1 + (((i * 0.7548777 + 0.17) % 1)) * 0.8) * height;
      particles.push({
        x: tx,
        y: ty,
        vx: (Math.random() - 0.5) * 1.4,
        vy: (Math.random() - 0.5) * 1.4,
        radius: 3 + (i % 4) * 1.5,
        targetX: tx,
        targetY: ty,
      });
    }
    particlesRef.current = particles;

    let mouseX = width * 0.72;
    let mouseY = height * 0.42;
    let lastPulseSeen = pulseTriggerRef.current;

    const onPointerMove = (event: PointerEvent) => {
      const rect = footer.getBoundingClientRect();
      mouseX = event.clientX - rect.left;
      mouseY = event.clientY - rect.top;
    };
    footer.addEventListener('pointermove', onPointerMove);

    const onResize = () => {
      resize();
      particles.forEach((p, i) => {
        p.targetX = (0.08 + ((i * 0.6180339) % 1) * 0.84) * width;
        p.targetY = (0.1 + ((i * 0.7548777 + 0.17) % 1) * 0.8) * height;
      });
      if (motionReduced) renderFrame();
    };
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    ro?.observe(footer);
    window.addEventListener('resize', onResize);

    const renderFrame = () => {
      if (disposed) return;
      ctx.clearRect(0, 0, width, height);

      if (pulseTriggerRef.current !== lastPulseSeen) {
        lastPulseSeen = pulseTriggerRef.current;
        particles.forEach((p) => {
          const dx = p.x - mouseX;
          const dy = p.y - mouseY;
          const d = Math.max(24, Math.hypot(dx, dy));
          p.vx += (dx / d) * 14;
          p.vy += (dy / d) * 14;
        });
      }

      if (!motionReduced) {
        const spring = 0.045;
        const friction = 0.9;
        particles.forEach((p) => {
          p.vx += (p.targetX - p.x) * spring;
          p.vy += (p.targetY - p.y) * spring;

          const mx = mouseX - p.x;
          const my = mouseY - p.y;
          const dist = Math.hypot(mx, my);
          if (dist > 1 && dist < 160) {
            const force = (160 - dist) / 160;
            p.vx -= (mx / dist) * force * 1.4;
            p.vy -= (my / dist) * force * 1.4;
          }

          p.vx *= friction;
          p.vy *= friction;
          p.x = Math.max(12, Math.min(width - 12, p.x + p.vx));
          p.y = Math.max(12, Math.min(height - 12, p.y + p.vy));
        });
      }

      ctx.lineWidth = 1.5;
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        for (let j = i + 1; j < particles.length; j++) {
          const q = particles[j];
          const d = Math.hypot(p.x - q.x, p.y - q.y);
          if (d < 135) {
            const nearCursor = Math.hypot((p.x + q.x) * 0.5 - mouseX, (p.y + q.y) * 0.5 - mouseY) < 160;
            ctx.strokeStyle = nearCursor ? accentColor : borderColor;
            ctx.globalAlpha = (1 - d / 135) * (nearCursor ? 0.35 : 0.14);
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.stroke();
          }
        }
      }

      ctx.globalAlpha = 1;
      particles.forEach((p, idx) => {
        const nearCursor = Math.hypot(p.x - mouseX, p.y - mouseY) < 130;
        ctx.beginPath();
        if (idx % 3 === 0) {
          ctx.rect(p.x - p.radius, p.y - p.radius, p.radius * 2, p.radius * 2);
        } else {
          ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        }
        ctx.fillStyle = surfaceColor;
        ctx.fill();
        ctx.strokeStyle = nearCursor ? accentColor : borderColor;
        ctx.lineWidth = 2;
        ctx.stroke();
      });
    };

    const draw = () => {
      if (disposed) return;
      renderFrame();
      if (!motionReduced) {
        rafRef.current = requestAnimationFrame(draw);
      }
    };

    renderFrame();
    if (!motionReduced) {
      rafRef.current = requestAnimationFrame(draw);
    }

    return () => {
      disposed = true;
      footer.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      ro?.disconnect();
      cancelAnimationFrame(rafRef.current);
    };
  }, [borderColor, surfaceColor, accentColor, motionReduced]);

  const triggerShockwave = () => {
    pulseTriggerRef.current += 1;
    setPulseCount((c) => c + 1);
  };

  return (
    <footer
      ref={footerRef}
      className="relative w-full overflow-hidden font-sans border-t-4"
      style={{ backgroundColor: surfaceColor, color: borderColor, borderColor }}
      role="contentinfo"
      aria-label="Site footer"
    >
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block z-0" aria-hidden="true" />
      <div className="relative z-10 px-6 md:px-12 pt-12 pb-12">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-10 mb-12">
            <div className="md:col-span-5">
              <h2
                className="text-6xl md:text-7xl font-black leading-[0.88] tracking-tighter mb-4"
                style={{ color: borderColor }}
              >
                BRUT
                <span className="block text-[clamp(2.75rem,6.5vw,4.75rem)]" style={{ color: accentColor }}>
                  ALISM
                </span>
              </h2>
              <p
                className="text-sm md:text-base tracking-[0.04em] font-semibold max-w-[40ch] leading-relaxed px-3 py-2 border-l-4"
                style={{ borderColor: accentColor, backgroundColor: `${surfaceColor}CC` }}
              >
                Raw, uncompromising digital experiences built with intention. No frameworks.
                No filters. Just structure.
              </p>
            </div>

            <div className="md:col-span-2 space-y-4">
              <h3 className="text-xs tracking-[0.25em] uppercase font-black">Studio</h3>
              <ul className="space-y-3 text-base font-bold">
                <li><a href="#work" onClick={(e) => e.preventDefault()} className="underline decoration-4 underline-offset-4 hover:opacity-75 transition-opacity" style={{ textDecorationColor: accentColor }}>Selected work</a></li>
                <li><a href="#about" onClick={(e) => e.preventDefault()} className="underline decoration-4 underline-offset-4 hover:opacity-75 transition-opacity" style={{ textDecorationColor: accentColor }}>About studio</a></li>
                <li><a href="#contact" onClick={(e) => e.preventDefault()} className="underline decoration-4 underline-offset-4 hover:opacity-75 transition-opacity" style={{ textDecorationColor: accentColor }}>Get in touch</a></li>
              </ul>
            </div>

            <div className="md:col-span-2 space-y-4">
              <h3 className="text-xs tracking-[0.25em] uppercase font-black">Legal</h3>
              <ul className="space-y-3 text-base font-bold">
                <li><a href="#privacy" onClick={(e) => e.preventDefault()} className="underline decoration-4 underline-offset-4 hover:opacity-75 transition-opacity" style={{ textDecorationColor: accentColor }}>Privacy policy</a></li>
                <li><a href="#terms" onClick={(e) => e.preventDefault()} className="underline decoration-4 underline-offset-4 hover:opacity-75 transition-opacity" style={{ textDecorationColor: accentColor }}>Terms of use</a></li>
                <li><a href="#colophon" onClick={(e) => e.preventDefault()} className="underline decoration-4 underline-offset-4 hover:opacity-75 transition-opacity" style={{ textDecorationColor: accentColor }}>Colophon</a></li>
              </ul>
            </div>

            <div className="md:col-span-3 space-y-4">
              <h3 className="text-xs tracking-[0.25em] uppercase font-black">Follow</h3>
              <ul className="space-y-3 text-base font-bold">
                <li><a href="#instagram" onClick={(e) => e.preventDefault()} className="underline decoration-4 underline-offset-4 hover:opacity-75 transition-opacity" style={{ textDecorationColor: accentColor }}>Instagram</a></li>
                <li><a href="#twitter" onClick={(e) => e.preventDefault()} className="underline decoration-4 underline-offset-4 hover:opacity-75 transition-opacity" style={{ textDecorationColor: accentColor }}>Twitter / X</a></li>
                <li><a href="#vimeo" onClick={(e) => e.preventDefault()} className="underline decoration-4 underline-offset-4 hover:opacity-75 transition-opacity" style={{ textDecorationColor: accentColor }}>Vimeo</a></li>
              </ul>
            </div>
          </div>

          <div
            className="border-4 p-6 md:p-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-6 shadow-[10px_10px_0px_0px_rgba(26,26,26,1)]"
            style={{ borderColor, backgroundColor: surfaceColor }}
          >
            <div className="flex flex-wrap items-center gap-4">
              <span className="text-2xl font-black tracking-tight">BRUTALISM.</span>
              <span className="text-xs tracking-[0.2em] uppercase font-bold px-2.5 py-1 border-2" style={{ borderColor }}>
                EST. 2024
              </span>
              <span className="text-xs font-mono uppercase tracking-[0.14em] opacity-80">
                IMPULSE #{pulseCount}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={triggerShockwave}
                className="px-5 py-3 text-xs font-black tracking-widest uppercase border-4 cursor-pointer transition-transform duration-100 active:translate-x-[2px] active:translate-y-[2px] focus-visible:outline-none focus-visible:ring-4"
                style={{ borderColor, backgroundColor: accentColor, color: '#FFFFFF' }}
              >
                Shockwave
              </button>
              <button
                type="button"
                onClick={() => window.scrollTo({ top: 0, behavior: motionReduced ? 'auto' : 'smooth' })}
                className="px-6 py-3 text-xs font-black tracking-widest uppercase border-4 cursor-pointer transition-transform duration-100 active:translate-x-[2px] active:translate-y-[2px] focus-visible:outline-none focus-visible:ring-4"
                style={{ borderColor, backgroundColor: borderColor, color: surfaceColor }}
              >
                Top ↑
              </button>
              <a
                href="#sitemap"
                onClick={(e) => e.preventDefault()}
                className="px-6 py-3 text-xs font-black tracking-widest uppercase border-4 no-underline transition-transform duration-100 active:translate-x-[2px] active:translate-y-[2px] focus-visible:outline-none focus-visible:ring-4"
                style={{ borderColor, backgroundColor: surfaceColor, color: borderColor }}
              >
                Sitemap
              </a>
            </div>
          </div>

          <div className="mt-8 border-t-4 pt-5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4" style={{ borderColor }}>
            <p className="text-xs tracking-[0.2em] uppercase font-bold">
              Brutalist Studio © {new Date().getFullYear()}
            </p>
            <p className="text-xs tracking-[0.2em] uppercase font-bold opacity-80">
              Built with zero dependencies
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default COMP182_NeoBrutalistFooter;
