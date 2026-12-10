import React, {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

type Look = {
  id: string;
  designer: string;
  season: string;
  city: string;
  quote: string;
  fabric: string;
};

// <----INSERT YOUR GALLERY ITEMS----->
const LOOKS: Look[] = [
  {
    id: 'silhouette',
    designer: 'Maison Kitsuné',
    season: 'SS26',
    city: 'PARIS',
    quote: 'Structure is silence.',
    fabric: 'Brushed merino gabardine & crisp poplin',
  },
  {
    id: 'drape',
    designer: 'Jacquemus',
    season: 'FW26',
    city: 'MARSEILLE',
    quote: 'Drape holds memory.',
    fabric: 'Bias-cut raw silk & sculpted linen',
  },
  {
    id: 'couture',
    designer: 'Schiaparelli',
    season: 'SS27',
    city: 'PLACE VENDÔME',
    quote: 'Surrealism sewn.',
    fabric: 'Gilded brocade & anatomical brass relief',
  },
  {
    id: 'minimal',
    designer: 'The Row',
    season: 'FW27',
    city: 'NEW YORK',
    quote: 'Less is more felt.',
    fabric: 'Double-faced cashmere & matte calfskin',
  },
  {
    id: 'avant',
    designer: 'Iris van Herpen',
    season: 'SS28',
    city: 'AMSTERDAM',
    quote: 'Biology as fabric.',
    fabric: 'Laser-pleated organza & liquid polymer',
  },
];

// ── Canvas 2D Couture Silk Drape & SVG Gooey Atelier Emblem ─────────────
// <----INSERT YOUR NAV LINKS----->
function FashionCanvas({
  activeIndex,
  reduced,
  isScrollMode = false,
  scrollProgress = 0,
}: {
  activeIndex: number;
  reduced: boolean;
  isScrollMode?: boolean;
  scrollProgress?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const activeRef = useRef<number>(activeIndex);
  const isScrollRef = useRef<boolean>(isScrollMode);
  const scrollRef = useRef<number>(scrollProgress);
  const gooId = useId().replace(/:/g, '');

  useEffect(() => {
    activeRef.current = activeIndex;
  }, [activeIndex]);

  useEffect(() => {
    isScrollRef.current = isScrollMode;
    scrollRef.current = scrollProgress;
  }, [isScrollMode, scrollProgress]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let disposed = false;
    let raf = 0;
    let width = 640;
    let height = 320;
    const pointer = { x: 0.5, y: 0.5 };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const r = canvas.getBoundingClientRect();
      width = Math.max(1, r.width || 640);
      height = Math.max(1, r.height || 320);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const onMove = (e: MouseEvent) => {
      const r = canvas.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return;
      pointer.x = (e.clientX - r.left) / r.width;
      pointer.y = (e.clientY - r.top) / r.height;
    };
    canvas.addEventListener('mousemove', onMove);

    const start = performance.now();
    const draw = (now: number) => {
      if (disposed) return;
      const t = reduced ? 0.6 : (now - start) * 0.001;
      const sel = activeRef.current;
      if (isScrollRef.current) {
        const sp = scrollRef.current;
        pointer.x = 0.15 + sp * 0.7;
        pointer.y = 0.5 + Math.sin(sp * Math.PI * 2) * 0.3;
      }

      // Warm alabaster silk backdrop gradient
      const bgGrad = ctx.createLinearGradient(0, 0, width, height);
      bgGrad.addColorStop(0, '#efe6da');
      bgGrad.addColorStop(0.55, '#f7f2eb');
      bgGrad.addColorStop(1, '#eadfd1');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Flowing couture silk drapery contours
      const ribbons = 14;
      for (let i = 0; i < ribbons; i++) {
        const ratio = i / ribbons;
        const isHighlight = i % 5 === sel;
        ctx.beginPath();
        ctx.strokeStyle = isHighlight
          ? 'rgba(139, 38, 53, 0.55)'
          : i % 2 === 0
            ? 'rgba(184, 146, 106, 0.36)'
            : 'rgba(24, 20, 19, 0.14)';
        ctx.lineWidth = isHighlight ? 2.1 : 1.05;

        for (let x = 0; x <= width; x += 16) {
          const nx = x / width;
          const drape =
            Math.sin(nx * 5.2 + t * 0.75 + i * 0.45 + sel * 0.5) * 28 +
            Math.cos(nx * 2.8 - t * 0.45 + pointer.x * 2.5) * 18;
          const y = height * (0.16 + ratio * 0.68) + drape;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      // Couture editorial focal medallion
      const cx = width * (0.35 + pointer.x * 0.3);
      const cy = height * (0.35 + pointer.y * 0.3);
      ctx.strokeStyle = 'rgba(139, 38, 53, 0.38)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(cx, cy, 62 + sel * 6, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = 'rgba(139, 38, 53, 0.10)';
      ctx.beginPath();
      ctx.arc(cx, cy, 42, 0, Math.PI * 2);
      ctx.fill();

      if (!reduced) {
        raf = requestAnimationFrame(draw);
      }
    };

    draw(start);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      canvas.removeEventListener('mousemove', onMove);
    };
  }, [reduced]);

  const activeLook = LOOKS[activeIndex] ?? LOOKS[0];

  return (
    <div
      className={`relative w-full ${
        isScrollMode ? 'h-[200px] sm:h-[225px]' : 'h-[290px] sm:h-[340px]'
      } rounded-2xl border border-[#181413]/15 overflow-hidden bg-[#efe6da]`}
    >
      <canvas ref={canvasRef} className="w-full h-full block" aria-hidden="true" />

      {/* SVG gooey silhouette emblem */}
      <svg
        viewBox="0 0 120 120"
        className="absolute right-6 top-6 w-24 h-24 pointer-events-none opacity-85"
        aria-hidden="true"
      >
        <defs>
          <filter id={gooId}>
            <feGaussianBlur in="SourceGraphic" stdDeviation="5" result="blur" />
            <feColorMatrix
              in="blur"
              mode="matrix"
              values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -7"
              result="goo"
            />
            <feComposite in="SourceGraphic" in2="goo" operator="atop" />
          </filter>
        </defs>
        <g filter={`url(#${gooId})`}>
          <circle cx="52" cy="54" r="24" fill="#8b2635" fillOpacity="0.28" />
          <circle cx={68 - activeIndex * 3} cy={66 - activeIndex * 2} r="18" fill="#b8926a" fillOpacity="0.45" />
        </g>
        <circle cx="60" cy="60" r="46" fill="none" stroke="#181413" strokeOpacity="0.18" strokeDasharray="3 4" />
      </svg>

      {/* Editorial Runway Masthead Overlay */}
      <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-6 sm:p-8">
        <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.34em] uppercase text-[#5c534b]">
          <span>ATELIER RUNWAY INDEX</span>
          <span className="text-[#8b2635] font-semibold">PLATE 0{activeIndex + 1}</span>
        </div>

        <div>
          <p className="font-mono text-[10px] tracking-[0.38em] uppercase text-[#8b2635] mb-1">
            {activeLook.season} · {activeLook.city}
          </p>
          <p className="font-serif italic text-3xl sm:text-5xl font-bold text-[#181413] tracking-tight leading-none">
            {activeLook.designer}
          </p>
        </div>

        <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.38em] uppercase text-[#5c534b]">
          <span>PARIS · MILAN · NEW YORK · LONDON</span>
          <span>HAUTE COUTURE</span>
        </div>
      </div>
    </div>
  );
}

function useReducedMotion(): boolean {
  const [v, set] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const h = () => set(mq.matches);
    mq.addEventListener('change', h);
    return () => mq.removeEventListener('change', h);
  }, []);
  return v;
}

