"use client";

/**
 * @file src/components/02-navigation/COMP-230-OrganicFluidNavigation-God.tsx
 * @module sub_2_w5 — Kinetic Menu Architect
 * @description COMP-230: Organic & Fluid Navigation — Awwwards SOTY-caliber fluid
 * navigation with Canvas 2D cached-sprite metaball field, SVG gooey filter cluster,
 * organic serif typography, and bioluminescent depth cues. Zero-prop standalone mount.
 */

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  useTransition,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { prefersReducedMotion } from '../../motion/reduced-motion.ts';

type NavItem = {
  id: string;
  label: string;
  href?: string;
  desc?: string;
};

type COMP230Props = {
  items?: NavItem[];
  onItemSelect?: (item: NavItem) => void;
  isOpen?: boolean;
  onClose?: () => void;
};

// <----INSERT YOUR NAV LINKS----->
const DEFAULT_ITEMS: NavItem[] = [
  { id: 'discover', label: 'Discover', desc: 'Explore organic forms & fluid motion' },
  { id: 'flow', label: 'Flow', desc: 'Liquid layouts & adaptive currents' },
  { id: 'nature', label: 'Nature', desc: 'Biomorphic shapes & living systems' },
  { id: 'craft', label: 'Craft', desc: 'Hand-drawn contours & natural textures' },
  { id: 'connect', label: 'Connect', desc: 'Merge with the tidal ecosystem' },
];

