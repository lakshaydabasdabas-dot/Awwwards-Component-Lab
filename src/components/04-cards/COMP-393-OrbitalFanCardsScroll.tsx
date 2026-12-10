import { useCallback, useEffect, useRef, useState, type ReactElement } from 'react';
import { Compass } from 'lucide-react';
import { useScrollProgress } from '../../lib/interaction/modeContext';

/**
 * COMP-393 — OrbitalFanCardsScroll
 *
 * Vertical-scroll parametric curved fan carousel. Scrolling sweeps studio cards
 * horizontally across a concave 3D arc, spotlighting the centered card cleanly.
 * Palette: Midnight Slate #0B1220 / Champagne Gold #F5D08A / Glacial Cyan #38BDF8.
 */

export interface OrbitalFanCard {
  id: string;
  tag: string;
  title: string;
  discipline: string;
  year: string;
  gradient: string;
  accent: string;
  blurb: string;
}

// <----INSERT YOUR CARD DESIGN----->
const FAN_CARDS: OrbitalFanCard[] = [
  {
    id: 'fan-01',
    tag: '01 / SHADER',
    title: 'Caustic Horizon',
    discipline: 'WebGL Fluid',
    year: '2026',
    gradient: 'linear-gradient(155deg, #16233B 0%, #0F172A 100%)',
    accent: '#38BDF8',
    blurb: 'Refractive glass cards distributed along an orbital horizontal arc keyed to scroll velocity.',
  },
  {
    id: 'fan-02',
    tag: '02 / EDITORIAL',
    title: 'Champagne Index',
    discipline: 'Lookbook Rail',
    year: '2026',
    gradient: 'linear-gradient(155deg, #27221B 0%, #14120F 100%)',
    accent: '#F5D08A',
    blurb: 'Soft warm specular framing elevates featured fashion campaigns while neighboring plates fan aside.',
  },
  {
    id: 'fan-03',
    tag: '03 / BOTANICAL',
    title: 'Emerald Atrium',
    discipline: 'Spatial Narrative',
    year: '2026',
    gradient: 'linear-gradient(155deg, #0E2B25 0%, #091815 100%)',
    accent: '#34D399',
    blurb: 'Organic vertical-to-arc choreography built with pure GPU transforms and crisp hairline borders.',
  },
  {
    id: 'fan-04',
    tag: '04 / TERRACOTTA',
    title: 'Kiln Monograph',
    discipline: 'Portfolio Stage',
    year: '2026',
    gradient: 'linear-gradient(155deg, #331B16 0%, #170D0B 100%)',
    accent: '#FB923C',
    blurb: 'Each card automatically resolves focal yaw, arc drop, and opacity along the curve.',
  },
  {
    id: 'fan-05',
    tag: '05 / COBALT',
    title: 'Helix Telemetry',
    discipline: 'Product Showcase',
    year: '2026',
    gradient: 'linear-gradient(155deg, #172554 0%, #0B122B 100%)',
    accent: '#818CF8',
    blurb: 'Click any side card in the arc to glide smoothly straight into center focus.',
  },
  {
    id: 'fan-06',
    tag: '06 / MONOLITH',
    title: 'Quiet Meridian',
    discipline: 'Archive System',
    year: '2026',
    gradient: 'linear-gradient(155deg, #24262E 0%, #111217 100%)',
    accent: '#E2E8F0',
    blurb: 'Zero external animation dependency — deterministic React scroll math and clean accessibility.',
  },
];

interface OrbitalFanCardsScrollProps {
  className?: string;
  cards?: OrbitalFanCard[];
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

export function COMP_393_OrbitalFanCardsScroll({
  className = '',
  cards = FAN_CARDS,
}: OrbitalFanCardsScrollProps): ReactElement {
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

  const jumpToCard = useCallback(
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
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      jumpToCard(activeIdx + 1);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      jumpToCard(activeIdx - 1);
    }
  };

