import React, { useCallback, useEffect, useRef, useState } from 'react';

/**
 * COMP-092 — Interactive Storytelling
 * Visual world: Editorial Bone #f6f1e7 / Burgundy #8b2635 / ink #1a1715
 * Technique: Multi-chapter vertical scroll + wheel kinetic canvas 2D damped spring
 * calligraphic ink ribbon, SVG feTurbulence ink texture, and sticky stage telemetry.
 */

interface COMP092Props {
  className?: string;
  height?: number;
  speed?: number;
}

// <----INSERT YOUR CARD DESIGN----->
const CHAPTERS = [
  {
    id: 'I',
    label: 'Genesis',
    headline: 'THE INK FLOWS WITH EVERY SCROLL',
    note: 'Initial scroll tension loads the spine along the editorial baseline.',
    amp: 58,
    freq: 1.4,
  },
  {
    id: 'II',
    label: 'Tension',
    headline: 'CALLIGRAPHIC FORCES IN MOTION',
    note: 'Scroll velocity amplifies wave curvature and pulls the burgundy core taut.',
    amp: 88,
    freq: 2.2,
  },
  {
    id: 'III',
    label: 'Flow',
    headline: 'VERLET SPRINGS BEND THE LINE',
    note: 'Damped neighbor coupling relaxes strokes into continuous sweeping arcs.',
    amp: 44,
    freq: 1.0,
  },
  {
    id: 'IV',
    label: 'Cadence',
    headline: 'SILENCE BETWEEN STROKES',
    note: 'Final depth resolves momentum across four interactive manuscript plates.',
    amp: 72,
    freq: 1.75,
  },
];

function findScrollContainer(el: HTMLElement): HTMLElement | null {
  const modalStage = el.closest('[data-showcase-scroll-stage="true"]');
  if (modalStage instanceof HTMLElement) return modalStage;
  let parent = el.parentElement;
  while (parent && parent !== document.body && parent !== document.documentElement) {
    const cs = window.getComputedStyle(parent);
    if ((cs.overflowY === 'auto' || cs.overflowY === 'scroll') && parent.scrollHeight > parent.clientHeight + 2) {
      return parent;
    }
    parent = parent.parentElement;
  }
  return null;
}

