import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';

type StoryItem = {
  id: string;
  title: string;
  body: string;
  chapter: string;
  folio: string;
};

// <----INSERT YOUR CARD DESIGN----->
const CHAPTERS: StoryItem[] = [
  {
    id: 'prologue',
    title: 'Prologue — The Threshold',
    body: 'A single line divides before from after. Step across and the paper remembers every stroke.',
    chapter: '01',
    folio: 'FOLIO I · INK & SILENCE',
  },
  {
    id: 'act_i',
    title: 'Act I — Fracture',
    body: 'The grid cracks under its own symmetry. Narrative emerges from the quiet rupture.',
    chapter: '02',
    folio: 'FOLIO II · RUPTURE',
  },
  {
    id: 'act_ii',
    title: 'Act II — Resonance',
    body: 'Echoes compound across margins. Each choice reverberates through the next chapter.',
    chapter: '03',
    folio: 'FOLIO III · CADENCE',
  },
  {
    id: 'act_iii',
    title: 'Act III — Convergence',
    body: 'Threads pull taut across the fold. The story bends back onto its own beginning.',
    chapter: '04',
    folio: 'FOLIO IV · SUTURE',
  },
  {
    id: 'epilogue',
    title: 'Epilogue — Silence',
    body: 'What remains when the sumi ink dries is the breathing space between the words.',
    chapter: '05',
    folio: 'FOLIO V · COLOPHON',
  },
];