  return (
    <section
      ref={outerRef}
      tabIndex={0}
      onKeyDown={onKeyDown}
      aria-label="Orbital fan scroll cards"
      className={[
        'relative w-full min-h-[290vh] bg-[#0B1220] text-[#F8FAFC] font-sans',
        'selection:bg-[#38BDF8] selection:text-[#0B1220] focus-visible:outline-none',
        className,
      ].join(' ')}
    >
      <div className="sticky top-0 h-[calc(100vh-5.5rem)] min-h-[620px] w-full overflow-hidden flex flex-col justify-between px-6 py-6 md:px-10 md:py-8">
        <div
          className="pointer-events-none absolute inset-0 opacity-45"
          style={{
            background: `radial-gradient(circle at 50% 52%, ${activeCard.accent}24 0%, transparent 60%)`,
          }}
          aria-hidden="true"
        />

        <header className="relative z-10 flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div className="flex items-center gap-2.5">
            <Compass className="h-4 w-4 text-[#38BDF8]" />
            <span className="font-mono text-[11px] font-bold tracking-[0.22em] uppercase text-slate-300">
              Orbital Fan · Scroll Arc
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="font-mono text-xs uppercase tracking-[0.16em]" style={{ color: activeCard.accent }}>
              {activeCard.tag}
            </span>
            <span className="w-24 h-1 rounded-full bg-white/10 overflow-hidden" aria-hidden="true">
              <span
                className="block h-full transition-colors"
                style={{ width: `${Math.round(progress * 100)}%`, backgroundColor: activeCard.accent }}
              />
            </span>
          </div>
        </header>

        <div
          className="relative z-10 my-auto h-[410px] sm:h-[450px] flex items-center justify-center"
          style={{ perspective: '1600px' }}
        >
          {cards.map((card, i) => {
            const offset = i - scrollFloat;
            const absOffset = Math.abs(offset);
            const focus = clamp(1 - absOffset, 0, 1);

            const translateX = offset * 285;
            const translateY = Math.pow(absOffset, 1.55) * 34 - focus * 10;
            const translateZ = -absOffset * 115;
            const rotateY = clamp(-offset * 19, -46, 46);
            const rotateZ = clamp(offset * 4.5, -14, 14);
            const scale = clamp(1 - absOffset * 0.14, 0.68, 1);
            const opacity = clamp(1.12 - absOffset * 0.34, 0.08, 1);

            // <----INSERT YOUR CARD DESIGN----->
            return (
              <article
                key={card.id}
                onClick={() => jumpToCard(i)}
                className="absolute w-[250px] sm:w-[295px] h-[350px] sm:h-[395px] rounded-2xl border p-6 flex flex-col justify-between shadow-[0_28px_70px_-18px_rgba(0,0,0,0.65)] cursor-pointer select-none will-change-transform"
                style={{
                  background: card.gradient,
                  borderColor: focus > 0.65 ? `${card.accent}88` : 'rgba(255,255,255,0.12)',
                  zIndex: Math.round(40 - absOffset * 10),
                  opacity,
                  transform: reducedMotion
                    ? `translate3d(${offset * 240}px, 0, 0) scale(${scale})`
                    : `translate3d(${translateX}px, ${translateY}px, ${translateZ}px) rotateY(${rotateY}deg) rotateZ(${rotateZ}deg) scale(${scale})`,
                  pointerEvents: opacity < 0.15 ? 'none' : 'auto',
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="font-mono text-[10px] font-bold tracking-[0.2em] uppercase px-2.5 py-1 rounded-full border"
                    style={{
                      color: card.accent,
                      borderColor: `${card.accent}45`,
                      backgroundColor: `${card.accent}14`,
                    }}
                  >
                    {card.tag}
                  </span>
                  <span className="font-mono text-[10px] text-slate-400">{card.year}</span>
                </div>

                <div>
                  <h3 className="text-2xl font-bold tracking-tight text-white">
                    {card.title}
                  </h3>
                  <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-slate-400 mt-1">
                    {card.discipline}
                  </p>
                  <p
                    className="text-xs text-slate-300 mt-3 leading-relaxed transition-opacity duration-200"
                    style={{ opacity: focus > 0.35 ? 1 : 0.45 }}
                  >
                    {card.blurb}
                  </p>
                </div>

                <div className="pt-3 border-t border-white/10 flex items-center justify-between text-[11px] font-mono">
                  <span className="text-slate-400">
                    {focus > 0.65 ? 'IN FOCUS' : 'CLICK TO CENTER'}
                  </span>
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: focus > 0.65 ? card.accent : 'rgba(255,255,255,0.25)' }}
                  />
                </div>
              </article>
            );
          })}
        </div>

        <footer className="relative z-10 border-t border-white/10 pt-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-1.5">
            {cards.map((c, idx) => (
              <button
                key={c.id}
                type="button"
                onClick={() => jumpToCard(idx)}
                aria-label={`Focus ${c.title}`}
                className="h-2 rounded-full transition-all"
                style={{
                  width: idx === activeIdx ? '28px' : '8px',
                  backgroundColor: idx === activeIdx ? activeCard.accent : 'rgba(255,255,255,0.2)',
                }}
              />
            ))}
          </div>
          <span className="font-mono text-[11px] tracking-[0.18em] uppercase text-slate-400">
            Scroll down to sweep orbital arc · {activeCard.title}
          </span>
        </footer>
      </div>
    </section>
  );
}

export default COMP_393_OrbitalFanCardsScroll;
