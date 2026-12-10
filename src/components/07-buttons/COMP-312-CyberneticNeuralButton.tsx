/* COMP-109 · 07-buttons · Cybernetic interfaces — "Neural Link" CTA
 *
 * Visual identity: dark circuit-board panel with faint trace lines, a neon
 * cyan border glow that intensifies on hover, and a scanline overlay.
 * States: idle / hover / active / loading (streaming data pulses) / error
 * (red alert pulse) / empty (dimmed disabled). Full keyboard support and
 * prefers-reduced-motion safe.
 */
import type React from 'react';
import { useEffect, useRef, useState, useCallback } from 'react';
import { Zap, AlertCircle, Loader2 } from 'lucide-react';
import { injectKeyframes } from '../../motion/keyframes';

injectKeyframes(
  'comp109-keyframes',
  `
  @keyframes comp109-scan {
    0% { transform: translateY(-100%); }
    100% { transform: translateY(100%); }
  }
  @keyframes comp109-pulse {
    0%, 100% { opacity: 0.4; box-shadow: 0 0 12px rgba(0,242,255,0.35); }
    50% { opacity: 0.9; box-shadow: 0 0 30px rgba(0,242,255,0.75), inset 0 0 18px rgba(0,242,255,0.2); }
  }
  @keyframes comp109-alert {
    0%, 100% { box-shadow: 0 0 10px rgba(255,77,79,0.35); border-color: rgba(255,77,79,0.5); }
    50% { box-shadow: 0 0 25px rgba(255,77,79,0.8); border-color: rgba(255,77,79,0.9); }
  }
  @keyframes comp109-trace {
    0% { stroke-dashoffset: 240; }
    100% { stroke-dashoffset: 0; }
  }
`
);

export interface Comp109Props {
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
export function Comp109CyberneticNeuralButton({
  label = 'INITIATE LINK',
  onClick,
  disabled = false,
  loading: loadingProp = false,
  error: errorProp = false,
  empty: emptyProp = false,
  className = '',
}: Comp109Props) {
  const ref = useRef<HTMLButtonElement>(null);
  const pulseTimerRef = useRef<number | null>(null);
  const [focused, setFocused] = useState(false);
  const [active, setActive] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [previewMode, setPreviewMode] = useState<PreviewMode>('prop');
  const [packets, setPackets] = useState(0);
  const [surging, setSurging] = useState(false);

  useEffect(() => {
    setPreviewMode('prop');
  }, [loadingProp, errorProp, emptyProp]);

  useEffect(() => {
    return () => {
      if (pulseTimerRef.current !== null) window.clearTimeout(pulseTimerRef.current);
    };
  }, []);

  const loading = previewMode === 'prop' ? loadingProp : previewMode === 'loading';
  const error = previewMode === 'prop' ? errorProp : previewMode === 'error';
  const empty = previewMode === 'prop' ? emptyProp : previewMode === 'empty';

  const isReducedMotion =
    typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  const triggerAction = useCallback(() => {
    if (disabled || loading || empty) return;
    setPackets((p) => p + 1);
    setSurging(true);
    if (pulseTimerRef.current !== null) window.clearTimeout(pulseTimerRef.current);
    pulseTimerRef.current = window.setTimeout(() => setSurging(false), 320);
    onClick?.();
  }, [disabled, loading, empty, onClick]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if ((e.key === 'Enter' || e.key === ' ') && !disabled && !loading && !empty) {
        e.preventDefault();
        setActive(true);
      }
    },
    [disabled, loading, empty]
  );

  const handleKeyUp = useCallback(
    (e: React.KeyboardEvent) => {
      if ((e.key === 'Enter' || e.key === ' ') && !disabled && !loading && !empty) {
        setActive(false);
        triggerAction();
      }
    },
    [disabled, loading, empty, triggerAction]
  );

  const state = loading ? 'loading' : error ? 'error' : empty ? 'empty' : active ? 'active' : 'idle';
  const activeUi = hovered || state === 'active' || focused || loading || surging;
  const accent = error ? '#ff4d4f' : empty ? '#64748b' : '#00f2ff';

  const cx =
    'relative inline-flex items-center justify-center overflow-hidden rounded-none border ' +
    'px-8 md:px-12 py-4 md:py-5 text-xs md:text-sm font-mono tracking-[0.22em] uppercase ' +
    'bg-[#07111a]/90 text-[#ecfeff] transition-all duration-300 ease-out select-none ' +
    'focus:outline-none focus:ring-2 focus:ring-[#00f2ff] ' +
    (disabled || loading || empty ? 'opacity-65 cursor-not-allowed ' : 'cursor-pointer ') +
    className;

