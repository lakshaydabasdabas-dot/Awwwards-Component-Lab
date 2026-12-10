/* COMP-111 · 07-buttons · Architectural interfaces — "Concrete Grid" CTA
 *
 * Visual identity: brutalist concrete surface with a structural grid overlay,
 * hard drop shadows, and a reveal animation where an inner panel slides up on
 * hover like a lifting slab. States: idle / hover / active / loading (grid
 * scan) / error (cracked red) / empty (dimmed hollow). Full keyboard support,
 * prefers-reduced-motion safe.
 */
import type React from 'react';
import { useEffect, useState, useCallback } from 'react';
import { Zap, AlertCircle, Loader2, Box } from 'lucide-react';
import { injectKeyframes } from '../../motion/keyframes';

injectKeyframes(
  'comp111-keyframes',
  `
  @keyframes comp111-lift {
    0% { transform: translate(0, 0); }
    100% { transform: translate(-4px, -4px); }
  }
  @keyframes comp111-scan {
    0% { transform: translateX(-100%); }
    100% { transform: translateX(100%); }
  }
  @keyframes comp111-crack {
    0%, 100% { box-shadow: 8px 8px 0 #ff4d4f; }
    50% { box-shadow: 10px 10px 0 #ff4d4f, 0 0 24px rgba(255,77,79,0.5); }
  }
`
);

export interface Comp111Props {
  label?: string;
  onClick?: () => void;
  disabled?: boolean;
  loading?: boolean;
  error?: boolean;
  empty?: boolean;
  className?: string;
}

type PreviewMode = 'prop' | 'idle' | 'loading' | 'error' | 'empty';

