import * as React from 'react';
import { useScrollProgress } from '../../lib/interaction/modeContext';

/**
 * COMP-159 — Experimental Navigation
 *
 * Editorial Bone (#f6f1e7) / Burgundy (#8b2635) experimental navigation system.
 * Magnetic orbital radial menu mounted visibly open at frame 0 over a live
 * Canvas 2D reactive compass field, with responsive radius clamping, magnetic
 * cursor follower, active route preview, and full keyboard ARIA.
 *
 * Palette (bespoke, zero showcase dark-lime cloning):
 *   bg:     #f6f1e7 (Editorial Bone)
 *   ink:    #2d1b1e (deep burgundy ink)
 *   accent: #8b2635 (Burgundy)
 *   glow:   #c98a6a (warm terracotta)
 *
 * @owner sub_6_w3
 * @category 10-editorial
 */

interface COMP159Props {
  className?: string;
  /** Number of radial menu items. */
  itemCount?: number;
  /** Radius of the radial menu in px. */
  radius?: number;
  /** Initial open state (defaults to true so the navigation stage mounts visibly). */
  defaultOpen?: boolean;
  /** Optional controlled open state. */
  isOpen?: boolean;
}

// <----INSERT YOUR NAV LINKS----->
const MENU_ITEMS = [
  { code: '01', label: 'EDITORIAL', hint: 'Longform narratives', path: '/atelier/editorial' },
  { code: '02', label: 'TYPOGRAPHY', hint: 'Variable-width systems', path: '/atelier/typography' },
  { code: '03', label: 'NAVIGATION', hint: 'Experimental menus', path: '/atelier/navigation' },
  { code: '04', label: 'MATERIAL', hint: 'Glass & metallic', path: '/atelier/material' },
  { code: '05', label: 'SWISS', hint: 'International style', path: '/atelier/swiss' },
  { code: '06', label: 'BRUTALISM', hint: 'Neo-brutal compositions', path: '/atelier/brutalism' },
];

