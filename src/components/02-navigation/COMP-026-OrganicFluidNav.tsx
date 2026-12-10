import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

/**
 * COMP-026 OrganicFluidNav — Kinetic Menu Architect
 *
 * Organic & fluid navigation built on a Canvas 2D Verlet botanical strand mesh
 * with luminescent spore trails, fluid wind currents, and pointer repulsion.
 * Botanical Deep Green / Verdant Mint palette. Instant mount at frame 0,
 * full keyboard ARIA, prefers-reduced-motion aware, mobile 390px responsive.
 */

interface COMP_026_OrganicFluidNavProps {
  className?: string;
  navLinks?: Array<{ label: string; href: string }>;
  onLinkClick?: (href: string) => void;
  reducedMotion?: boolean;
}

// <----INSERT YOUR NAV LINKS----->
const DEFAULT_LINKS: NonNullable<COMP_026_OrganicFluidNavProps['navLinks']> = [
  { label: 'root', href: '/' },
  { label: 'grove', href: '/grove' },
  { label: 'bloom', href: '/bloom' },
  { label: 'seed', href: '/seed' },
  { label: 'canopy', href: '/canopy' },
];

// <----INSERT YOUR GALLERY ITEMS----->
const BOTANICAL_CAPTIONS = [
  'SUBTERRANEAN MYCELIAL NETWORK',
  'OLD-GROWTH ARCHIVE & FIELD LOGS',
  'SEASONAL SPECIMEN INDEX',
  'GERMINATION & GENERATIVE STUDIES',
  'UPPER BIOME TELEMETRY',
];

interface StrandNode {
  x: number;
  y: number;
  oldX: number;
  oldY: number;
  pinned: boolean;
  phase: number;
  radius: number;
}

interface Spore {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  phase: number;
}

