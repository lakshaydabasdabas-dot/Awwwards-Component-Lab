import * as React from 'react';

/**
 * COMP-016 Asymmetrique — Asymmetric compositions hero.
 * Palette: Mineral Stone #EAE8E3 / Terracotta #C85A32.
 * Diagonal split canvas with CSS clip-path masks, pointer-reactive spring shard layer,
 * state-switched editorial copy, variable clamp typography, full ARIA keyboard support.
 */

export interface COMP_016_AsymmetriqueProps {
  className?: string;
}

interface EditorialItem {
  code: string;
  label: string;
  axisNote: string;
  title: React.ReactNode;
  body: string;
}

// <----INSERT YOUR TYPOGRAPHY / COPY----->
const ITEMS: EditorialItem[] = [
  {
    code: '01 / AXIS',
    label: 'TERRACOTTA',
    axisNote: 'OBLIQUE SPLIT · 22° FRACTURE',
    title: (
      <>
        The <span className="text-[#C85A32] font-bold not-italic">oblique</span> axis
      </>
    ),
    body: 'Asymmetry is not an accident — it is a deliberate fracture of the grid. A diagonal split divides the canvas into mineral stone and terracotta planes, while animated shards spring into place on a staggered spring schedule.',
  },
  {
    code: '02 / MASS',
    label: 'STONE',
    axisNote: 'MINERAL COUNTERWEIGHT · LEFT ANCHOR',
    title: (
      <>
        Weight on the <span className="text-[#C85A32] font-bold not-italic">edge</span>
      </>
    ),
    body: 'Heavy mineral stone anchors the left; a thin terracotta slit carries the eye upward. Shards rotate, translate, and scale with spring-damped motion, responding to cursor proximity with magnetic ease.',
  },
  {
    code: '03 / PLANE',
    label: 'FRACTURE',
    axisNote: 'OFF-AXIS POLYGON · UNBOUNDED FLOW',
    title: (
      <>
        Reading against the <span className="text-[#C85A32] font-bold not-italic">grain</span>
      </>
    ),
    body: 'Text blocks sit off-axis, clipped by polygon masks that never align with the viewport. The composition resists the rectangle, forcing the reader to tilt their gaze — and their expectations.',
  },
];

const SHARD_SPECS = Array.from({ length: 12 }, (_, i) => ({
  x: 10 + i * 7.5,
  y: 12 + ((i * 19) % 74),
  w: 22 + i * 3.5,
  h: 13 + i * 2.5,
  rot: i * 27,
  color: i % 2 === 0 ? '#C85A32' : '#EAE8E3',
  opacity: 0.28 + (i % 5) * 0.11,
  phase: i * 0.65,
  speed: 0.7 + (i % 4) * 0.25,
}));