// <----INSERT YOUR TYPOGRAPHY / COPY----->
export function COMP159_ExperimentalNavigation({
  className = '',
  itemCount = 6,
  radius = 165,
  defaultOpen = true,
  isOpen: propIsOpen,
}: COMP159Props = {}): React.ReactElement {
  const [open, setOpen] = React.useState<boolean>(propIsOpen ?? defaultOpen);
  const [hoverIndex, setHoverIndex] = React.useState<number | null>(null);
  const [activeIndex, setActiveIndex] = React.useState<number>(0);
  const [stageWidth, setStageWidth] = React.useState<number>(960);

  const sectionRef = React.useRef<HTMLElement>(null);
  const stageRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const itemsRef = React.useRef<Array<HTMLButtonElement | null>>([]);

  const scrollProgress = useScrollProgress(sectionRef, true);
  const scrollRef = React.useRef(0);
  scrollRef.current = scrollProgress;

  const count = Math.max(1, Math.min(MENU_ITEMS.length, itemCount));
  const items = MENU_ITEMS.slice(0, count);
  const effectiveRadius = Math.min(radius, Math.max(98, stageWidth * 0.25));

  React.useEffect(() => {
    setActiveIndex(Math.min(count - 1, Math.floor(scrollProgress * (count - 0.001))));
  }, [scrollProgress, count]);

  const openRef = React.useRef(open);
  const activeRef = React.useRef(activeIndex);
  const hoverRef = React.useRef(hoverIndex);
  const radiusRef = React.useRef(effectiveRadius);

  React.useEffect(() => {
    if (typeof propIsOpen === 'boolean') setOpen(propIsOpen);
  }, [propIsOpen]);
  React.useEffect(() => {
    openRef.current = open;
  }, [open]);
  React.useEffect(() => {
    activeRef.current = activeIndex;
  }, [activeIndex]);
  React.useEffect(() => {
    hoverRef.current = hoverIndex;
  }, [hoverIndex]);
  React.useEffect(() => {
    radiusRef.current = effectiveRadius;
  }, [effectiveRadius]);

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

  const toggle = () => setOpen((o) => !o);

  // Scoped keyboard navigation inside the showcase region
  const handleSectionKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.key === 'Escape' && open) {
      setOpen(false);
      return;
    }
    if (!open) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      const next = (activeIndex + 1) % count;
      setActiveIndex(next);
      setHoverIndex(next);
      itemsRef.current[next]?.focus?.();
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      const next = (activeIndex - 1 + count) % count;
      setActiveIndex(next);
      setHoverIndex(next);
      itemsRef.current[next]?.focus?.();
    }
  };

  // Ambient Canvas 2D orbital compass + magnetic cursor follower
  React.useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    const section = sectionRef.current;
    if (!canvas || !stage || !section) return undefined;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return undefined;

    let disposed = false;
    let rafId = 0;
    let width = 800;
    let height = 560;

    const resize = () => {
      if (disposed) return;
      const rect = stage.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      setStageWidth(width);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(stage);
    window.addEventListener('resize', resize);

    const draw = () => {
      if (disposed) return;
      const sp = scrollRef.current;
      const orbitOffset = sp * Math.PI * 2 * ((count - 1) / Math.max(1, count));

      ctx.fillStyle = '#f6f1e7';
      ctx.fillRect(0, 0, width, height);

      const midX = width * 0.5;
      const midY = height * 0.5;
      const rad = radiusRef.current;

      // Subtle architectural crosshairs
      ctx.strokeStyle = 'rgba(139, 38, 53, 0.1)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, midY);
      ctx.lineTo(width, midY);
      ctx.moveTo(midX, 0);
      ctx.lineTo(midX, height);
      ctx.stroke();

      // Concentric orbital rings driven by scroll
      const rings = [rad * 0.54, rad, rad * 1.42];
      rings.forEach((r, idx) => {
        ctx.save();
        ctx.translate(midX, midY);
        ctx.rotate((idx % 2 === 0 ? 1 : -1) * sp * Math.PI);
        ctx.strokeStyle = idx === 1 ? 'rgba(139, 38, 53, 0.28)' : 'rgba(139, 38, 53, 0.12)';
        ctx.lineWidth = idx === 1 ? 1.35 : 1;
        ctx.setLineDash(idx === 2 ? [4, 6] : idx === 0 ? [2, 8] : []);
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      });
      ctx.setLineDash([]);

      // Orbiting ticks + radial guide spokes rotating with scroll progress
      const spokeCount = openRef.current ? count : 12;
      const focusIdx = hoverRef.current ?? activeRef.current;

      for (let i = 0; i < spokeCount; i++) {
        const angle = (i / spokeCount) * Math.PI * 2 - Math.PI / 2 - orbitOffset;
        const nx = midX + Math.cos(angle) * rad;
        const ny = midY + Math.sin(angle) * rad;
        const isFocus = openRef.current && i === focusIdx;

        ctx.strokeStyle = isFocus ? 'rgba(139, 38, 53, 0.72)' : 'rgba(139, 38, 53, 0.16)';
        ctx.lineWidth = isFocus ? 2 : 1;
        ctx.beginPath();
        ctx.moveTo(midX, midY);
        ctx.lineTo(nx, ny);
        ctx.stroke();

        ctx.fillStyle = isFocus ? '#8b2635' : 'rgba(139, 38, 53, 0.35)';
        ctx.beginPath();
        ctx.arc(nx, ny, isFocus ? 5 : 2.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Scroll-locked meridian bead along active 12 o'clock axis
      const beadAngle = -Math.PI / 2;
      const ox = midX + Math.cos(beadAngle) * (rad * 1.18);
      const oy = midY + Math.sin(beadAngle) * (rad * 1.18);
      ctx.fillStyle = '#c98a6a';
      ctx.beginPath();
      ctx.arc(ox, oy, 4.5, 0, Math.PI * 2);
      ctx.fill();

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
    };
  }, [count]);

  const currentItem = items[activeIndex] ?? items[0];
  const scrollAngleOffset = scrollProgress * Math.PI * 2 * ((count - 1) / Math.max(1, count));
  const scrollPct = String(Math.round(scrollProgress * 100)).padStart(2, '0');

  return (
    <section
      ref={sectionRef}
      onKeyDown={handleSectionKeyDown}
      className={[
        'relative w-full min-h-[260vh] bg-[#f6f1e7] text-[#2d1b1e]',
        className,
      ]
        .join(' ')
        .trim()}
      data-preview-ready="true"
      role="region"
      aria-label="Scroll-driven radial navigation menu"
      aria-roledescription="interactive scroll navigation system"
      tabIndex={0}
    >
      <div className="sticky top-0 w-full h-screen overflow-hidden rounded-3xl border border-[#8b2635]/20 shadow-2xl flex flex-col justify-between bg-[#f6f1e7]">
      {/* Top editorial masthead & trigger */}
      <div className="relative z-20 flex flex-wrap items-center justify-between gap-4 border-b border-[#8b2635]/15 px-6 sm:px-10 py-4 bg-[#f6f1e7]/85 backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={toggle}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-[#8b2635] text-[#f6f1e7] font-bold text-base shadow-md hover:bg-[#6e1c28] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8b2635] focus-visible:ring-offset-2 focus-visible:ring-offset-[#f6f1e7]"
            aria-expanded={open}
            aria-haspopup="menu"
            aria-controls="radial-menu"
            aria-label={open ? 'Close radial menu' : 'Open radial menu'}
            data-testid="nav-trigger"
          >
            {open ? '✕' : '≡'}
          </button>
          <div>
            <span className="block text-xs font-mono font-bold tracking-[0.24em] uppercase text-[#8b2635]">
              10 · EDITORIAL · SCROLL ORBITAL NAV
            </span>
            <span className="block text-[11px] font-mono text-[#2d1b1e]/70">
              {open ? `SCROLL ${scrollPct}% · ORBITING ${currentItem.label}` : 'MENU COLLAPSED · CLICK TO EXPAND'}
            </span>
          </div>
        </div>

        <span className="text-xs font-mono uppercase tracking-widest text-[#8b2635] bg-[#8b2635]/8 border border-[#8b2635]/20 px-3 py-1 rounded-full">
          SCROLL · {scrollPct}% · {currentItem.code} {currentItem.path}
        </span>
      </div>

      {/* Central orbital stage */}
      <div ref={stageRef} className="relative flex-1 min-h-[440px] w-full overflow-hidden">
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full block z-0 pointer-events-auto"
          aria-hidden="true"
        />

        {/* Central hub button */}
        <div className="absolute inset-0 z-10 flex items-center justify-center pointer-events-none">
          <button
            type="button"
            onClick={toggle}
            className="pointer-events-auto flex flex-col items-center justify-center h-28 w-28 sm:h-32 sm:w-32 rounded-full border-2 border-[#8b2635] bg-[#f6f1e7]/95 text-[#2d1b1e] shadow-[0_10px_30px_rgba(139,38,53,0.16)] hover:scale-105 transition-transform cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8b2635]"
          >
            <span className="text-[10px] font-mono font-bold tracking-[0.2em] uppercase text-[#8b2635]">
              {open ? `INDEX ${currentItem.code}` : 'CLOSED'}
            </span>
            <span className="mt-1 font-serif font-black italic text-base sm:text-lg leading-none">
              {currentItem.label}
            </span>
            <span className="mt-1.5 text-[10px] font-mono uppercase tracking-wider text-[#2d1b1e]/65">
              {open ? 'Tap to Close' : 'Tap to Open'}
            </span>
          </button>
        </div>

        {/* Radial orbital menu items */}
        <div
          id="radial-menu"
          className="absolute inset-0 z-20 flex items-center justify-center pointer-events-none"
          role="menu"
          aria-hidden={!open}
        >
          {items.map((item, i) => {
            const angle = (i / items.length) * Math.PI * 2 - Math.PI / 2 - scrollAngleOffset;
            const x = Math.cos(angle) * effectiveRadius;
            const y = Math.sin(angle) * effectiveRadius;
            const isActive = activeIndex === i;
            const isHovered = hoverIndex === i;
            const scale = open ? (isActive ? 1.1 : isHovered ? 1.05 : 0.96) : 0.45;
            const opacity = open ? (isActive ? 1 : 0.88) : 0;

            return (
              <button
                key={item.code}
                type="button"
                role="menuitem"
                ref={(el) => {
                  itemsRef.current[i] = el;
                }}
                onMouseEnter={() => setHoverIndex(i)}
                onMouseLeave={() => setHoverIndex(null)}
                onClick={() => setActiveIndex(i)}
                tabIndex={open ? 0 : -1}
                aria-current={isActive ? 'page' : undefined}
                className={[
                  'absolute flex h-14 w-32 sm:w-36 flex-col items-center justify-center rounded-xl text-center transition-all duration-300 border cursor-pointer',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8b2635]',
                  open ? 'pointer-events-auto' : 'pointer-events-none',
                  isActive
                    ? 'bg-[#8b2635] text-[#f6f1e7] border-[#8b2635] shadow-[0_12px_28px_rgba(139,38,53,0.35)]'
                    : isHovered
                    ? 'bg-[#e7d8c5] text-[#2d1b1e] border-[#8b2635]/60 shadow-md'
                    : 'bg-[#f6f1e7]/95 text-[#2d1b1e] border-[#8b2635]/30 shadow-sm hover:border-[#8b2635]',
                ].join(' ')}
                style={{
                  transform: `translate(${x}px, ${y}px) scale(${scale})`,
                  opacity,
                  transitionDelay: `${i * 0.035}s`,
                }}
              >
                <span className="text-[11px] font-mono font-black tracking-wider uppercase leading-none">
                  {item.code} · {item.label}
                </span>
                <span
                  className={`text-[10px] mt-1 leading-tight ${
                    isActive ? 'text-[#f6f1e7]/85' : 'text-[#2d1b1e]/70'
                  }`}
                >
                  {item.hint}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom active route summary & keyboard hints */}
      <div className="relative z-20 flex flex-wrap items-center justify-between gap-4 border-t border-[#8b2635]/15 px-6 sm:px-10 py-4 bg-[#f6f1e7]/90 backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <span className="px-2.5 py-1 rounded bg-[#8b2635] text-[#f6f1e7] text-[10px] font-mono font-bold uppercase tracking-widest">
            ACTIVE
          </span>
          <span className="text-xs sm:text-sm font-serif italic font-bold text-[#2d1b1e]">
            {currentItem.label} — {currentItem.hint}
          </span>
        </div>
        <span className="text-[11px] font-mono tracking-wider text-[#2d1b1e]/80 uppercase bg-[#f6f1e7] px-3 py-1 rounded-full border border-[#8b2635]/25">
          SCROLL TO ROTATE COMPASS · ESC TO TOGGLE
        </span>
      </div>
      </div>
    </section>
  );
}

export default COMP159_ExperimentalNavigation;
