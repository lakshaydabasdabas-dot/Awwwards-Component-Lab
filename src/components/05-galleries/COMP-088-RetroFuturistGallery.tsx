import React, { useEffect, useRef, useState } from 'react';
import { useInteractionMode } from '../../lib/interaction/modeContext';

// <----INSERT YOUR CHART DATA----->
const NODES = [
  { hue: 0, code: '000', band: 'PHOSPHOR ALPHA', freq: '60.0 HZ', accent: '#00ffa3' },
  { hue: 45, code: '045', band: 'AMBER CATHODE', freq: '72.4 HZ', accent: '#34d399' },
  { hue: 90, code: '090', band: 'VECTOR CHROMA', freq: '88.1 HZ', accent: '#2dd4bf' },
  { hue: 135, code: '135', band: 'CYAN RASTER', freq: '96.5 HZ', accent: '#38bdf8' },
  { hue: 180, code: '180', band: 'AZURE PHASE', freq: '104.2 HZ', accent: '#22d3ee' },
  { hue: 225, code: '225', band: 'NEBULA SYNC', freq: '118.8 HZ', accent: '#818cf8' },
  { hue: 270, code: '270', band: 'PULSE MATRIX', freq: '124.0 HZ', accent: '#a7f3d0' },
  { hue: 315, code: '315', band: 'TERMINAL CORE', freq: '144.0 HZ', accent: '#00ffa3' },
];