// <----INSERT YOUR TYPOGRAPHY / COPY----->
export function COMP_016_Asymmetrique({ className = '' }: COMP_016_AsymmetriqueProps = {}) {
  const [active, setActive] = React.useState(0);
  const [reducedMotion, setReducedMotion] = React.useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  );
  const sectionRef = React.useRef<HTMLElement>(null);
  const shardRefs = React.useRef<Array<HTMLDivElement | null>>([]);
  const mouseRef = React.useRef({ x: -9999, y: -9999 });
  const activeRef = React.useRef(active);
  activeRef.current = active;

  React.useEffect(() => {
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    setReducedMotion(mql.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  React.useEffect(() => {
    const section = sectionRef.current;
    if (!section || reducedMotion) return;

    let disposed = false;
    let raf = 0;

    const onMove = (e: PointerEvent) => {
      const r = section.getBoundingClientRect();
      mouseRef.current = { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const onLeave = () => {
      mouseRef.current = { x: -9999, y: -9999 };
    };

    section.addEventListener('pointermove', onMove);
    section.addEventListener('pointerleave', onLeave);

    const offsets = SHARD_SPECS.map(() => ({ x: 0, y: 0 }));

    const tick = (now: number) => {
      if (disposed) return;
      const t = now * 0.001;
      const rect = section.getBoundingClientRect();
      const mx = mouseRef.current.x;
      const my = mouseRef.current.y;
      const shiftBias = activeRef.current * 0.35;

      SHARD_SPECS.forEach((spec, i) => {
        const el = shardRefs.current[i];
        if (!el) return;
        const cx = (spec.x / 100) * rect.width;
        const cy = (spec.y / 100) * rect.height;
        const dx = cx - mx;
        const dy = cy - my;
        const dist = Math.hypot(dx, dy);
        let targetX = Math.sin(t * spec.speed + spec.phase + shiftBias) * 10;
        let targetY = Math.cos(t * spec.speed * 0.85 + spec.phase) * 8;
        if (dist < 180 && dist > 1) {
          const push = ((180 - dist) / 180) * 34;
          targetX += (dx / dist) * push;
          targetY += (dy / dist) * push;
        }
        offsets[i].x += (targetX - offsets[i].x) * 0.1;
        offsets[i].y += (targetY - offsets[i].y) * 0.1;
        const rot = spec.rot + Math.sin(t * 0.6 + spec.phase) * 8 + activeRef.current * 12;
        el.style.transform = `translate3d(${offsets[i].x.toFixed(1)}px, ${offsets[i].y.toFixed(1)}px, 0) rotate(${rot.toFixed(1)}deg) skewX(20deg)`;
      });

      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      section.removeEventListener('pointermove', onMove);
      section.removeEventListener('pointerleave', onLeave);
    };
  }, [reducedMotion]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((i) => (i + 1) % ITEMS.length);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i) => (i - 1 + ITEMS.length) % ITEMS.length);
    }
  };

  const currentItem = ITEMS[active];

  return (
    <section
      ref={sectionRef}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      className={`relative w-full min-h-screen flex flex-col justify-between bg-[#EAE8E3] text-[#1a1a1a] overflow-hidden selection:bg-[#C85A32] selection:text-white focus:outline-none ${className}`}
      role="region"
      aria-label="Asymmetrique — asymmetric diagonal composition hero"
    >
      {/* Diagonal split background using clip-path polygons */}
      <div
        className="absolute inset-0 z-0"
        style={{
          clipPath: 'polygon(0 0, 100% 0, 78% 100%, 0 100%)',
          background: '#EAE8E3',
        }}
        aria-hidden="true"
      />
      <div
        className="absolute inset-0 z-0"
        style={{
          clipPath: 'polygon(78% 0, 100% 0, 100% 100%, 24% 100%)',
          background: '#C85A32',
        }}
        aria-hidden="true"
      />

      {/* Animated shard layer — procedural pointer-reactive CSS, no images */}
      <div className="absolute inset-0 z-[1] pointer-events-none" aria-hidden="true">
        {SHARD_SPECS.map((spec, i) => (
          <div
            key={i}
            ref={(node) => {
              shardRefs.current[i] = node;
            }}
            className="absolute will-change-transform"
            style={{
              left: `${spec.x}%`,
              top: `${spec.y}%`,
              width: `${spec.w}px`,
              height: `${spec.h}px`,
              backgroundColor: spec.color,
              opacity: spec.opacity,
              transform: `rotate(${spec.rot}deg) skewX(20deg)`,
              boxShadow: `0 6px 20px ${spec.color}38`,
            }}
          />
        ))}
      </div>

      <div className="sr-only" aria-live="polite">
        Asymmetrique — {currentItem.label}: {currentItem.axisNote}
      </div>

      {/* Top asymmetric index strip */}
      <header className="relative z-10 mx-auto w-full max-w-6xl px-6 pt-8 md:px-10 md:pt-10 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2.5" role="tablist" aria-label="Composition planes">
          {ITEMS.map((item, i) => {
            const isActive = active === i;
            return (
              <button
                key={item.label}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActive(i)}
                className={`inline-flex items-center gap-2 rounded px-4 py-2 text-[11px] font-bold tracking-widest uppercase transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1a1a1a] ${
                  isActive
                    ? 'bg-[#1a1a1a] text-[#EAE8E3] shadow-md'
                    : 'text-[#1a1a1a] bg-[#EAE8E3]/90 border border-[#1a1a1a]/25 hover:border-[#C85A32] hover:text-[#C85A32]'
                }`}
              >
                <span
                  className="w-1.5 h-1.5 rounded-full"
                  style={{ backgroundColor: isActive ? '#C85A32' : 'currentColor', opacity: isActive ? 1 : 0.45 }}
                  aria-hidden="true"
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        <span className="hidden sm:inline-block font-mono text-[11px] font-semibold tracking-[0.2em] uppercase px-3 py-1.5 bg-[#1a1a1a] text-[#EAE8E3]">
          {currentItem.code}
        </span>
      </header>

      {/* Editorial copy anchored over mineral stone left plane */}
      <div className="relative z-10 mx-auto w-full max-w-6xl px-6 py-10 md:px-10 my-auto">
        <div className="max-w-xl md:max-w-[56%]">
          <p className="font-mono text-[11px] font-bold tracking-[0.22em] uppercase text-[#C85A32] mb-4">
            {currentItem.axisNote}
          </p>
          <h1
            className="text-[#1a1a1a] italic tracking-tighter leading-none mb-6"
            style={{ fontSize: 'clamp(2.25rem, 5.5vw, 4.25rem)', lineHeight: '0.96', letterSpacing: '-0.03em' }}
          >
            {currentItem.title}
          </h1>
          <p className="text-base md:text-lg text-[#3a3530] leading-relaxed max-w-md md:max-w-lg mb-8">
            {currentItem.body}
          </p>
          <button
            type="button"
            onClick={() => setActive((i) => (i + 1) % ITEMS.length)}
            className="inline-flex items-center gap-3 rounded px-7 py-3.5 text-xs md:text-sm font-bold uppercase tracking-widest text-[#EAE8E3] bg-[#1a1a1a] hover:bg-[#C85A32] transition-colors duration-300 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C85A32] focus-visible:ring-offset-2 focus-visible:ring-offset-[#EAE8E3]"
          >
            <span>Enter the fracture</span>
            <span aria-hidden="true">→</span>
          </button>
        </div>
      </div>

      {/* Bottom balanced telemetry bar */}
      <footer className="relative z-10 mx-auto w-full max-w-6xl px-6 pb-8 md:px-10 flex flex-wrap items-center justify-between gap-4 font-mono text-[11px] font-semibold tracking-[0.18em] uppercase">
        <span className="text-[#1a1a1a]/75">MINERAL STONE #EAE8E3 · TERRACOTTA #C85A32</span>
        <span className="px-2.5 py-1 bg-[#1a1a1a]/85 text-[#EAE8E3]">
          {reducedMotion ? 'REDUCED MOTION' : 'SPRING SHARDS · ARROW KEYS'}
        </span>
      </footer>
    </section>
  );
}

export default COMP_016_Asymmetrique;
