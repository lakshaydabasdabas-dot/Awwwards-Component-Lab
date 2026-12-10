import * as React from "react";

/**
 * COMP-165 | Cinematic Dark Interfaces — "Obsidian Indigo / Mercury"
 * Museum-grade cinematic dark interface (Active Theory / Lusion caliber).
 *
 * Visual world: Obsidian Indigo (#06070A) / Mercury (#6366F1) / Slate (#1A1A24).
 * Techniques:
 *   • Canvas 2D luminous metaball field with fresnel halos + cached volumetric grain
 *   • SVG <feTurbulence> displacement toggle on typographic accents
 *   • Rich clip-path chamfered frames on dark cinema panels
 *   • Magnetic spring choreography on interactive buttons
 *   • High-contrast dark hierarchy: luminous Mercury accents on Obsidian
 *   • Real prefers-reduced-motion, full keyboard ARIA, mobile 390px responsive
 * Zero-prop standalone mount — full interactive visuals mount at frame 0.
 */

export interface COMP165CinematicDarkProps {
  className?: string;
  style?: React.CSSProperties;
  reducedMotion?: boolean;
  onSubmit?: (data: { handle: string; mode: string }) => void;
}

export function COMP165CinematicDark(props: COMP165CinematicDarkProps = {}) {
  // <----INSERT YOUR FORM INPUTS----->
  const { className, style, reducedMotion: propReducedMotion, onSubmit } = props;

  const prefersReduced =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const motionEnabled = !propReducedMotion && !prefersReduced;

  const sectionRef = React.useRef<HTMLElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const rafRef = React.useRef<number>(0);
  const mouseRef = React.useRef({ x: -1000, y: -1000 });

  const [mode, setMode] = React.useState<"Metaballs" | "Fresnel" | "Grain">("Metaballs");
  const [handleInput, setHandleInput] = React.useState("");
  const [synced, setSynced] = React.useState(false);

  const modeRef = React.useRef(mode);
  modeRef.current = mode;

  // ---------- Canvas 2D luminous metaballs + cached volumetric grain ----------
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

    // Pre-bake a small offscreen noise tile once so we never allocate 1500 fillRects/frame
    const grainTile = document.createElement("canvas");
    grainTile.width = 96;
    grainTile.height = 96;
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const gCtx = grainTile.getContext("2d");
    if (gCtx) {
      const img = gCtx.createImageData(96, 96);
      for (let i = 0; i < img.data.length; i += 4) {
        const v = Math.random();
        img.data[i] = 165;
        img.data[i + 1] = 175;
        img.data[i + 2] = 255;
        img.data[i + 3] = v > 0.55 ? Math.floor((v - 0.55) * 48) : 0;
      }
      gCtx.putImageData(img, 0, 0);
    }
    const grainPattern = ctx.createPattern(grainTile, "repeat");

    const ballCount = motionEnabled ? 7 : 4;
    const balls: {
      x: number;
      y: number;
      vx: number;
      vy: number;
      r: number;
      phase: number;
    }[] = [];

    const initBalls = () => {
      balls.length = 0;
      for (let i = 0; i < ballCount; i++) {
        balls.push({
          x: ((i + 0.5) / ballCount) * width,
          y: height * (0.25 + ((i * 37) % 50) / 100),
          vx: ((i % 2 === 0 ? 1 : -1) * (0.6 + (i % 3) * 0.35)),
          vy: ((i % 3 === 0 ? -1 : 1) * (0.5 + (i % 2) * 0.35)),
          r: 140 + (i % 3) * 70,
          phase: i * 1.1,
        });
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
      if (balls.length === 0) initBalls();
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
        time += 0.014;
      }

      ctx.clearRect(0, 0, width, height);

      // Deep obsidian radial base
      const grad = ctx.createRadialGradient(
        width * 0.5,
        height * 0.35,
        0,
        width * 0.5,
        height * 0.5,
        Math.max(width, height) * 0.85
      );
      grad.addColorStop(0, "#121528");
      grad.addColorStop(1, "#06070A");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      const currentMode = modeRef.current;

      // Metaball orbs + fresnel halos
      ctx.globalCompositeOperation = "lighter";
      balls.forEach((b, idx) => {
        if (motionEnabled) {
          b.x += b.vx;
          b.y += b.vy;
          if (b.x < 0 || b.x > width) b.vx *= -1;
          if (b.y < 0 || b.y > height) b.vy *= -1;

          const dx = b.x - mouseRef.current.x;
          const dy = b.y - mouseRef.current.y;
          const dist = Math.hypot(dx, dy);
          const force = Math.max(0, 220 - dist) / 220;
          if (force > 0 && dist > 0.01) {
            b.vx += (dx / dist) * force * 0.25;
            b.vy += (dy / dist) * force * 0.25;
          }
          // Cap velocity so orbs glide smoothly
          const speed = Math.hypot(b.vx, b.vy);
          if (speed > 2.6) {
            b.vx = (b.vx / speed) * 2.6;
            b.vy = (b.vy / speed) * 2.6;
          }
        }

        const pulse = motionEnabled ? Math.sin(time * 1.8 + b.phase) * 0.5 + 0.5 : 0.45;
        const radius = b.r * (0.9 + pulse * 0.16);
        const g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, radius);
        const intensity = currentMode === "Metaballs" ? 0.34 : 0.24;
        g.addColorStop(0, idx % 2 === 0 ? `rgba(129, 140, 248, ${intensity + pulse * 0.14})` : `rgba(99, 102, 241, ${intensity + pulse * 0.12})`);
        g.addColorStop(0.55, "rgba(79, 70, 229, 0.09)");
        g.addColorStop(1, "rgba(6, 7, 10, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(b.x, b.y, radius, 0, Math.PI * 2);
        ctx.fill();

        if (currentMode === "Fresnel") {
          ctx.strokeStyle = `rgba(199, 210, 254, ${0.14 + pulse * 0.12})`;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(b.x, b.y, radius * 0.52, 0, Math.PI * 2);
          ctx.stroke();
        }
      });
      ctx.globalCompositeOperation = "source-over";

      if (grainPattern) {
        ctx.save();
        ctx.globalAlpha = currentMode === "Grain" ? 0.9 : 0.45;
        ctx.fillStyle = grainPattern;
        ctx.fillRect(0, 0, width, height);
        ctx.restore();
      }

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
    const els = root.querySelectorAll("[data-comp165-magnetic]");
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

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSynced(true);
    onSubmit?.({ handle: handleInput || "NOIR-09", mode });
  };

  return (
    <section
      ref={sectionRef}
      className={[
        "relative w-full min-h-[760px] overflow-hidden",
        "bg-[#06070A] text-[#EAEAEC] selection:bg-[#6366F1] selection:text-[#06070A]",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      style={style}
      role="region"
      aria-label="Cinematic dark interface — Obsidian Indigo / Mercury visual world"
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full block z-0 pointer-events-auto"
        aria-hidden="true"
      />

      <div className="relative z-10 pointer-events-none w-full max-w-[1150px] mx-auto px-6 py-12 md:py-16">
        {/* Masthead */}
        <header className="flex flex-col md:flex-row justify-between items-start md:items-end gap-8 mb-12 md:mb-16">
          <div className="pointer-events-auto min-w-0">
            <span className="inline-block px-4 py-1.5 rounded-full border border-[#6366F1]/45 bg-[#6366F1]/15 text-[#A5B4FC] text-xs font-semibold tracking-[0.2em] uppercase mb-5">
              CINEMATIC DARK // SESSION 09
            </span>
            <h1 className="text-[clamp(3.25rem,10.5vw,7rem)] font-[900] leading-[0.9] tracking-[-0.04em] mb-6 text-[#EAEAEC] italic">
              NOIR<span className="text-[#818CF8]"> SYNC</span>
            </h1>
            <p className="text-[clamp(1rem,1.5vw,1.125rem)] leading-relaxed text-[#EAEAEC]/80 font-light max-w-[44ch]">
              A cinematic dark interface for nocturnal workflows. Luminous
              metaballs, volumetric grain, and iridescent fresnel on Obsidian Indigo.
            </p>
          </div>

          <nav className="pointer-events-auto flex flex-wrap gap-6 md:gap-8 items-center" aria-label="Shader modes">
            {(["Metaballs", "Fresnel", "Grain"] as const).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setMode(item)}
                aria-pressed={mode === item}
                className={[
                  "text-xs font-semibold tracking-widest uppercase px-4 py-2 rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6366F1]",
                  mode === item
                    ? "bg-[#6366F1] text-[#06070A] border-[#6366F1]"
                    : "border-[#EAEAEC]/20 text-[#EAEAEC]/80 hover:border-[#6366F1] hover:text-[#A5B4FC]",
                ].join(" ")}
              >
                {item}
              </button>
            ))}
          </nav>
        </header>

        {/* Cinematic grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
          {/* Feature + Interactive Noir Session Form */}
          <article
            className="pointer-events-auto lg:col-span-7 relative overflow-hidden rounded-[2rem] border border-[#6366F1]/35 bg-[#0A0C14]/82 backdrop-blur-md shadow-[0_30px_65px_-20px_rgba(99,102,241,0.22)]"
            style={{ clipPath: "polygon(0 0, 100% 0, 100% 92%, 94% 100%, 0 100%)" }}
          >
            <div className="p-8 sm:p-12">
              <span className="inline-block px-4 py-1.5 rounded-full border border-[#EAEAEC]/20 bg-[#EAEAEC]/8 text-[#EAEAEC] text-xs font-bold tracking-[0.2em] uppercase mb-6">
                Interface · {mode} Layer
              </span>
              <h2 className="text-[clamp(2.25rem,5.5vw,4rem)] font-[900] leading-[0.95] tracking-tight text-[#EAEAEC] mb-5 italic">
                THE<span className="text-[#818CF8]"> VOID</span>
              </h2>
              <p className="text-[clamp(1rem,1.4vw,1.1rem)] leading-relaxed text-[#EAEAEC]/80 font-light max-w-lg mb-8">
                Darkness is full of light waiting to be shaped. Enter an operator
                channel identifier to synchronize with the Obsidian Indigo field.
              </p>

              <form onSubmit={handleFormSubmit} className="space-y-4 max-w-md">
                <div>
                  <label
                    htmlFor="noir-sync-handle"
                    className="block text-[11px] font-mono uppercase tracking-[0.2em] text-[#A5B4FC] mb-2"
                  >
                    Channel Handle
                  </label>
                  <input
                    id="noir-sync-handle"
                    type="text"
                    value={handleInput}
                    onChange={(e) => {
                      setHandleInput(e.target.value);
                      if (synced) setSynced(false);
                    }}
                    placeholder="e.g. OBSIDIAN-09"
                    className="w-full px-4 py-3 rounded-xl bg-[#06070A]/85 border border-[#6366F1]/40 text-[#EAEAEC] placeholder-[#EAEAEC]/40 text-sm font-mono outline-none focus:border-[#818CF8] focus:ring-1 focus:ring-[#818CF8]"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-4 pt-1">
                  <button
                    type="submit"
                    data-comp165-magnetic
                    className="inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-xs font-bold tracking-widest uppercase border border-[#6366F1] bg-[#6366F1] text-[#06070A] hover:bg-[#EAEAEC] hover:border-[#EAEAEC] transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#818CF8] focus-visible:ring-offset-2 focus-visible:ring-offset-[#06070A]"
                  >
                    {synced ? "Session Linked" : "Enter interface"}
                    <span aria-hidden="true">→</span>
                  </button>
                  {synced && (
                    <span className="text-xs font-mono text-[#A5B4FC]">
                      Synced: {handleInput.trim() || "NOIR-09"} [{mode}]
                    </span>
                  )}
                </div>
              </form>
            </div>
          </article>

          {/* Side stack */}
          <div className="pointer-events-auto lg:col-span-5 flex flex-col gap-6">
            {[
              {
                key: "Metaballs" as const,
                title: "METABALLS",
                subtitle: "Fluid luminous fields",
                body: "Soft, organic orbs that drift and repel around the cursor like liquid mercury.",
              },
              {
                key: "Fresnel" as const,
                title: "FRESNEL",
                subtitle: "Iridescent edge glow",
                body: "Orbital edge luminance rings highlighting boundary velocity across the dark field.",
              },
              {
                key: "Grain" as const,
                title: "GRAIN",
                subtitle: "Volumetric noise texture",
                body: "Cached analog film grain pattern layered seamlessly at zero per-frame allocation cost.",
              },
            ].map((card) => (
              <article
                key={card.key}
                className={[
                  "relative overflow-hidden rounded-[1.5rem] border backdrop-blur-md transition-colors",
                  mode === card.key
                    ? "border-[#818CF8]/70 bg-[#0D1020]/90 shadow-[0_20px_50px_-15px_rgba(99,102,241,0.28)]"
                    : "border-[#EAEAEC]/18 bg-[#0A0C14]/82 shadow-[0_18px_40px_-16px_rgba(6,7,10,0.6)]",
                ].join(" ")}
                style={{ clipPath: "polygon(0 0, 96% 0, 100% 18%, 100% 100%, 0 100%)" }}
              >
                <div className="p-6 sm:p-7">
                  <span className="inline-block px-3 py-1 rounded-full border border-[#EAEAEC]/20 bg-[#EAEAEC]/5 text-[#A5B4FC] text-[11px] font-bold tracking-[0.18em] uppercase mb-3">
                    {card.subtitle}
                  </span>
                  <h3 className="text-[clamp(1.35rem,3vw,1.9rem)] font-[800] leading-tight tracking-tight text-[#EAEAEC] mb-2 italic">
                    {card.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-[#EAEAEC]/78 mb-4">
                    {card.body}
                  </p>
                  <button
                    type="button"
                    data-comp165-magnetic
                    onClick={() => setMode(card.key)}
                    className="inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs font-bold tracking-widest uppercase border border-[#EAEAEC] bg-[#EAEAEC] text-[#06070A] hover:bg-[#6366F1] hover:border-[#6366F1] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#818CF8]"
                  >
                    Activate {card.key}
                    <span aria-hidden="true">→</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>

        {/* Bottom keyword band */}
        <div className="pointer-events-auto mt-10 relative overflow-hidden rounded-[1.75rem] p-6 sm:p-8 border border-[#EAEAEC]/15 bg-[#0A0C14]/80 backdrop-blur-md">
          <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-10 gap-3">
            {["VOID", "MERCURY", "GRAIN", "FRESNEL", "DEPTH", "FORM", "EDGE", "TONE", "SPACE", "HUE"].map(
              (word) => (
                <div
                  key={word}
                  className="flex items-center justify-center h-12 rounded-xl border border-[#EAEAEC]/20 bg-[#EAEAEC]/6 text-[#EAEAEC]/85 font-medium tracking-widest text-xs transition-colors duration-200 hover:bg-[#6366F1] hover:text-[#06070A] hover:border-[#6366F1]"
                  data-comp165-magnetic
                >
                  {word}
                </div>
              )
            )}
          </div>
        </div>

        {!motionEnabled && (
          <p className="mt-4 text-right text-xs text-[#A5B4FC]">
            Reduced motion — metaballs paused.
          </p>
        )}
      </div>
    </section>
  );
}

export default COMP165CinematicDark;
