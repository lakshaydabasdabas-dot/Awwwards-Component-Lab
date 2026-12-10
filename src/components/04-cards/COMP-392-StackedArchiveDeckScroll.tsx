import { useCallback, useEffect, useRef, useState, type ReactElement } from 'react';
import { ArrowUpRight, Layers } from 'lucide-react';
import { useScrollProgress } from '../../lib/interaction/modeContext';

/**
 * COMP-392 — StackedArchiveDeckScroll
 *
 * Vertical-scroll depth-peeling card stack. Scrolling peels the foreground card
 * off the deck in 3D space while lifting and expanding underlying exhibition plates.
 * Palette: Architectural Warm Stone #F6F3EC / Obsidian #141413 / Swiss Vermilion #E04826.
 */

export interface ArchiveDeckCard {
  id: string;
  issue: string;
  title: string;
  studio: string;
  metric: string;
  summary: string;
  accent: string;
  surface: string;
  ink: string;
}

// <----INSERT YOUR CARD DESIGN----->
const ARCHIVE_CARDS: ArchiveDeckCard[] = [
  {
    id: 'plate-01',
    issue: 'PLATE 01 · DEPTH PEEL',
    title: 'Monolith Concrete Press',
    studio: 'Atelier Zurich',
    metric: '1.42s FCP · 60 FPS',
    summary: 'Asymmetric Swiss folio cards anchored to vertical scroll tension with crisp specular lift.',
    accent: '#E04826',
    surface: '#FFFFFF',
    ink: '#141413',
  },
  {
    id: 'plate-02',
    issue: 'PLATE 02 · CHROMATIC INK',
    title: 'Vermilion Type Specimens',
    studio: 'Studio Kōbō',
    metric: 'Optical Scale · Variable',
    summary: 'Editorial serif mastheads paired with hairline rules that advance cleanly with scroll progress.',
    accent: '#141413',
    surface: '#EFE9DD',
    ink: '#141413',
  },
  {
    id: 'plate-03',
    issue: 'PLATE 03 · OBSIDIAN CONTRAST',
    title: 'Brutalist Kinetic Index',
    studio: 'Nordic Type Lab',
    metric: 'Zero-Jank Transform3D',
    summary: 'High-contrast dark exhibition plate separating foreground narrative from stacked depth cues.',
    accent: '#FF6B4A',
    surface: '#141413',
    ink: '#F6F3EC',
  },
  {
    id: 'plate-04',
    issue: 'PLATE 04 · TACTILE FOIL',
    title: 'Cobalt Industrial Systems',
    studio: 'Bureau Basel',
    metric: 'GPU Composite Only',
    summary: 'Precision grid telemetry cards engineered for hardware showcases and product launches.',
    accent: '#93C5FD',
    surface: '#1D4ED8',
    ink: '#FFFFFF',
  },
  {
    id: 'plate-05',
    issue: 'PLATE 05 · ARCHIVE FINALE',
    title: 'Warm Clay Spatial Folio',
    studio: 'Forma Milan',
    metric: 'Accessible · Reduced Motion',
    summary: 'Final grounded deck plate with deterministic keyboard stepping and instant jump controls.',
    accent: '#F6F3EC',
    surface: '#9A3412',
    ink: '#FFF7ED',
  },
];