// <----INSERT YOUR BUTTON / CTA DESIGN----->
export function Comp111ConcreteGridButton({
  label = 'LOAD MODULE',
  onClick,
  disabled = false,
  loading: loadingProp = false,
  error: errorProp = false,
  empty: emptyProp = false,
  className = '',
}: Comp111Props) {
  const [focused, setFocused] = useState(false);
  const [active, setActive] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [previewMode, setPreviewMode] = useState<PreviewMode>('prop');
  const [moduleIndex, setModuleIndex] = useState(0);

  const modules = ['MOD-01 · TRUSS', 'MOD-02 · SHEAR', 'MOD-03 · CANTILEVER'];

  useEffect(() => {
    setPreviewMode('prop');
  }, [loadingProp, errorProp, emptyProp]);

  const loading = previewMode === 'prop' ? loadingProp : previewMode === 'loading';
  const error = previewMode === 'prop' ? errorProp : previewMode === 'error';
  const empty = previewMode === 'prop' ? emptyProp : previewMode === 'empty';

  const state = loading ? 'loading' : error ? 'error' : empty ? 'empty' : active ? 'active' : 'idle';
  const isReducedMotion =
    typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const dim = disabled || loading || empty;

  const triggerModule = useCallback(() => {
    if (dim) return;
    setModuleIndex((idx) => (idx + 1) % modules.length);
    onClick?.();
  }, [dim, modules.length, onClick]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if ((e.key === 'Enter' || e.key === ' ') && !dim) {
        e.preventDefault();
        setActive(true);
      }
    },
    [dim]
  );

  const handleKeyUp = useCallback(
    (e: React.KeyboardEvent) => {
      if ((e.key === 'Enter' || e.key === ' ') && !dim) {
        setActive(false);
        triggerModule();
      }
    },
    [dim, triggerModule]
  );

  const shadowColor = error ? '#ff4d4f' : empty ? '#52525b' : '#ff5c35';
  const lifted = !isReducedMotion && (hovered || focused) && !dim;

  const cx =
    'relative inline-flex items-center justify-center overflow-hidden rounded-none border-2 border-solid ' +
    'px-9 md:px-12 py-4 md:py-5 text-xs md:text-sm font-mono tracking-[0.22em] uppercase ' +
    'bg-[#1c1f26] text-[#f4f4f5] transition-all duration-200 ease-out select-none ' +
    'focus:outline-none focus:ring-2 focus:ring-[#ff5c35] ' +
    (dim ? 'opacity-65 cursor-not-allowed ' : 'cursor-pointer ') +
    className;

  const baseStyle: React.CSSProperties = {
    borderColor: error ? '#ff4d4f' : empty ? '#52525b' : '#e4e4e7',
    boxShadow: active && !dim
      ? `3px 3px 0px ${shadowColor}`
      : lifted
      ? `10px 10px 0px ${shadowColor}`
      : `7px 7px 0px ${shadowColor}`,
    transform:
      isReducedMotion || dim
        ? 'none'
        : active
        ? 'translate(4px, 4px)'
        : lifted
        ? 'translate(-3px, -3px)'
        : 'none',
  };
  if (isReducedMotion) {
    baseStyle.transition = 'none';
    baseStyle.animation = 'none';
  }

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
    <section
      onPointerMove={handleStageCursorMove}
      onPointerLeave={handleStageCursorLeave}
      className="relative w-full min-h-[680px] bg-[#101216] text-[#f4f4f5] flex flex-col items-center justify-between overflow-hidden px-6 py-10"
      role="region"
      aria-label="Concrete grid brutalist CTA stage"
    >
      {/* Full-stage architectural concrete grid & datum crosshairs */}
      <svg
        className="absolute inset-0 z-0 w-full h-full pointer-events-none opacity-45"
        viewBox="0 0 1200 720"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <defs>
          <pattern id="comp111-stage-grid" width="60" height="60" patternUnits="userSpaceOnUse">
            <path d="M 60 0 L 0 0 0 60" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="1200" height="720" fill="url(#comp111-stage-grid)" />
        <line x1="0" y1="360" x2="1200" y2="360" stroke="rgba(255,92,53,0.25)" strokeWidth="1" strokeDasharray="8 8" />
        <line x1="600" y1="0" x2="600" y2="720" stroke="rgba(255,92,53,0.25)" strokeWidth="1" strokeDasharray="8 8" />
        <rect x="340" y="210" width="520" height="300" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
      </svg>

      {/* Top Structural Header */}
      <header className="relative z-10 w-full max-w-4xl flex flex-wrap items-center justify-between gap-4 text-[11px] font-mono uppercase tracking-[0.22em]">
        <div className="flex items-center gap-2.5 text-[#ff5c35]">
          <Box className="w-4 h-4" aria-hidden="true" />
          <span>PRECAST CONCRETE · BRUTALIST SLAB</span>
        </div>
        <div className="flex items-center gap-3 text-[#a1a1aa]">
          <span>BAY: {modules[moduleIndex]}</span>
        </div>
      </header>

      {/* Centered Brutalist Concrete Button */}
      <div className="relative z-10 my-auto flex flex-col items-center gap-6">
        <button
          type="button"
          aria-disabled={dim ? true : undefined}
          aria-busy={loading || undefined}
          aria-label={label}
          disabled={dim}
          onKeyDown={handleKeyDown}
          onKeyUp={handleKeyUp}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onMouseEnter={() => !dim && setHovered(true)}
          onMouseLeave={() => {
            setHovered(false);
            setActive(false);
          }}
          onMouseDown={() => !dim && setActive(true)}
          onMouseUp={() => setActive(false)}
          onClick={triggerModule}
          className={cx}
          data-state={state}
          data-focus={focused ? 'true' : 'false'}
          style={baseStyle}
        >
          {/* Structural grid background */}
          <span className="absolute inset-0 z-0 opacity-75 pointer-events-none" aria-hidden="true">
            <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
              <defs>
                <pattern id="comp111-grid" width="25" height="25" patternUnits="userSpaceOnUse">
                  <path d="M 25 0 L 0 0 0 25" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
                </pattern>
              </defs>
              <rect width="100" height="100" fill="url(#comp111-grid)" />
            </svg>
          </span>

          {/* Lifting inner slab */}
          <span
            className="absolute inset-[5px] z-0 rounded-none border border-solid pointer-events-none transition-all duration-200"
            aria-hidden="true"
            style={{
              borderColor: error ? 'rgba(255,77,79,0.65)' : lifted ? 'rgba(255,92,53,0.85)' : 'rgba(255,255,255,0.2)',
              backgroundColor: lifted ? 'rgba(255,92,53,0.08)' : 'rgba(255,255,255,0.02)',
            }}
          />

          {/* Loading scan */}
          <span
            className="absolute inset-0 z-0 pointer-events-none"
            aria-hidden="true"
            style={
              state === 'loading' && !isReducedMotion
                ? {
                    background: 'linear-gradient(90deg, transparent 0%, rgba(255,92,53,0.35) 50%, transparent 100%)',
                    animation: 'comp111-scan 1.2s linear infinite',
                  }
                : undefined
            }
          />

          <span className="relative z-10 flex items-center gap-3">
            {!loading && !error ? (
              <Zap className="w-4 h-4 md:w-5 md:h-5" style={{ color: empty ? '#71717a' : '#ff5c35' }} aria-hidden="true" />
            ) : loading ? (
              <Loader2 className="w-4 h-4 md:w-5 md:h-5 animate-spin text-[#ff5c35]" aria-hidden="true" />
            ) : (
              <AlertCircle className="w-4 h-4 md:w-5 md:h-5 text-[#ff4d4f]" aria-hidden="true" />
            )}
            <span className={!loading && !error ? 'font-bold text-white' : 'font-medium text-white'}>
              {loading ? 'POURING…' : error ? 'FRACTURE' : empty ? 'HOLLOW' : label}
            </span>
          </span>
        </button>

        <div className="flex flex-wrap items-center justify-center gap-2" role="group" aria-label="Concrete module">
          {modules.map((mod, idx) => (
            <button
              key={mod}
              type="button"
              onClick={() => setModuleIndex(idx)}
              aria-pressed={moduleIndex === idx}
              className={`px-3 py-1 text-[10px] font-mono uppercase tracking-[0.18em] border transition-colors focus:outline-none focus:ring-2 focus:ring-[#ff5c35] ${
                moduleIndex === idx
                  ? 'bg-[#ff5c35]/20 border-[#ff5c35] text-white'
                  : 'bg-white/[0.03] border-white/15 text-[#a1a1aa] hover:text-white'
              }`}
            >
              {mod}
            </button>
          ))}
        </div>
      </div>

      {/* Bottom Controls & Hint */}
      <footer className="relative z-10 w-full max-w-4xl flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="State preview">
          {(['idle', 'loading', 'error', 'empty'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setPreviewMode(st)}
              aria-pressed={state === st}
              className={`px-3 py-1 text-[10px] font-mono uppercase tracking-[0.18em] border transition-colors focus:outline-none focus:ring-2 focus:ring-[#ff5c35] ${
                state === st
                  ? 'bg-[#ff5c35]/20 border-[#ff5c35] text-white'
                  : 'bg-white/[0.03] border-white/15 text-[#a1a1aa] hover:text-white'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
        <span className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#a1a1aa]">
          Click or Enter / Space to lift slab and load next bay
        </span>
      </footer>
    </section>
  );
}