// <----INSERT YOUR NAV LINKS----->
export default function COMP230OrganicFluidNavigation({
  items = DEFAULT_ITEMS,
  onItemSelect,
  isOpen: propIsOpen,
  onClose,
}: COMP230Props = {}) {
  const [isOpen, setIsOpen] = useState<boolean>(propIsOpen ?? true);
  const [hoveredIndex, setHoveredIndex] = useState<number>(0);
  const [selectedLabel, setSelectedLabel] = useState<string | null>(null);
  const [isReduced, setIsReduced] = useState<boolean>(() => prefersReducedMotion());

  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cursorRef = useRef<{ x: number; y: number } | null>(null);
  const hoveredRef = useRef<number>(0);
  const [, startTransition] = useTransition();
  const gooId = useId().replace(/:/g, '');

  useEffect(() => {
    hoveredRef.current = hoveredIndex;
  }, [hoveredIndex]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setIsReduced(mq.matches);
    const onChange = () => setIsReduced(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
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

  // ── Canvas 2D fluid metaball sprites & tidal filaments ───────────────────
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
    window.addEventListener('resize', resize);

    // Pre-render glowing radial sprites once (avoids per-frame gradient allocations)
    const makeBlobSprite = (innerColor: string, midColor: string) => {
      const off = document.createElement('canvas');
      off.width = 256;
      off.height = 256;
      // <----INSERT YOUR SHADER / VISUAL EFFECT----->
      const octx = off.getContext('2d');
      if (octx) {
        const g = octx.createRadialGradient(128, 128, 6, 128, 128, 128);
        g.addColorStop(0, innerColor);
        g.addColorStop(0.45, midColor);
        g.addColorStop(1, 'rgba(6,19,22,0)');
        octx.fillStyle = g;
        octx.fillRect(0, 0, 256, 256);
      }
      return off;
    };

    const sprites = [
      makeBlobSprite('rgba(45,212,191,0.34)', 'rgba(20,184,166,0.14)'),
      makeBlobSprite('rgba(251,146,60,0.24)', 'rgba(249,115,22,0.08)'),
      makeBlobSprite('rgba(56,189,248,0.28)', 'rgba(14,165,233,0.10)'),
    ];

    const blobs = Array.from({ length: 7 }, (_, i) => ({
      x: ((i + 0.5) / 7) * width,
      y: height * (0.25 + ((i * 37) % 50) / 100),
      vx: (i % 2 === 0 ? 1 : -1) * (0.35 + (i % 3) * 0.14),
      vy: (i % 3 === 0 ? -1 : 1) * (0.28 + (i % 2) * 0.12),
      radius: 140 + (i % 3) * 55,
      sprite: sprites[i % sprites.length],
      phase: i * 1.1,
    }));

    const renderFrame = (now: number) => {
      if (disposed) return;
      const t = now * 0.001;

      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#061316';
      ctx.fillRect(0, 0, width, height);

      // Bioluminescent metaball glow sprites
      ctx.globalCompositeOperation = 'lighter';
      for (const b of blobs) {
        if (!isReduced) {
          b.x += b.vx;
          b.y += b.vy + Math.sin(t * 0.8 + b.phase) * 0.25;
          if (b.x < -40 || b.x > width + 40) b.vx *= -1;
          if (b.y < -40 || b.y > height + 40) b.vy *= -1;
        }
        const r = b.radius * (1 + Math.sin(t + b.phase) * 0.08);
        ctx.drawImage(b.sprite, b.x - r, b.y - r, r * 2, r * 2);
      }

      if (cursorRef.current) {
        ctx.drawImage(sprites[0], cursorRef.current.x - 160, cursorRef.current.y - 160, 320, 320);
      }

      // Organic contour ribbons
      ctx.globalCompositeOperation = 'source-over';
      ctx.lineWidth = 1;
      for (let line = 0; line < 5; line++) {
        ctx.beginPath();
        ctx.strokeStyle =
          line === hoveredRef.current % 5
            ? 'rgba(45, 212, 191, 0.32)'
            : 'rgba(231, 247, 243, 0.07)';
        const baseY = height * (0.2 + line * 0.15);
        for (let x = 0; x <= width; x += 24) {
          const wave =
            Math.sin(x * 0.006 + t * 0.7 + line * 0.9) * 26 +
            Math.cos(x * 0.012 - t * 0.4 + line) * 10;
          if (x === 0) ctx.moveTo(x, baseY + wave);
          else ctx.lineTo(x, baseY + wave);
        }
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
          setSelectedLabel(`Entered ${item.label}`);
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, items, hoveredIndex, onItemSelect, onClose]);

  const activeItem = items[hoveredIndex] ?? items[0];

  return (
    <section
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={() => {
        cursorRef.current = null;
      }}
      className="relative min-h-screen w-full overflow-hidden bg-[#061316] text-[#e7f7f3] flex flex-col justify-between"
      aria-label="Organic fluid navigation"
    >
      {/* Inline SVG gooey filter */}
      <svg width="0" height="0" className="absolute overflow-hidden pointer-events-none" aria-hidden="true">
        <defs>
          <filter id={gooId} x="-25%" y="-25%" width="150%" height="150%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="8" result="blur" />
            <feColorMatrix
              in="blur"
              mode="matrix"
              values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -7"
              result="goo"
            />
            <feComposite in="SourceGraphic" in2="goo" operator="atop" />
          </filter>
        </defs>
      </svg>

      {/* Canvas2D metaball fluid field */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full z-0 pointer-events-none"
        aria-hidden="true"
      />

      {/* Header */}
      <header className="relative z-10 flex items-center justify-between px-6 sm:px-10 py-6 border-b border-[#e7f7f3]/10">
        <div className="flex items-center gap-3">
          <div className="flex items-center -space-x-1" style={{ filter: `url(#${gooId})` }} aria-hidden="true">
            <span className="w-3.5 h-3.5 rounded-full bg-[#2dd4bf]" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#fb923c]" />
          </div>
          <span className="font-serif italic text-lg tracking-tight text-[#e7f7f3]">
            FLUID<span className="text-[#2dd4bf] not-italic font-sans text-xs tracking-[0.28em] ml-2">ATELIER</span>
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            const next = !isOpen;
            setIsOpen(next);
            if (!next) onClose?.();
          }}
          aria-expanded={isOpen}
          className="px-5 py-2 rounded-full border border-[#2dd4bf]/40 bg-[#2dd4bf]/10 hover:bg-[#2dd4bf] hover:text-[#061316] font-mono text-[11px] uppercase tracking-[0.22em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2dd4bf]"
        >
          {isOpen ? 'Submerge Menu' : 'Surface Menu'}
        </button>
      </header>

      {isOpen ? (
        <main className="relative z-10 flex-1 max-w-6xl w-full mx-auto px-6 sm:px-10 py-8 lg:py-12 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Left: Organic Navigation Stream */}
          <div className="lg:col-span-7">
            <div className="mb-8 flex items-end justify-between">
              <h2 className="font-serif italic text-5xl sm:text-6xl leading-none tracking-tight text-[#e7f7f3]">
                Flow
              </h2>
              <span className="font-mono text-[10px] tracking-[0.3em] uppercase text-[#2dd4bf]">
                TIDAL STATE · 0{hoveredIndex + 1}
              </span>
            </div>

            <div className="space-y-3" role="menu">
              {items.map((item, idx) => {
                const isActive = hoveredIndex === idx;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="menuitem"
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => {
                      setHoveredIndex(idx);
                      onItemSelect?.(item);
                      setSelectedLabel(`Navigated to ${item.label}`);
                    }}
                    onMouseEnter={() => setHoveredIndex(idx)}
                    onFocus={() => setHoveredIndex(idx)}
                    className={`group relative w-full text-left px-6 py-4 rounded-[28px] border transition-all ${
                      isReduced ? 'duration-0' : 'duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]'
                    } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2dd4bf] ${
                      isActive
                        ? 'bg-[#0c262b]/75 border-[#2dd4bf]/55 translate-x-2 shadow-[0_12px_36px_rgba(45,212,191,0.12)]'
                        : 'bg-[#061316]/35 border-[#e7f7f3]/10 hover:border-[#2dd4bf]/30'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-4">
                        <span
                          className={`w-8 h-8 rounded-full flex items-center justify-center font-mono text-xs transition-colors ${
                            isActive
                              ? 'bg-[#2dd4bf] text-[#061316] font-bold'
                              : 'bg-[#e7f7f3]/5 text-[#2dd4bf]/70'
                          }`}
                        >
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <div>
                          <span className="block font-serif text-2xl text-[#e7f7f3]">
                            {item.label}
                          </span>
                          {item.desc && (
                            <span className="block text-xs text-[#e7f7f3]/60 mt-0.5">
                              {item.desc}
                            </span>
                          )}
                        </div>
                      </div>

                      <span
                        className={`w-2.5 h-2.5 rounded-full transition-transform ${
                          isActive ? 'bg-[#fb923c] scale-125' : 'bg-[#e7f7f3]/20 scale-75'
                        }`}
                        aria-hidden="true"
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Biomorphic Membrane Visualizer */}
          <aside className="lg:col-span-5">
            <div className="rounded-[36px] border border-[#2dd4bf]/25 bg-[#081b20]/65 backdrop-blur-md p-7">
              <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.26em] uppercase text-[#2dd4bf] mb-4">
                <span>MEMBRANE FIELD</span>
                <span>0{hoveredIndex + 1} / 0{items.length}</span>
              </div>

              <svg viewBox="0 0 280 220" className="w-full h-48 mb-4" aria-hidden="true">
                <defs>
                  <radialGradient id={`fluid-orb-${gooId}`} cx="45%" cy="40%" r="55%">
                    <stop offset="0%" stopColor="#2dd4bf" stopOpacity="0.6" />
                    <stop offset="65%" stopColor="#0f766e" stopOpacity="0.25" />
                    <stop offset="100%" stopColor="#fb923c" stopOpacity="0.08" />
                  </radialGradient>
                </defs>
                <g style={{ filter: `url(#${gooId})` }}>
                  <circle
                    cx={140 + (hoveredIndex - 2) * 14}
                    cy="110"
                    r={52 + (hoveredIndex % 3) * 8}
                    fill={`url(#fluid-orb-${gooId})`}
                  />
                  <circle
                    cx={102 + hoveredIndex * 18}
                    cy={84 + (hoveredIndex % 2) * 38}
                    r="28"
                    fill="#fb923c"
                    fillOpacity="0.35"
                  />
                </g>
                <circle cx="140" cy="110" r="88" fill="none" stroke="#e7f7f3" strokeOpacity="0.14" strokeDasharray="3 5" />
              </svg>

              <h3 className="font-serif italic text-3xl text-[#e7f7f3]">
                {activeItem?.label}
              </h3>
              <p className="text-sm text-[#e7f7f3]/70 mt-2 leading-relaxed">
                {activeItem?.desc}
              </p>
              {selectedLabel && (
                <p className="mt-4 font-mono text-[11px] uppercase tracking-[0.2em] text-[#fb923c]">
                  {selectedLabel}
                </p>
              )}
            </div>
          </aside>
        </main>
      ) : (
        <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 text-center">
          <p className="font-mono text-[10px] tracking-[0.34em] uppercase text-[#2dd4bf] mb-3">
            BIOLUMINESCENT FIELD ACTIVE
          </p>
          <h2 className="font-serif italic text-5xl text-[#e7f7f3] mb-6">
            Organic Navigation
          </h2>
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className="px-7 py-3.5 rounded-full bg-[#2dd4bf] text-[#061316] font-mono text-xs font-semibold uppercase tracking-[0.24em] hover:bg-[#fb923c] transition-colors"
          >
            Open Tidal Menu →
          </button>
        </main>
      )}

      <footer className="relative z-10 px-6 sm:px-10 py-5 border-t border-[#e7f7f3]/10 flex flex-wrap items-center justify-between gap-3 font-mono text-[10px] text-[#e7f7f3]/50 tracking-[0.24em] uppercase">
        <span>Organic Fluid System</span>
        <span>↑↓ Navigate · Enter Select · Esc Toggle</span>
      </footer>
    </section>
  );
}