interface StackedArchiveDeckScrollProps {
  className?: string;
  cards?: ArchiveDeckCard[];
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function resolveHost(el: HTMLElement | null): HTMLElement | null {
  if (!el || typeof window === 'undefined') return null;
  const stage = el.closest('[data-showcase-scroll-stage="true"]');
  if (stage instanceof HTMLElement) return stage;
  let cur: HTMLElement | null = el.parentElement;
  while (cur && cur !== document.body && cur !== document.documentElement) {
    const oy = getComputedStyle(cur).overflowY;
    if (oy === 'auto' || oy === 'scroll') return cur;
    cur = cur.parentElement;
  }
  return null;
}

export function COMP_392_StackedArchiveDeckScroll({
  className = '',
  cards = ARCHIVE_CARDS,
}: StackedArchiveDeckScrollProps): ReactElement {
  const outerRef = useRef<HTMLElement>(null);
  const progress = useScrollProgress(outerRef, true);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mql.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  const count = cards.length;
  const maxStep = Math.max(1, count - 1);
  const scrollFloat = progress * maxStep;
  const activeIdx = Math.min(count - 1, Math.round(scrollFloat));
  const activeCard = cards[activeIdx] ?? cards[0];

  const scrollToCard = useCallback(
    (idx: number) => {
      const el = outerRef.current;
      if (!el) return;
      const target = clamp(idx, 0, count - 1) / maxStep;
      const host = resolveHost(el);
      const behavior: ScrollBehavior = reducedMotion ? 'auto' : 'smooth';
      if (host && host.scrollHeight > host.clientHeight + 4) {
        host.scrollTo({ top: target * (host.scrollHeight - host.clientHeight), behavior });
      } else {
        const docMax = document.documentElement.scrollHeight - window.innerHeight;
        if (docMax > 4) window.scrollTo({ top: target * docMax, behavior });
      }
    },
    [count, maxStep, reducedMotion],
  );

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      e.preventDefault();
      scrollToCard(activeIdx + 1);
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      e.preventDefault();
      scrollToCard(activeIdx - 1);
    }
  };

  return (
    <section
      ref={outerRef}
      tabIndex={0}
      onKeyDown={onKeyDown}
      aria-label="Stacked archive scroll card deck"
      className={[
        'relative w-full min-h-[280vh] bg-[#F6F3EC] text-[#141413] font-sans',
        'selection:bg-[#E04826] selection:text-white focus-visible:outline-none',
        className,
      ].join(' ')}
    >
      <div className="sticky top-0 h-[calc(100vh-5.5rem)] min-h-[620px] w-full overflow-hidden flex flex-col justify-between px-6 py-6 md:px-12 md:py-9">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#141413]/15 pb-4">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-[#141413] text-[#F6F3EC]">
              <Layers className="h-3.5 w-3.5" />
            </span>
            <span className="font-mono text-[11px] font-bold tracking-[0.22em] uppercase">
              Archive Stack · Scroll Deck
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="font-mono text-xs tracking-[0.18em] uppercase text-[#E04826] font-bold">
              {String(activeIdx + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
            </span>
            <span className="w-24 h-1 rounded-full bg-[#141413]/10 overflow-hidden" aria-hidden="true">
              <span
                className="block h-full bg-[#E04826]"
                style={{ width: `${Math.round(progress * 100)}%` }}
              />
            </span>
          </div>
        </header>

        <div className="my-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center py-4">
          <div className="lg:col-span-5 space-y-5">
            <p className="font-mono text-[11px] tracking-[0.24em] uppercase text-[#E04826] font-semibold">
              {activeCard.issue}
            </p>
            <h2 className="text-3xl sm:text-5xl font-bold tracking-tight leading-[1.03]">
              {activeCard.title}
            </h2>
            <p className="text-sm sm:text-base text-[#141413]/75 leading-relaxed max-w-md">
              {activeCard.summary}
            </p>
            <div className="flex flex-wrap gap-2 pt-2">
              {cards.map((c, idx) => {
                const isActive = idx === activeIdx;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => scrollToCard(idx)}
                    aria-current={isActive ? 'step' : undefined}
                    className={`px-3 py-1.5 rounded-full font-mono text-[11px] font-semibold border transition-colors ${
                      isActive
                        ? 'bg-[#141413] text-[#F6F3EC] border-[#141413]'
                        : 'bg-white/60 text-[#141413]/75 border-[#141413]/20 hover:border-[#141413]'
                    }`}
                  >
                    0{idx + 1}
                  </button>
                );
              })}
            </div>
          </div>

          <div
            className="lg:col-span-7 relative h-[390px] sm:h-[440px] flex items-center justify-center"
            style={{ perspective: '1400px' }}
          >
            {cards.map((card, i) => {
              const delta = i - scrollFloat;
              const isPast = delta < 0;
              const peel = clamp(-delta, 0, 1.35);
              const depth = clamp(delta, 0, 4);

              const translateY = isPast
                ? -peel * 320
                : depth * 20;
              const translateX = isPast ? peel * 120 : 0;
              const translateZ = isPast ? peel * 110 : -depth * 55;
              const scale = isPast ? 1 - peel * 0.06 : clamp(1 - depth * 0.055, 0.78, 1);
              const rotateX = isPast ? peel * 20 : -depth * 2;
              const rotateZ = isPast ? -peel * 10 : (i % 2 === 0 ? 1 : -1) * depth * 1.1;
              // Keep card opaque while sliding off so underlying text never ghosts through
              const opacity = isPast
                ? (peel < 0.65 ? 1 : clamp(1 - (peel - 0.65) * 2.8, 0, 1))
                : clamp(1 - depth * 0.14, 0.25, 1);

              // <----INSERT YOUR CARD DESIGN----->
              return (
                <article
                  key={card.id}
                  onClick={() => scrollToCard(i)}
                  className="absolute w-full max-w-[460px] h-[300px] sm:h-[360px] rounded-2xl border border-[#141413]/15 p-6 sm:p-8 flex flex-col justify-between shadow-[0_24px_60px_-20px_rgba(20,20,19,0.28)] cursor-pointer select-none will-change-transform"
                  style={{
                    backgroundColor: card.surface,
                    color: card.ink,
                    zIndex: isPast ? 40 + i : 30 - i,
                    opacity,
                    transform: reducedMotion
                      ? `translate3d(0, ${depth * 14}px, 0) scale(${scale})`
                      : `translate3d(${translateX}px, ${translateY}px, ${translateZ}px) rotateX(${rotateX}deg) rotateZ(${rotateZ}deg) scale(${scale})`,
                    pointerEvents: opacity < 0.2 ? 'none' : 'auto',
                  }}
                >
                  <div className="flex items-start justify-between gap-4">
                    <span className="font-mono text-[11px] tracking-[0.2em] uppercase opacity-75">
                      {card.issue}
                    </span>
                    <span
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-current/25"
                      style={{ color: card.accent }}
                    >
                      <ArrowUpRight className="h-4 w-4" />
                    </span>
                  </div>

                  <div>
                    <h3 className="text-2xl sm:text-3xl font-bold tracking-tight leading-tight">
                      {card.title}
                    </h3>
                    <p className="text-xs sm:text-sm opacity-80 mt-2.5 leading-relaxed">
                      {card.summary}
                    </p>
                  </div>

                  <footer className="border-t border-current/15 pt-4 flex items-center justify-between gap-3 font-mono text-[11px] tracking-wider uppercase">
                    <span>{card.studio}</span>
                    <span style={{ color: card.accent }} className="font-bold">
                      {card.metric}
                    </span>
                  </footer>
                </article>
              );
            })}
          </div>
        </div>

        <footer className="border-t border-[#141413]/15 pt-3.5 flex flex-wrap items-center justify-between gap-4 font-mono text-[11px] tracking-[0.18em] uppercase text-[#141413]/65">
          <span>Scroll vertically to peel exhibition plates</span>
          <span>Keyboard: ← / → · {reducedMotion ? 'Reduced motion' : '60 FPS depth'}</span>
        </footer>
      </div>
    </section>
  );
}

export default COMP_392_StackedArchiveDeckScroll;