  const baseStyle: React.CSSProperties = {
    borderColor: activeUi ? accent : error ? 'rgba(255,77,79,0.55)' : 'rgba(0,242,255,0.45)',
    boxShadow: activeUi
      ? `0 0 32px ${error ? 'rgba(255,77,79,0.45)' : 'rgba(0,242,255,0.45)'}, inset 0 0 18px rgba(0,242,255,0.14)`
      : `0 0 14px rgba(0,242,255,0.16)`,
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
      className="relative w-full min-h-[680px] bg-[#050911] text-[#ecfeff] flex flex-col items-center justify-between overflow-hidden px-6 py-10"
      role="region"
      aria-label="Cybernetic circuit panel CTA stage"
    >
      {/* Full-stage SVG circuit trace board */}
      <svg
        className="absolute inset-0 z-0 w-full h-full pointer-events-none opacity-45"
        viewBox="0 0 1200 720"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <defs>
          <pattern id="comp109-stage-grid" width="48" height="48" patternUnits="userSpaceOnUse">
            <path d="M 48 0 L 0 0 0 48" fill="none" stroke="rgba(0,242,255,0.08)" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="1200" height="720" fill="url(#comp109-stage-grid)" />
        <g fill="none" stroke={accent} strokeWidth="1.5" strokeOpacity={activeUi ? 0.65 : 0.35}>
          <path d="M 80 180 H 340 L 420 260 H 500" />
          <path d="M 1120 180 H 860 L 780 260 H 700" />
          <path d="M 80 540 H 340 L 420 460 H 500" />
          <path d="M 1120 540 H 860 L 780 460 H 700" />
          <path
            d="M 160 360 H 460 M 740 360 H 1040"
            strokeDasharray="12 12"
            style={isReducedMotion ? undefined : { animation: 'comp109-trace 3s linear infinite' }}
          />
        </g>
        {[
          [80, 180], [1120, 180], [80, 540], [1120, 540], [160, 360], [1040, 360],
        ].map(([cxPt, cyPt], i) => (
          <circle key={i} cx={cxPt} cy={cyPt} r="4" fill={accent} opacity="0.7" />
        ))}
      </svg>

      {/* Top HUD */}
      <header className="relative z-10 w-full max-w-4xl flex flex-wrap items-center justify-between gap-4 text-[11px] font-mono uppercase tracking-[0.22em]">
        <div className="flex items-center gap-2.5" style={{ color: accent }}>
          <Zap className="w-4 h-4" aria-hidden="true" />
          <span>CIRCUIT BUS · TRACE PANEL</span>
        </div>
        <div className="flex items-center gap-3 text-[#94a3b8]">
          <span>STATE: {state}</span>
          <span className="px-2 py-0.5 border border-cyan-400/30 text-[#ecfeff]">
            PACKETS: {packets}
          </span>
        </div>
      </header>

      {/* Centered Cybernetic Button */}
      <div className="relative z-10 my-auto flex flex-col items-center gap-5">
        <button
          ref={ref}
          type="button"
          aria-disabled={disabled || loading || empty ? true : undefined}
          aria-busy={loading || undefined}
          aria-label={label}
          disabled={disabled || loading || empty}
          onKeyDown={handleKeyDown}
          onKeyUp={handleKeyUp}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onMouseEnter={() => !disabled && !loading && !empty && setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          onMouseDown={() => !disabled && !loading && !empty && setActive(true)}
          onMouseUp={() => setActive(false)}
          onClick={triggerAction}
          className={cx}
          data-state={state}
          data-focus={focused ? 'true' : 'false'}
          style={baseStyle}
        >
          {/* Circuit trace background */}
          <span className="absolute inset-0 z-0 opacity-60 pointer-events-none" aria-hidden="true">
            <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
              <defs>
                <pattern id="comp109-grid" width="20" height="20" patternUnits="userSpaceOnUse">
                  <path
                    d="M 20 0 L 0 0 0 20"
                    fill="none"
                    stroke="rgba(0,242,255,0.22)"
                    strokeWidth="1"
                  />
                </pattern>
              </defs>
              <rect width="100" height="100" fill="url(#comp109-grid)" />
            </svg>
          </span>

          {/* Scanline overlay */}
          <span className="absolute inset-0 z-0 pointer-events-none overflow-hidden" aria-hidden="true">
            <span
              className="block h-[2px] w-full"
              style={
                isReducedMotion
                  ? { backgroundColor: accent, opacity: 0.15 }
                  : {
                      backgroundColor: accent,
                      animation: !loading ? 'comp109-scan 3.4s linear infinite' : 'none',
                      opacity: state === 'loading' ? 0.45 : 0.25,
                    }
              }
            />
          </span>

          <span className="relative z-10 flex items-center gap-3">
            {!loading && !error ? (
              <Zap className="w-4 h-4 md:w-5 md:h-5" style={{ color: accent }} aria-hidden="true" />
            ) : loading ? (
              <Loader2 className="w-4 h-4 md:w-5 md:h-5 animate-spin text-[#00f2ff]" aria-hidden="true" />
            ) : (
              <AlertCircle className="w-4 h-4 md:w-5 md:h-5 text-[#ff4d4f]" aria-hidden="true" />
            )}
            <span className={!loading && !error ? 'font-bold text-white' : 'font-medium text-white'}>
              {loading ? 'TRANSMITTING…' : error ? 'TRACE FAULT' : empty ? 'BUS IDLE' : label}
            </span>
          </span>
        </button>
      </div>

      {/* Bottom Interactive Controls & Hint */}
      <footer className="relative z-10 w-full max-w-4xl flex flex-wrap items-center justify-between gap-4 border-t border-cyan-400/15 pt-5">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Circuit state preview">
          {(['idle', 'loading', 'error', 'empty'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setPreviewMode(st)}
              aria-pressed={state === st}
              className={`px-3 py-1 text-[10px] font-mono uppercase tracking-[0.18em] border transition-colors focus:outline-none focus:ring-2 focus:ring-cyan-400 ${
                state === st
                  ? 'bg-cyan-400/20 border-cyan-300 text-white'
                  : 'bg-white/[0.03] border-white/15 text-[#94a3b8] hover:text-white'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
        <span className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#94a3b8]">
          Enter / Space to pulse circuit bus
        </span>
      </footer>
    </section>
  );
}
