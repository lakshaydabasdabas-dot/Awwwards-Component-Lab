import * as React from "react";

/**
 * COMP-163 | Experimental Editorial — "Swiss Ivory / Vermilion"
 * Museum-grade experimental editorial (Obys / Lusion caliber).
 *
 * Visual world: Swiss Ivory (#F5F3EE) / Vermilion (#FF3B00) / Charcoal (#2A2725).
 * Techniques:
 *   • Canvas 2D kinetic typography field with spring physics on letterforms
 *   • SVG <feTurbulence> editorial distortion toggle on typographic accents
 *   • Rich clip-path masks on editorial cards
 *   • Magnetic spring choreography on interactive pull-quotes
 *   • Variable-width optical editorial typography (clamp)
 *   • Real prefers-reduced-motion, full keyboard ARIA, mobile 390px responsive
 * Zero-prop standalone mount — full interactive visuals mount at frame 0.
 */

export interface COMP163ExperimentalEditorialProps {
  className?: string;
  style?: React.CSSProperties;
  reducedMotion?: boolean;
}

export function COMP163ExperimentalEditorial(props: COMP163ExperimentalEditorialProps = {}) {
  // <----INSERT YOUR TYPOGRAPHY / COPY----->
  const { className, style, reducedMotion: propReducedMotion } = props;

  const prefersReduced =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const motionEnabled = !propReducedMotion && !prefersReduced;

  const sectionRef = React.useRef<HTMLElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const rafRef = React.useRef<number>(0);
  const mouseRef = React.useRef({ x: -1000, y: -1000 });

  const [activeToken, setActiveToken] = React.useState<string>("GRID");
  const [turbulenceActive, setTurbulenceActive] = React.useState<boolean>(false);
  const activeTokenRef = React.useRef(activeToken);
  activeTokenRef.current = activeToken;

  // ---------- Canvas 2D kinetic editorial typography field ----------
  React.useEffect(() => {
    const canvas = canvasRef.current;
    const section = sectionRef.current;
    if (!canvas || !section || typeof window === "undefined") return undefined;

    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;

    let disposed = false;
    let width = 0;
    let height = 0;

    const glyphs = "EXPERIMENTALEDITORIALTYPOGRAPHYGRIDBREAKFORM".split("");
    const particles: {
      x: number;
      y: number;
      vx: number;
      vy: number;
      ox: number;
      oy: number;
      char: string;
      phase: number;
    }[] = [];

    const rebuildParticles = () => {
      particles.length = 0;
      const cols = motionEnabled ? 12 : 6;
      const rows = motionEnabled ? 7 : 4;
      const spacingX = width / Math.max(1, cols - 1);
      const spacingY = height / Math.max(1, rows - 1);
      let gi = 0;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const ox = c * spacingX;
          const oy = r * spacingY;
          particles.push({
            x: ox,
            y: oy,
            vx: 0,
            vy: 0,
            ox,
            oy,
            char: glyphs[gi % glyphs.length],
            phase: gi * 0.45,
          });
          gi++;
        }
      }
    };

    const handleResize = () => {
      if (disposed) return;
      const rect = section.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      rebuildParticles();
    };

    handleResize();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(handleResize) : null;
    ro?.observe(section);
    window.addEventListener("resize", handleResize);

    const handleMove = (e: PointerEvent) => {
      const rect = section.getBoundingClientRect();
      mouseRef.current.x = e.clientX - rect.left;
      mouseRef.current.y = e.clientY - rect.top;
    };
    const handleLeave = () => {
      mouseRef.current.x = -1000;
      mouseRef.current.y = -1000;
    };
    section.addEventListener("pointermove", handleMove);
    section.addEventListener("pointerleave", handleLeave);

    let time = 0;
    const animate = () => {
      if (disposed) return;
      if (motionEnabled) {
        time += 0.016;
      }

      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = "#F5F3EE";
      ctx.fillRect(0, 0, width, height);

      // Hairline editorial cross-rules
      ctx.strokeStyle = "rgba(42, 39, 37, 0.07)";
      ctx.lineWidth = 1;
      for (let i = 1; i < 4; i++) {
        const y = (height / 4) * i;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      const fontSize = Math.max(14, Math.min(26, width * 0.022));
      ctx.font = `700 ${fontSize}px 'IBM Plex Mono', ui-monospace, monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      const tokenSeed = activeTokenRef.current;

      particles.forEach((p, idx) => {
        if (motionEnabled) {
          const dx = p.x - mouseRef.current.x;
          const dy = p.y - mouseRef.current.y;
          const dist = Math.hypot(dx, dy);
          const force = Math.max(0, 170 - dist) / 170;
          if (force > 0 && dist > 0.01) {
            p.vx += (dx / dist) * force * 2.2;
            p.vy += (dy / dist) * force * 2.2;
          }
          p.vx += (p.ox - p.x) * 0.05;
          p.vy += (p.oy - p.y) * 0.05;
          p.vx *= 0.86;
          p.vy *= 0.86;
          p.x += p.vx;
          p.y += p.vy;
        }

        const pulse = motionEnabled ? Math.sin(time * 1.8 + p.phase) * 0.5 + 0.5 : 0.45;
        const alpha = 0.14 + pulse * 0.24;
        const glyph =
          idx % 7 === 0 && tokenSeed.length > 0
            ? tokenSeed[idx % tokenSeed.length]
            : p.char;
        ctx.fillStyle =
          idx % 7 === 0
            ? `rgba(255, 59, 0, ${alpha + 0.16})`
            : `rgba(42, 39, 37, ${alpha * 0.65})`;
        ctx.fillText(glyph, p.x, p.y);
      });

      if (motionEnabled) {
        rafRef.current = requestAnimationFrame(animate);
      }
    };

    animate();

    return () => {
      disposed = true;
      ro?.disconnect();
      window.removeEventListener("resize", handleResize);
      section.removeEventListener("pointermove", handleMove);
      section.removeEventListener("pointerleave", handleLeave);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [motionEnabled]);

  // ---------- Scoped magnetic spring choreography ----------
  React.useEffect(() => {
    const root = sectionRef.current;
    if (!root || !motionEnabled) return undefined;

    const cleanups: Array<() => void> = [];
    const els = root.querySelectorAll("[data-comp163-magnetic]");
    els.forEach((el) => {
      const node = el as HTMLElement;
      const enter = (e: MouseEvent) => {
        const rect = node.getBoundingClientRect();
        const dx = ((e.clientX - rect.left - rect.width / 2) / Math.max(1, rect.width)) * 16;
        const dy = ((e.clientY - rect.top - rect.height / 2) / Math.max(1, rect.height)) * 16;
        node.style.transform = `translate(${dx}px, ${dy}px) scale(1.02)`;
        node.style.transition = "none";
      };
      const leave = () => {
        node.style.transform = "translate(0, 0) scale(1)";
        node.style.transition = "transform 0.5s cubic-bezier(0.23, 1, 0.32, 1)";
      };
      node.addEventListener("mousemove", enter);
      node.addEventListener("mouseleave", leave);
      cleanups.push(() => {
        node.removeEventListener("mousemove", enter);
        node.removeEventListener("mouseleave", leave);
      });
    });

    return () => {
      cleanups.forEach((fn) => fn());
    };
  }, [motionEnabled]);

  const keywords = ["GRID", "TYPE", "ISSUE", "BREAK", "FORM", "PAGE", "EDGE", "TONE", "SPACE", "HUE"];

  return (
    <section
      ref={sectionRef}
      className={[
        "relative w-full min-h-[760px] overflow-hidden",
        "bg-[#F5F3EE] text-[#2A2725] selection:bg-[#FF3B00] selection:text-[#F5F3EE]",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      style={style}
      role="region"
      aria-label="Experimental editorial — Swiss Ivory / Vermilion visual world"
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full block z-0 pointer-events-auto"
        aria-hidden="true"
      />

      <svg className="sr-only" aria-hidden="true">
        <defs>
          <filter id="editorial-turbulence" x="-15%" y="-15%" width="130%" height="130%">
            <feTurbulence type="turbulence" baseFrequency="0.012" numOctaves="2" result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="5" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>
      </svg>

      <div className="relative z-10 pointer-events-none w-full max-w-[1200px] mx-auto px-6 py-12 md:py-16">
        {/* Masthead */}
        <header className="flex flex-col md:flex-row justify-between items-start md:items-end gap-8 mb-12 md:mb-16">
          <div className="pointer-events-auto min-w-0">
            <span className="inline-block px-4 py-1.5 rounded-full border border-[#FF3B00]/45 bg-[#FF3B00]/10 text-[#C82E00] text-xs font-bold tracking-[0.2em] uppercase mb-5">
              EXPERIMENTAL EDITORIAL // ISSUE 04
            </span>
            <h1
              className="text-[clamp(3.25rem,11vw,7.25rem)] font-[900] leading-[0.88] tracking-[-0.04em] mb-6 text-[#2A2725] italic transition-all"
              style={turbulenceActive ? { filter: "url(#editorial-turbulence)" } : undefined}
            >
              GRID<span className="text-[#FF3B00]"> BREAK</span>
            </h1>
            <p className="text-[clamp(1rem,1.5vw,1.125rem)] leading-relaxed text-[#2A2725]/85 font-normal max-w-[46ch]">
              Experimental editorial systems. Kinetic typography, Vermilion
              accents, and SVG turbulence on Swiss Ivory. Layout as art.
            </p>
          </div>

          <nav className="pointer-events-auto flex flex-wrap gap-6 md:gap-8 items-center" aria-label="Editorial sections">
            {["Issue", "Grid", "Type", "Contact"].map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setActiveToken(item.toUpperCase())}
                className="text-sm font-semibold tracking-widest uppercase text-[#2A2725]/80 hover:text-[#FF3B00] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF3B00] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F5F3EE]"
              >
                {item}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setTurbulenceActive((prev) => !prev)}
              aria-pressed={turbulenceActive}
              className={[
                "px-4 py-2 rounded-full text-xs font-bold tracking-widest uppercase border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF3B00]",
                turbulenceActive
                  ? "bg-[#FF3B00] text-[#F5F3EE] border-[#FF3B00]"
                  : "bg-[#F5F3EE]/90 text-[#2A2725] border-[#2A2725]/35 hover:border-[#FF3B00]",
              ].join(" ")}
            >
              {turbulenceActive ? "SVG Warp: On" : "SVG Warp: Off"}
            </button>
          </nav>
        </header>

        {/* Editorial grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
          {/* Feature */}
          <article
            className="pointer-events-auto lg:col-span-7 relative overflow-hidden rounded-[2rem] border border-[#FF3B00]/30 bg-[#F5F3EE]/88 backdrop-blur-sm shadow-[0_30px_60px_-20px_rgba(255,59,0,0.14)]"
            style={{ clipPath: "polygon(0 0, 100% 0, 100% 92%, 94% 100%, 0 100%)" }}
          >
            <div className="p-8 sm:p-12">
              <span className="inline-block px-4 py-1.5 rounded-full border border-[#2A2725]/25 bg-[#2A2725]/6 text-[#2A2725] text-xs font-bold tracking-[0.2em] uppercase mb-6">
                Active Token · {activeToken}
              </span>
              <h2 className="text-[clamp(2.25rem,5.5vw,4.25rem)] font-[900] leading-[0.95] tracking-tight text-[#2A2725] mb-6 italic">
                TYPE<span className="text-[#FF3B00]"> SYSTEM</span>
              </h2>
              <p className="text-[clamp(1rem,1.4vw,1.1rem)] leading-relaxed text-[#2A2725]/85 max-w-lg mb-8">
                The grid is not a cage — it is a springboard. Experimental editorial
                where kinetic glyphs deflect around your cursor and typographic rules
                adapt on command.
              </p>
              <button
                type="button"
                data-comp163-magnetic
                onClick={() => setTurbulenceActive((prev) => !prev)}
                className="inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-sm font-bold tracking-widest uppercase border border-[#FF3B00] bg-[#FF3B00] text-[#F5F3EE] hover:bg-[#2A2725] hover:border-[#2A2725] transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF3B00] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F5F3EE]"
              >
                {turbulenceActive ? "Stabilize type" : "Distort headline"}
                <span aria-hidden="true">→</span>
              </button>
            </div>
          </article>

          {/* Side stack */}
          <div className="pointer-events-auto lg:col-span-5 flex flex-col gap-6">
            {[
              {
                token: "KINETIC",
                title: "KINETIC",
                subtitle: "Moving typography",
                body: "Letterforms drift, repel, and settle with spring physics on every pointer movement.",
              },
              {
                token: "TURBULENCE",
                title: "TURBULENCE",
                subtitle: "SVG editorial distortion",
                body: "feTurbulence displacement across headlines for a distorted, living broadsheet.",
              },
              {
                token: "CLIP-PATH",
                title: "CLIP-PATH",
                subtitle: "Editorial masks",
                body: "Sharp, asymmetrical chamfered frames that break the rectangular page.",
              },
            ].map((card) => (
              <article
                key={card.token}
                className="relative overflow-hidden rounded-[1.5rem] border border-[#2A2725]/20 bg-[#F5F3EE]/90 backdrop-blur-sm shadow-[0_18px_40px_-16px_rgba(42,39,37,0.12)]"
                style={{ clipPath: "polygon(0 0, 96% 0, 100% 18%, 100% 100%, 0 100%)" }}
              >
                <div className="p-6 sm:p-7">
                  <span className="inline-block px-3 py-1 rounded-full border border-[#2A2725]/25 bg-[#2A2725]/6 text-[#2A2725] text-[11px] font-bold tracking-[0.18em] uppercase mb-3">
                    {card.subtitle}
                  </span>
                  <h3 className="text-[clamp(1.35rem,3vw,1.9rem)] font-[800] leading-tight tracking-tight text-[#2A2725] mb-2 italic">
                    {card.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-[#2A2725]/80 mb-4">
                    {card.body}
                  </p>
                  <button
                    type="button"
                    data-comp163-magnetic
                    onClick={() => setActiveToken(card.token)}
                    className="inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs font-bold tracking-widest uppercase border border-[#2A2725] bg-[#2A2725] text-[#F5F3EE] hover:bg-[#FF3B00] hover:border-[#FF3B00] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF3B00]"
                  >
                    Inject into grid
                    <span aria-hidden="true">→</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>

        {/* Bottom keyword band */}
        <div className="pointer-events-auto mt-10 relative overflow-hidden rounded-[1.75rem] p-6 sm:p-8 border border-[#2A2725]/18 bg-[#F5F3EE]/85 backdrop-blur-sm">
          <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-10 gap-3">
            {keywords.map((word) => {
              const selected = activeToken === word;
              return (
                <button
                  key={word}
                  type="button"
                  onClick={() => setActiveToken(word)}
                  data-comp163-magnetic
                  aria-pressed={selected}
                  className={[
                    "flex items-center justify-center h-12 rounded-xl border font-bold tracking-widest text-xs transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF3B00]",
                    selected
                      ? "bg-[#FF3B00] text-[#F5F3EE] border-[#FF3B00]"
                      : "border-[#2A2725]/25 bg-[#2A2725]/5 text-[#2A2725] hover:bg-[#FF3B00] hover:text-[#F5F3EE] hover:border-[#FF3B00]",
                  ].join(" ")}
                >
                  {word}
                </button>
              );
            })}
          </div>
        </div>

        {!motionEnabled && (
          <p className="mt-4 text-right text-xs text-[#C82E00]">
            Reduced motion — kinetic type paused.
          </p>
        )}
      </div>
    </section>
  );
}

export default COMP163ExperimentalEditorial;