function clamp01(v: number): number {
  return Math.min(1, Math.max(0, Number.isFinite(v) ? v : 0));
}

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
export function COMP_092_InteractiveStorytelling({
  className = '',
  height,
  speed = 1.0,
}: COMP092Props): React.ReactElement {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number>(0);
  const pointerRef = useRef({ x: -9999, y: -9999, down: false, active: false });
  const scrollStateRef = useRef({ target: 0, current: 0, velocity: 0, wheelVirtual: 0, lastChapter: 0 });
  const speedRef = useRef(speed);
  const pausedRef = useRef(false);
  const reducedRef = useRef(false);
  const chapterRef = useRef(CHAPTERS[0]);
  const resetTriggerRef = useRef<() => void>(() => {});

  const [chapterIdx, setChapterIdx] = useState(0);
  const [scrollPct, setScrollPct] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    chapterRef.current = CHAPTERS[chapterIdx];
  }, [chapterIdx]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mql.matches);
    reducedRef.current = mql.matches;
    const onChange = () => {
      setReducedMotion(mql.matches);
      reducedRef.current = mql.matches;
    };
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!section || !stage || !canvas) return undefined;

    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let disposed = false;
    let width = 1;
    let heightPx = 1;
    let lastPct = -1;

    const NODE_COUNT = 42;
    const nodes: Array<{
      x: number;
      y: number;
      vx: number;
      vy: number;
      baseX: number;
      baseY: number;
      halfWidth: number;
      phase: number;
    }> = [];

    const initRibbon = () => {
      nodes.length = 0;
      const startX = width * 0.08;
      const endX = width * 0.92;
      const cy = heightPx * 0.54;
      for (let i = 0; i < NODE_COUNT; i++) {
        const t = i / (NODE_COUNT - 1);
        const bx = startX + (endX - startX) * t;
        const by = cy + Math.sin(t * Math.PI * 2.2) * 55;
        nodes.push({
          x: bx,
          y: by,
          vx: 0,
          vy: 0,
          baseX: bx,
          baseY: by,
          halfWidth: 6 + Math.sin(t * Math.PI) * 20 + Math.cos(t * 9) * 4,
          phase: t * Math.PI * 3.0,
        });
      }
    };

    resetTriggerRef.current = () => {
      scrollStateRef.current.velocity = 0;
      initRibbon();
    };

    const getScrollContext = () => {
      const scroller = findScrollContainer(section);
      const scrollerTop = scroller ? scroller.getBoundingClientRect().top : 0;
      const clientH = scroller ? scroller.clientHeight : window.innerHeight;
      const scrollH = scroller
        ? scroller.scrollHeight
        : Math.max(document.body?.scrollHeight || 0, document.documentElement.scrollHeight);
      const scrollTop = scroller
        ? scroller.scrollTop
        : window.scrollY || document.documentElement.scrollTop || 0;
      const maxScroll = Math.max(0, scrollH - clientH);
      return { scroller, scrollerTop, clientH, scrollH, scrollTop, maxScroll };
    };

    const syncStickyPin = (scroller: HTMLElement | null, scrollerTop: number) => {
      let stickyTrapped = false;
      let anc = section.parentElement;
      const stopAt = scroller || document.documentElement;
      while (anc && anc !== stopAt) {
        const cs = window.getComputedStyle(anc);
        if (cs.overflowY !== 'visible' && cs.overflowY !== 'clip') {
          stickyTrapped = true;
          break;
        }
        anc = anc.parentElement;
      }
      if (stickyTrapped) {
        const maxPin = Math.max(0, section.offsetHeight - stage.offsetHeight);
        const pinY = Math.min(maxPin, Math.max(0, scrollerTop - section.getBoundingClientRect().top));
        stage.style.transform = `translate3d(0, ${pinY}px, 0)`;
      } else if (stage.style.transform) {
        stage.style.transform = '';
      }
    };

    const updateScroll = () => {
      if (disposed) return;
      const { scroller, scrollerTop, clientH, scrollH, scrollTop, maxScroll } = getScrollContext();
      syncStickyPin(scroller, scrollerTop);

      let progress = scrollStateRef.current.wheelVirtual;
      if (maxScroll > 4) {
        const rootH = section.offsetHeight;
        if (rootH > 0 && rootH < scrollH * 0.72) {
          const travel = Math.max(1, rootH - clientH);
          progress = clamp01((scrollerTop - section.getBoundingClientRect().top) / travel);
        } else {
          progress = clamp01(scrollTop / maxScroll);
        }
        scrollStateRef.current.wheelVirtual = progress;
      }

      const delta = progress - scrollStateRef.current.target;
      if (Math.abs(delta) > 0.0001) {
        scrollStateRef.current.velocity = Math.max(-0.25, Math.min(0.25, scrollStateRef.current.velocity + delta * 1.4));
      }
      scrollStateRef.current.target = progress;

      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${progress})`;
      }
      const pct = Math.round(progress * 100);
      if (pct !== lastPct) {
        lastPct = pct;
        setScrollPct(pct);
      }
      const nextChapter = Math.min(CHAPTERS.length - 1, Math.floor(progress * CHAPTERS.length));
      if (nextChapter !== scrollStateRef.current.lastChapter) {
        scrollStateRef.current.lastChapter = nextChapter;
        setChapterIdx(nextChapter);
      }
    };

    const onWheel = (e: WheelEvent) => {
      const { scroller, maxScroll } = getScrollContext();
      const clampedDelta = Math.max(-180, Math.min(180, e.deltaY));
      scrollStateRef.current.velocity = Math.max(
        -0.25,
        Math.min(0.25, scrollStateRef.current.velocity + clampedDelta * 0.0008),
      );

      if (maxScroll > 4) {
        if (!e.isTrusted) {
          if (scroller) scroller.scrollTop += e.deltaY;
          else window.scrollBy(0, e.deltaY);
          updateScroll();
        }
      } else {
        scrollStateRef.current.wheelVirtual = clamp01(scrollStateRef.current.wheelVirtual + e.deltaY / 900);
        updateScroll();
      }
    };

    const resize = () => {
      if (disposed) return;
      const rect = stage.getBoundingClientRect();
      width = Math.max(1, rect.width);
      heightPx = Math.max(1, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(heightPx * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${heightPx}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      initRibbon();
      updateScroll();
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = stage.getBoundingClientRect();
      pointerRef.current.x = e.clientX - rect.left;
      pointerRef.current.y = e.clientY - rect.top;
      pointerRef.current.active = true;
    };
    const onPointerDown = (e: PointerEvent) => {
      if ((e.target as HTMLElement | null)?.closest('button, a, input')) return;
      const rect = stage.getBoundingClientRect();
      pointerRef.current.x = e.clientX - rect.left;
      pointerRef.current.y = e.clientY - rect.top;
      pointerRef.current.down = true;
      pointerRef.current.active = true;
    };
    const onPointerUp = () => {
      pointerRef.current.down = false;
    };
    const onPointerLeave = () => {
      pointerRef.current.down = false;
      pointerRef.current.active = false;
    };

    const initialScroller = findScrollContainer(section);
    initialScroller?.addEventListener('scroll', updateScroll, { passive: true });
    window.addEventListener('scroll', updateScroll, { passive: true });
    section.addEventListener('wheel', onWheel, { passive: true });
    section.addEventListener('pointermove', onPointerMove);
    section.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);
    section.addEventListener('pointerleave', onPointerLeave);

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(stage);
    ro?.observe(section);
    window.addEventListener('resize', resize);
    resize();

    let t = 0;

    const stepRibbon = (scrollOnly = false) => {
      const ch = chapterRef.current;
      const px = pointerRef.current;
      const st = scrollStateRef.current;
      st.current += (st.target - st.current) * (scrollOnly ? 1 : 0.14);
      st.velocity *= 0.88;
      const sp = st.current;
      const impulse = st.velocity;

      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const ratio = i / (nodes.length - 1);
        const waveY = scrollOnly ? 0 : Math.sin(t * ch.freq + n.phase) * ch.amp;
        const waveX = scrollOnly ? 0 : Math.cos(t * 0.9 + ratio * 4) * 14;
        const scrollArc = Math.sin(sp * Math.PI * 3.2 + ratio * Math.PI * 1.6) * (46 + Math.abs(impulse) * 280);
        const scrollTilt = (sp - 0.5) * (ratio - 0.5) * 130;
        const scrollShiftX = Math.cos(sp * Math.PI * 2.5 + ratio * 3.0) * 22;

        const targetX = n.baseX + waveX + scrollShiftX;
        const targetY = heightPx * 0.52 + waveY + scrollArc + scrollTilt;

        if (scrollOnly) {
          n.x = targetX;
          n.y = targetY;
          n.vx = 0;
          n.vy = 0;
          continue;
        }

        let fx = (targetX - n.x) * 0.065;
        let fy = (targetY - n.y) * 0.065 + impulse * Math.sin(ratio * Math.PI * 2) * 18;

        if (px.active) {
          const dx = px.x - n.x;
          const dy = px.y - n.y;
          const dist = Math.hypot(dx, dy) || 1;
          if (dist < 220) {
            const pull = ((220 - dist) / 220) * (px.down ? 2.6 : 1.1);
            fx += (dx / dist) * pull;
            fy += (dy / dist) * pull;
          }
        }

        n.vx = (n.vx + fx) * 0.84;
        n.vy = (n.vy + fy) * 0.84;
        n.x += n.vx;
        n.y += n.vy;
      }

      if (!scrollOnly) {
        // Smooth neighbor coupling along the calligraphic spine
        for (let iter = 0; iter < 2; iter++) {
          for (let i = 1; i < nodes.length - 1; i++) {
            const prev = nodes[i - 1];
            const curr = nodes[i];
            const next = nodes[i + 1];
            curr.x = curr.x * 0.85 + ((prev.x + next.x) * 0.5) * 0.15;
            curr.y = curr.y * 0.85 + ((prev.y + next.y) * 0.5) * 0.15;
          }
        }
      }
    };

    const drawRibbon = () => {
      ctx.clearRect(0, 0, width, heightPx);
      if (nodes.length < 2) return;

      const sp = scrollStateRef.current.current;
      const widthScale = 0.88 + Math.sin(sp * Math.PI) * 0.34;

      // Compute upper and lower ribbon contours along spine normals
      const upper: Array<{ x: number; y: number }> = [];
      const lower: Array<{ x: number; y: number }> = [];

      for (let i = 0; i < nodes.length; i++) {
        const curr = nodes[i];
        const prev = nodes[Math.max(0, i - 1)];
        const next = nodes[Math.min(nodes.length - 1, i + 1)];
        const tx = next.x - prev.x;
        const ty = next.y - prev.y;
        const len = Math.hypot(tx, ty) || 1;
        const nx = -ty / len;
        const ny = tx / len;
        const hw = curr.halfWidth * widthScale;
        upper.push({ x: curr.x + nx * hw, y: curr.y + ny * hw });
        lower.push({ x: curr.x - nx * hw, y: curr.y - ny * hw });
      }

      // Main calligraphic ink fill
      ctx.beginPath();
      ctx.moveTo(upper[0].x, upper[0].y);
      for (let i = 1; i < upper.length; i++) {
        ctx.lineTo(upper[i].x, upper[i].y);
      }
      for (let i = lower.length - 1; i >= 0; i--) {
        ctx.lineTo(lower[i].x, lower[i].y);
      }
      ctx.closePath();

      const grad = ctx.createLinearGradient(0, 0, width, heightPx);
      grad.addColorStop(0, 'rgba(26, 23, 21, 0.92)');
      grad.addColorStop(Math.min(0.85, Math.max(0.2, 0.25 + sp * 0.55)), 'rgba(139, 38, 53, 0.92)');
      grad.addColorStop(1, 'rgba(26, 23, 21, 0.88)');
      ctx.fillStyle = grad;
      ctx.fill();

      // Fine burgundy highlight spine
      ctx.beginPath();
      ctx.moveTo(nodes[0].x, nodes[0].y);
      for (let i = 1; i < nodes.length; i++) {
        ctx.lineTo(nodes[i].x, nodes[i].y);
      }
      ctx.strokeStyle = 'rgba(246, 241, 231, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Calligraphic control beads
      for (let i = 0; i < nodes.length; i += 4) {
        const p = nodes[i];
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3.2, 0, Math.PI * 2);
        ctx.fillStyle = '#f6f1e7';
        ctx.fill();
        ctx.strokeStyle = '#8b2635';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    };

    const animate = () => {
      if (disposed) return;
      rafRef.current = requestAnimationFrame(animate);
      if (reducedRef.current) {
        stepRibbon(true);
      } else if (!pausedRef.current) {
        t += 0.018 * speedRef.current;
        stepRibbon(false);
      } else {
        // Keep scroll progress responsive even while idle wave is paused
        const st = scrollStateRef.current;
        if (Math.abs(st.target - st.current) > 0.0005 || Math.abs(st.velocity) > 0.0005) {
          stepRibbon(false);
        }
      }
      drawRibbon();
    };
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafRef.current);
      ro?.disconnect();
      initialScroller?.removeEventListener('scroll', updateScroll);
      window.removeEventListener('scroll', updateScroll);
      window.removeEventListener('resize', resize);
      section.removeEventListener('wheel', onWheel);
      section.removeEventListener('pointermove', onPointerMove);
      section.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      section.removeEventListener('pointerleave', onPointerLeave);
    };
  }, []);

  const scrollToChapter = useCallback(
    (idx: number) => {
      setChapterIdx(idx);
      const section = sectionRef.current;
      if (!section) return;
      const scroller = findScrollContainer(section);
      const fraction = idx / Math.max(1, CHAPTERS.length - 1);
      const clientH = scroller ? scroller.clientHeight : window.innerHeight;
      const scrollH = scroller
        ? scroller.scrollHeight
        : Math.max(document.body?.scrollHeight || 0, document.documentElement.scrollHeight);
      const maxScroll = Math.max(0, scrollH - clientH);
      const behavior: ScrollBehavior = reducedMotion ? 'auto' : 'smooth';

      if (maxScroll > 4) {
        const rootH = section.offsetHeight;
        if (rootH > 0 && rootH < scrollH * 0.72) {
          const scrollerTop = scroller ? scroller.getBoundingClientRect().top : 0;
          const currentScroll = scroller
            ? scroller.scrollTop
            : window.scrollY || document.documentElement.scrollTop || 0;
          const rootDocTop = currentScroll + (section.getBoundingClientRect().top - scrollerTop);
          const targetTop = rootDocTop + fraction * Math.max(1, rootH - clientH);
          if (scroller) scroller.scrollTo({ top: targetTop, behavior });
          else window.scrollTo({ top: targetTop, behavior });
        } else {
          const targetTop = fraction * maxScroll;
          if (scroller) scroller.scrollTo({ top: targetTop, behavior });
          else window.scrollTo({ top: targetTop, behavior });
        }
      } else {
        scrollStateRef.current.wheelVirtual = fraction;
        scrollStateRef.current.target = fraction;
        if (progressBarRef.current) {
          progressBarRef.current.style.transform = `scaleX(${fraction})`;
        }
        setScrollPct(Math.round(fraction * 100));
      }
    },
    [reducedMotion],
  );

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key.toLowerCase() === 'p') {
      e.preventDefault();
      setPaused((p) => !p);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      setChapterIdx((i) => (i + 1) % CHAPTERS.length);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setChapterIdx((i) => (i - 1 + CHAPTERS.length) % CHAPTERS.length);
    }
  }, []);

  const currentChapter = CHAPTERS[chapterIdx];

  return (
    <section
      ref={sectionRef}
      data-preview-ready="true"
      className={`relative w-full min-h-[260vh] bg-[#f6f1e7] text-[#1a1715] ${className}`}
      style={height ? { minHeight: Math.max(height * 2.4, 1500) } : undefined}
      aria-label="Interactive storytelling ink ribbon with damped spring physics"
      role="region"
      tabIndex={-1}
      onKeyDown={handleKeyDown}
    >
      {/* Sticky full-viewport calligraphic stage */}
      <div
        ref={stageRef}
        className="sticky top-0 z-20 pointer-events-none h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-hidden flex flex-col justify-between p-6 md:p-10"
        style={height ? { height, minHeight: height } : undefined}
      >
        {/* Live scroll progress rail */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-[#1a1715]/10 z-30" aria-hidden="true">
          <div
            ref={progressBarRef}
            className="h-full w-full origin-left bg-[#8b2635] transition-transform duration-75"
            style={{ transform: `scaleX(${scrollPct / 100})` }}
          />
        </div>

        {/* Subtle parchment SVG paper grain backdrop */}
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none opacity-[0.14] z-0"
          aria-hidden="true"
        >
          <defs>
            <filter id="inkPaper-092" x="-10%" y="-10%" width="120%" height="120%">
              <feTurbulence type="fractalNoise" baseFrequency="0.025" numOctaves="3" seed={92} result="noise" />
              <feColorMatrix
                in="noise"
                type="matrix"
                values="0 0 0 0 0.54  0 0 0 0 0.15  0 0 0 0 0.21  0 0 0 0.16 0"
              />
            </filter>
          </defs>
          <rect width="100%" height="100%" filter="url(#inkPaper-092)" />
        </svg>

        {/* Interactive Canvas 2D ink ribbon */}
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block z-0 pointer-events-none" aria-hidden="true" />

        {/* Top Editorial Header */}
        <div className="relative z-10 pointer-events-none flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="max-w-xl">
            <div className="flex flex-wrap items-center gap-3 font-mono text-xs font-bold tracking-[0.24em] uppercase text-[#8b2635]">
              <span>
                STORYTELLING · CHAPTER {currentChapter.id} / {currentChapter.label}
              </span>
              <span className="px-2 py-0.5 border border-[#8b2635]/35 bg-[#f6f1e7]/85 text-[#1a1715]">
                SCROLL {String(scrollPct).padStart(2, '0')}%
              </span>
            </div>
            <h2 className="mt-2 text-[clamp(1.85rem,4.5vw,3.4rem)] font-serif font-black tracking-tight text-[#1a1715] italic leading-[1.02]">
              {currentChapter.headline}
            </h2>
          </div>

          <div className="pointer-events-auto flex flex-wrap gap-1.5" role="tablist" aria-label="Story chapters">
            {CHAPTERS.map((ch, idx) => (
              <button
                key={ch.id}
                type="button"
                role="tab"
                aria-selected={idx === chapterIdx}
                onClick={() => scrollToChapter(idx)}
                className={`px-3 py-1.5 border text-xs font-mono uppercase tracking-wider transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8b2635] ${
                  idx === chapterIdx
                    ? 'bg-[#8b2635] text-[#f6f1e7] border-[#8b2635] font-bold'
                    : 'bg-[#f6f1e7]/85 text-[#1a1715] border-[#1a1715]/25 hover:border-[#8b2635]'
                }`}
              >
                {ch.id}. {ch.label}
              </button>
            ))}
          </div>
        </div>

        {/* Bottom Controls */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 border-t border-[#1a1715]/15 pt-4">
          <span className="pointer-events-none font-mono text-xs text-[#8b2635] uppercase tracking-widest">
            {reducedMotion
              ? `reduced motion · scroll ${scrollPct}%`
              : `scroll chapters or drag ink · ${scrollPct}% · press p to pause`}
          </span>
          <div className="pointer-events-auto flex items-center gap-2">
            <button
              type="button"
              onClick={() => resetTriggerRef.current()}
              className="px-3 py-1 border border-[#1a1715]/30 bg-[#f6f1e7]/90 text-xs font-mono uppercase tracking-wider hover:border-[#8b2635] hover:text-[#8b2635] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8b2635]"
            >
              Reset Ribbon
            </button>
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              aria-pressed={paused}
              className="px-3 py-1 border border-[#1a1715] bg-[#1a1715] text-[#f6f1e7] text-xs font-mono uppercase tracking-wider hover:bg-[#8b2635] hover:border-[#8b2635] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8b2635]"
            >
              {paused ? 'Resume' : 'Pause'}
            </button>
          </div>
        </div>
      </div>

      {/* Scrolled editorial chapter plates */}
      <div className="relative z-10 pointer-events-none px-6 md:px-10 pb-24 space-y-[24vh]">
        {CHAPTERS.map((ch, idx) => {
          const active = idx === chapterIdx;
          const alignClass = idx % 2 === 0 ? 'mr-auto' : 'ml-auto';
          return (
            <div key={ch.id} className={`max-w-md ${alignClass}`}>
              <button
                type="button"
                onClick={() => scrollToChapter(idx)}
                className={`pointer-events-auto w-full text-left border p-5 backdrop-blur-xs transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8b2635] ${
                  active
                    ? 'bg-[#f6f1e7]/92 border-[#8b2635] shadow-sm'
                    : 'bg-[#f6f1e7]/78 border-[#1a1715]/20 hover:border-[#8b2635]/60'
                }`}
              >
                <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.2em] text-[#8b2635]">
                  <span>Chapter {ch.id} · {ch.label}</span>
                  <span>{Math.round((idx / (CHAPTERS.length - 1)) * 100)}%</span>
                </div>
                <h3 className="mt-2 font-serif text-lg font-bold italic text-[#1a1715]">
                  {ch.headline}
                </h3>
                <p className="mt-1.5 font-mono text-xs leading-relaxed text-[#1a1715]/75">
                  {ch.note}
                </p>
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export default COMP_092_InteractiveStorytelling;
