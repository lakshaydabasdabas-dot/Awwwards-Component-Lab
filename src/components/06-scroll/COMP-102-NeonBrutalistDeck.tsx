import React, { useCallback, useEffect, useRef, useState } from "react";
import { useReducedMotion } from "../../motion/useReducedMotion";

type COMP_102_NeonBrutalistDeckProps = {
  cardCount?: number;
  accentColor?: string;
  secondaryColor?: string;
  inkColor?: string;
  baseColor?: string;
  dragPhysics?: boolean;
  className?: string;
  style?: React.CSSProperties;
};

const DEFAULT_ACCENT = "#fef3c7";
const DEFAULT_SECONDARY = "#f43f5e";
const DEFAULT_INK = "#111827";
const DEFAULT_BASE = "#fffbeb";

interface DeckCard {
  title: string;
  tag: string;
  spec: string;
  accent: string;
}

// <----INSERT YOUR CARD DESIGN----->
const DECK_CARDS: DeckCard[] = [
  { title: "PROTOCOL", tag: "SYS-01", spec: "Zero-blur 8px offset chassis", accent: "#facc15" },
  { title: "SYSTEMS", tag: "SYS-02", spec: "Hard-edge spring kinematics", accent: "#f43f5e" },
  { title: "INTERFACE", tag: "SYS-03", spec: "Direct pointer vector drag", accent: "#38bdf8" },
  { title: "VISION", tag: "SYS-04", spec: "High-contrast brutalist ink", accent: "#a3e635" },
  { title: "MATTER", tag: "SYS-05", spec: "Layered card z-depth stack", accent: "#fb923c" },
  { title: "FORCE", tag: "SYS-06", spec: "Directional flick velocity", accent: "#f472b6" },
  { title: "LAYER", tag: "SYS-07", spec: "Keyboard arrow choreography", accent: "#c084fc" },
  { title: "NODE", tag: "SYS-08", spec: "Deterministic snap state", accent: "#34d399" },
];

function findScrollContainer(el: HTMLElement): HTMLElement | null {
  const modalStage = el.closest('[data-showcase-scroll-stage="true"]');
  if (modalStage instanceof HTMLElement) return modalStage;
  let parent = el.parentElement;
  while (parent && parent !== document.body && parent !== document.documentElement) {
    const cs = window.getComputedStyle(parent);
    if ((cs.overflowY === "auto" || cs.overflowY === "scroll") && parent.scrollHeight > parent.clientHeight + 2) {
      return parent;
    }
    parent = parent.parentElement;
  }
  return null;
}

function clamp01(v: number): number {
  return Math.min(1, Math.max(0, Number.isFinite(v) ? v : 0));
}

/**
 * COMP-102 — NeonBrutalistDeck
 * Category: 06-scroll · Neo-Brutalist kinetic card stack with real vertical scroll & wheel
 * scrubbing, pointer drag physics, spring perspective tilt, and hard-edge offset shadows.
 */
