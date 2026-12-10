"use client";

import React, { useCallback, useEffect, useRef, useState } from 'react';

export interface NavItem {
  id: string;
  label: string;
  href?: string;
  description?: string;
  badge?: string;
  disabled?: boolean;
}

export interface MaximalistNavigationProps {
  items?: NavItem[];
  onItemSelect?: (item: NavItem) => void;
  className?: string;
  defaultOpen?: boolean;
}

// <----INSERT YOUR NAV LINKS----->
const DEFAULT_ITEMS: NavItem[] = [
  { id: 'opera', label: 'OPERA', badge: 'NEW', description: 'Grand performance' },
  { id: 'gallery', label: 'GALLERY', description: 'Visual excess' },
  { id: 'theatre', label: 'THEATRE', badge: 'ACT II', description: 'Dramatic acts' },
  { id: 'circus', label: 'CIRCUS', description: 'Spectacle & wonder' },
  { id: 'cabaret', label: 'CABARET', description: 'Night revelry' },
];

// <----INSERT YOUR NAV LINKS----->
const ACCENT_CYCLE = ['#ff3d8b', '#ff9f1c', '#a855f7', '#fb7185', '#f59e0b'];

/**
 * COMP-242 — Maximalist Navigation
 *
 * Theatrical high-density navigation stage with live Canvas 2D kinetic ribbon
 * field, layered expressive typography, chromatic badges, and full keyboard
 * traversal. Mounts open by default for live showcase with clean collapse stage.
 */