// <----INSERT YOUR GALLERY ITEMS----->
export function COMP_088_RetroFuturistGallery({
  className = '',
}: { className?: string } = {}): React.ReactElement {
  const outerRef = useRef<HTMLElement>(null);
  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';

  const [activeIdx, setActiveIdx] = useState(0);
  const [scanEnabled, setScanEnabled] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [scrollSpeed, setScrollSpeed] = useState(0);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mql.matches);
    const onChange = () => setReducedMotion(mql.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (!isScrollMode) {
      setScrollProgress(0);
      setScrollSpeed(0);
      return;
    }

    const outerEl = outerRef.current;
    if (!outerEl || typeof window === 'undefined') return;

    const stage = outerEl.closest('[data-showcase-scroll-stage="true"]') as HTMLElement | null;
    let scrollEl: HTMLElement | null = stage;
    if (!scrollEl) {
      let cur = outerEl.parentElement;
      while (cur && cur !== document.body && cur !== document.documentElement) {
        const oy = window.getComputedStyle(cur).overflowY;
        if (oy === 'auto' || oy === 'scroll') {
          scrollEl = cur;
          break;
        }
        cur = cur.parentElement;
      }
    }

    let wheelFallback = 0;
    let lastP = -1;
    let velTimer: number | undefined;

    const applyProgress = (rawP: number) => {
      const p = Math.min(1, Math.max(0, rawP));
      if (Math.abs(p - lastP) < 0.0005) return;
      const delta = lastP >= 0 ? p - lastP : 0;
      lastP = p;
      setScrollProgress(p);
      if (!reducedMotion) {
        setScrollSpeed(Math.min(1, Math.abs(delta) * 14));
        if (velTimer) window.clearTimeout(velTimer);
        velTimer = window.setTimeout(() => setScrollSpeed(0), 140);
      }
      const nextIdx = Math.min(NODES.length - 1, Math.floor(p * NODES.length));
      setActiveIdx((prev) => (prev === nextIdx ? prev : nextIdx));
    };

    const readNativeProgress = (): number | null => {
      if (scrollEl && scrollEl.scrollHeight > scrollEl.clientHeight + 2) {
        return scrollEl.scrollTop / (scrollEl.scrollHeight - scrollEl.clientHeight);
      }
      const winMax = document.documentElement.scrollHeight - window.innerHeight;
      if (winMax > 2) {
        const rect = outerEl.getBoundingClientRect();
        const elScrollable = outerEl.offsetHeight - window.innerHeight;
        if (elScrollable > 2) {
          return -rect.top / elScrollable;
        }
        return window.scrollY / winMax;
      }
      return null;
    };

    const onScroll = () => {
      const nativeP = readNativeProgress();
      if (nativeP !== null) {
        wheelFallback = Math.min(1, Math.max(0, nativeP));
        applyProgress(nativeP);
      }
    };

    const onWheel = (e: WheelEvent) => {
      const nativeP = readNativeProgress();
      if (nativeP !== null) {
        applyProgress(nativeP);
      } else {
        wheelFallback = Math.min(1, Math.max(0, wheelFallback + e.deltaY / 1400));
        applyProgress(wheelFallback);
      }
    };

    onScroll();
    if (lastP < 0) applyProgress(0);

    scrollEl?.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    outerEl.addEventListener('wheel', onWheel, { passive: true });

    return () => {
      if (velTimer) window.clearTimeout(velTimer);
      scrollEl?.removeEventListener('scroll', onScroll);
      window.removeEventListener('scroll', onScroll);
      outerEl.removeEventListener('wheel', onWheel);
    };
  }, [isScrollMode, reducedMotion]);

  const currentNode = NODES[activeIdx];
  const cycleId = 8801 + activeIdx * 137;
  const turbFreq =
    !isScrollMode || reducedMotion
      ? '0.015 0.0'
      : `${(0.015 + scrollProgress * 0.022 + Math.min(0.03, scrollSpeed * 0.04)).toFixed(4)} ${(
          scrollSpeed * 0.018
        ).toFixed(4)}`;

  const handleStageCursorMove = (e: React.PointerEvent<HTMLElement>) => {
    if (isScrollMode || reducedMotion) return;
    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    el.style.backgroundImage = `radial-gradient(540px circle at ${(nx * 100).toFixed(1)}% ${(ny * 100).toFixed(1)}%, rgba(0, 255, 163, 0.16), rgba(56, 189, 248, 0.08) 45%, transparent 75%)`;
    const rx = ((0.5 - ny) * 8).toFixed(2);
    const ry = ((nx - 0.5) * 10).toFixed(2);
    el.querySelectorAll<HTMLElement>(':scope > div').forEach((child) => {
      child.style.transform = `perspective(1200px) rotateX(${rx}deg) rotateY(${ry}deg)`;
      child.style.transition = 'transform 120ms ease-out';
    });
  };
  const handleStageCursorLeave = (e: React.PointerEvent<HTMLElement>) => {
    const el = e.currentTarget;
    el.style.backgroundImage = '';
    el.querySelectorAll<HTMLElement>(':scope > div').forEach((child) => {
      child.style.transform = '';
      child.style.transition = 'transform 360ms ease-out';
    });
  };

  return (
    <section
      ref={outerRef}
      onPointerMove={handleStageCursorMove}
      onPointerLeave={handleStageCursorLeave}
      className={`relative w-full bg-[#030a07] text-[#b8ffe1] ${
        isScrollMode ? 'min-h-[250vh] overflow-x-clip' : 'min-h-[700px] overflow-hidden'
      } ${className}`}
      role="region"
      aria-label="Retro-futurist gallery"
      data-preview-ready="true"
      tabIndex={-1}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          setActiveIdx((i) => (i + 1) % NODES.length);
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          setActiveIdx((i) => (i - 1 + NODES.length) % NODES.length);
        }
      }}
    >
      <div
        className={
          isScrollMode
            ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-x-clip overflow-y-hidden flex flex-col justify-between p-6 md:p-9'
            : 'relative w-full min-h-[700px] flex flex-col justify-between p-6 md:p-10'
        }
      >
        {/* CRT turbulence chromatic phosphor backdrop */}
        <svg
          className="absolute inset-0 w-full h-full block pointer-events-none opacity-[0.48]"
          aria-hidden="true"
        >
          <defs>
            <filter id="crt-088" x="-10%" y="-10%" width="120%" height="120%">
              <feTurbulence
                type="turbulence"
                baseFrequency={turbFreq}
                numOctaves="2"
                result="noise"
                seed={88 + activeIdx}
              />
              <feColorMatrix
                in="noise"
                type="matrix"
                values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0.16 0"
                result="coloredNoise"
              />
              <feBlend in="SourceGraphic" in2="coloredNoise" mode="screen" />
              <feComponentTransfer>
                <feFuncR type="table" tableValues="0 0.85 1" />
                <feFuncG type="table" tableValues="0 0.9 1" />
                <feFuncB type="table" tableValues="0 0.95 1" />
              </feComponentTransfer>
            </filter>
          </defs>
          <rect width="100%" height="100%" fill="#030a07" filter="url(#crt-088)" />
        </svg>

        {/* Crisp CRT horizontal raster scanlines */}
        {scanEnabled && (
          <div
            className="absolute inset-0 pointer-events-none opacity-35"
            style={{
              backgroundImage:
                'repeating-linear-gradient(to bottom, transparent 0px, transparent 2px, rgba(0, 255, 163, 0.09) 3px, rgba(0, 0, 0, 0.35) 4px)',
              backgroundPositionY:
                isScrollMode && !reducedMotion ? `${(scrollProgress * 120).toFixed(1)}px` : undefined,
            }}
            aria-hidden="true"
          />
        )}

        {/* Top badge */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 max-w-[760px] w-full mx-auto">
          <div className="text-[clamp(0.72rem,1vw,0.85rem)] text-[#00ffa3]/85 tracking-[0.35em] uppercase font-mono">
            [ NEO-TOKYO ] [ 088 ] [ RETRO-FUTURIST ]
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {isScrollMode && (
              <div className="flex items-center gap-2 px-3 py-1 rounded border border-[#00ffa3]/35 bg-[#030a07]/85 text-[0.7rem] font-mono uppercase tracking-widest text-[#00ffa3]">
                <span>SCROLL · {String(Math.round(scrollProgress * 100)).padStart(2, '0')}%</span>
                <span className="w-12 h-[2px] bg-[#00ffa3]/20 overflow-hidden block" aria-hidden="true">
                  <span
                    className="block h-full bg-[#00ffa3]"
                    style={{ width: `${Math.round(scrollProgress * 100)}%` }}
                  />
                </span>
                <span className="text-[#b8ffe1]/80">0{activeIdx + 1}/0{NODES.length}</span>
              </div>
            )}
            <button
              type="button"
              onClick={() => setScanEnabled((v) => !v)}
              aria-pressed={scanEnabled}
              className="px-3 py-1 rounded border border-[#00ffa3]/40 bg-[#030a07]/80 text-[0.7rem] font-mono uppercase tracking-widest text-[#00ffa3] hover:bg-[#00ffa3]/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00ffa3] cursor-pointer"
            >
              Scanlines: {scanEnabled ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>

        {/* Central neon portal card */}
        <div
          className={`relative z-10 w-full max-w-[760px] mx-auto rounded-[2.25rem] border-2 border-[#00ffa3]/40 shadow-[0_0_60px_rgba(0,255,163,0.16)] overflow-hidden flex flex-col justify-between p-6 md:p-8 ${
            isScrollMode ? 'my-3 min-h-[290px] md:min-h-[330px]' : 'my-5 min-h-[360px] md:min-h-[400px]'
          }`}
          style={{
            background: `radial-gradient(circle at 50% 45%, ${currentNode.accent}22 0%, rgba(3,10,7,0.86) 68%)`,
            transform:
              isScrollMode && !reducedMotion
                ? `perspective(1000px) rotateX(${((0.5 - scrollProgress) * 5).toFixed(2)}deg) scale(${(
                    0.98 + Math.sin(scrollProgress * Math.PI) * 0.03
                  ).toFixed(4)})`
                : undefined,
          }}
        >
          <Corner pos="tl" accent={currentNode.accent} />
          <Corner pos="tr" accent={currentNode.accent} />
          <Corner pos="bl" accent={currentNode.accent} />
          <Corner pos="br" accent={currentNode.accent} />

          {/* Top HUD readout */}
          <div className="flex justify-between items-center text-xs font-mono tracking-widest" style={{ color: currentNode.accent }}>
            <span>SECTOR 088 // NODE {currentNode.code}</span>
            <span className="inline-flex items-center gap-2">
              <span
                className={`w-2 h-2 rounded-full ${reducedMotion ? '' : 'animate-pulse'}`}
                style={{ backgroundColor: currentNode.accent }}
                aria-hidden="true"
              />
              ONLINE · {currentNode.freq}
            </span>
          </div>

          {/* Center Typography */}
          <div className="text-center my-auto py-4">
            <div className="font-mono text-xs uppercase tracking-[0.3em] mb-2" style={{ color: currentNode.accent }}>
              {currentNode.band}
            </div>
            <h2
              className="text-[clamp(2.75rem,7vw,5.25rem)] font-black tracking-tight text-[#e2fff2] italic leading-none drop-shadow-[0_0_24px_rgba(0,255,163,0.35)]"
              style={{ fontVariationSettings: `'wght' 950` }}
            >
              RETRO <span style={{ color: currentNode.accent }}>FUTURE</span>
            </h2>
            <p className="mt-3 text-[#b8ffe1]/80 text-[clamp(0.88rem,1.4vw,1.08rem)] tracking-[0.2em] max-w-md mx-auto">
              Chrome phosphors &bull; CRT turbulence distortion &bull; neon SVG masks
            </p>
          </div>

          {/* Bottom HUD readout */}
          <div className="flex justify-between items-center text-xs font-mono tracking-widest opacity-85" style={{ color: currentNode.accent }}>
            <span>PHOSPHOR HUE {currentNode.hue}°</span>
            <span>CYCLE {cycleId}</span>
          </div>
        </div>

        {/* Interactive Phosphor Nodes: horizontal reel in Scroll mode, grid otherwise */}
        {isScrollMode ? (
          <div
            className="relative z-10 w-full max-w-[760px] mx-auto overflow-hidden py-1"
            role="tablist"
            aria-label="Phosphor frequency nodes"
          >
            <div
              className={`flex items-center gap-3 w-max ${reducedMotion ? '' : 'transition-transform duration-150 ease-out'}`}
              style={{
                transform: `translateX(calc(50% - 84px - ${
                  (reducedMotion ? activeIdx / Math.max(1, NODES.length - 1) : scrollProgress) *
                  (NODES.length - 1) *
                  180
                }px))`,
              }}
            >
              {NODES.map((node, i) => (
                <GlitchChip
                  key={node.code}
                  node={node}
                  active={i === activeIdx}
                  reducedMotion={reducedMotion}
                  onClick={() => setActiveIdx(i)}
                  className="w-[168px] shrink-0"
                />
              ))}
            </div>
          </div>
        ) : (
          <div
            className="relative z-10 grid grid-cols-2 sm:grid-cols-4 gap-3 w-full max-w-[760px] mx-auto"
            role="tablist"
            aria-label="Phosphor frequency nodes"
          >
            {NODES.map((node, i) => (
              <GlitchChip
                key={node.code}
                node={node}
                active={i === activeIdx}
                reducedMotion={reducedMotion}
                onClick={() => setActiveIdx(i)}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export default COMP_088_RetroFuturistGallery;

// <----INSERT YOUR GALLERY ITEMS----->
function Corner({ pos, accent }: { pos: string; accent: string }) {
  const isTop = pos.includes('t');
  const isLeft = pos.includes('l');
  return (
    <div
      className="absolute pointer-events-none"
      style={{
        top: isTop ? '14px' : 'auto',
        bottom: isTop ? 'auto' : '14px',
        left: isLeft ? '14px' : 'auto',
        right: isLeft ? 'auto' : '14px',
      }}
    >
      <div
        className="w-7 h-7"
        style={{
          borderColor: accent,
          borderStyle: 'solid',
          borderTopWidth: isTop ? '2px' : '0',
          borderRightWidth: isLeft ? '0' : '2px',
          borderBottomWidth: isTop ? '0' : '2px',
          borderLeftWidth: isLeft ? '2px' : '0',
        }}
      />
    </div>
  );
}

// <----INSERT YOUR GALLERY ITEMS----->
function GlitchChip({
  node,
  active,
  reducedMotion,
  onClick,
  className = '',
}: {
  node: (typeof NODES)[number];
  active: boolean;
  reducedMotion: boolean;
  onClick: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={`relative h-14 rounded-xl border-2 overflow-hidden group text-left px-3.5 flex items-center justify-between cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00ffa3] ${
        active
          ? 'bg-[#00ffa3]/20 border-[#00ffa3] shadow-[0_0_20px_rgba(0,255,163,0.22)]'
          : 'bg-[#030a07]/70 border-[#00ffa3]/25 hover:border-[#00ffa3]/65'
      } ${className}`}
      style={{
        transition: reducedMotion ? 'none' : 'all 0.2s ease',
      }}
    >
      <span className="text-[0.72rem] font-mono font-bold tracking-widest uppercase text-[#b8ffe1]">
        NODE <span style={{ color: node.accent }}>{node.code}</span>
      </span>
      <span className="text-[0.65rem] font-mono text-[#00ffa3]/75">{node.freq}</span>
    </button>
  );
}