function COMP_102_NeonBrutalistDeck(props: COMP_102_NeonBrutalistDeckProps = {}) {
  const {
    cardCount = 8,
    accentColor = DEFAULT_ACCENT,
    secondaryColor = DEFAULT_SECONDARY,
    inkColor = DEFAULT_INK,
    baseColor = DEFAULT_BASE,
    dragPhysics = true,
    className = "",
    style,
  } = props;

  const count = Math.max(1, Math.min(DECK_CARDS.length, cardCount));
  const reduced = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);
  const scrollStateRef = useRef({ wheelVirtual: 0, lastCardIdx: 0 });

  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [scrollProgress, setScrollProgress] = useState<number>(0);
  const [dragOffset, setDragOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [tilt, setTilt] = useState<{ rx: number; ry: number }>({ rx: 0, ry: 0 });
  const [isDragging, setIsDragging] = useState<boolean>(false);

  useEffect(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    if (!section || !stage) return undefined;

    let disposed = false;
    let rafPending = 0;
    let latestProgress = 0;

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
        if (cs.overflowY !== "visible" && cs.overflowY !== "clip") {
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
        stage.style.transform = "";
      }
    };

    const commitProgress = (progress: number) => {
      if (disposed) return;
      setScrollProgress(progress);
      const nextIdx = count <= 1 ? 0 : Math.min(count - 1, Math.round(progress * (count - 1)));
      if (nextIdx !== scrollStateRef.current.lastCardIdx) {
        scrollStateRef.current.lastCardIdx = nextIdx;
        setActiveIndex(nextIdx);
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

      latestProgress = progress;
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${progress})`;
      }
      if (!rafPending) {
        rafPending = requestAnimationFrame(() => {
          rafPending = 0;
          commitProgress(latestProgress);
        });
      }
    };

    const onWheel = (e: WheelEvent) => {
      const { scroller, maxScroll } = getScrollContext();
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

    const initialScroller = findScrollContainer(section);
    initialScroller?.addEventListener("scroll", updateScroll, { passive: true });
    window.addEventListener("scroll", updateScroll, { passive: true });
    section.addEventListener("wheel", onWheel, { passive: true });
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(updateScroll) : null;
    ro?.observe(stage);
    ro?.observe(section);
    window.addEventListener("resize", updateScroll, { passive: true });
    updateScroll();

    return () => {
      disposed = true;
      if (rafPending) cancelAnimationFrame(rafPending);
      ro?.disconnect();
      initialScroller?.removeEventListener("scroll", updateScroll);
      window.removeEventListener("scroll", updateScroll);
      window.removeEventListener("resize", updateScroll);
      section.removeEventListener("wheel", onWheel);
    };
  }, [count]);

  const scrollToCard = useCallback(
    (idx: number) => {
      const clamped = Math.max(0, Math.min(count - 1, idx));
      setActiveIndex(clamped);
      const section = sectionRef.current;
      if (!section) return;
      const scroller = findScrollContainer(section);
      const fraction = count <= 1 ? 0 : clamped / (count - 1);
      const clientH = scroller ? scroller.clientHeight : window.innerHeight;
      const scrollH = scroller
        ? scroller.scrollHeight
        : Math.max(document.body?.scrollHeight || 0, document.documentElement.scrollHeight);
      const maxScroll = Math.max(0, scrollH - clientH);
      const behavior: ScrollBehavior = reduced ? "auto" : "smooth";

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
        if (progressBarRef.current) {
          progressBarRef.current.style.transform = `scaleX(${fraction})`;
        }
        setScrollProgress(fraction);
      }
    },
    [count, reduced],
  );

  const stepCard = useCallback(
    (delta: number) => {
      setActiveIndex((prev) => (prev + delta + count) % count);
    },
    [count]
  );

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!dragPhysics) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      dragStartRef.current = { x: e.clientX, y: e.clientY };
      setIsDragging(true);
    },
    [dragPhysics]
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const rect = e.currentTarget.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
      const ny = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;

      if (!reduced && dragPhysics) {
        setTilt({ rx: ny * -8, ry: nx * 10 });
      }
      if (dragStartRef.current && dragPhysics) {
        setDragOffset({
          x: Math.max(-140, Math.min(140, e.clientX - dragStartRef.current.x)),
          y: Math.max(-40, Math.min(40, (e.clientY - dragStartRef.current.y) * 0.25)),
        });
      }
    },
    [dragPhysics, reduced]
  );

  const finishDrag = useCallback(() => {
    if (dragStartRef.current && Math.abs(dragOffset.x) > 48) {
      stepCard(dragOffset.x < 0 ? 1 : -1);
    }
    dragStartRef.current = null;
    setIsDragging(false);
    setDragOffset({ x: 0, y: 0 });
  }, [dragOffset.x, stepCard]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "ArrowRight") {
        e.preventDefault();
        stepCard(1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        stepCard(-1);
      }
    },
    [stepCard]
  );

  const activeCard = DECK_CARDS[activeIndex];
  const scrollPct = Math.round(scrollProgress * 100);
  const scrollParallaxX = reduced ? 0 : Math.sin(scrollProgress * Math.PI * 2 * Math.max(1, count - 1)) * 6;
  const scrollTiltDeg = reduced ? 0 : Math.cos(scrollProgress * Math.PI * 2 * Math.max(1, count - 1)) * 1.8;

  return (
    <section
      ref={sectionRef}
      className={`relative w-full min-h-[280vh] border-4 ${className}`.trim()}
      style={{
        backgroundColor: baseColor,
        borderColor: inkColor,
        color: inkColor,
        backgroundImage: `radial-gradient(${inkColor}22 1.2px, transparent 1.2px)`,
        backgroundSize: "20px 20px",
        backgroundPosition: `0px ${Math.round(-scrollProgress * 160)}px`,
        ...style,
      }}
      data-preview-ready="true"
      data-component="COMP-102"
      role="region"
      aria-label="Neo-brutalist kinetic card deck with scroll choreography and drag physics"
      onKeyDown={handleKeyDown}
      tabIndex={0}
    >
      {/* Sticky full-viewport Neo-Brutalist deck stage */}
      <div
        ref={stageRef}
        className="sticky top-0 z-20 pointer-events-none h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-hidden px-6 py-8 md:px-12 md:py-10 flex flex-col justify-between"
      >
        {/* Top Brutalist Scroll Progress Bar */}
        <div
          className="absolute top-0 left-0 right-0 h-2 border-b-[3px] bg-white z-30"
          style={{ borderColor: inkColor }}
          aria-hidden="true"
        >
          <div
            ref={progressBarRef}
            className="h-full w-full origin-left transition-transform duration-75"
            style={{ backgroundColor: secondaryColor, transform: `scaleX(${scrollProgress})` }}
          />
        </div>

        {/* Top Brutalist Telemetry Header */}
        <header className="relative z-10 pointer-events-none flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <div
              className="inline-flex items-center gap-3 border-[3px] px-4 py-2 bg-white"
              style={{
                borderColor: inkColor,
                boxShadow: `5px 5px 0px 0px ${inkColor}`,
              }}
            >
              <span
                className="h-3 w-3 border-2"
                style={{ backgroundColor: secondaryColor, borderColor: inkColor }}
                aria-hidden="true"
              />
              <span className="font-mono text-xs font-black uppercase tracking-widest">
                BRUTALIST DECK // SCROLL OR DRAG
              </span>
            </div>
            <div
              className="inline-flex items-center border-[3px] px-3 py-2 font-mono text-xs font-black uppercase tracking-wider"
              style={{
                backgroundColor: accentColor,
                borderColor: inkColor,
                boxShadow: `4px 4px 0px 0px ${inkColor}`,
              }}
            >
              SCROLL {String(scrollPct).padStart(2, "0")}% · {String(activeIndex + 1).padStart(2, "0")}/{String(count).padStart(2, "0")}
            </div>
          </div>

          <div className="pointer-events-auto flex items-center gap-2">
            <button
              type="button"
              onClick={() => stepCard(-1)}
              aria-label="Previous card"
              className="border-[3px] bg-white px-4 py-2 font-mono text-xs font-black uppercase tracking-wider transition-transform active:translate-x-[2px] active:translate-y-[2px] cursor-pointer focus-visible:outline-none focus-visible:ring-2"
              style={{
                borderColor: inkColor,
                boxShadow: `4px 4px 0px 0px ${inkColor}`,
              }}
            >
              ← PREV
            </button>
            <button
              type="button"
              onClick={() => stepCard(1)}
              aria-label="Next card"
              className="border-[3px] px-4 py-2 font-mono text-xs font-black uppercase tracking-wider text-white transition-transform active:translate-x-[2px] active:translate-y-[2px] cursor-pointer focus-visible:outline-none focus-visible:ring-2"
              style={{
                backgroundColor: secondaryColor,
                borderColor: inkColor,
                boxShadow: `4px 4px 0px 0px ${inkColor}`,
              }}
            >
              NEXT →
            </button>
          </div>
        </header>

        {/* Properly Centered 3D Kinetic Card Stack */}
        <div className="relative flex-1 min-h-[400px] w-full flex items-center justify-center my-4 pointer-events-none">
          <div
            className="relative w-full max-w-[520px] h-[390px] flex items-center justify-center pointer-events-auto select-none cursor-grab active:cursor-grabbing"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={finishDrag}
            onPointerCancel={finishDrag}
            onPointerLeave={() => setTilt({ rx: 0, ry: 0 })}
          >
            {DECK_CARDS.slice(0, count).map((card, i) => {
              // Circular shortest offset so neighboring cards fan symmetrically left & right
              let diff = i - activeIndex;
              if (diff > count / 2) diff -= count;
              if (diff < -count / 2) diff += count;

              const isActive = i === activeIndex;
              const absDiff = Math.abs(diff);
              const offsetX = diff * 46 + (isActive ? dragOffset.x + scrollParallaxX : dragOffset.x * 0.25 - scrollParallaxX * 0.4);
              const offsetY = absDiff * 8 + (isActive ? dragOffset.y : 0);
              const scale = Math.max(0.76, 1 - absDiff * 0.075);
              const rotateZ = isActive ? dragOffset.x * 0.05 + scrollTiltDeg : diff * 4.5 - scrollTiltDeg * 0.5;
              const zIndex = count - absDiff;

              return (
                <button
                  key={card.title}
                  type="button"
                  onClick={() => {
                    if (Math.abs(dragOffset.x) < 6) setActiveIndex(i);
                  }}
                  aria-pressed={isActive}
                  aria-label={`Card ${i + 1}: ${card.title}`}
                  style={{
                    position: "absolute",
                    top: "50%",
                    left: "50%",
                    width: isActive ? "min(330px, 78vw)" : "min(290px, 70vw)",
                    height: isActive ? 360 : 330,
                    zIndex,
                    backgroundColor: isActive ? "#ffffff" : accentColor,
                    borderColor: isActive ? inkColor : secondaryColor,
                    color: inkColor,
                    boxShadow: isActive
                      ? `12px 12px 0px 0px ${inkColor}`
                      : `6px 6px 0px 0px ${inkColor}`,
                    transform: `translate(-50%, -50%) translate3d(${offsetX}px, ${offsetY}px, 0) scale(${scale}) rotate(${rotateZ}deg) ${
                      isActive && !reduced
                        ? `perspective(900px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`
                        : ""
                    }`,
                    transition:
                      isDragging || reduced || !dragPhysics
                        ? "none"
                        : "transform 0.34s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.2s ease",
                    opacity: absDiff > 3 ? 0 : 1,
                    pointerEvents: absDiff > 3 ? "none" : "auto",
                  }}
                  className="border-4 p-6 text-left flex flex-col justify-between focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-rose-500"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="border-2 px-2.5 py-0.5 font-mono text-xs font-black uppercase"
                      style={{
                        backgroundColor: card.accent,
                        borderColor: inkColor,
                      }}
                    >
                      {card.tag}
                    </span>
                    <span className="font-mono text-xs font-black">
                      {String(i + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}
                    </span>
                  </div>

                  <div>
                    <div
                      className="mb-3 h-2 w-16 border-2"
                      style={{
                        backgroundColor: isActive ? secondaryColor : inkColor,
                        borderColor: inkColor,
                      }}
                    />
                    <h2
                      className="font-sans font-black uppercase tracking-tighter leading-none break-words"
                      style={{
                        fontSize: "clamp(1.75rem, 4vw, 2.5rem)",
                        color: inkColor,
                      }}
                    >
                      {card.title}
                    </h2>
                    <p
                      className="mt-3 font-mono text-xs font-semibold leading-relaxed"
                      style={{ color: `${inkColor}cc` }}
                    >
                      {card.spec}
                    </p>
                  </div>

                  <div
                    className="border-t-2 pt-3 flex items-center justify-between font-mono text-[11px] font-bold uppercase tracking-wider"
                    style={{ borderColor: inkColor }}
                  >
                    <span>{isActive ? "ACTIVE LAYER" : "SELECT STACK"}</span>
                    <span>→</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom Deck Footer & Progress Pills */}
        <footer className="relative z-10 pointer-events-auto flex flex-wrap items-end justify-between gap-4 border-t-[3px] pt-5" style={{ borderColor: inkColor }}>
          <div className="max-w-xl pointer-events-none">
            <h3 className="text-lg md:text-xl font-black uppercase tracking-tight">
              {activeCard.title} — Neo-Brutalist Deck ({scrollPct}%)
            </h3>
            <p className="mt-1 text-sm font-medium opacity-80">
              Scroll to scrub {count} modular layers, or drag cards & press arrow keys.
            </p>
          </div>

          <div className="flex items-center gap-1.5" role="tablist" aria-label="Deck cards">
            {DECK_CARDS.slice(0, count).map((c, idx) => (
              <button
                key={c.title}
                type="button"
                role="tab"
                aria-selected={idx === activeIndex}
                aria-label={`Select ${c.title}`}
                onClick={() => setActiveIndex(idx)}
                className="h-3.5 border-2 transition-all cursor-pointer"
                style={{
                  width: idx === activeIndex ? 28 : 14,
                  borderColor: inkColor,
                  backgroundColor: idx === activeIndex ? secondaryColor : "#ffffff",
                }}
              />
            ))}
          </div>
        </footer>
      </div>

      {/* Scrolled brutalist layer checkpoint rails */}
      <div className="relative z-10 pointer-events-none px-6 md:px-12 pb-24 space-y-[18vh]">
        {DECK_CARDS.slice(0, count).map((card, idx) => {
          const active = idx === activeIndex;
          const alignClass = idx % 2 === 0 ? "mr-auto" : "ml-auto";
          return (
            <div key={card.title} className={`max-w-xs ${alignClass}`}>
              <button
                type="button"
                onClick={() => scrollToCard(idx)}
                className="pointer-events-auto w-full text-left border-[3px] p-4 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                style={{
                  borderColor: inkColor,
                  backgroundColor: active ? card.accent : "#ffffff",
                  boxShadow: active ? `6px 6px 0px 0px ${inkColor}` : `3px 3px 0px 0px ${inkColor}`,
                }}
              >
                <div className="flex items-center justify-between font-mono text-[11px] font-black uppercase">
                  <span>{card.tag} · {card.title}</span>
                  <span>{count <= 1 ? 0 : Math.round((idx / (count - 1)) * 100)}%</span>
                </div>
                <p className="mt-1.5 font-mono text-xs font-semibold opacity-85">{card.spec}</p>
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export default COMP_102_NeonBrutalistDeck;
