"use client";

/**
 * @file src/components/02-navigation/COMP-231-MaximalistNavigation-God.tsx
 * @module sub_2_w5 — Kinetic Menu Architect
 * @description COMP-231: Maximalist Visual Systems — Awwwards SOTY-caliber maximalist
 * navigation with Canvas 2D chromatic orb collage, bold poster typography, Roman numeral
 * badges, saturated inline color accents, and asymmetric manifesto preview. Zero-prop standalone mount.
 */

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useTransition,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { prefersReducedMotion } from '../../motion/reduced-motion.ts';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

type NavItem = {
  id: string;
  label: string;
  href?: string;
  desc?: string;
  badge?: string;
  color?: string;
};

type COMP231Props = {
  items?: NavItem[];
  onItemSelect?: (item: NavItem) => void;
  isOpen?: boolean;
  onClose?: () => void;
};

// <----INSERT YOUR NAV LINKS----->
const DEFAULT_ITEMS: NavItem[] = [
  { id: 'vision', label: 'Vision', desc: 'Our maximalist manifesto', badge: 'I', color: '#ff006e' },
  { id: 'excess', label: 'Excess', desc: 'More is unapologetically more', badge: 'II', color: '#8338ec' },
  { id: 'ornament', label: 'Ornament', desc: 'Decorative exuberance & texture', badge: 'III', color: '#3a86ff' },
  { id: 'chaos', label: 'Chaos', desc: 'Controlled graphic disorder', badge: 'IV', color: '#fb5607' },
  { id: 'layer', label: 'Layer', desc: 'Depth stacked upon chromatic depth', badge: 'V', color: '#ffbe0b' },
];

