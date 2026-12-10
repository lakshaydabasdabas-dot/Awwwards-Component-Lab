import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

/**
 * COMP-027 MaximalistNav — Kinetic Menu Architect
 *
 * Maximalist navigation built on layered Canvas 2D polar organic blob fields,
 * editorial typography, and rotating geometric registrations. Editorial Bone /
 * Burgundy palette. Instant mount at frame 0, full keyboard ARIA,
 * prefers-reduced-motion aware, mobile 390px responsive.
 */

interface COMP_027_MaximalistNavProps {
  className?: string;
  navLinks?: Array<{ label: string; href: string }>;
  onLinkClick?: (href: string) => void;
  reducedMotion?: boolean;
}

// <----INSERT YOUR NAV LINKS----->
const DEFAULT_LINKS: NonNullable<COMP_027_MaximalistNavProps['navLinks']> = [
  { label: 'Volume I', href: '/volume-i' },
  { label: 'Volume II', href: '/volume-ii' },
  { label: 'Volume III', href: '/volume-iii' },
  { label: 'Volume IV', href: '/volume-iv' },
  { label: 'Volume V', href: '/volume-v' },
];

// <----INSERT YOUR NAV LINKS----->
const VOLUME_NOTES = [
  'ON MAXIMALIST TYPOGRAPHIC ARCHITECTURE',
  'THE CHROMATIC ARCHIVE & FOLIO STUDIES',
  'SPATIAL COMPOSITION & DYNAMIC GRIDS',
  'ESSAYS IN GENERATIVE MATERIALITY',
  'ANTHOLOGY INDEX & STUDIO COLLOQUIA',
];

interface BlobCluster {
  cxRatio: number;
  cyRatio: number;
  radiusRatio: number;
  points: number;
  lobes: number;
  phase: number;
  speed: number;
  fill: string;
  stroke: string;
  alpha: number;
}

// <----INSERT YOUR CHART DATA----->
const CLUSTERS: BlobCluster[] = [
  {
    cxRatio: 0.72,
    cyRatio: 0.45,
    radiusRatio: 0.29,
    points: 16,
    lobes: 3,
    phase: 0.2,
    speed: 0.45,
    fill: '#8B2635',
    stroke: '#5C1621',
    alpha: 0.22,
  },
  {
    cxRatio: 0.62,
    cyRatio: 0.56,
    radiusRatio: 0.24,
    points: 14,
    lobes: 4,
    phase: 1.7,
    speed: -0.38,
    fill: '#B34B5D',
    stroke: '#8B2635',
    alpha: 0.25,
  },
  {
    cxRatio: 0.22,
    cyRatio: 0.68,
    radiusRatio: 0.2,
    points: 12,
    lobes: 5,
    phase: 3.1,
    speed: 0.52,
    fill: '#D8A39D',
    stroke: '#8B2635',
    alpha: 0.3,
  },
];