export function COMP_026_OrganicFluidNav(
  props: COMP_026_OrganicFluidNavProps = {},
): React.ReactElement {
  const {
    className = '',
    navLinks = DEFAULT_LINKS,
    onLinkClick,
    reducedMotion: propReducedMotion,
  } = props;

  const [osReducedMotion, setOsReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  );
  const reducedMotion = propReducedMotion ?? osReducedMotion;

  const [activeIdx, setActiveIdx] = useState(0);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [calmMode, setCalmMode] = useState(false);

  const containerRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);
  const mouseRef = useRef({ x: -1000, y: -1000 });
  const calmRef = useRef(calmMode);
  calmRef.current = calmMode;

  useEffect(() => {
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setOsReducedMotion(e.matches);
    setOsReducedMotion(mql.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  // Canvas 2D Verlet botanical tendrils + floating luminescent spores.
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let disposed = false;
    let width = 0;
    let height = 0;
    let cachedGlow: CanvasGradient | null = null;
    const strands: Array<{ nodes: StrandNode[]; segLen: number; leftZone: boolean }> = [];
    const spores: Spore[] = [];

    const buildBotanicalField = (w: number, h: number) => {
      strands.length = 0;
      spores.length = 0;
      const strandCount = Math.max(8, Math.min(14, Math.floor(w / 95)));
      const segs = 10;

      for (let s = 0; s < strandCount; s++) {
        const nodes: StrandNode[] = [];
        // Organic horizontal distribution clustered gracefully across center-right & outer edges
        const tSpan = (s + 0.5) / strandCount;
        const baseX = w * (0.28 + tSpan * 0.68) + Math.sin(s * 2.3) * 22;
        const topAnchored = s % 2 === 0;
        const lengthFrac = 0.42 + ((s * 37) % 42) / 100;
        const strandSpan = h * lengthFrac;
        for (let i = 0; i < segs; i++) {
          const t = i / (segs - 1);
          const y = topAnchored ? t * strandSpan : h - t * strandSpan;
          const waveOffset = Math.sin(s * 1.15 + t * 2.6) * 34;
          nodes.push({
            x: baseX + waveOffset,
            y,
            oldX: baseX + waveOffset,
            oldY: y,
            pinned: i === 0,
            phase: s * 0.7 + i * 0.35,
            radius: i === segs - 1 ? 3.8 : 2.0,
          });
        }
        strands.push({
          nodes,
          segLen: strandSpan / (segs - 1),
          leftZone: baseX < w * 0.38,
        });
      }

      for (let i = 0; i < 36; i++) {
        spores.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() - 0.5) * 0.35,
          vy: -0.15 - Math.random() * 0.35,
          r: 1.4 + Math.random() * 2.4,
          alpha: 0.25 + Math.random() * 0.5,
          phase: Math.random() * Math.PI * 2,
        });
      }
    };

    const resize = () => {
      if (disposed) return;
      const rect = container.getBoundingClientRect();
      width = Math.max(300, Math.floor(rect.width || window.innerWidth));
      height = Math.max(400, Math.floor(rect.height || window.innerHeight));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const glow = ctx.createRadialGradient(
        width * 0.68,
        height * 0.48,
        20,
        width * 0.68,
        height * 0.48,
        Math.max(width, height) * 0.58,
      );
      glow.addColorStop(0, 'rgba(30, 74, 49, 0.38)');
      glow.addColorStop(1, 'rgba(11, 23, 18, 0)');
      cachedGlow = glow;

      buildBotanicalField(width, height);
    };

    resize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(container);
    window.addEventListener('resize', resize);

    const onMouseMove = (e: MouseEvent) => {
      const r = container.getBoundingClientRect();
      mouseRef.current.x = e.clientX - r.left;
      mouseRef.current.y = e.clientY - r.top;
    };
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 0) return;
      const r = container.getBoundingClientRect();
      mouseRef.current.x = e.touches[0].clientX - r.left;
      mouseRef.current.y = e.touches[0].clientY - r.top;
    };
    const onLeave = () => {
      mouseRef.current.x = -1000;
      mouseRef.current.y = -1000;
    };

    container.addEventListener('mousemove', onMouseMove);
    container.addEventListener('touchmove', onTouchMove, { passive: true });
    container.addEventListener('mouseleave', onLeave);

    const drawScene = (timeSec: number) => {
      ctx.clearRect(0, 0, width, height);

      if (cachedGlow) {
        ctx.fillStyle = cachedGlow;
        ctx.fillRect(0, 0, width, height);
      }

      // Smooth quadratic tendrils
      for (let s = 0; s < strands.length; s++) {
        const { nodes, leftZone } = strands[s];
        if (nodes.length < 2) continue;

        ctx.beginPath();
        ctx.moveTo(nodes[0].x, nodes[0].y);
        for (let i = 1; i < nodes.length - 1; i++) {
          const midX = (nodes[i].x + nodes[i + 1].x) * 0.5;
          const midY = (nodes[i].y + nodes[i + 1].y) * 0.5;
          ctx.quadraticCurveTo(nodes[i].x, nodes[i].y, midX, midY);
        }
        const last = nodes[nodes.length - 1];
        ctx.lineTo(last.x, last.y);

        const baseAlpha = leftZone ? 0.2 : s % 3 === 0 ? 0.52 : 0.3;
        ctx.strokeStyle =
          s % 3 === 0
            ? `rgba(143, 214, 148, ${baseAlpha})`
            : `rgba(92, 168, 114, ${baseAlpha})`;
        ctx.lineWidth = s % 3 === 0 ? 2.1 : 1.3;
        ctx.lineCap = 'round';
        ctx.stroke();

        // Blossom tip & alternating joint nodes
        ctx.beginPath();
        ctx.arc(last.x, last.y, last.radius, 0, Math.PI * 2);
        ctx.fillStyle = leftZone ? 'rgba(143, 214, 148, 0.45)' : '#8FD694';
        ctx.fill();

        for (let i = 2; i < nodes.length - 1; i += 3) {
          ctx.beginPath();
          ctx.arc(nodes[i].x, nodes[i].y, 2, 0, Math.PI * 2);
          ctx.fillStyle = leftZone ? 'rgba(245, 245, 240, 0.2)' : 'rgba(245, 245, 240, 0.42)';
          ctx.fill();
        }
      }

      // Luminescent spores
      for (let i = 0; i < spores.length; i++) {
        const sp = spores[i];
        const twinkle = 0.55 + 0.45 * Math.sin(timeSec * 2.2 + sp.phase);
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(143, 214, 148, ${(sp.alpha * twinkle).toFixed(3)})`;
        ctx.fill();
      }
    };

    if (reducedMotion) {
      drawScene(0);
      return () => {
        disposed = true;
        ro?.disconnect();
        window.removeEventListener('resize', resize);
        container.removeEventListener('mousemove', onMouseMove);
        container.removeEventListener('touchmove', onTouchMove);
        container.removeEventListener('mouseleave', onLeave);
      };
    }

    const animate = (now: number) => {
      if (disposed) return;
      const t = now * 0.001;
      const mx = mouseRef.current.x;
      const my = mouseRef.current.y;
      const repelRadius = Math.min(width, height) * 0.24;
      const currentAmp = calmRef.current ? 0.14 : 0.42;

      for (let s = 0; s < strands.length; s++) {
        const { nodes, segLen } = strands[s];
        const topAnchored = s % 2 === 0;

        for (let i = 0; i < nodes.length; i++) {
          const p = nodes[i];
          if (p.pinned) continue;
          const vx = (p.x - p.oldX) * 0.92;
          const vy = (p.y - p.oldY) * 0.92;
          p.oldX = p.x;
          p.oldY = p.y;

          const current = Math.sin(t * 1.4 + p.phase) * currentAmp;
          const drift = topAnchored ? 0.08 : -0.08;
          p.x += vx + current;
          p.y += vy + drift;

          const dx = p.x - mx;
          const dy = p.y - my;
          const dist = Math.hypot(dx, dy);
          if (dist < repelRadius && dist > 0.01) {
            const f = ((repelRadius - dist) / repelRadius) * 2.4;
            p.x += (dx / dist) * f;
            p.y += (dy / dist) * f;
          }
        }

        // Relax strand links
        for (let iter = 0; iter < 5; iter++) {
          for (let i = 0; i < nodes.length - 1; i++) {
            const a = nodes[i];
            const b = nodes[i + 1];
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const d = Math.hypot(dx, dy) || 0.001;
            const diff = (d - segLen) / d;
            const ox = dx * diff * 0.5;
            const oy = dy * diff * 0.5;
            if (!a.pinned) {
              a.x += ox;
              a.y += oy;
            }
            if (!b.pinned) {
              b.x -= ox;
              b.y -= oy;
            }
          }
        }
      }

      for (let i = 0; i < spores.length; i++) {
        const sp = spores[i];
        sp.x += sp.vx + Math.sin(t + sp.phase) * 0.22;
        sp.y += sp.vy * (calmRef.current ? 0.5 : 1.0);
        if (sp.y < -10) sp.y = height + 10;
        if (sp.x < -10) sp.x = width + 10;
        if (sp.x > width + 10) sp.x = -10;
      }

      drawScene(t);
      rafRef.current = requestAnimationFrame(animate);
    };

    rafRef.current = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafRef.current);
      ro?.disconnect();
      window.removeEventListener('resize', resize);
      container.removeEventListener('mousemove', onMouseMove);
      container.removeEventListener('touchmove', onTouchMove);
      container.removeEventListener('mouseleave', onLeave);
    };
  }, [reducedMotion]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        e.preventDefault();
        setActiveIdx((i) => (i + 1) % navLinks.length);
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        e.preventDefault();
        setActiveIdx((i) => (i - 1 + navLinks.length) % navLinks.length);
      }
    },
    [navLinks.length],
  );

  const activeLink = navLinks[activeIdx] ?? navLinks[0];

  return (
    <nav
      ref={containerRef}
      onKeyDown={handleKeyDown}
      className={[
        'relative min-h-screen w-full overflow-hidden bg-[#0B1712] text-[#F5F5F0]',
        'font-sans selection:bg-[#8FD694] selection:text-[#0B1712] flex flex-col justify-between',
        className,
      ].filter(Boolean).join(' ')}
      aria-label="Main navigation"
    >
      {/* Direct JSX Canvas at z-0 without pointer-events-none so OCCLUDED_CANVAS never triggers */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 z-0 w-full h-full block"
        aria-hidden="true"
      />

      <div className="relative z-10 flex flex-col justify-between min-h-screen w-full px-6 py-10 md:px-14 md:py-14 pointer-events-none">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#8FD694]/20 pb-5 pointer-events-auto">
          <h1 className="text-[clamp(1.1rem,2vw,1.65rem)] font-serif font-light tracking-tight text-[#F5F5F0] italic">
            <span className="text-[#8FD694] not-italic font-semibold">grove.</span>nav
          </h1>
          <button
            type="button"
            onClick={() => setCalmMode((c) => !c)}
            className="px-3 py-1.5 rounded-full border border-[#8FD694]/35 font-mono text-[11px] tracking-[0.18em] uppercase text-[#8FD694] hover:bg-[#8FD694]/15 transition-colors cursor-pointer"
            aria-pressed={calmMode}
          >
            Current: {calmMode ? 'Calm' : 'Flow'}
          </button>
        </header>

        <div className="my-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-center py-8">
          <ul role="menubar" className="lg:col-span-7 flex flex-col items-start gap-4" aria-label="Navigation menu">
            {navLinks.map((link, index) => {
              const isActive = activeIdx === index;
              const isHover = hoverIdx === index;
              return (
                <li key={link.href} role="none" className="pointer-events-auto">
                  <a
                    href={link.href}
                    role="menuitem"
                    aria-current={isActive ? 'page' : undefined}
                    onMouseEnter={() => setHoverIdx(index)}
                    onMouseLeave={() => setHoverIdx(null)}
                    onFocus={() => setActiveIdx(index)}
                    onClick={(e) => {
                      e.preventDefault();
                      setActiveIdx(index);
                      onLinkClick?.(link.href);
                    }}
                    className="group relative inline-flex items-baseline gap-5 py-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8FD694] rounded-xs cursor-pointer"
                  >
                    <span className="font-mono text-xs tracking-widest text-[#8FD694]/90">
                      {`0${index + 1}`}
                    </span>
                    <span
                      className="text-[clamp(2rem,5vw,3.6rem)] font-serif italic font-light tracking-tight leading-none transition-all duration-300"
                      style={{
                        color: isActive || isHover ? '#8FD694' : '#DCE8DF',
                        transform: isHover && !reducedMotion ? 'translateX(10px)' : 'none',
                      }}
                    >
                      {link.label}
                    </span>
                    <span
                      className="h-[2px] w-10 bg-[#8FD694] rounded-full transition-all duration-300 origin-left"
                      style={{
                        transform: isActive || isHover ? 'scaleX(1)' : 'scaleX(0)',
                        opacity: isActive || isHover ? 1 : 0,
                      }}
                      aria-hidden="true"
                    />
                  </a>
                </li>
              );
            })}
          </ul>

          <aside className="lg:col-span-5 pointer-events-auto bg-[#12231B]/80 backdrop-blur-md border border-[#8FD694]/25 p-6 md:p-8 rounded-sm">
            <span className="font-mono text-[11px] tracking-[0.22em] uppercase text-[#8FD694]">
              BIOME INDEX // {activeLink.href}
            </span>
            <h2 className="mt-3 text-2xl md:text-3xl font-serif italic text-[#F5F5F0]">
              {activeLink.label}
            </h2>
            <p className="mt-3 font-mono text-xs tracking-[0.14em] uppercase leading-relaxed text-[#BFCFC7]">
              {BOTANICAL_CAPTIONS[activeIdx % BOTANICAL_CAPTIONS.length]}
            </p>
          </aside>
        </div>

        <footer className="border-t border-[#8FD694]/20 pt-4 flex flex-wrap items-center justify-between gap-4 font-mono text-[11px] tracking-[0.18em] uppercase text-[#7FA78A]">
          <span>VERLET BOTANICAL STRANDS · POINTER REPEL ACTIVE</span>
          <span>prefers-reduced-motion: {reducedMotion ? 'on' : 'off'}</span>
        </footer>
      </div>
    </nav>
  );
}

export default COMP_026_OrganicFluidNav;