// <----INSERT YOUR NAV LINKS----->
export function MaximalistNavigation({
  items = DEFAULT_ITEMS,
  onItemSelect,
  className,
  defaultOpen = true,
}: MaximalistNavigationProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [activeIndex, setActiveIndex] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  const stageRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef({ x: 0.5, y: 0.5 });
  const activeRef = useRef(0);
  activeRef.current = activeIndex;

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Reactive Canvas 2D kinetic ribbon waves & floating geometry
  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return undefined;
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let disposed = false;
    let raf = 0;

    const resize = () => {
      const w = Math.max(stage.clientWidth, 1);
      const h = Math.max(stage.clientHeight, 1);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(stage);
    window.addEventListener('resize', resize);

    let time = 0;
    const render = () => {
      if (disposed) return;
      time += 0.016;
      const w = Math.max(stage.clientWidth, 1);
      const h = Math.max(stage.clientHeight, 1);

      ctx.clearRect(0, 0, w, h);

      // Draw expressive kinetic wave ribbons anchored to active menu index
      const px = pointerRef.current.x * w;
      const py = pointerRef.current.y * h;
      const focusColor = ACCENT_CYCLE[activeRef.current % ACCENT_CYCLE.length];

      for (let r = 0; r < 5; r++) {
        ctx.beginPath();
        const baseY = h * (0.2 + r * 0.16);
        const amp = 24 + r * 12 + (r === activeRef.current % 5 ? 18 : 0);
        const freq = 0.004 + r * 0.0012;
        const speed = time * (0.9 + r * 0.25);

        for (let x = 0; x <= w; x += 24) {
          const distCursor = Math.exp(-Math.pow((x - px) / 260, 2));
          const y =
            baseY +
            Math.sin(x * freq + speed) * amp +
            Math.cos(x * freq * 0.5 - speed * 0.7) * (amp * 0.45) +
            (py - baseY) * 0.18 * distCursor;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }

        ctx.strokeStyle = ACCENT_CYCLE[r % ACCENT_CYCLE.length];
        ctx.globalAlpha = r === activeRef.current % 5 ? 0.34 : 0.14;
        ctx.lineWidth = r === activeRef.current % 5 ? 2.2 : 1;
        ctx.stroke();
      }

      // Soft geometric ring accents around active focal anchor
      ctx.globalAlpha = 0.22;
      ctx.strokeStyle = focusColor;
      ctx.lineWidth = 1.5;
      const ringX = w * 0.78 + (pointerRef.current.x - 0.5) * 40;
      const ringY = h * (0.28 + activeRef.current * 0.11);
      ctx.beginPath();
      ctx.arc(ringX, ringY, 64 + Math.sin(time * 1.4) * 8, 0, Math.PI * 2);
      ctx.stroke();

      ctx.globalAlpha = 0.12;
      ctx.beginPath();
      ctx.arc(ringX, ringY, 108 + Math.cos(time * 1.1) * 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;

      if (!reducedMotion && !disposed) {
        raf = requestAnimationFrame(render);
      }
    };

    render();

    return () => {
      disposed = true;
      if (raf) cancelAnimationFrame(raf);
      ro?.disconnect();
      window.removeEventListener('resize', resize);
    };
  }, [reducedMotion]);

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLElement>) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    pointerRef.current.x = (e.clientX - rect.left) / Math.max(rect.width, 1);
    pointerRef.current.y = (e.clientY - rect.top) / Math.max(rect.height, 1);
  }, []);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (items.length === 0) return;
      if (!isOpen && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        setIsOpen(true);
        return;
      }
      if (!isOpen) return;
      if (e.key === 'Escape') {
        setIsOpen(false);
        return;
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((i) => (i + 1) % items.length);
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((i) => (i - 1 + items.length) % items.length);
        return;
      }
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        const item = items[activeIndex];
        if (item && !item.disabled) {
          onItemSelect?.(item);
        }
      }
    },
    [isOpen, activeIndex, items, onItemSelect]
  );

  const toggle = () => setIsOpen((prev) => !prev);
  const currentItem = items[activeIndex] ?? items[0];

  return (
    <nav
      ref={stageRef}
      onPointerMove={handlePointerMove}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      aria-label="Maximalist theatrical navigation"
      className={`relative w-full min-h-[680px] bg-[#120810] text-[#fff6ec] overflow-hidden flex flex-col justify-between font-serif selection:bg-[#ff3d8b]/40 ${className ?? ''}`}
    >
      {/* Kinetic ribbon Canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full z-0 block" aria-hidden="true" />

      {/* Atmospheric theatrical glows */}
      <div className="absolute inset-0 z-[1] overflow-hidden pointer-events-none">
        <div className="absolute -top-32 -left-32 w-[460px] h-[460px] bg-[#ff3d8b]/18 rounded-full blur-[140px]" />
        <div className="absolute -bottom-32 -right-32 w-[520px] h-[520px] bg-[#ff9f1c]/16 rounded-full blur-[150px]" />
        <div className="absolute top-1/3 right-1/4 w-[320px] h-[320px] bg-[#a855f7]/14 rounded-full blur-[130px]" />
      </div>

      {/* Top Stage Header */}
      <header className="relative z-20 pointer-events-none flex items-center justify-between px-6 md:px-12 pt-7 pb-4 border-b border-white/10">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={toggle}
            aria-label={isOpen ? 'Close navigation' : 'Open navigation'}
            aria-expanded={isOpen}
            className="pointer-events-auto relative w-12 h-12 rounded-full bg-gradient-to-br from-[#ff3d8b] via-[#ff7b3b] to-[#ffbe0b] text-white flex items-center justify-center shadow-[0_0_28px_rgba(255,61,139,0.45)] hover:scale-105 transition-transform duration-300 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#ff3d8b]/50"
          >
            <span className="sr-only">{isOpen ? 'Close menu' : 'Open menu'}</span>
            <div className="absolute inset-0 rounded-full border border-white/35" />
            <svg
              className="w-5 h-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              {isOpen ? (
                <>
                  <line x1="6" y1="6" x2="18" y2="18" />
                  <line x1="18" y1="6" x2="6" y2="18" />
                </>
              ) : (
                <>
                  <line x1="3" y1="12" x2="21" y2="12" />
                  <line x1="3" y1="6" x2="21" y2="6" />
                  <line x1="3" y1="18" x2="21" y2="18" />
                </>
              )}
            </svg>
          </button>

          <div>
            <p className="font-sans text-[10px] tracking-[0.35em] uppercase text-[#ffb3d1]">
              Grand Spectacle // Season IV
            </p>
            <p className="text-lg font-bold tracking-tight text-[#fff6ec]">MAXIMALIST DIRECTORY</p>
          </div>
        </div>

        <div className="hidden sm:flex items-center gap-3 font-sans text-[11px] tracking-[0.22em] uppercase text-[#fff6ec]/70">
          <span>Active Act:</span>
          <span className="px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[#ffbe0b] font-semibold">
            0{activeIndex + 1} &middot; {currentItem?.label}
          </span>
        </div>
      </header>

      {/* Main Navigation Stage */}
      <div className="relative z-10 pointer-events-none flex-1 max-w-7xl w-full mx-auto px-6 md:px-12 py-8 flex flex-col justify-center">
        {isOpen ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 pointer-events-auto">
              <div className="flex items-baseline gap-4 mb-6">
                <h1 className="text-4xl md:text-6xl font-black tracking-tighter text-[#fff6ec] leading-none">
                  MENU
                </h1>
                <span className="text-2xl font-light text-[#ff3d8b] tracking-widest">
                  // 0{items.length} ACTS
                </span>
              </div>

              <ul role="menu" className="space-y-2.5">
                {items.map((item, idx) => {
                  const isActive = idx === activeIndex;
                  const accent = ACCENT_CYCLE[idx % ACCENT_CYCLE.length];
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onMouseEnter={() => setActiveIndex(idx)}
                        onFocus={() => setActiveIndex(idx)}
                        onClick={() => {
                          setActiveIndex(idx);
                          if (!item.disabled) onItemSelect?.(item);
                        }}
                        className={`w-full flex items-center justify-between px-6 py-4 rounded-2xl border transition-all duration-300 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff3d8b] ${
                          isActive
                            ? 'bg-white/10 border-white/30 text-[#fff6ec] translate-x-2 shadow-[0_0_40px_rgba(255,61,139,0.28)]'
                            : 'bg-white/[0.02] border-white/5 text-[#fff6ec]/65 hover:text-[#fff6ec] hover:bg-white/[0.06] hover:border-white/15'
                        }`}
                        role="menuitem"
                        aria-current={isActive ? 'true' : undefined}
                      >
                        <div className="flex items-center gap-4">
                          <span
                            className="font-sans text-xs font-bold tracking-widest"
                            style={{ color: accent }}
                          >
                            0{idx + 1}
                          </span>
                          <span className="text-2xl md:text-3xl font-black tracking-tight leading-none">
                            {item.label}
                          </span>
                          {item.badge && (
                            <span
                              className="font-sans px-2.5 py-0.5 rounded-full text-[10px] font-black tracking-wider text-white uppercase shadow-md"
                              style={{ backgroundColor: accent }}
                            >
                              {item.badge}
                            </span>
                          )}
                        </div>
                        <span className="font-sans text-[11px] font-medium tracking-[0.2em] text-[#fff6ec]/60 uppercase">
                          {item.description}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Expressive Stage Preview Card */}
            <div className="lg:col-span-5 pointer-events-auto">
              <div className="rounded-3xl border border-white/15 bg-[#1d0c19]/75 backdrop-blur-md p-8 shadow-[0_20px_60px_rgba(0,0,0,0.45)]">
                <div className="flex items-center justify-between font-sans text-[11px] tracking-[0.25em] uppercase text-[#ffb3d1] mb-6">
                  <span>Featured Program</span>
                  <span>Act 0{activeIndex + 1}</span>
                </div>
                <p
                  className="text-5xl md:text-6xl font-black tracking-tighter leading-none mb-4"
                  style={{ color: ACCENT_CYCLE[activeIndex % ACCENT_CYCLE.length] }}
                >
                  {currentItem?.label}
                </p>
                <p className="font-sans text-sm leading-relaxed text-[#fff6ec]/80 mb-8">
                  {currentItem?.description ?? 'Curated theatrical experience'} &mdash; kinetic chromatic
                  staging with reactive ribbon field.
                </p>
                <div className="flex flex-wrap gap-2">
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setActiveIndex((n - 1) % items.length)}
                      className={`font-sans px-2.5 py-1 text-xs tracking-widest border-b transition-colors ${
                        (n - 1) % items.length === activeIndex
                          ? 'border-[#ff9f1c] text-[#ffbe0b] font-semibold'
                          : 'border-white/20 text-[#fff6ec]/50 hover:text-white'
                      }`}
                    >
                      0{n}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="pointer-events-auto max-w-xl mx-auto text-center rounded-3xl border border-white/15 bg-[#1b0b18]/80 backdrop-blur-md p-10">
            <p className="font-sans text-xs tracking-[0.3em] uppercase text-[#ff9f1c] mb-3">
              Curtain Closed
            </p>
            <h2 className="text-4xl md:text-5xl font-black tracking-tight text-[#fff6ec] mb-4">
              {currentItem?.label}
            </h2>
            <p className="font-sans text-sm text-[#fff6ec]/75 mb-6">
              Navigation collapsed. Re-open the theatrical index from the top-left emblem.
            </p>
            <button
              type="button"
              onClick={() => setIsOpen(true)}
              className="font-sans px-6 py-3 rounded-full bg-gradient-to-r from-[#ff3d8b] to-[#ff9f1c] text-white text-xs font-bold tracking-[0.2em] uppercase hover:scale-105 transition-transform"
            >
              Reveal Menu
            </button>
          </div>
        )}
      </div>

      {/* Footer keyboard guide */}
      <footer className="relative z-10 pointer-events-none px-6 md:px-12 py-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-4 font-sans text-[11px] tracking-[0.22em] uppercase text-[#fff6ec]/60">
        <span>&uarr;&darr; Traverse &middot; Enter Select &middot; Esc Close</span>
        <span>{reducedMotion ? 'Reduced motion active' : 'Live kinetic ribbons'}</span>
      </footer>
    </nav>
  );
}

export default MaximalistNavigation;
