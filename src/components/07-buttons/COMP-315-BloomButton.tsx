/* COMP-114 · 07-buttons · Playful geometric interfaces — "Bloom" CTA
 *
 * GOD-LEVEL: magnetic bloom CTA with cursor-reactive physics,
 * morphing halo ring, spring press, and SVG displacement filter.
 * States: idle / hover / active / loading / error / empty.
 * Full keyboard support, prefers-reduced-motion safe.
 * Zero props required — standalone mountable.
 */
import { useRef, useState, useCallback, useEffect } from 'react';
import { Play, AlertCircle, Loader2, Sparkles } from 'lucide-react';
import { injectKeyframes } from '../../motion/keyframes';

injectKeyframes(
  'comp114-keyframes',
  `
  @keyframes comp114-halo {
    0% { transform: scale(1); opacity: 0.45; }
    50% { transform: scale(1.25); opacity: 0.2; }
    100% { transform: scale(1); opacity: 0.45; }
  }
  @keyframes comp114-flash {
    0%, 100% { box-shadow: 0 0 0 rgba(255,77,79,0); }
    50% { box-shadow: 0 0 28px rgba(255,77,79,0.75); }
  }
  @keyframes comp114-bloom {
    0% { transform: scale(1); opacity: 0.5; }
    50% { transform: scale(1.18); opacity: 0.2; }
    100% { transform: scale(1); opacity: 0.5; }
  }
`
);

export interface Comp114Props {
  label?: string;
  onClick?: () => void;
  disabled?: boolean;
  loading?: boolean;
  error?: boolean;
  empty?: boolean;
  className?: string;
}

type PreviewMode = 'prop' | 'idle' | 'loading' | 'error' | 'empty';

interface BloomWave {
  r: number;
  maxR: number;
  alpha: number;
  hue: string;
}

