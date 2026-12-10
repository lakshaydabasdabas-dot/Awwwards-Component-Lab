import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useReducedMotion } from './useReducedMotion';
import type { NavItem, SpatialNavProps } from './nav-types';

// <----INSERT YOUR NAV LINKS----->
const DEFAULT_ITEMS: NavItem[] = [
  {
    id: 'masterplan',
    label: 'Site Masterplan',
    description: 'DATUM 00 · URBAN AXIS & TOPOGRAPHY',
  },
  {
    id: 'foundation',
    label: 'Structural Core',
    description: 'DATUM -12 · REINFORCED CONCRETE & PILES',
  },
  {
    id: 'elevation',
    label: 'South Elevation',
    description: 'DATUM +24 · CANTILEVERED TRAVERTINE GRID',
  },
  {
    id: 'pavilion',
    label: 'Atrium Pavilion',
    description: 'DATUM +38 · DAYLIGHT DIFFUSION TRUSS',
  },
  {
    id: 'envelope',
    label: 'Thermal Envelope',
    description: 'DATUM +52 · DOUBLE-SKIN CURTAIN WALL',
  },
  {
    id: 'archive',
    label: 'Drawings & Specs',
    description: 'INDEX · BIM SCHEDULE & TOLERANCES',
  },
];

/**
 * COMP-228 — Architectural interfaces
 *
 * A rigid, structural navigation system built on Swiss architectural drafting
 * principles: baseline grids, thin structural rules, measurement callouts,
 * interactive SVG elevation diagrams, and strict alignment.
 *
 * States: idle / loading / empty / error
 * Keyboard: ArrowUp/ArrowDown/Home/End to move focus, Enter/Space to select, Esc to toggle
 * Motion: respects prefers-reduced-motion
 */
