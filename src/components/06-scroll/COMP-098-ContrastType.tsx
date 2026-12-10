import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { useReducedMotion } from "../../motion/useReducedMotion";

type COMP_098_ContrastTypeProps = {
  text?: string;
  fontSizeMin?: number;
  fontSizeMax?: number;
  speed?: number;
  amplitude?: number;
  scrollParallax?: boolean;
  accentColor?: string;
  baseColor?: string;
  className?: string;
  style?: React.CSSProperties;
};

const DEFAULT_TEXT = "MONOCHROMATIC";
const DEFAULT_ACCENT = "#ff3b00";
const DEFAULT_BASE = "#f5f3ee";

// <----INSERT YOUR TYPOGRAPHY / COPY----->
const SPECIMEN_WORDS = ["MONOCHROMATIC", "TYPOGRAPHY", "BRUTALISM", "ARCHITECT"];

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
const STUDY_NOTES = [
  "Optical weight shifts along the Swiss baseline grid as initial scroll loads tension.",
  "Scroll velocity drives torsional shear and widens the vermilion contrast echo split.",
  "Counter-moving horizon rules maintain AAA 14.8:1 legibility across polarity shifts.",
  "Full scroll travel locks the monumental specimen into high-contrast monolithic cadence.",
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

interface LetterState {
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  vx: number;
  vy: number;
  size: number;
  angle: number;
  shear: number;
}

/**
 * COMP-098 — Contrast Type
 * Visual world: Swiss Ivory #f5f3ee / Vermilion #ff3b00 / Ink #111111 (with Noir polarity invert)
 * Technique: Multi-chapter scroll & wheel kinetic Canvas 2D spring-coupled typography with
 * responsive optical scaling, dual-layer contrast ghosting, pointer warp, and specimen switcher.
 */
function COMP_098_ContrastType(props: COMP_098_ContrastTypeProps = {}) {
  const {
    text = DEFAULT_TEXT,
    fontSizeMin = 28,
    fontSizeMax = 88,
    speed = 1.0,
    amplitude = 26,
    scrollParallax = true,
    accentColor = DEFAULT_ACCENT,
    baseColor = DEFAULT_BASE,
    className = "",
    style,
  } = props;

  const uid = useId().replace(/:/g, "");
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number>(0);
  const timeRef = useRef(0);
  const scrollStateRef = useRef({ target: 0, current: 0, velocity: 0, wheelVirtual: 0, lastIdx: 0 });
  const pointerRef = useRef({ x: -9999, y: -9999, active: false });

  const reducedMotion = useReducedMotion();
  const [activeText, setActiveText] = useState(text);
  const [scrollPct, setScrollPct] = useState(0);
  const [activeIdx, setActiveIdx] = useState(0);
  const [inverted, setInverted] = useState(false);
  const [paused, setPaused] = useState(false);
  const [ampValue, setAmpValue] = useState(amplitude);

  const wordOptions = useMemo(() => {
    return SPECIMEN_WORDS.includes(text) ? SPECIMEN_WORDS : [text, ...SPECIMEN_WORDS.slice(0, 3)];
  }, [text]);
  const wordOptionsRef = useRef(wordOptions);
  wordOptionsRef.current = wordOptions;

  useEffect(() => {
    setActiveText(text);
  }, [text]);

  useEffect(() => {
    setAmpValue(amplitude);
  }, [amplitude]);

  const chars = useMemo(() => activeText.split(""), [activeText]);
  const lettersRef = useRef<LetterState[]>([]);

  const stateRef = useRef({
    chars,
    fontSizeMin,
    fontSizeMax,
    speed,
    ampValue,
    scrollParallax,
    accentColor,
    baseColor,
    inverted,
    paused,
    reducedMotion,
  });

  useEffect(() => {
    stateRef.current = {
      chars,
      fontSizeMin,
      fontSizeMax,
      speed,
      ampValue,
      scrollParallax,
      accentColor,
      baseColor,
      inverted,
      paused,
      reducedMotion,
    };
  }, [chars, fontSizeMin, fontSizeMax, speed, ampValue, scrollParallax, accentColor, baseColor, inverted, paused, reducedMotion]);

  useEffect(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!section || !stage || !canvas) return undefined;

    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;

    let disposed = false;
    let width = 1;
    let heightPx = 1;
    let lastPct = -1;

    const initLetters = () => {
      const list = stateRef.current.chars;
      const count = Math.max(list.length, 1);
      const padX = width * 0.07;
      const spanX = width - padX * 2;
      const step = spanX / count;
      const arr: LetterState[] = [];
      for (let i = 0; i < count; i++) {
        const cx = padX + step * i + step * 0.5;
        arr.push({
          x: cx,
          y: heightPx * 0.52,
          targetX: cx,
          targetY: heightPx * 0.52,
          vx: 0,
          vy: 0,
          size: Math.min(stateRef.current.fontSizeMax, Math.max(stateRef.current.fontSizeMin, step * 0.85)),
          angle: 0,
          shear: 0,
        });
      }
      lettersRef.current = arr;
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
        scrollStateRef.current.velocity = Math.max(-0.3, Math.min(0.3, scrollStateRef.current.velocity + delta * 1.8));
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

      const words = wordOptionsRef.current;
      const nextIdx = Math.min(words.length - 1, Math.floor(progress * words.length));
      if (nextIdx !== scrollStateRef.current.lastIdx) {
        scrollStateRef.current.lastIdx = nextIdx;
        setActiveIdx(nextIdx);
        setActiveText(words[nextIdx]);
      }
    };

    const onWheel = (e: WheelEvent) => {
      const { scroller, maxScroll } = getScrollContext();
      const clampedDelta = Math.max(-180, Math.min(180, e.deltaY));
      scrollStateRef.current.velocity = Math.max(
        -0.3,
        Math.min(0.3, scrollStateRef.current.velocity + clampedDelta * 0.001),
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
      width = Math.max(320, rect.width);
      heightPx = Math.max(480, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(heightPx * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${heightPx}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      initLetters();
      updateScroll();
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = stage.getBoundingClientRect();
      pointerRef.current.x = e.clientX - rect.left;
      pointerRef.current.y = e.clientY - rect.top;
      pointerRef.current.active = true;
    };
    const onPointerLeave = () => {
      pointerRef.current.active = false;
    };

    const initialScroller = findScrollContainer(section);
    initialScroller?.addEventListener("scroll", updateScroll, { passive: true });
    window.addEventListener("scroll", updateScroll, { passive: true });
    section.addEventListener("wheel", onWheel, { passive: true });

    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
    ro?.observe(stage);
    ro?.observe(section);
    window.addEventListener("resize", resize);
    section.addEventListener("pointermove", onPointerMove);
    section.addEventListener("pointerleave", onPointerLeave);
    resize();

    const animate = () => {
      if (disposed) return;
      rafRef.current = requestAnimationFrame(animate);

      const st = stateRef.current;
      if (lettersRef.current.length !== st.chars.length) {
        initLetters();
      }

      const scr = scrollStateRef.current;
      scr.current += (scr.target - scr.current) * (st.reducedMotion ? 1 : 0.14);
      scr.velocity *= 0.86;

      if (!st.reducedMotion && !st.paused) {
        timeRef.current += 0.018 * st.speed;
      }

      ctx.clearRect(0, 0, width, heightPx);

      const sp = scr.current;
      const vel = scr.velocity;
      const inkColor = st.inverted ? "#f5f3ee" : "#111111";
      const echoColor = st.inverted ? "rgba(255, 59, 0, 0.38)" : "rgba(17, 17, 17, 0.16)";
      const ruleColor = st.inverted ? "rgba(245, 243, 238, 0.12)" : "rgba(17, 17, 17, 0.1)";

      // Swiss typographic baseline grid rules with scroll parallax
      ctx.strokeStyle = ruleColor;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let r = 1; r <= 5; r++) {
        const shift = st.scrollParallax ? Math.sin(sp * Math.PI * 2 + r * 0.9) * 16 : 0;
        const y = (heightPx / 6) * r + shift;
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
      }
      ctx.stroke();

      const letters = lettersRef.current;
      const count = Math.max(letters.length, 1);
      const padX = width * 0.07;
      const spanX = width - padX * 2;
      const step = spanX / count;
      const baseMax = Math.min(st.fontSizeMax * 1.2, Math.max(st.fontSizeMin, step * 1.05));
      const baseMin = Math.max(st.fontSizeMin, baseMax * 0.56);

      const echoOffsetX = 6 + (st.scrollParallax ? sp * 14 + vel * 80 : 0);
      const echoOffsetY = 8 + (st.scrollParallax ? Math.sin(sp * Math.PI) * 16 + vel * 60 : 0);

      for (let i = 0; i < letters.length; i++) {
        const l = letters[i];
        const ch = st.chars[i] ?? "";

        const wave = st.reducedMotion ? 0 : Math.sin(timeRef.current * 1.15 + i * 0.72) * st.ampValue;
        const parallaxY = st.scrollParallax
          ? Math.sin(sp * Math.PI * 2.4 + i * 0.55) * (st.ampValue * 1.35 + 22)
          : 0;
        const parallaxX = st.scrollParallax
          ? (i - (count - 1) * 0.5) * Math.sin(sp * Math.PI) * 7
          : 0;

        l.targetX = padX + step * i + step * 0.5 + parallaxX;
        l.targetY = heightPx * 0.52 + wave + parallaxY;

        if (pointerRef.current.active) {
          const dx = l.x - pointerRef.current.x;
          const dy = l.y - pointerRef.current.y;
          const dist = Math.hypot(dx, dy) || 1;
          if (dist < 190) {
            const push = ((190 - dist) / 190) * 28;
            l.targetY += (dy / dist) * push;
            l.targetX += (dx / dist) * (push * 0.45);
          }
        }

        if (st.reducedMotion) {
          l.x = l.targetX;
          l.y = l.targetY;
          l.vx = 0;
          l.vy = 0;
        } else {
          l.vx = (l.vx + (l.targetX - l.x) * 0.16) * 0.82;
          l.vy = (l.vy + (l.targetY - l.y) * 0.16 + vel * Math.cos(i * 0.7) * 6) * 0.82;
          l.x += l.vx;
          l.y += l.vy;
        }

        const harmonic = 0.5 + 0.5 * Math.sin((st.reducedMotion ? 0 : timeRef.current * 1.25) + sp * Math.PI * 2 + i * 0.65);
        l.size = baseMin + (baseMax - baseMin) * harmonic;
        l.angle = st.reducedMotion
          ? 0
          : Math.sin(timeRef.current * 1.1 + i * 0.8) * 0.11 + (st.scrollParallax ? Math.sin(sp * Math.PI * 2 + i * 0.4) * 0.08 + vel * 0.35 : 0);
        l.shear = st.reducedMotion
          ? 0
          : Math.cos(timeRef.current * 0.9 + i * 0.6) * 0.14 + (st.scrollParallax ? (sp - 0.5) * 0.22 : 0);

        // Contrast echo layer
        ctx.save();
        ctx.translate(l.x + echoOffsetX, l.y + echoOffsetY);
        ctx.transform(1, 0, l.shear, 1, 0, 0);
        ctx.rotate(l.angle);
        ctx.font = `900 ${l.size.toFixed(1)}px ui-sans-serif, system-ui, -apple-system, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = echoColor;
        ctx.fillText(ch, 0, 0);
        ctx.restore();

        // Foreground high-contrast glyph
        ctx.save();
        ctx.translate(l.x, l.y);
        ctx.transform(1, 0, l.shear, 1, 0, 0);
        ctx.rotate(l.angle);
        ctx.font = `900 ${l.size.toFixed(1)}px ui-sans-serif, system-ui, -apple-system, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = i % 3 === 1 ? st.accentColor : inkColor;
        ctx.fillText(ch, 0, 0);
        ctx.restore();
      }
    };
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafRef.current);
      ro?.disconnect();
      initialScroller?.removeEventListener("scroll", updateScroll);
      window.removeEventListener("scroll", updateScroll);
      window.removeEventListener("resize", resize);
      section.removeEventListener("wheel", onWheel);
      section.removeEventListener("pointermove", onPointerMove);
      section.removeEventListener("pointerleave", onPointerLeave);
    };
  }, []);

  const scrollToStudy = useCallback(
    (idx: number) => {
      const words = wordOptionsRef.current;
      const targetWord = words[idx];
      if (targetWord) {
        setActiveIdx(idx);
        setActiveText(targetWord);
      }
      const section = sectionRef.current;
      if (!section) return;
      const scroller = findScrollContainer(section);
      const fraction = idx / Math.max(1, words.length - 1);
      const clientH = scroller ? scroller.clientHeight : window.innerHeight;
      const scrollH = scroller
        ? scroller.scrollHeight
        : Math.max(document.body?.scrollHeight || 0, document.documentElement.scrollHeight);
      const maxScroll = Math.max(0, scrollH - clientH);
      const behavior: ScrollBehavior = reducedMotion ? "auto" : "smooth";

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
    if (e.key.toLowerCase() === "p") {
      e.preventDefault();
      setPaused((p) => !p);
    } else if (e.key.toLowerCase() === "i") {
      e.preventDefault();
      setInverted((v) => !v);
    }
  }, []);

  const bgSurface = inverted ? "#111111" : baseColor;
  const fgSurface = inverted ? "#f5f3ee" : "#111111";

  return (
    <section
      ref={sectionRef}
      onKeyDown={handleKeyDown}
      className={`relative w-full min-h-[260vh] transition-colors duration-300 ${className}`.trim()}
      style={{ backgroundColor: bgSurface, color: fgSurface, ...style }}
      data-preview-ready="true"
      data-component="COMP-098"
      role="region"
      tabIndex={0}
      aria-label="High-contrast kinetic typography scroll system"
    >
      {/* Sticky full-viewport specimen stage */}
      <div
        ref={stageRef}
        className="sticky top-0 z-20 pointer-events-none h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-hidden flex flex-col justify-between p-6 md:p-10"
      >
        {/* Live scroll progress hairline */}
        <div
          className="absolute top-0 left-0 right-0 h-1 z-30"
          style={{ backgroundColor: `${fgSurface}18` }}
          aria-hidden="true"
        >
          <div
            ref={progressBarRef}
            className="h-full w-full origin-left transition-transform duration-75"
            style={{ backgroundColor: accentColor, transform: `scaleX(${scrollPct / 100})` }}
          />
        </div>

        {/* Interactive Canvas 2D kinetic glyphs */}
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block z-0 pointer-events-none" aria-hidden="true" />

        {/* Top Specimen Masthead */}
        <header className="relative z-10 pointer-events-none flex flex-wrap items-center justify-between gap-4 border-b pb-4" style={{ borderColor: `${fgSurface}22` }}>
          <div className="flex flex-wrap items-center gap-3">
            <span className="h-3 w-3" style={{ backgroundColor: accentColor }} aria-hidden="true" />
            <span className="font-mono text-xs font-bold uppercase tracking-[0.24em]">
              SPECIMEN 098 · CONTRAST TYPE
            </span>
            <span
              className="px-2 py-0.5 border font-mono text-[11px] font-bold uppercase tracking-wider"
              style={{ borderColor: `${fgSurface}35` }}
            >
              SCROLL {String(scrollPct).padStart(2, "0")}%
            </span>
          </div>

          <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
            {wordOptions.map((word, idx) => {
              const active = activeText === word;
              return (
                <button
                  key={word}
                  type="button"
                  onClick={() => {
                    setActiveIdx(idx);
                    setActiveText(word);
                  }}
                  aria-pressed={active}
                  className="px-2.5 py-1 border font-mono text-[11px] font-bold uppercase tracking-wider transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff3b00]"
                  style={{
                    borderColor: active ? accentColor : `${fgSurface}30`,
                    backgroundColor: active ? accentColor : "transparent",
                    color: active ? "#ffffff" : fgSurface,
                  }}
                >
                  {word}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setInverted((v) => !v)}
              aria-pressed={inverted}
              className="ml-1 px-3 py-1 border font-mono text-[11px] font-bold uppercase tracking-wider transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff3b00]"
              style={{
                borderColor: fgSurface,
                backgroundColor: fgSurface,
                color: bgSurface,
              }}
            >
              {inverted ? "Noir Mode" : "Ivory Mode"}
            </button>
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              aria-pressed={paused}
              className="px-3 py-1 border font-mono text-[11px] font-bold uppercase tracking-wider transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff3b00]"
              style={{
                borderColor: `${fgSurface}40`,
                color: fgSurface,
              }}
            >
              {paused ? "Resume" : "Pause"}
            </button>
          </div>
        </header>

        {/* Bottom Contrast Telemetry & Wave Amplitude Slider */}
        <footer className="relative z-10 pointer-events-auto flex flex-wrap items-center justify-between gap-4 border-t pt-4" style={{ borderColor: `${fgSurface}22` }}>
          <div className="pointer-events-none flex items-center gap-3 font-mono text-xs uppercase tracking-widest">
            <span style={{ color: accentColor }} className="font-bold">
              AAA 14.8:1
            </span>
            <span className="opacity-75">
              {reducedMotion
                ? `reduced motion · scroll ${scrollPct}%`
                : `scroll ${scrollPct}% or warp pointer · press i to invert · p to pause`}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <label htmlFor={`amp-${uid}`} className="font-mono text-xs font-bold uppercase tracking-wider opacity-80">
              Wave {ampValue}px
            </label>
            <input
              id={`amp-${uid}`}
              type="range"
              min={0}
              max={72}
              value={ampValue}
              onChange={(e) => setAmpValue(Number(e.target.value))}
              className="w-28 accent-[#ff3b00] cursor-pointer"
            />
          </div>
        </footer>
      </div>

      {/* Scrolled Swiss typographic specimen checkpoints */}
      <div className="relative z-10 pointer-events-none px-6 md:px-10 pb-24 space-y-[24vh]">
        {wordOptions.map((word, idx) => {
          const active = idx === activeIdx;
          const alignClass = idx % 2 === 0 ? "mr-auto" : "ml-auto";
          return (
            <div key={`${word}-${idx}`} className={`max-w-md ${alignClass}`}>
              <button
                type="button"
                onClick={() => scrollToStudy(idx)}
                className="pointer-events-auto w-full text-left border p-5 backdrop-blur-xs transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff3b00]"
                style={{
                  borderColor: active ? accentColor : `${fgSurface}28`,
                  backgroundColor: inverted ? "rgba(17,17,17,0.88)" : "rgba(245,243,238,0.88)",
                  color: fgSurface,
                }}
              >
                <div className="flex items-center justify-between font-mono text-[11px] font-bold uppercase tracking-[0.2em]">
                  <span style={{ color: accentColor }}>Study 0{idx + 1} · {word}</span>
                  <span>{Math.round((idx / Math.max(1, wordOptions.length - 1)) * 100)}%</span>
                </div>
                <p className="mt-2 font-mono text-xs leading-relaxed opacity-85">
                  {STUDY_NOTES[idx % STUDY_NOTES.length]}
                </p>
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export default COMP_098_ContrastType;