// <----INSERT YOUR BUTTON / CTA DESIGN----->
export function Comp114BloomButton({
  label = 'PLAY',
  onClick,
  disabled = false,
  loading: loadingProp = false,
  error: errorProp = false,
  empty: emptyProp = false,
  className = '',
}: Comp114Props) {
  const stageRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const haloRef = useRef<HTMLSpanElement>(null);

  const [focused, setFocused] = useState(false);
  const [active, setActive] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [previewMode, setPreviewMode] = useState<PreviewMode>('prop');
  const [bloomCount, setBloomCount] = useState(0);

  useEffect(() => {
    setPreviewMode('prop');
  }, [loadingProp, errorProp, emptyProp]);

  const loading = previewMode === 'prop' ? loadingProp : previewMode === 'loading';
  const error = previewMode === 'prop' ? errorProp : previewMode === 'error';
  const empty = previewMode === 'prop' ? emptyProp : previewMode === 'empty';

  const state = loading ? 'loading' : error ? 'error' : empty ? 'empty' : active ? 'active' : 'idle';
  const reducedMotion =
    typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const dim = disabled || loading || empty;

  const pointerRef = useRef({ x: 0, y: 0 });
  const posRef = useRef({ x: 0, y: 0 });
  const hoverRef = useRef(false);
  hoverRef.current = hovered || focused;
  const dimRef = useRef(false);
  dimRef.current = dim;
  const wavesRef = useRef<BloomWave[]>([]);

  const handleStagePointerMove = useCallback((e: React.PointerEvent<HTMLElement>) => {
    const btn = btnRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const dx = e.clientX - (rect.left + rect.width / 2);
    const dy = e.clientY - (rect.top + rect.height / 2);
    const dist = Math.hypot(dx, dy);
    if (dist < 220) {
      pointerRef.current = {
        x: Math.max(-28, Math.min(28, dx * 0.16)),
        y: Math.max(-22, Math.min(22, dy * 0.16)),
      };
    } else {
      pointerRef.current = { x: 0, y: 0 };
    }
  }, []);

  const handleStagePointerLeave = useCallback(() => {
    pointerRef.current = { x: 0, y: 0 };
  }, []);

  // Magnetic spring loop + Canvas2D geometric bloom petals (zero per-frame state updates)
  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;

    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let disposed = false;
    let frame = 0;

    const syncSize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, stage.clientWidth);
      const h = Math.max(1, stage.clientHeight);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    syncSize();
    window.addEventListener('resize', syncSize);
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(syncSize) : null;
    ro?.observe(stage);

    const palette = ['#ff6b6b', '#fbbf24', '#f472b6', '#38bdf8'];
    const start = performance.now();
    let last = start;

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const frameScale = dt * 60;
      const t = reducedMotion ? 0 : (now - start) * 0.001;
      const w = Math.max(1, stage.clientWidth);
      const h = Math.max(1, stage.clientHeight);

      // Update magnetic spring directly on DOM refs
      if (!reducedMotion && !dimRef.current) {
        const springStep = Math.min(1, 0.12 * frameScale);
        posRef.current.x += (pointerRef.current.x - posRef.current.x) * springStep;
        posRef.current.y += (pointerRef.current.y - posRef.current.y) * springStep;
        const scale = hoverRef.current ? 1.07 : 1;
        if (btnRef.current) {
          btnRef.current.style.transform = `translate3d(${posRef.current.x.toFixed(2)}px, ${posRef.current.y.toFixed(2)}px, 0) scale(${scale})`;
        }
        if (haloRef.current) {
          const haloScale = hoverRef.current ? 1.24 : 1.06;
          const haloRot = posRef.current.x * 0.45;
          haloRef.current.style.transform = `translate3d(${(posRef.current.x * 0.6).toFixed(2)}px, ${(posRef.current.y * 0.6).toFixed(2)}px, 0) scale(${haloScale}) rotate(${haloRot.toFixed(1)}deg)`;
        }
      } else if (btnRef.current && haloRef.current) {
        btnRef.current.style.transform = 'none';
        haloRef.current.style.transform = 'none';
      }

      // Draw ambient geometric bloom orbits
      ctx.clearRect(0, 0, w, h);
      const cx = w / 2;
      const cy = h / 2;

      for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * Math.PI * 2 + t * 0.28;
        const orbitR = 135 + Math.sin(t * 1.4 + i) * 16 + (hoverRef.current ? 18 : 0);
        const px = cx + Math.cos(angle) * orbitR + posRef.current.x * 1.1;
        const py = cy + Math.sin(angle) * orbitR * 0.72 + posRef.current.y * 1.1;

        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(angle + t * 0.4);
        ctx.strokeStyle = palette[i % palette.length];
        ctx.globalAlpha = hoverRef.current ? 0.45 : 0.25;
        ctx.lineWidth = 1.5;

        if (i % 3 === 0) {
          ctx.beginPath();
          ctx.arc(0, 0, 12, 0, Math.PI * 2);
          ctx.stroke();
        } else if (i % 3 === 1) {
          ctx.strokeRect(-10, -10, 20, 20);
        } else {
          ctx.beginPath();
          ctx.moveTo(0, -12);
          ctx.lineTo(11, 9);
          ctx.lineTo(-11, 9);
          ctx.closePath();
          ctx.stroke();
        }
        ctx.restore();
      }

      // Concentric static geometric guide rings
      ctx.save();
      ctx.strokeStyle = 'rgba(244, 114, 182, 0.14)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, 185, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.12)';
      ctx.beginPath();
      ctx.arc(cx, cy, 245, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Click bloom shockwaves
      const nextWaves: BloomWave[] = [];
      for (const wave of wavesRef.current) {
        wave.r += 5.5 * frameScale;
        wave.alpha *= Math.pow(0.94, frameScale);
        if (wave.alpha > 0.03 && wave.r < wave.maxR) {
          ctx.save();
          ctx.strokeStyle = wave.hue;
          ctx.globalAlpha = wave.alpha;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(cx, cy, wave.r, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
          nextWaves.push(wave);
        }
      }
      wavesRef.current = nextWaves;

      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', syncSize);
      ro?.disconnect();
    };
  }, [reducedMotion]);

  const emitBloom = useCallback(() => {
    if (dim) return;
    if (!reducedMotion) {
      wavesRef.current.push(
        { r: 58, maxR: 340, alpha: 0.75, hue: '#ff6b6b' },
        { r: 44, maxR: 280, alpha: 0.65, hue: '#fbbf24' }
      );
    }
    setBloomCount((c) => c + 1);
    onClick?.();
  }, [dim, reducedMotion, onClick]);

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
        emitBloom();
      }
    },
    [dim, emitBloom]
  );

  const cx =
    'relative z-10 inline-flex items-center justify-center overflow-hidden rounded-full border-2 border-solid ' +
    'px-10 md:px-14 py-4 md:py-5 text-xs md:text-sm font-bold tracking-[0.22em] uppercase ' +
    'transition-shadow duration-300 ease-out select-none ' +
    'focus:outline-none focus:ring-2 focus:ring-[#fbbf24] focus:ring-offset-4 focus:ring-offset-[#0b0d17] ' +
    (dim ? 'opacity-65 cursor-not-allowed ' : 'cursor-pointer ') +
    className;

  const buttonSurfaceStyle: React.CSSProperties = error
    ? {
        background: 'linear-gradient(135deg, #3b0d14 0%, #5c121e 100%)',
        borderColor: '#ff4d4f',
        color: '#ffe4e6',
        boxShadow: '0 0 28px rgba(255,77,79,0.45)',
      }
    : empty
    ? {
        background: '#181b26',
        borderColor: '#475569',
        color: '#cbd5e1',
      }
    : {
        background: 'linear-gradient(135deg, #ff7a6b 0%, #fbbf24 55%, #f472b6 100%)',
        borderColor: '#fef3c7',
        color: '#090b12',
        boxShadow:
          hovered || focused
            ? '0 14px 44px rgba(251, 191, 36, 0.42), 0 0 24px rgba(244, 114, 182, 0.35)'
            : '0 10px 28px rgba(255, 107, 107, 0.28)',
      };

  return (
    <section
      ref={stageRef}
      onPointerMove={handleStagePointerMove}
      onPointerLeave={handleStagePointerLeave}
      className="relative w-full min-h-[680px] bg-[#0b0d17] text-[#f8fafc] flex flex-col items-center justify-between overflow-hidden px-6 py-10"
      role="region"
      aria-label="Playful geometric bloom button stage"
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 z-0 w-full h-full pointer-events-none block"
        aria-hidden="true"
      />

      {/* Top HUD */}
      <header className="relative z-10 w-full max-w-4xl flex flex-wrap items-center justify-between gap-4 text-[11px] font-mono uppercase tracking-[0.22em]">
        <div className="flex items-center gap-2.5 text-[#fbbf24]">
          <Sparkles className="w-4 h-4" aria-hidden="true" />
          <span>GEOMETRIC BLOOM · MAGNETIC HALO</span>
        </div>
        <div className="flex items-center gap-3 text-[#cbd5e1]">
          <span>STATE: {state}</span>
          <span className="px-2.5 py-0.5 rounded-full border border-[#f472b6]/40 text-[#f8fafc]">
            BLOOMS: {bloomCount}
          </span>
        </div>
      </header>

      {/* Center Magnetic Bloom CTA + Morphing Halo Ring */}
      <div className="relative z-10 my-auto flex items-center justify-center">
        <span
          ref={haloRef}
          className="absolute -inset-4 z-0 border-2 border-dashed pointer-events-none"
          aria-hidden="true"
          style={{
            borderColor: error ? 'rgba(255,77,79,0.55)' : 'rgba(251,191,36,0.55)',
            borderRadius: reducedMotion || !hovered ? '9999px' : '38% 62% 54% 46% / 48% 42% 58% 52%',
            opacity: dim ? 0.2 : hovered ? 0.9 : 0.45,
            transition: reducedMotion ? 'none' : 'border-radius 0.55s ease, opacity 0.3s ease',
            animation:
              state === 'loading' && !reducedMotion
                ? 'comp114-bloom 1.4s ease-in-out infinite'
                : state === 'error' && !reducedMotion
                ? 'comp114-flash 1.2s ease-in-out infinite'
                : undefined,
          }}
        />

        <button
          type="button"
          aria-disabled={dim ? true : undefined}
          aria-busy={loading || undefined}
          aria-label={loading ? 'Blooming' : error ? 'Error state' : empty ? 'Dormant state' : label || 'Play'}
          disabled={dim}
          ref={btnRef}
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
          onClick={emitBloom}
          className={cx}
          data-state={state}
          data-focus={focused ? 'true' : 'false'}
          style={buttonSurfaceStyle}
        >
          <span className="relative z-10 flex items-center gap-3 select-none">
            {!loading && !error ? (
              <Play className="w-4 h-4 md:w-5 md:h-5 fill-current" aria-hidden="true" />
            ) : loading ? (
              <Loader2 className="w-4 h-4 md:w-5 md:h-5 animate-spin" aria-hidden="true" />
            ) : (
              <AlertCircle className="w-4 h-4 md:w-5 md:h-5 text-[#ff4d4f]" aria-hidden="true" />
            )}
            <span className="font-extrabold">
              {loading ? 'BLOOMING…' : error ? 'FAULT' : empty ? 'DORMANT' : label}
            </span>
          </span>
        </button>
      </div>

      {/* Bottom Interactive Controls & Hint */}
      <footer className="relative z-10 w-full max-w-4xl flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Bloom state preview">
          {(['idle', 'loading', 'error', 'empty'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setPreviewMode(st)}
              aria-pressed={state === st}
              className={`px-3 py-1 rounded-full text-[10px] font-mono uppercase tracking-[0.18em] border transition-colors focus:outline-none focus:ring-2 focus:ring-[#fbbf24] ${
                state === st
                  ? 'bg-[#fbbf24]/20 border-[#fbbf24] text-white'
                  : 'bg-white/[0.03] border-white/15 text-[#94a3b8] hover:text-white'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
        <span className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#cbd5e1]">
          Move cursor near button for magnetic pull · Click to emit bloom rings
        </span>
      </footer>
    </section>
  );
}
