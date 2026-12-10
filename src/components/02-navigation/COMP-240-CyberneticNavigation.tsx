"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';

export interface NavItem {
  id: string;
  label: string;
  href?: string;
  description?: string;
  status?: 'active' | 'offline' | 'warning';
  disabled?: boolean;
}

export interface CyberneticNavigationProps {
  items?: NavItem[];
  onItemSelect?: (item: NavItem) => void;
  className?: string;
}

// <----INSERT YOUR NAV LINKS----->
const DEFAULT_ITEMS: NavItem[] = [
  { id: 'neural', label: 'NEURAL LINK', status: 'active', description: 'Cognitive bus · 98.4% sync' },
  { id: 'synth', label: 'SYNTH CORE', status: 'active', description: 'Synthetic inference engine' },
  { id: 'uplink', label: 'UPLINK', status: 'warning', description: 'Orbital relay latency +18ms' },
  { id: 'firewall', label: 'FIREWALL', status: 'offline', description: 'Cold-standby airgap layer' },
];

// <----INSERT YOUR NAV LINKS----->
const STATUS_COLORS: Record<'active' | 'offline' | 'warning', string> = {
  active: '#00ffa3',
  offline: '#ff3366',
  warning: '#ffb800',
};

// <----INSERT YOUR NAV LINKS----->
export function CyberneticNavigation({
  items = DEFAULT_ITEMS,
  onItemSelect,
  className = '',
}: CyberneticNavigationProps) {
  const [isOpen, setIsOpen] = useState<boolean>(true);
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [query, setQuery] = useState<string>('');
  const [selectedNotice, setSelectedNotice] = useState<string | null>(null);
  const [reducedMotion, setReducedMotion] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  const hostRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const activeIdxRef = useRef<number>(0);
  const pointerTargetRef = useRef({ x: 0.5, y: 0.5, active: false });
  const smoothPointerRef = useRef({ x: 0.5, y: 0.5 });

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        (item.description?.toLowerCase().includes(q) ?? false) ||
        (item.status?.toLowerCase().includes(q) ?? false)
    );
  }, [items, query]);

  const safeIndex = Math.min(activeIndex, Math.max(0, filteredItems.length - 1));
  const activeItem = filteredItems[safeIndex];

  useEffect(() => {
    activeIdxRef.current = safeIndex;
  }, [safeIndex]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const updatePointer = useCallback((clientX: number, clientY: number) => {
    const el = hostRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    pointerTargetRef.current.x = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    pointerTargetRef.current.y = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    pointerTargetRef.current.active = true;
  }, []);

  const clearPointer = useCallback(() => {
    pointerTargetRef.current.active = false;
  }, []);

  // ── Canvas 2D Bio-Cybernetic Waveform Matrix ────────────────────────────
  useEffect(() => {
    const canvas = canvasRef.current;
    const host = hostRef.current;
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

    const renderFrame = (now: number) => {
      if (disposed) return;
      const t = reducedMotion ? 0.4 : now * 0.001;

      const pTarget = pointerTargetRef.current;
      const pSmooth = smoothPointerRef.current;
      const tx = !reducedMotion && pTarget.active ? pTarget.x : 0.5;
      const ty = !reducedMotion && pTarget.active ? pTarget.y : 0.5;
      pSmooth.x += (tx - pSmooth.x) * 0.09;
      pSmooth.y += (ty - pSmooth.y) * 0.09;
      const px = reducedMotion ? 0.5 : pSmooth.x;
      const py = reducedMotion ? 0.5 : pSmooth.y;
      const ox = px - 0.5;
      const oy = py - 0.5;

      ctx.fillStyle = '#030a07';
      ctx.fillRect(0, 0, width, height);

      if (!reducedMotion && pTarget.active) {
        const gx = px * width;
        const gy = py * height;
        const glow = ctx.createRadialGradient(gx, gy, 0, gx, gy, 210);
        glow.addColorStop(0, 'rgba(0, 255, 163, 0.12)');
        glow.addColorStop(1, 'rgba(0, 255, 163, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, width, height);
      }

      // Subtle emerald coordinate grid
      const gridStep = 56;
      const shiftX = ((ox * 24) % gridStep + gridStep) % gridStep;
      const shiftY = ((oy * 24) % gridStep + gridStep) % gridStep;
      ctx.strokeStyle = 'rgba(0, 255, 163, 0.05)';
      ctx.lineWidth = 1;
      for (let x = shiftX - gridStep; x < width; x += gridStep) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = shiftY - gridStep; y < height; y += gridStep) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      // Harmonic signal traces
      for (let wave = 0; wave < 3; wave++) {
        ctx.beginPath();
        ctx.strokeStyle =
          wave === 0 ? 'rgba(0, 255, 163, 0.22)' : 'rgba(184, 255, 225, 0.08)';
        ctx.lineWidth = wave === 0 ? 1.6 : 1;
        const baseY = height * (0.35 + wave * 0.16) + oy * (28 - wave * 6);
        const freq = 0.01 + activeIdxRef.current * 0.004 + wave * 0.003 + ox * 0.003;
        for (let x = 0; x <= width; x += 14) {
          const nx = x / width;
          const resonance =
            !reducedMotion && pTarget.active
              ? 1 + Math.exp(-Math.pow((nx - px) * 5, 2)) * 0.85
              : 1;
          const y =
            baseY +
            (Math.sin(x * freq + t * (1.2 + wave * 0.4)) * (22 - wave * 4) +
              Math.cos(x * 0.024 - t) * 8) *
              resonance;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      if (!reducedMotion) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    renderFrame(performance.now());

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [reducedMotion]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLElement>) => {
      if (e.key === 'Escape') {
        setIsOpen((o) => !o);
        return;
      }
      if (!isOpen || filteredItems.length === 0) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((i) => (i + 1) % filteredItems.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((i) => (i - 1 + filteredItems.length) % filteredItems.length);
      } else if (e.key === 'Enter' && !(e.target instanceof HTMLInputElement)) {
        const item = filteredItems[safeIndex];
        if (item && !item.disabled) {
          onItemSelect?.(item);
          setSelectedNotice(`CONNECTED // ${item.label}`);
        }
      }
    },
    [isOpen, filteredItems, safeIndex, onItemSelect]
  );

  const toggle = () => setIsOpen((prev) => !prev);
  const activeStatusColor = STATUS_COLORS[activeItem?.status ?? 'active'];

  return (
    <nav
      ref={hostRef}
      onKeyDown={handleKeyDown}
      onPointerMove={(e) => updatePointer(e.clientX, e.clientY)}
      onMouseMove={(e) => updatePointer(e.clientX, e.clientY)}
      onPointerLeave={clearPointer}
      onMouseLeave={clearPointer}
      aria-label="Cybernetic navigation"
      className={`relative min-h-screen w-full overflow-hidden bg-[#030a07] text-[#b8ffe1] font-mono flex flex-col justify-between ${className}`}
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full z-0 pointer-events-none"
        aria-hidden="true"
      />

      {/* Top Cybernetic Masthead */}
      <header className="relative z-10 flex items-center justify-between px-6 sm:px-10 py-5 border-b border-[#00ffa3]/20 bg-[#030a07]/60 backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={toggle}
            aria-label={isOpen ? 'Collapse cybernetic interface' : 'Open cybernetic interface'}
            aria-expanded={isOpen}
            className="w-11 h-11 rounded-full bg-[#06150f] border border-[#00ffa3]/45 text-[#00ffa3] flex items-center justify-center hover:bg-[#00ffa3] hover:text-[#030a07] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00ffa3]"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              {isOpen ? (
                <>
                  <line x1="6" y1="6" x2="18" y2="18" />
                  <line x1="18" y1="6" x2="6" y2="18" />
                </>
              ) : (
                <>
                  <line x1="4" y1="7" x2="20" y2="7" />
                  <line x1="4" y1="12" x2="20" y2="12" />
                  <line x1="4" y1="17" x2="20" y2="17" />
                </>
              )}
            </svg>
          </button>
          <div>
            <span className="block text-xs font-bold tracking-[0.26em] text-[#00ffa3] uppercase">
              CYBER_NAV // MATRIX
            </span>
            <span className="block text-[10px] tracking-[0.2em] text-[#b8ffe1]/55">
              {isOpen ? 'INTERFACE MOUNTED' : 'STANDBY MODE'}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={toggle}
          className="px-4 py-1.5 rounded border border-[#00ffa3]/40 text-[#00ffa3] hover:bg-[#00ffa3] hover:text-[#030a07] text-[11px] font-bold uppercase tracking-[0.2em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00ffa3]"
        >
          {isOpen ? 'MINIMIZE' : 'EXPAND'}
        </button>
      </header>

      {isOpen ? (
        <main className="relative z-10 flex-1 max-w-6xl w-full mx-auto px-6 sm:px-10 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left: Query & Network Node Directory */}
          <div className="lg:col-span-7">
            <div className="flex items-baseline gap-4 mb-6 border-b border-[#00ffa3]/25 pb-4">
              <h1 className="text-4xl sm:text-5xl font-bold tracking-[0.14em] text-[#00ffa3] leading-none">
                CYBER
              </h1>
              <span className="text-xl text-[#b8ffe1]/50 tracking-[0.35em] font-light">NAV</span>
              <span className="ml-auto text-[10px] tracking-[0.24em] text-[#b8ffe1]/60">
                {filteredItems.length} NODES
              </span>
            </div>

            {/* Live Network Filter Input */}
            <div className="relative mb-6">
              <label htmlFor="cyber-query-input" className="sr-only">
                Filter cybernetic nodes
              </label>
              <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-[#00ffa3]/65 text-sm pointer-events-none">
                &gt;
              </span>
              <input
                id="cyber-query-input"
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActiveIndex(0);
                }}
                placeholder="QUERY_NETWORK (e.g. neural, warning)"
                className="w-full bg-[#06150f]/80 border border-[#00ffa3]/30 rounded py-3 pl-9 pr-4 text-[#b8ffe1] placeholder-[#b8ffe1]/35 font-mono text-xs sm:text-sm tracking-[0.14em] outline-none focus:border-[#00ffa3] transition-colors"
              />
            </div>

            {filteredItems.length === 0 ? (
              <div className="p-6 border border-[#00ffa3]/20 rounded bg-[#06150f]/70 text-xs text-[#b8ffe1]/65">
                NO NETWORK NODES MATCH “{query}”.{' '}
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="text-[#00ffa3] underline underline-offset-4 ml-2"
                >
                  CLEAR FILTER
                </button>
              </div>
            ) : (
              <ul role="menu" className="space-y-2.5">
                {filteredItems.map((item, idx) => {
                  const status = item.status ?? 'active';
                  const color = STATUS_COLORS[status];
                  const isActive = idx === safeIndex;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveIndex(idx);
                          if (!item.disabled) {
                            onItemSelect?.(item);
                            setSelectedNotice(`CONNECTED // ${item.label}`);
                          }
                        }}
                        onMouseEnter={() => setActiveIndex(idx)}
                        onFocus={() => setActiveIndex(idx)}
                        role="menuitem"
                        aria-selected={isActive}
                        aria-disabled={item.disabled || undefined}
                        style={{
                          borderColor: isActive ? color : 'rgba(0, 255, 163, 0.16)',
                          boxShadow: isActive ? `0 0 28px -10px ${color}66` : 'none',
                        }}
                        className={`w-full flex items-center justify-between gap-4 px-5 py-4 rounded border text-left transition-all ${
                          reducedMotion ? 'duration-0' : 'duration-200'
                        } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00ffa3] ${
                          isActive ? 'bg-[#081f16]/90' : 'bg-[#04100b]/70 hover:bg-[#071912]/85'
                        }`}
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: color, boxShadow: `0 0 8px ${color}` }}
                            aria-hidden="true"
                          />
                          <span
                            className="text-base sm:text-lg font-bold tracking-tight truncate"
                            style={{ color: isActive ? color : '#b8ffe1' }}
                          >
                            {item.label}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          {item.description && (
                            <span className="hidden sm:inline-block text-[10px] text-[#b8ffe1]/60 tracking-[0.14em] uppercase">
                              {item.description}
                            </span>
                          )}
                          <span
                            className="text-[10px] font-bold uppercase tracking-[0.18em] px-2 py-0.5 rounded border"
                            style={{ color, borderColor: `${color}55` }}
                          >
                            {status}
                          </span>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Right: Active Cybernetic Node Terminal Readout */}
          <aside className="lg:col-span-5 border border-[#00ffa3]/25 rounded-lg bg-[#05140e]/85 backdrop-blur-md p-6 space-y-4">
            <div className="flex items-center justify-between text-[10px] tracking-[0.24em] uppercase text-[#00ffa3]/75">
              <span>NODE TELEMETRY</span>
              <span style={{ color: activeStatusColor }}>
                {(activeItem?.status ?? 'active').toUpperCase()}
              </span>
            </div>

            <svg viewBox="0 0 260 130" className="w-full h-32 border border-[#00ffa3]/15 rounded bg-[#030a07]" aria-hidden="true">
              <line x1="0" y1="65" x2="260" y2="65" stroke="#00ffa3" strokeOpacity="0.16" />
              <circle cx="130" cy="65" r="42" fill="none" stroke={activeStatusColor} strokeOpacity="0.3" strokeDasharray="4 4" />
              <path
                d={`M 16 65 Q 68 ${28 + safeIndex * 8}, 130 65 T 244 65`}
                fill="none"
                stroke={activeStatusColor}
                strokeWidth="2"
              />
              <circle cx="130" cy="65" r="5" fill={activeStatusColor} />
            </svg>

            <div>
              <h2 className="text-2xl font-bold text-[#b8ffe1]">
                {activeItem?.label ?? 'NO MATCH'}
              </h2>
              <p className="text-xs text-[#b8ffe1]/70 mt-1">
                {activeItem?.description ?? 'Adjust query filter to inspect network nodes.'}
              </p>
              {selectedNotice && (
                <p className="mt-3 text-xs font-bold tracking-[0.16em]" style={{ color: activeStatusColor }}>
                  {selectedNotice}
                </p>
              )}
            </div>
          </aside>
        </main>
      ) : (
        <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 text-center">
          <p className="text-[11px] tracking-[0.34em] text-[#00ffa3] uppercase mb-3">
            NEURAL BUS // IDLE STANDBY
          </p>
          <h2 className="text-4xl sm:text-5xl font-bold text-[#b8ffe1] mb-6">
            CYBERNETIC TERMINAL
          </h2>
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className="px-7 py-3.5 rounded border border-[#00ffa3] bg-[#00ffa3]/15 text-[#00ffa3] hover:bg-[#00ffa3] hover:text-[#030a07] text-xs font-bold uppercase tracking-[0.22em] transition-colors"
          >
            &gt; MOUNT INTERFACE
          </button>
        </main>
      )}

      {/* Footer Hints */}
      <footer className="relative z-10 px-6 sm:px-10 py-4 border-t border-[#00ffa3]/20 bg-[#030a07]/60 flex flex-wrap items-center gap-5 text-[#00ffa3]/65 text-[10px] tracking-[0.26em] uppercase font-bold">
        <span>ESC → TOGGLE</span>
        <span className="w-px h-3 bg-[#00ffa3]/25" aria-hidden="true" />
        <span>↑↓ → CYCLE</span>
        <span className="w-px h-3 bg-[#00ffa3]/25" aria-hidden="true" />
        <span>ENTER → CONNECT</span>
      </footer>
    </nav>
  );
}

export default CyberneticNavigation;
