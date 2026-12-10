import * as React from "react";

interface COMP072Props {
  title?: string;
  body?: string;
  accent?: string;
  className?: string;
}

// <----INSERT YOUR CARD DESIGN----->
const CHAPTERS = [
  {
    headline: "PROLOGUE",
    text: "The story begins in editorial bone, where every letter carries the weight of intention.",
  },
  {
    headline: "ACT ONE",
    text: "Burgundy ink bleeds across the page as the narrative finds its rhythm and purpose.",
  },
  {
    headline: "CLIMAX",
    text: "The clip-path mask pulls back, revealing what was hidden beneath the surface.",
  },
  {
    headline: "EPILOGUE",
    text: "The story ends where it began — but nothing remains the same.",
  },
];

/**
 * COMP-072 StoryCard — Editorial Bone / Burgundy (#F6F1E7 / #8B2635)
 * Interactive storytelling: progressive chapters, chamfered clip-path frame,
 * crisp typewriter reveal animation, variable-width clamp typography, magnetic hover,
 * prefers-reduced-motion safe, full ARIA, keyboard-navigable chapters.
 */
// <----INSERT YOUR CARD DESIGN----->
export function COMP072StoryCard({
  title = "INTERACTIVE STORYTELLING",
  body = "Editorial bone with burgundy accents: progressive chapters unfold behind a chamfered editorial frame, driven by typewriter rhythm and keyboard navigation.",
  accent = "#8B2635",
  className = "",
}: COMP072Props): React.ReactElement {
  const [prefersReducedMotion, setPrefersReducedMotion] = React.useState(false);
  const [chapter, setChapter] = React.useState(0);
  const [hovered, setHovered] = React.useState(false);

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPrefersReducedMotion(mql.matches);
    const onChange = () => setPrefersReducedMotion(mql.matches);
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);

  const current = CHAPTERS[chapter];
  const [typedIndex, setTypedIndex] = React.useState(current.text.length);

  React.useEffect(() => {
    if (prefersReducedMotion) {
      setTypedIndex(current.text.length);
      return;
    }
    setTypedIndex(1);
    let i = 1;
    const id = window.setInterval(() => {
      i += 1;
      setTypedIndex(Math.min(i, current.text.length));
      if (i >= current.text.length) {
        window.clearInterval(id);
      }
    }, 24);
    return () => window.clearInterval(id);
  }, [current.text, prefersReducedMotion, chapter]);

  const prevChapter = React.useCallback(() => {
    setChapter((c) => (c - 1 + CHAPTERS.length) % CHAPTERS.length);
  }, []);

  const nextChapter = React.useCallback(() => {
    setChapter((c) => (c + 1) % CHAPTERS.length);
  }, []);

  const progressPct = Math.round(((chapter + 1) / CHAPTERS.length) * 100);

  const handleStageCursorMove = (e: React.PointerEvent<HTMLElement>) => {
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    el.style.backgroundImage = `radial-gradient(540px circle at ${(nx * 100).toFixed(1)}% ${(ny * 100).toFixed(1)}%, rgba(217, 255, 63, 0.16), rgba(0, 212, 255, 0.08) 45%, transparent 75%)`;
    const rx = ((0.5 - ny) * 8).toFixed(2);
    const ry = ((nx - 0.5) * 10).toFixed(2);
    const tx = ((nx - 0.5) * 20).toFixed(1);
    const ty = ((ny - 0.5) * 16).toFixed(1);
    el.querySelectorAll<HTMLElement>(':scope > div, :scope > header, :scope > ul').forEach((child) => {
      if (getComputedStyle(child).position === 'fixed') return;
      child.style.transform = `perspective(1200px) rotateX(${rx}deg) rotateY(${ry}deg) translate3d(${tx}px, ${ty}px, 0)`;
      child.style.transition = 'transform 120ms ease-out';
    });
  };
  const handleStageCursorLeave = (e: React.PointerEvent<HTMLElement>) => {
    const el = e.currentTarget;
    el.style.backgroundImage = '';
    el.querySelectorAll<HTMLElement>(':scope > div, :scope > header, :scope > ul').forEach((child) => {
      child.style.transform = '';
      child.style.transition = 'transform 360ms ease-out';
    });
  };
  return (
    <section
      onPointerMove={handleStageCursorMove}
      onPointerLeave={handleStageCursorLeave}
      className={
        "relative min-h-[680px] md:min-h-screen w-full flex items-center justify-center bg-[#F6F1E7] p-4 sm:p-8 md:p-12 overflow-hidden " +
        className
      }
      style={{ ["--accent" as string]: accent }}
      role="region"
      aria-label="Interactive storytelling card"
    >
      {/* Layered editorial glow field */}
      <div
        className="absolute -top-44 -left-44 w-[660px] h-[660px] rounded-full blur-[160px] pointer-events-none z-0"
        style={{ backgroundColor: accent, opacity: 0.24 }}
        aria-hidden="true"
      />
      <div
        className="absolute -bottom-44 -right-44 w-[660px] h-[660px] rounded-full blur-[160px] pointer-events-none z-0"
        style={{ backgroundColor: "#7F1D1D", opacity: 0.18 }}
        aria-hidden="true"
      />

      {/* Story card container */}
      <article
        onPointerEnter={() => setHovered(true)}
        onPointerLeave={() => setHovered(false)}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") {
            e.preventDefault();
            nextChapter();
          } else if (e.key === "ArrowLeft") {
            e.preventDefault();
            prevChapter();
          }
        }}
        className="relative z-10 w-full max-w-[760px] p-7 sm:p-10 md:p-12 rounded-[28px] bg-[#FFFDF9]/96 backdrop-blur-2xl border-4 border-[#8B2635] shadow-[0_48px_120px_-24px_rgba(139,38,53,0.28)]"
        style={{
          transform: hovered && !prefersReducedMotion ? "translateY(-4px) rotate(-0.4deg)" : "none",
          transition: prefersReducedMotion ? "none" : "transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        {/* Top chapter status bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-7">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#8B2635] text-[0.72rem] font-black tracking-widest text-white uppercase shadow-[0_6px_18px_rgba(139,38,53,0.4)]">
            CHAPTER 0{chapter + 1} · {current.headline}
          </div>
          <span className="text-[0.72rem] font-mono font-bold tracking-[0.2em] text-[#8B2635] uppercase">
            0{chapter + 1} / 0{CHAPTERS.length}
          </span>
        </div>

        <div className="mb-5 flex items-center gap-3">
          <span className="w-1.5 h-5 bg-[#8B2635] rounded-full" aria-hidden="true" />
          <span className="text-[0.78rem] font-black tracking-[0.34em] uppercase text-[#8B2635]">
            04 · Cards · Interactive Storytelling
          </span>
        </div>

        <h1
          className="mb-4 font-black tracking-tighter text-[#241A1A] leading-[0.98]"
          style={{ fontSize: "clamp(2.3rem, 5vw + 1rem, 4.2rem)" }}
        >
          {title}
        </h1>

        <p className="mb-6 text-sm sm:text-base leading-relaxed text-[#5C4F4A] max-w-[60ch]">
          {body}
        </p>

        {/* Active chapter manuscript box — crisp 100% legible typewriter text */}
        <div className="mb-8 p-6 rounded-2xl bg-[#F6F1E7] border-2 border-[#8B2635]/30">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[0.68rem] font-mono font-bold tracking-[0.25em] uppercase text-[#8B2635]">
              {current.headline}
            </span>
            <span className="text-[0.68rem] font-mono text-[#241A1A]/60">
              {progressPct}% READ
            </span>
          </div>
          <p
            className="text-[clamp(1.05rem,0.95rem+0.6vw,1.35rem)] leading-relaxed text-[#241A1A] min-h-[3.6rem] italic"
            style={{ fontFamily: 'ui-serif, Georgia, Cambria, "Times New Roman", Times, serif' }}
            aria-live="polite"
          >
            {current.text.slice(0, typedIndex)}
            {!prefersReducedMotion && typedIndex < current.text.length && (
              <span className="inline-block w-[2px] h-[1.1em] align-middle ml-1 bg-[#8B2635] animate-pulse" aria-hidden="true" />
            )}
          </p>
        </div>

        {/* Accessible Chapter Tabs + Prev/Next + Clean Seal */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Story chapters">
            {CHAPTERS.map((ch, i) => {
              const active = i === chapter;
              return (
                <button
                  key={ch.headline}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setChapter(i)}
                  className={`px-3 py-1.5 rounded-full text-[0.68rem] font-bold tracking-[0.16em] uppercase border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B2635] ${
                    active
                      ? "bg-[#8B2635] text-white border-[#8B2635]"
                      : "bg-[#F6F1E7] text-[#241A1A]/80 border-[#8B2635]/30 hover:border-[#8B2635]"
                  }`}
                >
                  0{i + 1} · {ch.headline}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={prevChapter}
              aria-label="Previous chapter"
              className="px-3 py-1.5 rounded-full border border-[#8B2635]/40 text-xs font-bold text-[#8B2635] hover:bg-[#8B2635] hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B2635]"
            >
              ←
            </button>
            <button
              type="button"
              onClick={nextChapter}
              aria-label="Next chapter"
              className="px-3 py-1.5 rounded-full border border-[#8B2635]/40 text-xs font-bold text-[#8B2635] hover:bg-[#8B2635] hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B2635]"
            >
              →
            </button>
            <div
              className="w-14 h-14 rounded-full border-4 border-[#8B2635] bg-[#FFFDF9] flex items-center justify-center text-[0.58rem] font-black tracking-tight text-[#8B2635] uppercase rotate-[-10deg] shadow-[0_8px_18px_rgba(139,38,53,0.25)]"
              aria-hidden="true"
            >
              STORY
            </div>
          </div>
        </div>

        {/* Reading progress rail */}
        <div className="mt-7 h-2 w-full bg-[#F6F1E7] rounded-full overflow-hidden border border-[#8B2635]/20" aria-hidden="true">
          <div
            className="h-full bg-[#8B2635] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </article>
    </section>
  );
}

export default COMP072StoryCard;