export default function FashionEditorialNav() {
  const scrollWrapRef = useRef<HTMLDivElement>(null);
  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';
  const scrollProgress = useScrollProgress(scrollWrapRef, isScrollMode);

  const [active, setActive] = useState<string>('silhouette');
  const [state, setState] = useState<'idle' | 'loading' | 'empty' | 'error'>('idle');
  const [focusIdx, setFocusIdx] = useState<number>(0);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (!isScrollMode) return;
    const nextIdx = Math.min(LOOKS.length - 1, Math.floor(scrollProgress * LOOKS.length));
    setFocusIdx(nextIdx);
    setActive(LOOKS[nextIdx].id);
    if (state !== 'idle') setState('idle');
  }, [isScrollMode, scrollProgress, state]);

  const activeIdx = Math.max(
    0,
    LOOKS.findIndex((l) => l.id === active)
  );
  const currentLook = LOOKS[activeIdx] ?? LOOKS[0];

  const handleKey = useCallback(
    (e: KeyboardEvent<HTMLElement>) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        e.preventDefault();
        const next = (focusIdx + 1) % LOOKS.length;
        setFocusIdx(next);
        setActive(LOOKS[next].id);
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        e.preventDefault();
        const prev = (focusIdx - 1 + LOOKS.length) % LOOKS.length;
        setFocusIdx(prev);
        setActive(LOOKS[prev].id);
      } else if (e.key === 'Enter' || e.key === ' ') {
        if ((e.target as HTMLElement)?.tagName !== 'BUTTON') {
          e.preventDefault();
          setActive(LOOKS[focusIdx].id);
        }
      } else if (e.key === 'Escape') {
        setActive('silhouette');
        setFocusIdx(0);
        setState('idle');
      }
    },
    [focusIdx]
  );

  const stateLabel = {
    idle: 'IDLE — atelier open',
    loading: 'LOADING — dressing the silhouette',
    empty: 'EMPTY — archival rack clear',
    error: 'ERROR — pattern tension drift',
  }[state];

  return (
    <div
      ref={scrollWrapRef}
      className={isScrollMode ? 'relative min-h-[250vh] w-full overflow-x-clip bg-[#f7f2eb]' : 'relative w-full'}
    >
      <nav
        aria-label="Fashion editorial navigation"
        onKeyDown={handleKey}
        className={`${
          isScrollMode
            ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] py-4 overflow-hidden flex flex-col justify-center'
            : 'relative min-h-screen py-8'
        } w-full bg-[#f7f2eb] text-[#181413] px-6 sm:px-10`}
      >
        <a
          href="#fashion-look-detail"
          className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-[#8b2635] focus:text-[#f7f2eb] focus:rounded"
        >
          Skip to active look
        </a>

        <div className={`max-w-6xl w-full mx-auto ${isScrollMode ? 'space-y-4' : 'space-y-6'}`}>
          <FashionCanvas
            activeIndex={activeIdx}
            reduced={reduced}
            isScrollMode={isScrollMode}
            scrollProgress={scrollProgress}
          />

          {/* 2-Column Couture Look List + Active Lookbook Plate */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className={`lg:col-span-7 ${isScrollMode ? 'space-y-2' : 'space-y-2.5'}`} role="menu">
              {LOOKS.map((l, i) => {
                const isActive = l.id === active;
                return (
                  <button
                    key={l.id}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setActive(l.id);
                      setFocusIdx(i);
                    }}
                    onMouseEnter={() => {
                      setActive(l.id);
                      setFocusIdx(i);
                    }}
                    onFocus={() => setFocusIdx(i)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`relative w-full text-left px-6 ${
                      isScrollMode ? 'py-2.5' : 'py-4'
                    } rounded-xl border transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8b2635] ${
                    isActive
                      ? 'bg-[#181413] border-[#181413] text-[#f7f2eb] shadow-md'
                      : 'bg-[#efe6da]/65 border-[#181413]/12 text-[#181413] hover:border-[#8b2635]/50 hover:bg-[#efe6da]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <span
                        className={`block font-mono text-[10px] tracking-[0.26em] uppercase ${
                          isActive ? 'text-[#d4a373]' : 'text-[#5c534b]'
                        }`}
                      >
                        {l.season} · {l.city}
                      </span>
                      <span className="block font-serif italic text-2xl font-bold tracking-tight mt-0.5">
                        {l.designer}
                      </span>
                      <span
                        className={`block text-xs mt-1 ${
                          isActive ? 'text-[#f7f2eb]/75' : 'text-[#5c534b]'
                        }`}
                      >
                        “{l.quote}”
                      </span>
                    </div>
                    <div className="text-right shrink-0">
                      <span
                        className={`font-mono text-lg font-bold ${
                          isActive ? 'text-[#d4a373]' : 'text-[#181413]/30'
                        }`}
                      >
                        {l.season}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <main
            id="fashion-look-detail"
            className="lg:col-span-5 rounded-xl border border-[#181413]/15 bg-[#efe6da]/80 p-7 space-y-5"
          >
            <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.26em] uppercase text-[#5c534b]">
              <span>COLLECTION NOTES</span>
              <span className="text-[#8b2635] font-semibold">{currentLook.season}</span>
            </div>

            {state === 'loading' ? (
              <div className="py-6 space-y-3" aria-busy="true">
                <div className="h-8 w-3/4 bg-[#181413]/10 rounded animate-pulse" />
                <div className="h-4 w-full bg-[#181413]/10 rounded animate-pulse" />
              </div>
            ) : state === 'empty' ? (
              <p className="py-6 font-serif italic text-xl text-[#5c534b]">
                Archival rack empty — select IDLE to restore seasonal plates.
              </p>
            ) : state === 'error' ? (
              <p className="py-6 font-mono text-xs text-[#8b2635]">
                Seam tension anomaly detected in {currentLook.designer}.
              </p>
            ) : (
              <div>
                <h2 className="font-serif italic text-4xl font-bold tracking-tight text-[#181413]">
                  {currentLook.designer}
                </h2>
                <p className="mt-3 font-serif text-lg italic text-[#3d342e]">
                  “{currentLook.quote}”
                </p>
                <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.18em] text-[#8b2635]">
                  TEXTILE: {currentLook.fabric}
                </p>
              </div>
            )}

            <div className="pt-4 border-t border-[#181413]/12 space-y-2.5">
              <div className="flex flex-wrap gap-2 text-[10px] font-mono tracking-wider">
                {(['idle', 'loading', 'empty', 'error'] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setState(s)}
                    aria-pressed={state === s}
                    className={`px-3 py-1.5 rounded border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8b2635] ${
                      state === s
                        ? 'bg-[#8b2635] border-[#8b2635] text-[#f7f2eb] font-bold'
                        : 'border-[#181413]/20 text-[#5c534b] hover:text-[#181413] hover:border-[#181413]/50'
                    }`}
                  >
                    {s.toUpperCase()}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-[#5c534b] font-mono tracking-wider">
                {stateLabel} · ↑↓ Navigate · Enter Select · Esc Reset
              </p>
            </div>
          </main>
        </div>
      </div>
      </nav>
    </div>
  );
}