// <----INSERT YOUR NAV LINKS----->
export default function COMP231MaximalistNavigation({
  items = DEFAULT_ITEMS,
  onItemSelect,
  isOpen: propIsOpen,
  onClose,
}: COMP231Props = {}) {
  const [isOpen, setIsOpen] = useState<boolean>(propIsOpen ?? true);
  const [hoveredIndex, setHoveredIndex] = useState<number>(0);
  const [selectedNotice, setSelectedNotice] = useState<string | null>(null);
  const [isReduced, setIsReduced] = useState<boolean>(() => prefersReducedMotion());

  const outerRef = useRef<HTMLElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cursorRef = useRef<{ x: number; y: number } | null>(null);
  const activeColorRef = useRef<string>(DEFAULT_ITEMS[0].color ?? '#ff006e');
  const [, startTransition] = useTransition();

  const isScrollMode = useInteractionMode() === 'scroll';
  const scrollProgress = useScrollProgress(outerRef, isScrollMode);
  const scrollRef = useRef(0);
  scrollRef.current = scrollProgress;
  const isScrollModeRef = useRef(isScrollMode);
  isScrollModeRef.current = isScrollMode;

  useEffect(() => {
    if (!isScrollMode) return;
    setIsOpen(true);
    const nextIdx = Math.min(items.length - 1, Math.floor(scrollProgress * items.length));
    setHoveredIndex(nextIdx);
  }, [isScrollMode, scrollProgress, items.length]);

  useEffect(() => {
    activeColorRef.current = items[hoveredIndex]?.color ?? '#ff006e';
  }, [hoveredIndex, items]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setIsReduced(mq.matches);
    const handler = () => setIsReduced(mq.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  useEffect(() => {
    if (propIsOpen === undefined) return;
    startTransition(() => setIsOpen(propIsOpen));
  }, [propIsOpen]);

  const handlePointerMove = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (isReduced) return;
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect) return;
      cursorRef.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    },
    [isReduced]
  );

  // ── Canvas 2D chromatic orb & geometric burst backdrop ───────────────────
  useEffect(() => {
    const canvas = canvasRef.current;
    const host = containerRef.current;
    if (!canvas || !host) return;
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let disposed = false;
    let rafId = 0;
    let width = Math.max(1, host.clientWidth || 800);
    let height = Math.max(1, host.clientHeight || 600);

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, host.clientWidth || 800);
      height = Math.max(1, host.clientHeight || 600);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(host);
    window.addEventListener('resize', resize);

    const palette = ['#ff006e', '#8338ec', '#3a86ff', '#fb5607', '#ffbe0b'];
    const sprites = palette.map((hex) => {
      const off = document.createElement('canvas');
      off.width = 256;
      off.height = 256;
      // <----INSERT YOUR SHADER / VISUAL EFFECT----->
      const octx = off.getContext('2d');
      if (octx) {
        const g = octx.createRadialGradient(128, 128, 8, 128, 128, 128);
        g.addColorStop(0, `${hex}55`);
        g.addColorStop(0.5, `${hex}1f`);
        g.addColorStop(1, `${hex}00`);
        octx.fillStyle = g;
        octx.fillRect(0, 0, 256, 256);
      }
      return off;
    });

    const orbs = Array.from({ length: 8 }, (_, i) => ({
      x: ((i + 0.5) / 8) * width,
      y: height * (0.2 + ((i * 29) % 60) / 100),
      vx: (i % 2 === 0 ? 0.55 : -0.45),
      vy: (i % 3 === 0 ? -0.4 : 0.48),
      size: 160 + (i % 4) * 45,
      sprite: sprites[i % sprites.length],
      phase: i * 0.85,
    }));

    const renderFrame = (now: number) => {
      if (disposed) return;
      const t = now * 0.001;

      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#0d0714';
      ctx.fillRect(0, 0, width, height);

      ctx.globalCompositeOperation = 'lighter';
      const sp = isScrollModeRef.current ? scrollRef.current : 0;
      for (const orb of orbs) {
        if (!isReduced) {
          orb.x += orb.vx * (1 + sp * 1.4);
          orb.y += orb.vy * (1 + sp * 1.4);
          if (orb.x < -60 || orb.x > width + 60) orb.vx *= -1;
          if (orb.y < -60 || orb.y > height + 60) orb.vy *= -1;
        }
        const scale = 1 + Math.sin(t + orb.phase + sp * 5) * 0.14 + sp * 0.22;
        const r = orb.size * scale;
        const ox = orb.x + Math.sin(sp * Math.PI * 2 + orb.phase) * sp * 36;
        const oy = orb.y + Math.cos(sp * Math.PI * 2 + orb.phase) * sp * 28;
        ctx.drawImage(orb.sprite, ox - r, oy - r, r * 2, r * 2);
      }

      if (cursorRef.current) {
        ctx.drawImage(sprites[0], cursorRef.current.x - 160, cursorRef.current.y - 160, 320, 320);
      }

      // Expressive radial poster grid lines
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = isScrollModeRef.current ? `rgba(250, 245, 255, ${0.06 + sp * 0.1})` : 'rgba(250, 245, 255, 0.06)';
      ctx.lineWidth = 1;
      const cx = width * (0.72 - sp * 0.1);
      const cy = height * (0.5 - (sp - 0.5) * 0.12);
      for (let r = 80; r <= 340; r += 65) {
        ctx.beginPath();
        ctx.arc(cx, cy, r * (1 + sp * 0.18), 0, Math.PI * 2);
        ctx.stroke();
      }

      if (!isReduced) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    renderFrame(performance.now());

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener('resize', resize);
    };
  }, [isReduced]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
        onClose?.();
        return;
      }
      if (!isOpen) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setHoveredIndex((i) => (i + 1) % items.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setHoveredIndex((i) => (i - 1 + items.length) % items.length);
      } else if (e.key === 'Enter') {
        const item = items[hoveredIndex];
        if (item) {
          onItemSelect?.(item);
          setSelectedNotice(`Activated ${item.label.toUpperCase()}`);
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, items, hoveredIndex, onItemSelect, onClose]);

  const activeItem = items[hoveredIndex] ?? items[0];
  const activeColor = activeItem?.color ?? '#ff006e';
  const scrollPct = Math.round(scrollProgress * 100);

  return (
    <section
      ref={outerRef}
      className={`relative w-full ${isScrollMode ? 'min-h-[260vh] overflow-x-clip' : 'min-h-screen overflow-hidden flex flex-col justify-between'} bg-[#0d0714] text-[#faf5ff]`}
      aria-label="Maximalist visual navigation"
    >
      <div
        ref={containerRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={() => {
          cursorRef.current = null;
        }}
        className={
          isScrollMode
            ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-x-clip flex flex-col justify-between'
            : 'relative min-h-screen w-full flex flex-col justify-between'
        }
      >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full z-0 pointer-events-none"
        aria-hidden="true"
      />

      {/* Header */}
      <header className="relative z-10 flex items-center justify-between gap-4 px-6 sm:px-10 py-6 border-b border-[#faf5ff]/12">
        <div className="flex items-center gap-3">
          <span
            className="w-3 h-3 rounded-full"
            style={{ backgroundColor: activeColor, boxShadow: `0 0 18px ${activeColor}` }}
            aria-hidden="true"
          />
          <h1 className="text-lg font-black tracking-tighter uppercase italic">
            MAX<span style={{ color: activeColor }}>IMAL</span>
          </h1>
        </div>

        <div className="flex items-center gap-4">
          {isScrollMode && (
            <div className="flex items-center gap-2.5">
              <span className="font-mono text-[11px] font-bold tracking-[0.2em] uppercase" style={{ color: activeColor }}>
                SCROLL · {String(scrollPct).padStart(2, '0')}%
              </span>
              <span className="w-20 h-[2px] bg-[#faf5ff]/15 overflow-hidden" aria-hidden="true">
                <span className="block h-full" style={{ width: `${scrollPct}%`, backgroundColor: activeColor }} />
              </span>
            </div>
          )}
          <button
            type="button"
            onClick={() => {
              const next = !isOpen;
              setIsOpen(next);
              if (!next) onClose?.();
            }}
            aria-expanded={isOpen}
            className="px-4 py-2 border-2 border-[#faf5ff]/25 bg-[#faf5ff]/5 hover:border-[#ff006e] hover:bg-[#ff006e] hover:text-white font-mono text-xs font-bold uppercase tracking-[0.2em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffbe0b]"
          >
            {isOpen ? 'Close Index' : 'Open Index'}
          </button>
        </div>
      </header>

      {isOpen ? (
        <main className="relative z-10 flex-1 max-w-6xl w-full mx-auto px-6 sm:px-10 py-8 lg:py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left: Bold Poster Menu List */}
          <div className="lg:col-span-7">
            <div className="mb-6 flex items-baseline justify-between">
              <h2
                className="text-5xl sm:text-6xl font-black leading-none tracking-tighter italic uppercase select-none bg-clip-text text-transparent"
                style={{
                  backgroundImage: `linear-gradient(120deg, #faf5ff 10%, ${activeColor} 60%, #ffbe0b 100%)`,
                }}
              >
                Excess
              </h2>
              <span className="font-mono text-[10px] tracking-[0.28em] uppercase px-3 py-1 border border-[#faf5ff]/20">
                EDITION 2026
              </span>
            </div>

            <div className="space-y-3" role="menu">
              {items.map((item, idx) => {
                const isActive = hoveredIndex === idx;
                const itemColor = item.color ?? '#ff006e';
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="menuitem"
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => {
                      setHoveredIndex(idx);
                      onItemSelect?.(item);
                      setSelectedNotice(`Opened ${item.label.toUpperCase()}`);
                    }}
                    onMouseEnter={() => setHoveredIndex(idx)}
                    onFocus={() => setHoveredIndex(idx)}
                    style={{
                      borderColor: isActive ? itemColor : 'rgba(250,245,255,0.12)',
                      boxShadow: isActive ? `0 10px 32px -10px ${itemColor}88` : 'none',
                    }}
                    className={`group relative w-full text-left px-6 py-4 border-2 transition-all ${
                      isReduced ? 'duration-0' : 'duration-300'
                    } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffbe0b] ${
                      isActive ? 'bg-[#1a1026]/85 -translate-y-0.5' : 'bg-[#0d0714]/55 hover:bg-[#160d20]/75'
                    }`}
                  >
                    {/* Corner brackets */}
                    <span
                      className="absolute top-0 left-0 w-2.5 h-2.5 border-t-2 border-l-2"
                      style={{ borderColor: isActive ? itemColor : 'rgba(250,245,255,0.35)' }}
                      aria-hidden="true"
                    />
                    <span
                      className="absolute bottom-0 right-0 w-2.5 h-2.5 border-b-2 border-r-2"
                      style={{ borderColor: isActive ? itemColor : 'rgba(250,245,255,0.35)' }}
                      aria-hidden="true"
                    />

                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-5 min-w-0">
                        <span
                          className="w-9 h-9 rounded-full flex items-center justify-center font-mono text-xs font-black text-[#0d0714] shrink-0 transition-transform"
                          style={{
                            backgroundColor: itemColor,
                            transform: isActive ? 'scale(1.12) rotate(-6deg)' : 'scale(0.92)',
                          }}
                        >
                          {item.badge ?? idx + 1}
                        </span>
                        <div className="min-w-0">
                          <span
                            className="block text-xl sm:text-2xl font-black tracking-tight italic uppercase truncate transition-colors"
                            style={{ color: isActive ? itemColor : '#faf5ff' }}
                          >
                            {item.label}
                          </span>
                          {item.desc && (
                            <span className="block font-mono text-[10px] tracking-[0.2em] uppercase text-[#faf5ff]/60 mt-0.5 truncate">
                              {item.desc}
                            </span>
                          )}
                        </div>
                      </div>
                      <span
                        className="font-mono text-xs font-bold shrink-0"
                        style={{ color: isActive ? itemColor : 'rgba(250,245,255,0.35)' }}
                      >
                        {String(idx + 1).padStart(2, '0')} ↗
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Maximalist Art-Poster Preview Card */}
          <aside className="lg:col-span-5">
            <div
              className="relative border-2 p-7 bg-[#150c20]/80 backdrop-blur-md overflow-hidden transition-transform duration-150"
              style={{
                borderColor: activeColor,
                boxShadow: `0 24px 60px -15px ${activeColor}55`,
                transform: isScrollMode && !isReduced ? `perspective(900px) rotateY(${((scrollProgress - 0.5) * 14).toFixed(2)}deg)` : undefined,
              }}
            >
              <div
                className="absolute -right-6 -top-8 text-[9rem] font-black italic leading-none opacity-15 select-none pointer-events-none"
                style={{ color: activeColor }}
                aria-hidden="true"
              >
                {activeItem?.badge ?? 'I'}
              </div>

              <div className="relative z-10">
                <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.26em] uppercase mb-5">
                  <span style={{ color: activeColor }}>SWATCH {activeColor.toUpperCase()}</span>
                  <span className="text-[#faf5ff]/55">LAYER 0{hoveredIndex + 1}</span>
                </div>

                {/* Expressive SVG Starburst Emblem */}
                <svg
                  viewBox="0 0 240 160"
                  className="w-full h-40 mb-5 transition-transform duration-150"
                  aria-hidden="true"
                  style={isScrollMode && !isReduced ? { transform: `rotate(${(scrollProgress * 160).toFixed(1)}deg) scale(${(1 + Math.sin(scrollProgress * Math.PI) * 0.16).toFixed(3)})` } : undefined}
                >
                  <rect x="8" y="8" width="224" height="144" fill="none" stroke={activeColor} strokeOpacity="0.4" strokeWidth="1.5" />
                  <polygon
                    points="120,14 142,60 192,62 152,94 166,144 120,114 74,144 88,94 48,62 98,60"
                    fill={activeColor}
                    fillOpacity="0.22"
                    stroke={activeColor}
                    strokeWidth="2"
                  />
                  <circle cx="120" cy="82" r="24" fill="#ffbe0b" fillOpacity="0.35" stroke="#faf5ff" strokeWidth="1.5" />
                </svg>

                <h3 className="text-3xl font-black italic uppercase tracking-tight text-[#faf5ff]">
                  {activeItem?.label}
                </h3>
                <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#faf5ff]/70 mt-2 leading-relaxed">
                  {activeItem?.desc}
                </p>
                {selectedNotice && (
                  <p className="mt-4 font-mono text-xs font-bold uppercase tracking-[0.2em]" style={{ color: activeColor }}>
                    ★ {selectedNotice}
                  </p>
                )}
              </div>
            </div>
          </aside>
        </main>
      ) : (
        <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 text-center">
          <p className="font-mono text-xs tracking-[0.34em] uppercase mb-3" style={{ color: activeColor }}>
            CHROMATIC SYSTEM READY
          </p>
          <h2 className="text-5xl sm:text-6xl font-black italic uppercase tracking-tighter text-[#faf5ff] mb-6">
            Maximalist Menu
          </h2>
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            style={{ backgroundColor: activeColor }}
            className="px-8 py-4 text-white font-black uppercase tracking-[0.22em] text-xs border-2 border-[#faf5ff] hover:scale-105 transition-transform"
          >
            Unleash Navigation →
          </button>
        </main>
      )}

      <footer className="relative z-10 px-6 sm:px-10 py-5 border-t border-[#faf5ff]/12 flex flex-wrap items-center justify-between gap-3 font-mono text-[10px] font-bold text-[#faf5ff]/50 tracking-[0.25em] uppercase">
        <span>MAXIMALISM · MORE IS MORE</span>
        <span>↑↓ Navigate · Enter Select · Esc Toggle</span>
      </footer>
      </div>
    </section>
  );
}
