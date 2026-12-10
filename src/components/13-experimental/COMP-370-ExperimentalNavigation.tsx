import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

type NavVariant = 'idle' | 'loading' | 'empty' | 'error';

interface NavItem {
  id: string;
  code: string;
  label: string;
  href: string;
  hint: string;
}

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
const ITEMS: NavItem[] = [
  { id: 'work', code: '01', label: 'Work', href: '/work', hint: 'Selected projects' },
  { id: 'studio', code: '02', label: 'Studio', href: '/studio', hint: 'About the practice' },
  { id: 'services', code: '03', label: 'Services', href: '/services', hint: 'What we do' },
  { id: 'journal', code: '04', label: 'Journal', href: '/journal', hint: 'Notes & essays' },
  { id: 'contact', code: '05', label: 'Contact', href: '/contact', hint: 'Get in touch' },
];

interface Comp199Props {
  className?: string;
  initialVariant?: NavVariant;
}

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
export function Comp199ExperimentalNavigation({
  className,
  initialVariant = 'idle',
}: Comp199Props) {
  const [variant, setVariant] = useState<NavVariant>(initialVariant);
  const [activeIndex, setActiveIndex] = useState(0);
  const [ringRotation, setRingRotation] = useState(0);
  const [isOpen, setIsOpen] = useState(true);
  const [selectedNotice, setSelectedNotice] = useState<string | null>(null);
  const [containerWidth, setContainerWidth] = useState(960);

  const containerRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cursorRef = useRef({ x: 0.5, y: 0.5 });
  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';
  const scrollProgress = useScrollProgress(containerRef, isScrollMode);
  const scrollRef = useRef(0);
  const isScrollRef = useRef(isScrollMode);
  scrollRef.current = scrollProgress;
  isScrollRef.current = isScrollMode;

  const activeIndexRef = useRef(activeIndex);
  activeIndexRef.current = activeIndex;
  const reducedMotionRef = useRef(
    typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  const items = useMemo(
    () =>
      variant === 'empty'
        ? []
        : variant === 'error'
        ? [{ id: 'retry', code: '00', label: 'Retry', href: '#', hint: 'Attempt reload' }]
        : ITEMS,
    [variant]
  );

  useEffect(() => {
    if (variant === 'loading') {
      const t = setTimeout(() => setVariant('idle'), 900);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [variant]);

  // Measure container width for responsive orbital radius
  useEffect(() => {
    const updateSize = () => {
      const w = containerRef.current?.clientWidth || window.innerWidth;
      setContainerWidth(w);
    };
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  // Track reduced motion preference
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => {
      reducedMotionRef.current = mq.matches;
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Canvas 2D orbital telemetry rings + starfield (z-0, ref-driven)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let w = 1;
    let h = 1;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = Math.max(1, canvas.clientWidth);
      h = Math.max(1, canvas.clientHeight);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const stars = Array.from({ length: 70 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: Math.random() * 1.4 + 0.4,
      phase: Math.random() * Math.PI * 2,
    }));

    let disposed = false;
    let raf = 0;
    const start = performance.now();

    const draw = (now: number) => {
      if (disposed) return;
      const t = reducedMotionRef.current ? 0 : (now - start) * 0.001;
      ctx.clearRect(0, 0, w, h);

      const cx = w / 2;
      const cy = h / 2 - 20;
      const baseR = w < 640 ? Math.min(120, w * 0.32) : Math.min(185, w * 0.2);

      // Subtle ambient stars
      for (const s of stars) {
        const a = 0.2 + 0.3 * Math.sin(s.phase + t * 1.5);
        ctx.fillStyle = `rgba(248, 245, 239, ${a})`;
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Concentric orbital telemetry tracks (driven smoothly by scroll or idle time)
      const sp = scrollRef.current;
      const scrollRot = isScrollRef.current ? sp * Math.PI * 1.6 : 0;
      [baseR * 0.65, baseR, baseR * 1.38].forEach((r, idx) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(t * (idx % 2 === 0 ? 0.08 : -0.05) + (idx % 2 === 0 ? scrollRot : -scrollRot * 0.65));
        ctx.beginPath();
        ctx.setLineDash(idx === 1 ? [6, 8] : [2, 10]);
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.strokeStyle =
          idx === 1 ? 'rgba(255, 107, 74, 0.35)' : 'rgba(167, 139, 250, 0.22)';
        ctx.lineWidth = idx === 1 ? 1.4 : 1;
        ctx.stroke();
        ctx.restore();
      });

      // Radial degree ticks on outer ring
      ctx.save();
      ctx.translate(cx, cy);
      const tickR = baseR * 1.38;
      for (let i = 0; i < 36; i++) {
        const a = (i / 36) * Math.PI * 2 + t * 0.03 + scrollRot * 0.5;
        const inner = i % 3 === 0 ? tickR - 9 : tickR - 4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
        ctx.lineTo(Math.cos(a) * tickR, Math.sin(a) * tickR);
        ctx.strokeStyle = i % 3 === 0 ? 'rgba(255, 107, 74, 0.45)' : 'rgba(248, 245, 239, 0.16)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      ctx.restore();

      // Pointer or Scroll attraction vector
      const ang = -Math.PI / 2 + sp * Math.PI * 2;
      const px = isScrollRef.current ? cx + Math.cos(ang) * baseR : cursorRef.current.x * w;
      const py = isScrollRef.current ? cy + Math.sin(ang) * baseR : cursorRef.current.y * h;
      const grad = ctx.createRadialGradient(px, py, 0, px, py, 240);
      grad.addColorStop(0, 'rgba(255, 107, 74, 0.22)');
      grad.addColorStop(1, 'rgba(255, 107, 74, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      if (!reducedMotionRef.current) {
        raf = requestAnimationFrame(draw);
      }
    };
    raf = requestAnimationFrame(draw);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, []);

  // Orbital drift & Scroll progress mapping across all open destinations
  useEffect(() => {
    if (!isScrollMode || items.length === 0) return;
    if (isOpen) {
      setActiveIndex(Math.min(items.length - 1, Math.floor(scrollProgress * (items.length - 0.001))));
    }
  }, [isScrollMode, scrollProgress, items.length, isOpen]);

  useEffect(() => {
    if (reducedMotionRef.current) {
      setRingRotation(0);
      return;
    }
    const target = isScrollMode
      ? -scrollProgress * (360 * (Math.max(items.length, 1) - 1) / Math.max(items.length, 1))
      : -activeIndex * (360 / Math.max(items.length, 1)) * 0.15;
    setRingRotation(target);
  }, [activeIndex, items.length, isScrollMode, scrollProgress]);

  const navigateToItem = useCallback((item: NavItem) => {
    if (item.id === 'retry') {
      setVariant('loading');
      return;
    }
    window.dispatchEvent(new CustomEvent('nav:select', { detail: { href: item.href } }));
    setSelectedNotice(`Navigated to ${item.label} (${item.href})`);
  }, []);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent | React.KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
        return;
      }
      if (items.length === 0) return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((i) => (i + 1) % items.length);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((i) => (i - 1 + items.length) % items.length);
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        navigateToItem(items[activeIndexRef.current]);
      }
    },
    [items, navigateToItem]
  );

  useEffect(() => {
    const onWinKey = (e: KeyboardEvent) => handleKeyDown(e);
    window.addEventListener('keydown', onWinKey);
    return () => window.removeEventListener('keydown', onWinKey);
  }, [handleKeyDown]);

  const itemCount = items.length;
  const radius =
    containerWidth < 640
      ? Math.min(115, containerWidth * 0.3)
      : Math.min(185, containerWidth * 0.19);
  const baseAngle = 360 / Math.max(itemCount, 1);
  const activeItem = items[activeIndex] ?? items[0];

  return (
    <section
      ref={containerRef}
      onPointerMove={
        isScrollMode
          ? undefined
          : (e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              cursorRef.current = {
                x: (e.clientX - rect.left) / (rect.width || 1),
                y: (e.clientY - rect.top) / (rect.height || 1),
              };
            }
      }
      className={`
        relative w-full bg-[#070a14] text-[#f8f5ef] ${isScrollMode ? 'min-h-[250vh]' : 'min-h-[700px] overflow-hidden'} ${className || ''}
      `}
      aria-label="Experimental orbital navigation"
    >
      <div className={`relative w-full flex flex-col items-center justify-between p-6 md:p-10 ${isScrollMode ? 'sticky top-0 h-screen overflow-hidden' : 'min-h-[700px]'}`}>
      {/* Bespoke ambient radial & telemetry canvas at z-0 */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full z-0 pointer-events-none"
        aria-hidden="true"
      />

      {/* Top editorial bar */}
      <div className="relative z-10 w-full max-w-5xl flex items-center justify-between text-[11px] font-mono uppercase tracking-[0.25em] text-[#94a3b8]">
        <span className="text-[#ff6b4a]">ORBITAL COMPASS · COMP-370</span>
        <span>
          {isScrollMode ? `SCROLL ${String(Math.round(scrollProgress * 100)).padStart(2, '0')}% · ` : ''}
          {isOpen ? 'RING EXPANDED' : 'RING COLLAPSED'} · {activeIndex + 1}/{Math.max(1, itemCount)}
        </span>
      </div>

      {/* Empty state */}
      {variant === 'empty' && (
        <div className="relative z-10 flex flex-col items-center justify-center text-center my-auto">
          <div className="w-20 h-20 rounded-full border border-dashed border-white/20 flex items-center justify-center text-[#94a3b8] mb-5">
            <svg className="w-9 h-9" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
            </svg>
          </div>
          <h3 className="text-xl font-semibold text-[#f8f5ef] mb-2">No destinations</h3>
          <p className="text-[#94a3b8] max-w-sm text-sm">The navigation ring is currently empty. Add destinations to begin exploring.</p>
        </div>
      )}

      {/* Error state */}
      {variant === 'error' && (
        <div className="relative z-10 flex flex-col items-center justify-center text-center my-auto">
          <div className="w-20 h-20 rounded-full bg-[#ef4444]/15 border border-[#ef4444]/40 flex items-center justify-center text-[#ef4444] mb-5">
            <svg className="w-9 h-9" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
            </svg>
          </div>
          <h3 className="text-xl font-semibold text-[#f8f5ef] mb-2">Connection lost</h3>
          <p className="text-[#94a3b8] max-w-sm text-sm">Unable to load navigation destinations. Check your connection and try again.</p>
          <button
            type="button"
            onClick={() => setVariant('loading')}
            className="mt-6 px-6 py-2 rounded-full border border-[#ff6b4a]/50 bg-[#ff6b4a]/15 text-[#f8f5ef] hover:bg-[#ff6b4a] hover:text-[#070a14] transition-colors focus:outline-none focus:ring-2 focus:ring-[#ff6b4a]"
          >
            Retry
          </button>
        </div>
      )}

      {/* Idle / Loading Orbital Stage */}
      {variant !== 'empty' && variant !== 'error' && (
        <>
          <div
            className={`relative z-10 w-[340px] h-[340px] md:w-[440px] md:h-[440px] flex items-center justify-center my-auto transition-transform duration-700 ease-out ${
              variant === 'loading' ? 'opacity-50 pointer-events-none' : 'opacity-100'
            }`}
            style={{
              transform: `rotate(${ringRotation}deg)`,
              transition: reducedMotionRef.current ? 'none' : 'transform 0.7s cubic-bezier(0.22,1,0.36,1)',
            }}
          >
            {isOpen &&
              items.map((item, i) => {
                const angle = (i * baseAngle - 90) * (Math.PI / 180);
                const x = Math.cos(angle) * radius;
                const y = Math.sin(angle) * radius;
                const isActive = i === activeIndex;
                return (
                  <a
                    key={item.id}
                    href={item.href}
                    onClick={(e) => {
                      e.preventDefault();
                      setActiveIndex(i);
                      navigateToItem(item);
                    }}
                    className="group absolute flex flex-col items-center justify-center transition-all duration-300 ease-out focus:outline-none"
                    style={{
                      left: `calc(50% + ${x}px)`,
                      top: `calc(50% + ${y}px)`,
                      transform: `translate(-50%, -50%) rotate(${-ringRotation}deg)`,
                    }}
                    aria-current={isActive ? 'page' : undefined}
                    aria-label={`${item.label} — ${item.hint}`}
                  >
                    <div
                      className={`w-14 h-14 rounded-full border transition-all duration-300 flex flex-col items-center justify-center backdrop-blur-md ${
                        isActive
                          ? 'bg-[#ff6b4a] text-[#070a14] border-[#ff6b4a] ring-4 ring-[#ff6b4a]/25 shadow-[0_0_32px_rgba(255,107,74,0.45)] scale-110'
                          : 'bg-[#101629]/85 text-[#f8f5ef] border-white/20 hover:bg-[#1a2340] hover:border-[#a78bfa]/70'
                      }`}
                    >
                      <span className="text-[11px] font-black tracking-wider uppercase leading-none">
                        {item.code}
                      </span>
                    </div>
                    <span
                      className={`mt-2 px-2 py-0.5 rounded text-[10px] font-mono uppercase tracking-[0.15em] whitespace-nowrap transition-colors ${
                        isActive
                          ? 'text-[#ff6b4a] bg-[#070a14]/85 border border-[#ff6b4a]/40 font-bold'
                          : 'text-[#cbd5e1] bg-[#070a14]/70 border border-white/10 group-hover:text-white'
                      }`}
                    >
                      {item.label}
                    </span>
                  </a>
                );
              })}

            {/* Center hub button */}
            <button
              type="button"
              onClick={() => setIsOpen((o) => !o)}
              aria-expanded={isOpen}
              aria-label={isOpen ? 'Collapse navigation ring' : 'Expand navigation ring'}
              className="relative z-10 flex flex-col items-center justify-center w-24 h-24 rounded-full border border-[#a78bfa]/50 bg-[#0d1324]/90 hover:border-[#ff6b4a] text-[#f8f5ef] cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#ff6b4a] shadow-[0_0_35px_rgba(167,139,250,0.22)] transition-all"
              style={{
                transform: `rotate(${-ringRotation}deg)`,
              }}
            >
              <span className="text-lg font-black text-[#ff6b4a] leading-none">
                {isOpen ? '✕' : '⊕'}
              </span>
              <span className="mt-1 text-[9px] font-mono uppercase tracking-widest text-[#cbd5e1]">
                {isOpen ? 'CLOSE' : 'OPEN'}
              </span>
            </button>
          </div>

          {/* Active item detail panel */}
          {activeItem && (
            <div className="relative z-10 w-full max-w-lg text-center flex flex-col items-center gap-2">
              <div className="inline-block px-3.5 py-1 rounded-full border border-[#a78bfa]/35 bg-[#11172a]/85 text-[#c4b5fd] text-[10px] font-mono font-bold tracking-widest uppercase">
                {activeItem.hint}
              </div>
              <h2 className="text-4xl md:text-5xl font-black tracking-tight text-[#f8f5ef]">
                {activeItem.label}
              </h2>
              <div className="flex items-center gap-4 mt-1">
                <a
                  href={activeItem.href}
                  onClick={(e) => {
                    e.preventDefault();
                    navigateToItem(activeItem);
                  }}
                  className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#ff6b4a] text-[#070a14] text-xs font-bold uppercase tracking-wider hover:bg-[#ff8568] transition-colors focus:outline-none focus:ring-2 focus:ring-[#ff6b4a]"
                >
                  Enter {activeItem.label} →
                </a>
                {selectedNotice && (
                  <span className="text-[11px] font-mono text-[#a78bfa]">{selectedNotice}</span>
                )}
              </div>
            </div>
          )}
        </>
      )}
      </div>
    </section>
  );
}

Comp199ExperimentalNavigation.displayName = 'Comp199ExperimentalNavigation';
