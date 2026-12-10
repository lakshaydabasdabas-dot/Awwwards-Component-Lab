import React, { useCallback, useEffect, useRef, useState } from 'react';

/**
 * COMP-278 · Glass, metallic and liquid material treatments · Cards & Content Containers
 *
 * A material-study card layering three physical surface expressions: a frosted-glass
 * surface (backdrop blur + specular border), a brushed titanium highlight sheen, and
 * a drifting amber-indigo liquid gradient core. Pointer movement tilts the surface.
 *
 * States: interactive (default), loading, empty, error.
 * Accessibility: keyboard focusable, reduced-motion safe (stops drift/tilt),
 * ARIA live regions, focus ring, interactive material-layer toggles.
 */

interface MaterialCardProps {
  className?: string;
  heading?: string;
  body?: string;
  label?: string;
  metallic?: boolean;
  liquid?: boolean;
  glass?: boolean;
  loading?: boolean;
  empty?: boolean;
  error?: boolean;
  onRetry?: () => void;
  'aria-label'?: string;
}

const DEFAULT_HEADING = 'Material Studies';
const DEFAULT_BODY =
  'Frosted glass, brushed titanium, and viscous liquid refraction layered into a single physical surface. Tilt the card or isolate layers to inspect material contrast.';

// <----INSERT YOUR CARD DESIGN----->
export function MaterialCard({
  className,
  heading = DEFAULT_HEADING,
  body = DEFAULT_BODY,
  label = 'LAB · MAT-04',
  metallic = true,
  liquid = true,
  glass = true,
  loading = false,
  empty = false,
  error = false,
  onRetry,
  'aria-label': ariaLabel,
}: MaterialCardProps) {
  const [reducedMotion, setReducedMotion] = useState(false);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [liquidPos, setLiquidPos] = useState({ x: 54, y: 36 });
  const [showGlass, setShowGlass] = useState(glass);
  const [showMetallic, setShowMetallic] = useState(metallic);
  const [showLiquid, setShowLiquid] = useState(liquid);
  const driftPhaseRef = useRef<number>(0);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    setShowGlass(glass);
    setShowMetallic(metallic);
    setShowLiquid(liquid);
  }, [glass, metallic, liquid]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const h = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', h);
    return () => mq.removeEventListener('change', h);
  }, []);

  // Animate liquid drift cleanly with proper RAF tracking + disposal
  useEffect(() => {
    if (reducedMotion || !showLiquid) return;
    let disposed = false;
    const step = () => {
      if (disposed) return;
      driftPhaseRef.current += 0.012;
      setLiquidPos({
        x: 52 + Math.sin(driftPhaseRef.current) * 16,
        y: 36 + Math.cos(driftPhaseRef.current * 0.7) * 14,
      });
      rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
    return () => {
      disposed = true;
      cancelAnimationFrame(rafRef.current);
    };
  }, [reducedMotion, showLiquid]);

  const handleMove = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      if (reducedMotion) return;
      const rect = e.currentTarget.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const cx = e.clientX - rect.left - rect.width / 2;
      const cy = e.clientY - rect.top - rect.height / 2;
      setTilt({ x: (cy / (rect.height / 2)) * -4, y: (cx / (rect.width / 2)) * 4 });
    },
    [reducedMotion]
  );

  const handleLeave = useCallback(() => {
    setTilt({ x: 0, y: 0 });
  }, []);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if ((e.key === 'Enter' || e.key === ' ') && onRetry && e.target === e.currentTarget) {
        e.preventDefault();
        onRetry();
      }
    },
    [onRetry]
  );

  const transform = reducedMotion
    ? 'none'
    : `perspective(800px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`;

  const stageWrapper = (child: React.ReactNode) => (
    <div className="relative min-h-[680px] md:min-h-screen w-full flex items-center justify-center bg-[#090A0F] p-4 sm:p-8 md:p-12 overflow-hidden">
      {child}
    </div>
  );

  if (loading) {
    return stageWrapper(
      <article
        className={[
          'relative w-full max-w-[760px] min-h-[400px] rounded-3xl border border-white/15 bg-[#12131A] p-8 sm:p-10 overflow-hidden animate-pulse',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
      >
        <div className="relative z-10 flex flex-col gap-4">
          <span className="h-4 w-1/3 rounded bg-white/15" />
          <h3 className="h-7 w-1/2 rounded bg-white/15" />
          <div className="h-1 w-20 rounded-full bg-white/10" />
          <p className="h-4 w-3/4 rounded bg-white/10" />
        </div>
      </article>
    );
  }

  if (empty) {
    return stageWrapper(
      <article
        className={[
          'relative w-full max-w-[760px] min-h-[400px] rounded-3xl border border-white/15 bg-[#12131A] p-8 sm:p-10 overflow-hidden flex flex-col items-center justify-center',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
        aria-label="Empty state — no content"
      >
        <div className="w-12 h-12 rounded-full border border-white/20 flex items-center justify-center mb-3 text-[#9CA3AF]">
          —
        </div>
        <p className="text-center text-[#D1D5DB] text-sm leading-relaxed">
          No material content available.
        </p>
      </article>
    );
  }

  if (error) {
    return stageWrapper(
      <article
        className={[
          'relative w-full max-w-[760px] min-h-[400px] rounded-3xl border border-[#F59E0B]/40 bg-[#12131A] p-8 sm:p-10 overflow-hidden flex items-center justify-center',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
        role="alert"
        aria-live="polite"
        aria-label={ariaLabel}
      >
        <div className="relative z-10 flex flex-col items-center gap-3 text-center">
          <div className="w-10 h-10 rounded-full border border-[#F59E0B]/50 flex items-center justify-center text-[#FBBF24]">
            !
          </div>
          <h3 className="text-[#FAFAFA] font-semibold">Material card unavailable</h3>
          <p className="text-[#D1D5DB] text-sm max-w-xs">
            The glass/metal/liquid surface could not render.
          </p>
          {onRetry ? (
            <button
              type="button"
              onClick={onRetry}
              className="mt-4 inline-flex items-center gap-2 px-5 py-2 rounded-xl border border-[#FBBF24] bg-transparent text-[#FBBF24] text-sm font-medium transition-colors hover:bg-[#FBBF24]/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FBBF24]"
              aria-label="Retry"
            >
              Retry
            </button>
          ) : null}
        </div>
      </article>
    );
  }

  return stageWrapper(
    <article
      className={[
        'relative w-full max-w-[760px] min-h-[420px] rounded-3xl border p-7 sm:p-10 overflow-hidden group flex flex-col justify-between',
        'transition-transform duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] focus-visible:ring-offset-4 focus-visible:ring-offset-[#090A0F]',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      style={{
        transform,
        borderColor: showGlass ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.08)',
        backgroundColor: showGlass ? 'rgba(20, 22, 31, 0.72)' : '#101219',
        boxShadow: '0 32px 95px -24px rgba(217, 119, 6, 0.22), 0 18px 50px -20px rgba(99, 102, 241, 0.22)',
      }}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      role="region"
      aria-label={ariaLabel ?? 'Glass, metallic and liquid material card'}
      aria-live="polite"
    >
      {/* Glass surface — subtle bevel + backdrop blur */}
      {showGlass ? (
        <div
          className="absolute inset-0 rounded-3xl border border-white/15 bg-gradient-to-br from-white/[0.08] via-white/[0.02] to-transparent backdrop-blur-xl pointer-events-none"
          aria-hidden="true"
        />
      ) : null}

      {/* Metallic brushed highlight band — top specular edge & diagonal titanium sheen */}
      {showMetallic ? (
        <>
          <div
            className="absolute top-0 left-0 w-full h-[1.5px] bg-gradient-to-r from-transparent via-white/60 to-transparent pointer-events-none"
            aria-hidden="true"
          />
          <div
            className="absolute inset-0 rounded-3xl pointer-events-none opacity-45"
            style={{
              background:
                'linear-gradient(125deg, transparent 18%, rgba(228, 228, 231, 0.14) 38%, rgba(255, 255, 255, 0.04) 44%, transparent 62%)',
            }}
            aria-hidden="true"
          />
        </>
      ) : null}

      {/* Liquid drifting copper + indigo gradient core */}
      {showLiquid ? (
        <div
          className="absolute rounded-full blur-[65px] pointer-events-none opacity-75 transition-opacity duration-500"
          style={{
            left: `${liquidPos.x}%`,
            top: `${liquidPos.y}%`,
            width: '54%',
            height: '58%',
            transform: 'translate(-50%, -50%)',
            background:
              'radial-gradient(circle at 32% 35%, rgba(245, 158, 11, 0.55), transparent 58%), radial-gradient(circle at 72% 68%, rgba(99, 102, 241, 0.55), transparent 62%)',
          }}
          aria-hidden="true"
        />
      ) : null}

      {/* Header row */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
        <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-white/20 bg-white/[0.06] text-[11px] font-medium tracking-[0.22em] text-[#E4E4E7] uppercase">
          <span className="w-1.5 h-1.5 rounded-full bg-[#F59E0B]" aria-hidden="true" />
          {label}
        </span>
        <span className="text-[11px] font-mono tracking-[0.18em] uppercase text-[#D4D4D8]">
          {[showGlass && 'GLASS', showMetallic && 'TITANIUM', showLiquid && 'LIQUID'].filter(Boolean).join(' · ') || 'RAW'}
        </span>
      </div>

      {/* Main editorial copy */}
      <div className="relative z-10 my-7 flex flex-col gap-4">
        <h3 className="text-2xl sm:text-3xl md:text-4xl font-semibold tracking-tight text-[#FAFAFA] leading-tight">
          {heading}
        </h3>
        <p className="text-[#D4D4D8] text-sm sm:text-base leading-relaxed max-w-[48ch]">{body}</p>
      </div>

      {/* Interactive material layer controls */}
      <div className="relative z-10 pt-5 border-t border-white/15 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Material treatment layers">
          {[
            { name: 'Glass', active: showGlass, toggle: () => setShowGlass((v) => !v) },
            { name: 'Metallic', active: showMetallic, toggle: () => setShowMetallic((v) => !v) },
            { name: 'Liquid', active: showLiquid, toggle: () => setShowLiquid((v) => !v) },
          ].map((layer) => (
            <button
              key={layer.name}
              type="button"
              aria-pressed={layer.active}
              onClick={layer.toggle}
              className={`px-3.5 py-1.5 rounded-full text-[11px] font-medium uppercase tracking-[0.16em] border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] ${
                layer.active
                  ? 'bg-[#FAFAFA] text-[#090A0F] border-[#FAFAFA]'
                  : 'bg-white/[0.04] text-[#D4D4D8] border-white/20 hover:border-white/50'
              }`}
            >
              {layer.name}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2" aria-hidden="true">
          <span className="h-[2px] w-7 bg-[#F59E0B]/80 rounded-full" />
          <span className="h-[2px] w-10 bg-white/40 rounded-full" />
          <span className="h-[2px] w-5 bg-[#818CF8]/70 rounded-full" />
        </div>
      </div>
    </article>
  );
}

export default MaterialCard;