// <----INSERT YOUR NAV LINKS----->
export function ArchitecturalNav({
  items = DEFAULT_ITEMS,
  status = 'idle',
  onItemSelect,
  className = '',
  'aria-label': ariaLabel = 'Main navigation',
}: SpatialNavProps) {
  const reduced = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [open, setOpen] = useState<boolean>(true);
  const containerRef = useRef<HTMLElement>(null);
  const focusRefs = useRef<(HTMLAnchorElement | null)[]>([]);

  const effectiveItems = items.length > 0 ? items : DEFAULT_ITEMS;
  const listItems = effectiveItems.filter((i) => !i.disabled);
  const safeActive = Math.min(activeIndex, Math.max(0, listItems.length - 1));
  const currentItem = listItems[safeActive] ?? listItems[0];

  // Keyboard navigation
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen((o) => !o);
        return;
      }
      if (!open || listItems.length === 0) return;
      const current = focusRefs.current.findIndex(
        (node) => node && document.activeElement === node
      );
      let next = current;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        next = current < 0 ? 0 : (current + 1) % listItems.length;
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        next = current < 0 ? listItems.length - 1 : (current - 1 + listItems.length) % listItems.length;
      } else if (e.key === 'Home') {
        e.preventDefault();
        next = 0;
      } else if (e.key === 'End') {
        e.preventDefault();
        next = listItems.length - 1;
      }
      if (next !== current && next >= 0 && focusRefs.current[next]) {
        setActiveIndex(next);
        focusRefs.current[next]?.focus();
      }
    };
    el.addEventListener('keydown', handleKey);
    return () => el.removeEventListener('keydown', handleKey);
  }, [open, listItems.length]);

  const toggle = useCallback(() => setOpen((o) => !o), []);

  const selectItem = useCallback(
    (item: NavItem, index: number) => {
      if (item.disabled) return;
      setActiveIndex(index);
      onItemSelect?.(item);
    },
    [onItemSelect]
  );

  if (status === 'loading') {
    return (
      <nav
        className={`relative min-h-[680px] w-full bg-[#f2ede4] text-[#141413] p-8 ${className}`}
        aria-label={ariaLabel}
        aria-busy="true"
      >
        <div className="max-w-5xl mx-auto border-t border-[#141413]/20 pt-10 space-y-5">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-10 w-full bg-[#141413]/10 animate-pulse" />
          ))}
        </div>
      </nav>
    );
  }

  if (status === 'empty') {
    return (
      <nav
        className={`relative min-h-[680px] w-full bg-[#f2ede4] text-[#141413] flex items-center justify-center p-8 ${className}`}
        aria-label={ariaLabel}
      >
        <div className="text-center border border-[#141413]/15 p-12 max-w-md bg-[#e9e2d5]">
          <p className="font-mono text-[#d9381e] tracking-[0.25em] uppercase text-xs">
            No destinations plotted
          </p>
          <p className="mt-3 text-sm text-[#5e5950]">
            The structural grid awaits its first anchor point.
          </p>
        </div>
      </nav>
    );
  }

  if (status === 'error') {
    return (
      <nav
        className={`relative min-h-[680px] w-full bg-[#f2ede4] text-[#141413] flex items-center justify-center p-8 ${className}`}
        aria-label={ariaLabel}
      >
        <div className="text-center border border-[#d9381e]/35 p-12 max-w-md bg-[#e9e2d5]">
          <p className="font-mono text-[#d9381e] tracking-[0.25em] uppercase text-xs font-semibold">
            Structural error
          </p>
          <p className="mt-3 text-sm text-[#5e5950]">
            Could not load navigation anchors. Please refresh.
          </p>
          <button
            type="button"
            onClick={toggle}
            className="mt-6 px-5 py-2 border border-[#141413] text-xs font-mono uppercase tracking-[0.2em] hover:bg-[#d9381e] hover:text-white hover:border-[#d9381e] transition-colors"
          >
            Retry
          </button>
        </div>
      </nav>
    );
  }

  const elevationY = 58 + safeActive * 34;

  const handleStageCursorMove = (e: React.PointerEvent<HTMLElement>) => {
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    el.style.backgroundImage = `radial-gradient(540px circle at ${(nx * 100).toFixed(1)}% ${(ny * 100).toFixed(1)}%, rgba(217, 255, 63, 0.16), rgba(0, 212, 255, 0.08) 45%, transparent 75%)`;
    const rx = ((0.5 - ny) * 8).toFixed(2);
    const ry = ((nx - 0.5) * 10).toFixed(2);
    const tx = ((nx - 0.5) * 20).toFixed(1);
    const ty = ((ny - 0.5) * 16).toFixed(1);
    el.querySelectorAll<HTMLElement>(':scope > div, :scope > header, :scope > ul').forEach((child) => {
      if (getComputedStyle(child).position === 'fixed') return;
      child.style.transform = `perspective(1200px) rotateX(${rx}deg) rotateY(${ry}deg) translate3d(${tx}px, ${ty}px, 0)`;
      child.style.transition = 'transform 120ms ease-out';
    });
  };
  const handleStageCursorLeave = (e: React.PointerEvent<HTMLElement>) => {
    const el = e.currentTarget;
    el.style.backgroundImage = '';
    el.querySelectorAll<HTMLElement>(':scope > div, :scope > header, :scope > ul').forEach((child) => {
      child.style.transform = '';
      child.style.transition = 'transform 360ms ease-out';
    });
  };
  return (
    <nav
      onPointerMove={handleStageCursorMove}
      onPointerLeave={handleStageCursorLeave}
      className={`relative min-h-screen w-full bg-[#f2ede4] text-[#141413] overflow-hidden ${className}`}
      aria-label={ariaLabel}
      ref={(el) => {
        containerRef.current = el as HTMLElement | null;
      }}
    >
      {/* Blueprint drafting grid lines */}
      <svg
        className="absolute inset-0 w-full h-full pointer-events-none opacity-45"
        aria-hidden="true"
      >
        <defs>
          <pattern id="arch-vellum-grid" width="48" height="48" patternUnits="userSpaceOnUse">
            <path d="M 48 0 L 0 0 0 48" fill="none" stroke="#141413" strokeWidth="0.5" strokeOpacity="0.14" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#arch-vellum-grid)" />
      </svg>

      <div className="relative z-10 max-w-6xl mx-auto px-6 sm:px-10 py-10 md:py-14">
        {/* Architectural top ruler & datum callout */}
        <div className="flex items-center justify-between border-b border-[#141413]/20 pb-3 mb-4 font-mono text-[10px] tracking-[0.28em] uppercase text-[#5e5950]">
          <div className="flex items-center gap-3">
            <span className="inline-block w-2 h-2 bg-[#d9381e]" aria-hidden="true" />
            <span>DWG NO. A-104 · BASELINE GRID</span>
          </div>
          <span>SCALE 1:100 · MM</span>
        </div>

        {/* Trigger bar */}
        <button
          type="button"
          onClick={toggle}
          className="flex items-center gap-4 w-full py-5 text-left bg-transparent border-b border-[#141413]/25 outline-none focus-visible:ring-2 focus-visible:ring-[#d9381e]"
          aria-expanded={open}
          aria-controls="arch-nav-list"
        >
          <span className="font-mono text-xs font-semibold text-[#141413] tracking-[0.24em] uppercase">
            Browse structure
          </span>
          <span className="hidden sm:inline-block font-mono text-[11px] text-[#d9381e] tracking-[0.18em] uppercase">
            [{String(safeActive + 1).padStart(2, '0')} / {currentItem?.label}]
          </span>
          <span className="ml-auto font-mono text-[#5e5950] text-xs tracking-widest uppercase">
            {open ? 'Collapse' : 'Expand'}
          </span>
          <svg
            className={`w-4 h-4 transition-transform ${reduced ? 'duration-0' : 'duration-300'} ${
              open ? 'rotate-180' : ''
            }`}
            fill="none"
            stroke="#141413"
            strokeWidth="1.5"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
          </svg>
        </button>

        {/* Expandable 2-column Swiss Blueprint Panel */}
        <div
          id="arch-nav-list"
          className={`grid grid-cols-1 lg:grid-cols-12 gap-8 pt-6 transition-all ${
            open ? 'opacity-100' : 'hidden opacity-0'
          }`}
          role="menu"
        >
          {/* Left: Precision Index Rows */}
          <div className="lg:col-span-7 border border-[#141413]/15 bg-[#f7f3eb]/90 divide-y divide-[#141413]/12">
            {listItems.map((item, i) => {
              const active = safeActive === i;
              return (
                <a
                  key={item.id}
                  ref={(el) => {
                    focusRefs.current[i] = el;
                  }}
                  href={item.href || `#${item.id}`}
                  target={item.external ? '_blank' : undefined}
                  rel={item.external ? 'noopener noreferrer' : undefined}
                  onMouseEnter={() => setActiveIndex(i)}
                  onFocus={() => setActiveIndex(i)}
                  onClick={(e) => {
                    if (!item.href) e.preventDefault();
                    selectItem(item, i);
                  }}
                  className={`group flex items-center justify-between gap-4 px-5 py-4 text-left transition-colors ${
                    reduced ? 'duration-0' : 'duration-200'
                  } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#d9381e] ${
                    active
                      ? 'bg-[#141413] text-[#f2ede4]'
                      : 'text-[#141413] hover:bg-[#e9e2d5]'
                  }`}
                  role="menuitem"
                  aria-current={active ? 'true' : undefined}
                  tabIndex={0}
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <span
                      className={`font-mono text-[11px] tracking-tighter shrink-0 ${
                        active ? 'text-[#d9381e]' : 'text-[#5e5950]'
                      }`}
                    >
                      {`0${i + 1}.00`}
                    </span>
                    <div className="min-w-0">
                      <span className="block text-base sm:text-lg font-semibold tracking-tight truncate">
                        {item.label}
                      </span>
                      {item.description && (
                        <span
                          className={`block font-mono text-[10px] tracking-[0.16em] uppercase mt-0.5 truncate ${
                            active ? 'text-[#f2ede4]/65' : 'text-[#5e5950]'
                          }`}
                        >
                          {item.description}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span
                      className={`w-6 h-px transition-all ${
                        active ? 'bg-[#d9381e] w-10' : 'bg-[#141413]/25 group-hover:w-8'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="font-mono text-xs">{active ? '↗' : '+'}</span>
                  </div>
                </a>
              );
            })}
          </div>

          {/* Right: Live Architectural Section Blueprint Readout */}
          <aside className="lg:col-span-5 border border-[#141413]/15 bg-[#e9e2d5]/85 p-6 flex flex-col justify-between min-h-[340px]">
            <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.24em] uppercase text-[#5e5950]">
              <span>SECTION ELEVATION</span>
              <span className="text-[#d9381e]">ACTIVE: 0{safeActive + 1}.00</span>
            </div>

            {/* Interactive Drafting Elevation SVG */}
            <svg
              viewBox="0 0 340 260"
              className="w-full h-56 my-4 border border-[#141413]/15 bg-[#f2ede4]"
              aria-hidden="true"
            >
              {/* Vertical structural columns */}
              {[50, 115, 180, 245, 295].map((x) => (
                <line
                  key={x}
                  x1={x}
                  y1="16"
                  x2={x}
                  y2="244"
                  stroke="#141413"
                  strokeOpacity="0.2"
                  strokeDasharray="3 3"
                />
              ))}
              {/* Architectural elevation massing */}
              <rect x="50" y="54" width="195" height="170" fill="none" stroke="#141413" strokeWidth="1.2" />
              <rect x="115" y="34" width="180" height="190" fill="none" stroke="#141413" strokeOpacity="0.45" strokeWidth="1" />
              {/* Datum floors */}
              {listItems.map((_, idx) => {
                const y = 58 + idx * 34;
                const isSel = idx === safeActive;
                return (
                  <g key={idx}>
                    <line
                      x1="34"
                      y1={y}
                      x2="310"
                      y2={y}
                      stroke={isSel ? '#d9381e' : '#141413'}
                      strokeWidth={isSel ? '1.8' : '0.7'}
                      strokeOpacity={isSel ? '1' : '0.25'}
                    />
                    <text
                      x="10"
                      y={y + 3}
                      fontSize="8"
                      fontFamily="monospace"
                      fill={isSel ? '#d9381e' : '#5e5950'}
                    >
                      0{idx + 1}
                    </text>
                  </g>
                );
              })}
              {/* Active datum reticle */}
              <circle
                cx={115 + safeActive * 32}
                cy={elevationY}
                r="6"
                fill="#d9381e"
                fillOpacity="0.2"
                stroke="#d9381e"
                strokeWidth="1.5"
              />
              <circle cx={115 + safeActive * 32} cy={elevationY} r="2" fill="#d9381e" />
            </svg>

            <div className="border-t border-[#141413]/15 pt-4">
              <p className="font-serif text-2xl font-semibold tracking-tight text-[#141413]">
                {currentItem?.label}
              </p>
              <p className="font-mono text-[11px] text-[#5e5950] mt-1 tracking-wider uppercase">
                {currentItem?.description ?? 'Structural coordinate verified'}
              </p>
            </div>
          </aside>
        </div>

        {/* Baseline footer */}
        <div className="border-t border-[#141413]/15 mt-8 pt-4 flex flex-wrap items-center justify-between gap-3 font-mono text-[10px] text-[#5e5950] tracking-[0.22em] uppercase">
          <span>Structural system v1.2 &middot; baseline aligned</span>
          <span>↑↓ Navigate &middot; Home/End &middot; Esc Toggle</span>
        </div>
      </div>
    </nav>
  );
}

export default ArchitecturalNav;
