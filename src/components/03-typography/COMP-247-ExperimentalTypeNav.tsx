import * as React from 'react';

/**
 * COMP-247 — Experimental Type Navigation
 * Asymmetric clip-path navigation with magnetic per-item offsets,
 * real JSX SVG gooey turbulence filter, interactive editorial index preview,
 * keyboard navigation, and prefers-reduced-motion support.
 */

interface ExperimentalTypeNavProps {
  items?: string[];
  current?: string;
  onSelect?: (item: string) => void;
  className?: string;
}

// <----INSERT YOUR TYPOGRAPHY / COPY----->
const DEFAULT_ITEMS = ['HOME', 'WORK', 'ABOUT', 'CONTACT'];

// <----INSERT YOUR TYPOGRAPHY / COPY----->
const ITEM_META: Record<string, { code: string; caption: string; coordinates: string }> = {
  HOME: { code: '01', caption: 'Kinetic manifest & index cover', coordinates: '48.8566° N / 2.3522° E' },
  WORK: { code: '02', caption: 'Selected interactive typographic commissions', coordinates: '51.5074° N / 0.1278° W' },
  ABOUT: { code: '03', caption: 'Studio methodology, grid disruption & craft', coordinates: '40.7128° N / 74.0060° W' },
  CONTACT: { code: '04', caption: 'Direct transmissions & representation', coordinates: '35.6762° N / 139.6503° E' },
};