// ── Canvas 2D Sumi-e Ink Flow Field on Warm Parchment ───────────────────
// <----INSERT YOUR NAV LINKS----->
function InkField({
  activeIndex,
  reduced,
}: {
  activeIndex: number;
  reduced: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const activeRef = useRef<number>(activeIndex);

  useEffect(() => {
    activeRef.current = activeIndex;
  }, [activeIndex]);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let disposed = false;
    let raf = 0;
    let canvasWidth = 640;
    let canvasHeight = 320;
    const inkCanvas = document.createElement('canvas');
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const inkCtx = inkCanvas.getContext('2d');

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const r = canvas.getBoundingClientRect();
      const nextW = Math.max(1, r.width || 640);
      const nextH = Math.max(1, r.height || 320);
      const prevInk = document.createElement('canvas');
      let hadInk = false;
      if (inkCanvas.width > 0 && inkCanvas.height > 0 && inkCtx) {
        prevInk.width = inkCanvas.width;
        prevInk.height = inkCanvas.height;
        // <----INSERT YOUR SHADER / VISUAL EFFECT----->
        prevInk.getContext('2d')?.drawImage(inkCanvas, 0, 0);
        hadInk = true;
      }
      canvasWidth = nextW;
      canvasHeight = nextH;
      canvas.width = Math.round(nextW * dpr);
      canvas.height = Math.round(nextH * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      inkCanvas.width = canvas.width;
      inkCanvas.height = canvas.height;
      if (inkCtx) {
        inkCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        if (hadInk) {
          inkCtx.drawImage(prevInk, 0, 0, nextW, nextH);
        }
      }
    };
    resize();
    window.addEventListener('resize', resize);

    type Droplet = {
      x: number;
      y: number;
      vx: number;
      vy: number;
      life: number;
      size: number;
      crimson: boolean;
    };
    const droplets: Droplet[] = [];
    const spawn = (x: number, y: number, count = 3) => {
      for (let i = 0; i < count; i++) {
        if (droplets.length > 90) droplets.shift();
        droplets.push({
          x,
          y,
          vx: (Math.random() - 0.5) * 1.4,
          vy: (Math.random() - 0.5) * 1.1 - 0.35,
          life: 1,
          size: 2.5 + Math.random() * 5,
          crimson: Math.random() > 0.72,
        });
      }
    };

    const stampInkSegment = (x0: number, y0: number, x1: number, y1: number) => {
      if (!inkCtx) return;
      const dist = Math.hypot(x1 - x0, y1 - y0);
      const steps = Math.max(1, Math.ceil(dist / 2.2));
      const baseR = Math.max(2.6, Math.min(7.5, 6.2 - dist * 0.08));
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const bx = x0 + (x1 - x0) * t;
        const by = y0 + (y1 - y0) * t;
        inkCtx.fillStyle = 'rgba(22, 19, 17, 0.92)';
        inkCtx.beginPath();
        inkCtx.arc(bx, by, baseR, 0, Math.PI * 2);
        inkCtx.fill();
        // Subtle organic bristle scatter
        if (s % 3 === 0) {
          inkCtx.fillStyle = Math.random() > 0.85 ? 'rgba(184, 51, 42, 0.55)' : 'rgba(26, 23, 21, 0.48)';
          inkCtx.beginPath();
          inkCtx.arc(bx + (Math.random() - 0.5) * baseR * 1.4, by + (Math.random() - 0.5) * baseR * 1.4, baseR * 0.38, 0, Math.PI * 2);
          inkCtx.fill();
        }
      }
    };

    const pointerRef = {
      x: canvasWidth * 0.5,
      y: canvasHeight * 0.5,
      lastX: canvasWidth * 0.5,
      lastY: canvasHeight * 0.5,
      active: false,
      holding: false,
    };
    const localCoords = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const pt = localCoords(e);
      pointerRef.x = pt.x;
      pointerRef.y = pt.y;
      pointerRef.lastX = pt.x;
      pointerRef.lastY = pt.y;
      pointerRef.active = true;
      pointerRef.holding = true;
      stampInkSegment(pt.x, pt.y, pt.x + 0.1, pt.y + 0.1);
      if (reduced) draw(performance.now());
      else spawn(pt.x, pt.y, 4);
      try { canvas.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    };
    const onPointerMove = (e: PointerEvent) => {
      const pt = localCoords(e);
      pointerRef.x = pt.x;
      pointerRef.y = pt.y;
      pointerRef.active = true;
      if (pointerRef.holding || (e.buttons & 1) === 1) {
        pointerRef.holding = true;
        stampInkSegment(pointerRef.lastX, pointerRef.lastY, pt.x, pt.y);
      }
      pointerRef.lastX = pt.x;
      pointerRef.lastY = pt.y;
      if (reduced) draw(performance.now());
      else spawn(pt.x, pt.y, pointerRef.holding ? 3 : 2);
    };
    const onPointerUp = (e: PointerEvent) => {
      pointerRef.holding = false;
      try { canvas.releasePointerCapture(e.pointerId); } catch { /* ignore */ }
    };
    const onClearInk = () => {
      if (inkCtx) inkCtx.clearRect(0, 0, canvasWidth, canvasHeight);
      if (reduced) draw(performance.now());
    };
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);
    canvas.addEventListener('comp236-clear-ink', onClearInk);

    const start = performance.now();
    const draw = (now: number) => {
      if (disposed) return;
      const t = reduced ? 0.8 : (now - start) * 0.001;
      const ch = activeRef.current;

      ctx.globalAlpha = 1;
      ctx.fillStyle = reduced ? '#efe7d8' : 'rgba(239, 231, 216, 0.36)';
      ctx.fillRect(0, 0, canvasWidth, canvasHeight);

      // Calligraphic sumi ink contour waves
      const stepY = 20;
      for (let gy = 22; gy < canvasHeight - 16; gy += stepY) {
        const isAccentLine = Math.floor(gy / stepY) % 5 === ch;
        ctx.strokeStyle = isAccentLine ? '#b8332a' : '#1a1715';
        ctx.globalAlpha = isAccentLine ? 0.52 : 0.16;
        ctx.lineWidth = isAccentLine ? 1.8 : 1.05;
        ctx.beginPath();
        for (let gx = 0; gx <= canvasWidth; gx += 14) {
          const pull = pointerRef.active
            ? Math.exp(-Math.hypot(gx - pointerRef.x, gy - pointerRef.y) / 140) * 14
            : 0;
          const oy =
            Math.sin((gx * 0.009) + gy * 0.015 + t * 0.85 + ch * 0.6) * (9 + ch * 1.5) +
            Math.cos(gx * 0.02 - t * 0.5) * 3 -
            pull;
          if (gx === 0) ctx.moveTo(gx, gy + oy);
          else ctx.lineTo(gx, gy + oy);
        }
        ctx.stroke();
      }

      // Persistent calligraphic sumi-e ink strokes drawn while holding cursor
      ctx.globalAlpha = 1;
      ctx.drawImage(inkCanvas, 0, 0, canvasWidth, canvasHeight);

      // Transient ink droplets
      for (let i = droplets.length - 1; i >= 0; i--) {
        const p = droplets[i];
        p.x += p.vx;
        p.y += p.vy;
        p.life -= 0.018;
        p.vy += 0.04;
        p.vx *= 0.97;
        if (p.life <= 0) {
          droplets.splice(i, 1);
          continue;
        }
        ctx.fillStyle = p.crimson
          ? `rgba(184, 51, 42, ${0.55 * p.life})`
          : `rgba(26, 23, 21, ${0.42 * p.life})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!reduced) {
        raf = requestAnimationFrame(draw);
      }
    };

    draw(start);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
      canvas.removeEventListener('comp236-clear-ink', onClearInk);
    };
  }, [reduced]);

  return (
    <canvas
      ref={ref}
      className="w-full h-full block bg-[#efe7d8] cursor-crosshair touch-none"
      aria-label="Persistent sumi-e ink parchment board — hold and drag cursor to paint"
    />
  );
}

function useReducedMotion(): boolean {
  const [v, set] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const h = () => set(mq.matches);
    mq.addEventListener('change', h);
    return () => mq.removeEventListener('change', h);
  }, []);
  return v;
}

export default function StorytellingNav() {
  const stageWrapRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<string>('prologue');
  const [state, setState] = useState<'idle' | 'loading' | 'empty' | 'error'>('idle');
  const [focusIdx, setFocusIdx] = useState<number>(0);
  const reduced = useReducedMotion();

  const activeIdx = Math.max(
    0,
    CHAPTERS.findIndex((c) => c.id === active)
  );
  const currentChapter = CHAPTERS[activeIdx] ?? CHAPTERS[0];

  const handleKey = useCallback(
    (e: KeyboardEvent<HTMLElement>) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        e.preventDefault();
        const next = (focusIdx + 1) % CHAPTERS.length;
        setFocusIdx(next);
        setActive(CHAPTERS[next].id);
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        e.preventDefault();
        const prev = (focusIdx - 1 + CHAPTERS.length) % CHAPTERS.length;
        setFocusIdx(prev);
        setActive(CHAPTERS[prev].id);
      } else if (e.key === 'Enter' || e.key === ' ') {
        if ((e.target as HTMLElement)?.tagName !== 'BUTTON') {
          e.preventDefault();
          setActive(CHAPTERS[focusIdx].id);
        }
      } else if (e.key === 'Escape') {
        setActive('prologue');
        setFocusIdx(0);
        setState('idle');
      }
    },
    [focusIdx]
  );

  const stateLabel = {
    idle: 'IDLE — manuscript open',
    loading: 'LOADING — turning leaf',
    empty: 'EMPTY — unwritten folio',
    error: 'ERROR — ink bleed detected',
  }[state];

  return (
    <nav
      aria-label="Story navigation"
      onKeyDown={handleKey}
      className="relative min-h-screen w-full bg-[#f5efe4] text-[#1a1715] px-6 sm:px-10 py-8"
    >
      <a
        href="#story-folio-body"
        className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-[#b8332a] focus:text-[#f5efe4] focus:rounded"
      >
        Skip to active chapter
      </a>

      <div className="max-w-6xl mx-auto space-y-6">
        {/* Top Ink-Blot Canvas Stage */}
        <div ref={stageWrapRef} className="relative w-full h-[270px] sm:h-[320px] rounded-xl border border-[#1a1715]/15 overflow-hidden shadow-sm select-none">
          <InkField activeIndex={activeIdx} reduced={reduced} />
          <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-5">
            <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.28em] uppercase text-[#6e655c]">
              <span>SUMI INK FIELD · HOLD &amp; DRAG TO PAINT PERSISTENT INK</span>
              <span className="text-[#b8332a] font-bold">{currentChapter.folio}</span>
            </div>
            <div className="flex items-center justify-center">
              <span className="font-mono text-[11px] font-semibold tracking-[0.32em] uppercase px-4 py-1.5 rounded-full border border-[#1a1715]/20 bg-[#f5efe4]/85 text-[#1a1715] backdrop-blur-sm">
                CHAPTER {currentChapter.chapter}
              </span>
            </div>
            <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.24em] text-[#6e655c]">
              <button
                type="button"
                onClick={() => stageWrapRef.current?.querySelector('canvas')?.dispatchEvent(new CustomEvent('comp236-clear-ink'))}
                className="pointer-events-auto px-2.5 py-1 rounded border border-[#1a1715]/20 bg-[#f5efe4]/90 text-[#1a1715] hover:border-[#b8332a] hover:text-[#b8332a] transition-colors cursor-pointer"
              >
                CLEAR INK
              </button>
              <span>0{activeIdx + 1} / 0{CHAPTERS.length}</span>
            </div>
          </div>
        </div>

        {/* 2-Column Editorial Chapter Navigator + Reading Folio */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-6 space-y-2.5" role="menu">
            {CHAPTERS.map((c, i) => {
              const isActive = c.id === active;
              return (
                <button
                  key={c.id}
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setActive(c.id);
                    setFocusIdx(i);
                  }}
                  onMouseEnter={() => {
                    setActive(c.id);
                    setFocusIdx(i);
                  }}
                  onFocus={() => setFocusIdx(i)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative w-full text-left flex items-center justify-between gap-4 px-5 py-4 rounded-xl border transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b8332a] ${
                    isActive
                      ? 'bg-[#1a1715] border-[#1a1715] text-[#f5efe4] shadow-md'
                      : 'bg-[#efe7d8]/65 border-[#1a1715]/12 text-[#1a1715] hover:border-[#b8332a]/50 hover:bg-[#efe7d8]'
                  }`}
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <span
                      className={`w-8 h-8 rounded-full border flex items-center justify-center font-mono text-[11px] font-bold shrink-0 ${
                        isActive
                          ? 'border-[#b8332a] bg-[#b8332a] text-[#f5efe4]'
                          : 'border-[#1a1715]/20 text-[#6e655c]'
                      }`}
                    >
                      {c.chapter}
                    </span>
                    <div className="min-w-0">
                      <span className="block font-serif text-lg font-semibold tracking-tight truncate">
                        {c.title}
                      </span>
                      <span
                        className={`block text-[11px] font-mono truncate ${
                          isActive ? 'text-[#f5efe4]/65' : 'text-[#6e655c]'
                        }`}
                      >
                        {c.body.split(' ').slice(0, 6).join(' ')}…
                      </span>
                    </div>
                  </div>
                  <span
                    className={`font-mono text-xs shrink-0 ${
                      isActive ? 'text-[#b8332a]' : 'text-[#6e655c]'
                    }`}
                  >
                    {isActive ? '◆' : '→'}
                  </span>
                </button>
              );
            })}
          </div>

          <main
            id="story-folio-body"
            className="lg:col-span-6 rounded-xl border border-[#1a1715]/15 bg-[#efe7d8]/80 p-7 space-y-5"
          >
            <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.26em] uppercase text-[#6e655c]">
              <span>{currentChapter.folio}</span>
              <span className="text-[#b8332a]">SEALED</span>
            </div>

            {state === 'loading' ? (
              <div className="py-6 space-y-3" aria-busy="true">
                <div className="h-7 w-2/3 bg-[#1a1715]/10 rounded animate-pulse" />
                <div className="h-4 w-full bg-[#1a1715]/10 rounded animate-pulse" />
              </div>
            ) : state === 'empty' ? (
              <p className="py-6 font-serif italic text-xl text-[#6e655c]">
                Blank parchment awaiting the next brush stroke.
              </p>
            ) : state === 'error' ? (
              <p className="py-6 font-mono text-xs text-[#b8332a]">
                Ink bleed across gutter — select IDLE to restore manuscript.
              </p>
            ) : (
              <div>
                <h2 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight text-[#1a1715] leading-tight">
                  {currentChapter.title}
                </h2>
                <p className="mt-4 font-serif text-lg sm:text-xl text-[#3b352f] leading-relaxed italic">
                  “{currentChapter.body}”
                </p>
              </div>
            )}

            <div className="pt-4 border-t border-[#1a1715]/12 space-y-2.5">
              <div className="flex flex-wrap gap-2 text-[10px] font-mono tracking-wider">
                {(['idle', 'loading', 'empty', 'error'] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setState(s)}
                    aria-pressed={state === s}
                    className={`px-3 py-1.5 rounded border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b8332a] ${
                      state === s
                        ? 'bg-[#b8332a] border-[#b8332a] text-[#f5efe4] font-bold'
                        : 'border-[#1a1715]/20 text-[#6e655c] hover:text-[#1a1715] hover:border-[#1a1715]/50'
                    }`}
                  >
                    {s.toUpperCase()}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-[#6e655c] font-mono tracking-wider">
                {stateLabel} · ↑↓ Navigate · Enter Select · Esc Reset
              </p>
            </div>
          </main>
        </div>
      </div>
    </nav>
  );
}