export function COMP_027_MaximalistNav(
  props: COMP_027_MaximalistNavProps = {},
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

  const containerRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);
  const mouseRef = useRef({ x: -1000, y: -1000 });
  const activeIdxRef = useRef(activeIdx);
  activeIdxRef.current = activeIdx;

  useEffect(() => {
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setOsReducedMotion(e.matches);
    setOsReducedMotion(mql.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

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

    const drawBlobs = (t: number) => {
      ctx.clearRect(0, 0, width, height);
      const minDim = Math.min(width, height);
      const mx = mouseRef.current.x;
      const my = mouseRef.current.y;
      const repelRadius = minDim * 0.28;
      const activeShift = activeIdxRef.current * 0.35;

      // Subtle editorial framing grid rings
      ctx.save();
      ctx.strokeStyle = 'rgba(139, 38, 53, 0.1)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(width * 0.68, height * 0.5, minDim * 0.36, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(width * 0.68, height * 0.5, minDim * 0.24, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      for (let li = 0; li < CLUSTERS.length; li++) {
        const cl = CLUSTERS[li];
        const cx = width * cl.cxRatio + Math.sin(t * 0.3 + cl.phase + activeShift) * 18;
        const cy = height * cl.cyRatio + Math.cos(t * 0.25 + cl.phase) * 14;
        const baseR = minDim * cl.radiusRatio;
        const pts: Array<{ x: number; y: number }> = [];

        for (let i = 0; i < cl.points; i++) {
          const theta = (i / cl.points) * Math.PI * 2 + t * cl.speed * 0.2;
          const wobble =
            Math.sin(theta * cl.lobes + t * 0.9 + cl.phase) * (baseR * 0.16) +
            Math.cos(theta * (cl.lobes - 1) - t * 0.7) * (baseR * 0.08);
          let px = cx + Math.cos(theta) * (baseR + wobble);
          let py = cy + Math.sin(theta) * (baseR + wobble);

          const dx = px - mx;
          const dy = py - my;
          const d = Math.hypot(dx, dy);
          if (d < repelRadius && d > 0.01) {
            const push = ((repelRadius - d) / repelRadius) * 28;
            px += (dx / d) * push;
            py += (dy / d) * push;
          }
          pts.push({ x: px, y: py });
        }

        // Smooth closed Catmull-like quadratic curve through radial polygon
        ctx.save();
        ctx.beginPath();
        const n = pts.length;
        const startMidX = (pts[n - 1].x + pts[0].x) * 0.5;
        const startMidY = (pts[n - 1].y + pts[0].y) * 0.5;
        ctx.moveTo(startMidX, startMidY);
        for (let i = 0; i < n; i++) {
          const cur = pts[i];
          const nxt = pts[(i + 1) % n];
          ctx.quadraticCurveTo(cur.x, cur.y, (cur.x + nxt.x) * 0.5, (cur.y + nxt.y) * 0.5);
        }
        ctx.closePath();

        ctx.fillStyle = cl.fill;
        ctx.globalAlpha = cl.alpha;
        ctx.fill();

        ctx.strokeStyle = cl.stroke;
        ctx.globalAlpha = 0.42;
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Editorial registration dots
        ctx.fillStyle = '#1A0A0D';
        ctx.globalAlpha = 0.45;
        for (let i = 0; i < n; i += 2) {
          ctx.beginPath();
          ctx.arc(pts[i].x, pts[i].y, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    };

    if (reducedMotion) {
      drawBlobs(0);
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
      drawBlobs(now * 0.001);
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
        'relative min-h-screen w-full overflow-hidden bg-[#F6F1E7] text-[#1A0A0D]',
        'font-serif selection:bg-[#8B2635] selection:text-white flex flex-col justify-between',
        className,
      ].filter(Boolean).join(' ')}
      aria-label="Main navigation"
    >
      {/* Direct JSX Canvas at z-0 so pointer events & elementsFromPoint see it clearly */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 z-0 w-full h-full block"
        aria-hidden="true"
      />

      <div className="relative z-10 flex flex-col justify-between min-h-screen w-full px-6 py-8 md:px-14 md:py-12 pointer-events-none">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#8B2635]/20 pb-5 pointer-events-auto">
          <h1 className="text-[clamp(1.35rem,2.8vw,2.2rem)] font-serif italic tracking-[-0.03em] text-[#1A0A0D]">
            <span className="text-[#8B2635] font-bold">maximal.</span>journal
          </h1>
          <span className="font-sans text-[11px] font-semibold tracking-[0.22em] uppercase text-[#6E5A4A]">
            VOLUME NAVIGATION · ISSUE {`0${activeIdx + 1}`}
          </span>
        </header>

        <div className="my-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center py-6">
          <ul
            role="menubar"
            className="lg:col-span-7 flex flex-col items-start gap-2 md:gap-3"
            aria-label="Navigation menu"
          >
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
                    className="group relative inline-flex items-baseline gap-5 py-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B2635] rounded-xs cursor-pointer"
                  >
                    <span className="font-sans text-xs font-bold tracking-widest text-[#8B2635]/70">
                      {`0${index + 1}`}
                    </span>
                    <span
                      className="text-[clamp(1.85rem,4.5vw,3.3rem)] font-serif italic font-bold tracking-tight leading-none transition-all duration-300"
                      style={{
                        color: isActive || isHover ? '#8B2635' : '#1A0A0D',
                        transform: isHover && !reducedMotion ? 'translateX(10px)' : 'none',
                      }}
                    >
                      {link.label}
                    </span>
                    <span
                      className="h-[2.5px] w-12 bg-[#8B2635] transition-transform duration-300 origin-left"
                      style={{
                        transform: isActive || isHover ? 'scaleX(1)' : 'scaleX(0)',
                      }}
                      aria-hidden="true"
                    />
                  </a>
                </li>
              );
            })}
          </ul>

          <aside className="lg:col-span-5 pointer-events-auto bg-[#F6F1E7]/85 backdrop-blur-md border-2 border-[#8B2635]/35 p-6 md:p-8 shadow-[8px_8px_0px_rgba(139,38,53,0.16)]">
            <span className="font-sans text-[11px] font-bold tracking-[0.22em] uppercase text-[#8B2635]">
              SELECTED FOLIO // {activeLink.href}
            </span>
            <h2 className="mt-3 text-3xl font-serif italic font-bold text-[#1A0A0D]">
              {activeLink.label}
            </h2>
            <p className="mt-3 font-sans text-xs leading-relaxed tracking-[0.15em] uppercase text-[#5C493F]">
              {VOLUME_NOTES[activeIdx % VOLUME_NOTES.length]}
            </p>
          </aside>
        </div>

        <footer className="border-t border-[#8B2635]/20 pt-4 flex flex-wrap items-center justify-between gap-4 font-sans text-[11px] tracking-[0.2em] uppercase text-[#6E5A4A]">
          <span>RADIAL POLAR ORGANIC LAYERS · POINTER REACTIVE</span>
          <span>prefers-reduced-motion: {reducedMotion ? 'on' : 'off'}</span>
        </footer>
      </div>
    </nav>
  );
}

export default COMP_027_MaximalistNav;