// <----INSERT YOUR TYPOGRAPHY / COPY----->
export function ExperimentalTypeNav({
  items = DEFAULT_ITEMS,
  current,
  onSelect,
  className = '',
}: ExperimentalTypeNavProps) {
  const [reducedMotion, setReducedMotion] = React.useState(false);
  const [sceneState, setSceneState] = React.useState<'idle' | 'loading' | 'empty' | 'error'>('idle');
  const [activeItem, setActiveItem] = React.useState<string>(current ?? items[0] ?? 'HOME');
  const [hoverIndex, setHoverIndex] = React.useState<number | null>(null);
  const [pointerShift, setPointerShift] = React.useState({ x: 0, y: 0 });
  const navRef = React.useRef<HTMLElement | null>(null);

  React.useEffect(() => {
    if (current) setActiveItem(current);
  }, [current]);

  React.useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const handlePointerMove = React.useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      if (reducedMotion || !navRef.current) return;
      const rect = navRef.current.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / Math.max(rect.width, 1) - 0.5;
      const ny = (e.clientY - rect.top) / Math.max(rect.height, 1) - 0.5;
      setPointerShift({ x: nx * 18, y: ny * 12 });
    },
    [reducedMotion]
  );

  const handlePointerLeave = React.useCallback(() => {
    setPointerShift({ x: 0, y: 0 });
  }, []);

  const selectDestination = React.useCallback(
    (item: string) => {
      setActiveItem(item);
      onSelect?.(item);
    },
    [onSelect]
  );

  const handleKeyDown = React.useCallback(
    (e: React.KeyboardEvent<HTMLElement>) => {
      if (e.key === '1') setSceneState('idle');
      if (e.key === '2') setSceneState('loading');
      if (e.key === '3') setSceneState('empty');
      if (e.key === '4') setSceneState('error');
      if (items.length === 0) return;

      const idx = Math.max(0, items.indexOf(activeItem));
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        selectDestination(items[(idx + 1) % items.length]);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        selectDestination(items[(idx - 1 + items.length) % items.length]);
      }
    },
    [items, activeItem, selectDestination]
  );

  const activeIdx = Math.max(0, items.indexOf(activeItem));
  const progressPct = items.length > 0 ? ((activeIdx + 1) / items.length) * 100 : 0;
  const meta = ITEM_META[activeItem] ?? {
    code: `0${activeIdx + 1}`,
    caption: `Active experimental destination: ${activeItem}`,
    coordinates: 'GRID // ASYMMETRIC',
  };

  const stateText =
    sceneState === 'loading'
      ? 'Navigating…'
      : sceneState === 'empty'
        ? 'No destinations.'
        : sceneState === 'error'
          ? 'Nav error — press 1 to reset.'
          : null;

  return (
    <nav
      ref={navRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="navigation"
      aria-label="Experimental type navigation"
      aria-live="polite"
      className={`relative w-full min-h-[680px] bg-[#111013] text-[#f4efe6] flex flex-col justify-between overflow-hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff4d2e] ${className}`}
    >
      {/* Real JSX SVG filter definitions (zero raw string output) */}
      <svg aria-hidden="true" className="absolute w-0 h-0 pointer-events-none overflow-hidden">
        <defs>
          <filter id="gooey" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="2.5" result="blur" />
            <feColorMatrix
              in="blur"
              mode="matrix"
              values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -7"
              result="gooey"
            />
            <feComposite in="SourceGraphic" in2="gooey" operator="atop" />
          </filter>
        </defs>
      </svg>

      {/* Kinetic geometric SVG field */}
      <svg
        aria-hidden="true"
        className="absolute inset-0 w-full h-full pointer-events-none z-0 opacity-35"
        viewBox="0 0 1200 700"
        preserveAspectRatio="none"
      >
        <line x1="0" y1="160" x2="1200" y2="160" stroke="#f4efe6" strokeOpacity="0.12" strokeDasharray="6 10" />
        <line x1="0" y1="540" x2="1200" y2="540" stroke="#f4efe6" strokeOpacity="0.12" />
        <line x1="220" y1="0" x2="460" y2="700" stroke="#ff4d2e" strokeOpacity="0.28" strokeWidth="1.5" />
        <polygon
          points="860,90 1080,90 1010,330 790,330"
          fill="none"
          stroke="#ff4d2e"
          strokeOpacity="0.32"
          strokeWidth="1.5"
          transform={`translate(${pointerShift.x * 0.8}, ${pointerShift.y * 0.8})`}
        />
        <circle
          cx="960"
          cy="480"
          r="110"
          fill="none"
          stroke="#f4efe6"
          strokeOpacity="0.14"
          strokeWidth="1"
          transform={`translate(${-pointerShift.x * 0.5}, ${-pointerShift.y * 0.5})`}
        />
      </svg>

      {/* Top masthead */}
      <header className="relative z-10 flex items-center justify-between px-6 md:px-12 pt-7 pb-4 border-b border-[#f4efe6]/10 font-mono text-[11px] tracking-[0.28em] uppercase">
        <span className="text-[#ff4d2e]">Issue // 039 Asymmetric Nav</span>
        <span className="text-[#f4efe6]/60">Index {meta.code} / 0{items.length}</span>
      </header>

      {/* Center Interactive Skewed Navigation Stage */}
      <div className="relative z-10 max-w-5xl w-full mx-auto px-6 md:px-12 py-12 flex-1 flex flex-col justify-center">
        <div className="flex items-center justify-between mb-6">
          <h2 className="font-mono text-xs tracking-[0.45em] uppercase text-[#f4efe6]/60 font-medium">
            SECTIONS
          </h2>
          <span className="font-mono text-[11px] tracking-[0.2em] uppercase text-[#ff4d2e]">
            {meta.coordinates}
          </span>
        </div>

        {/* Asymmetric clip-path nav row */}
        <div className="flex flex-wrap items-center gap-3 md:gap-4">
          {items.map((item, i) => {
            const isCurrent = item === activeItem;
            const isHover = hoverIndex === i;
            const clip = isCurrent
              ? 'polygon(12% 0%, 100% 0%, 88% 100%, 0% 100%)'
              : 'polygon(0% 0%, 100% 0%, 96% 88%, 4% 88%)';
            const magnetic = isCurrent || isHover ? pointerShift : { x: 0, y: 0 };

            return (
              <button
                key={item}
                type="button"
                onClick={() => selectDestination(item)}
                onMouseEnter={() => setHoverIndex(i)}
                onMouseLeave={() => setHoverIndex(null)}
                aria-pressed={isCurrent}
                aria-current={isCurrent ? 'page' : undefined}
                className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff4d2e] transition-all duration-300 cursor-pointer"
                style={{
                  clipPath: clip,
                  WebkitClipPath: clip,
                  transform: `translate3d(${magnetic.x * 0.45}px, ${magnetic.y * 0.45}px, 0) scale(${
                    isCurrent ? 1.08 : isHover ? 1.04 : 1
                  })`,
                  letterSpacing: isCurrent ? '0.08em' : '0.2em',
                  filter: isHover && !reducedMotion ? 'url(#gooey)' : 'none',
                  background: isCurrent ? '#ff4d2e' : isHover ? '#f4efe6' : 'rgba(244,239,230,0.06)',
                  color: isCurrent ? '#111013' : isHover ? '#111013' : '#f4efe6',
                  border: 'none',
                  padding: '1rem 2.1rem',
                  fontWeight: isCurrent ? 900 : 600,
                  textTransform: 'uppercase',
                  fontSize: isCurrent ? '1.15rem' : '0.9rem',
                }}
              >
                {item}
              </button>
            );
          })}
        </div>

        {/* Dynamic active indicator progress track */}
        <div className="mt-8 h-[3px] w-full max-w-md bg-[#f4efe6]/15 relative overflow-hidden">
          <div
            className="absolute inset-y-0 left-0 bg-[#ff4d2e] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Active editorial preview block */}
        <div className="mt-10 grid grid-cols-1 md:grid-cols-12 gap-6 items-end border-t border-[#f4efe6]/12 pt-8">
          <div className="md:col-span-7">
            <p className="font-mono text-[10px] tracking-[0.3em] uppercase text-[#ff4d2e] mb-2">
              Selected Chapter
            </p>
            <h3 className="text-4xl md:text-6xl font-black tracking-tight uppercase leading-none text-[#f4efe6]">
              {activeItem}
            </h3>
          </div>
          <div className="md:col-span-5">
            <p className="text-sm md:text-base text-[#f4efe6]/75 leading-relaxed">
              {meta.caption}
            </p>
          </div>
        </div>

        {stateText && (
          <p className="mt-6 font-mono text-xs tracking-widest uppercase text-[#ff4d2e] animate-pulse">
            {stateText}
          </p>
        )}
      </div>

      {/* Footer state & keyboard controls */}
      <footer className="relative z-10 flex flex-wrap items-center justify-between gap-4 px-6 md:px-12 py-4 border-t border-[#f4efe6]/10 font-mono text-[10px] tracking-[0.22em] uppercase text-[#f4efe6]/60">
        <span>&larr;&rarr; Navigate &middot; {reducedMotion ? 'Reduced motion' : 'SVG Turbulence Active'}</span>
        <div className="flex items-center gap-2">
          {(['idle', 'loading', 'empty', 'error'] as const).map((st, idx) => (
            <button
              key={st}
              type="button"
              onClick={() => setSceneState(st)}
              className={`px-2 py-0.5 rounded border text-[10px] uppercase transition-colors ${
                sceneState === st
                  ? 'border-[#ff4d2e] text-[#ff4d2e]'
                  : 'border-[#f4efe6]/15 text-[#f4efe6]/60 hover:text-[#f4efe6]'
              }`}
            >
              {idx + 1}&middot;{st}
            </button>
          ))}
        </div>
      </footer>
    </nav>
  );
}

ExperimentalTypeNav.displayName = 'COMP-247 ExperimentalTypeNav';
export default ExperimentalTypeNav;
