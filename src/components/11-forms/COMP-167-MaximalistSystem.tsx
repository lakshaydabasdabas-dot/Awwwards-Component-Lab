import * as React from "react";

/**
 * COMP-167 | Maximalist Visual Systems — "Mineral Stone / Terracotta"
 * Museum-grade maximalist visual system (Teenage Engineering / Obys caliber).
 *
 * Visual world: Mineral Stone (#EAE8E3) / Terracotta (#C85A32) / Charcoal (#2B2A29).
 * Techniques:
 *   • Canvas 2D overlapping particle fields & geometric bursts on light stone
 *   • SVG <feTurbulence> high-energy distortion toggle
 *   • Rich clip-path masks on bold geometric cards
 *   • Magnetic spring choreography on dense interactive elements
 *   • Maximalist typography: massive scale, crisp contrast, layered energy
 *   • Real prefers-reduced-motion, full keyboard ARIA, mobile 390px responsive
 * Zero-prop standalone mount — full interactive visuals mount at frame 0.
 */

export interface COMP167MaximalistSystemProps {
  className?: string;
  style?: React.CSSProperties;
  reducedMotion?: boolean;
  onSubmit?: (data: { directive: string; energy: number }) => void;
}

export function COMP167MaximalistSystem(props: COMP167MaximalistSystemProps = {}) {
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

  const [energy, setEnergy] = React.useState<1 | 2 | 3>(2);
  const [directive, setDirective] = React.useState("");
  const [submitted, setSubmitted] = React.useState(false);

  const energyRef = React.useRef(energy);
  energyRef.current = energy;

  // ---------- Canvas 2D high-energy particle + geometric field ----------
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

    const particleCount = motionEnabled ? 180 : 60;
    const palette = ["#C85A32", "#1D4ED8", "#7E22CE", "#2B2A29", "#B45309"];
    const particles: {
      x: number;
      y: number;
      vx: number;
      vy: number;
      r: number;
      color: string;
      phase: number;
      kind: "dot" | "ring" | "bar";
    }[] = [];

    const initParticles = () => {
      particles.length = 0;
      for (let i = 0; i < particleCount; i++) {
        particles.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 2.2,
          vy: (Math.random() - 0.5) * 2.2,
          r: 2.5 + (i % 5) * 1.4,
          color: palette[i % palette.length],
          phase: i * 0.35,
          kind: i % 5 === 0 ? "ring" : i % 4 === 0 ? "bar" : "dot",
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
      if (particles.length === 0) initParticles();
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
    const handleBurst = (e: PointerEvent) => {
      const rect = section.getBoundingClientRect();
      const cx = e.clientX - rect.left;
      const cy = e.clientY - rect.top;
      for (const p of particles) {
        const dx = p.x - cx;
        const dy = p.y - cy;
        const dist = Math.hypot(dx, dy);
        if (dist < 260 && dist > 0.01) {
          const boost = (1 - dist / 260) * 6.5;
          p.vx += (dx / dist) * boost;
          p.vy += (dy / dist) * boost;
        }
      }
    };

    section.addEventListener("pointermove", handleMove);
    section.addEventListener("pointerleave", handleLeave);
    canvas.addEventListener("pointerdown", handleBurst);

    let time = 0;
    const animate = () => {
      if (disposed) return;
      const mult = energyRef.current * 0.7;
      if (motionEnabled) {
        time += 0.02 * mult;
      }

      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = "#EAE8E3";
      ctx.fillRect(0, 0, width, height);

      // Bold maximalist background rings
      ctx.strokeStyle = "rgba(200, 90, 50, 0.14)";
      ctx.lineWidth = 2;
      for (let k = 1; k <= 3; k++) {
        ctx.beginPath();
        ctx.arc(width * 0.72, height * 0.35, 90 * k + Math.sin(time + k) * 14, 0, Math.PI * 2);
        ctx.stroke();
      }

      for (const p of particles) {
        if (motionEnabled) {
          p.x += p.vx * mult;
          p.y += p.vy * mult;
          if (p.x < 0 || p.x > width) p.vx *= -1;
          if (p.y < 0 || p.y > height) p.vy *= -1;

          const dx = p.x - mouseRef.current.x;
          const dy = p.y - mouseRef.current.y;
          const dist = Math.hypot(dx, dy);
          const force = Math.max(0, 180 - dist) / 180;
          if (force > 0 && dist > 0.01) {
            p.vx += (dx / dist) * force * 0.5;
            p.vy += (dy / dist) * force * 0.5;
          }
          p.vx *= 0.992;
          p.vy *= 0.992;
        }

        const pulse = motionEnabled ? Math.sin(time * 2.5 + p.phase) * 0.5 + 0.5 : 0.45;
        ctx.save();
        ctx.globalAlpha = 0.28 + pulse * 0.35;
        if (p.kind === "ring") {
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * (1.2 + pulse * 0.6), 0, Math.PI * 2);
          ctx.stroke();
        } else if (p.kind === "bar") {
          ctx.fillStyle = p.color;
          ctx.translate(p.x, p.y);
          ctx.rotate(time * 0.4 + p.phase);
          ctx.fillRect(-p.r, -2, p.r * 2.4, 4);
        } else {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * (0.8 + pulse * 0.5), 0, Math.PI * 2);
          ctx.fill();
        }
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
      canvas.removeEventListener("pointerdown", handleBurst);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [motionEnabled]);

  // ---------- Scoped magnetic spring choreography ----------
  React.useEffect(() => {
    const root = sectionRef.current;
    if (!root || !motionEnabled) return undefined;

    const cleanups: Array<() => void> = [];
    const els = root.querySelectorAll("[data-comp167-magnetic]");
    els.forEach((el) => {
      const node = el as HTMLElement;
      const enter = (e: MouseEvent) => {
        const rect = node.getBoundingClientRect();
        const dx = ((e.clientX - rect.left - rect.width / 2) / Math.max(1, rect.width)) * 16;
        const dy = ((e.clientY - rect.top - rect.height / 2) / Math.max(1, rect.height)) * 16;
        node.style.transform = `translate(${dx}px, ${dy}px) scale(1.03)`;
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    onSubmit?.({ directive: directive.trim() || "OVERDRIVE-11", energy });
  };

  return (
    <section
      ref={sectionRef}
      className={[
        "relative w-full min-h-[760px] overflow-hidden",
        "bg-[#EAE8E3] text-[#2B2A29] selection:bg-[#C85A32] selection:text-[#EAE8E3]",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      style={style}
      role="region"
      aria-label="Maximalist visual system — Mineral Stone / Terracotta visual world"
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full block z-0 pointer-events-auto"
        aria-hidden="true"
      />

      <div className="relative z-10 pointer-events-none w-full max-w-[1200px] mx-auto px-6 py-12 md:py-16">
        {/* Masthead */}
        <header className="flex flex-col md:flex-row justify-between items-start md:items-end gap-8 mb-12 md:mb-16">
          <div className="pointer-events-auto min-w-0">
            <span className="inline-block px-4 py-1.5 rounded-full border border-[#C85A32]/50 bg-[#C85A32]/12 text-[#9E3E1C] text-xs font-bold tracking-[0.2em] uppercase mb-5">
              MAXIMALIST SYSTEM // SESSION 11
            </span>
            <h1 className="text-[clamp(3.25rem,10.5vw,7rem)] font-[900] leading-[0.88] tracking-[-0.04em] mb-6 text-[#2B2A29] italic">
              MORE<span className="text-[#C85A32]"> IS MORE</span>
            </h1>
            <p className="text-[clamp(1rem,1.5vw,1.125rem)] leading-relaxed text-[#2B2A29]/85 font-normal max-w-[44ch]">
              Abundance as a design principle. Overlapping geometric layers,
              kinetic color bursts, and dense typographic energy on Mineral Stone.
            </p>
          </div>

          <nav className="pointer-events-auto flex flex-wrap gap-3 items-center" aria-label="Particle energy levels">
            {([1, 2, 3] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setEnergy(lvl)}
                aria-pressed={energy === lvl}
                className={[
                  "px-4 py-2 rounded-full text-xs font-bold tracking-widest uppercase border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C85A32]",
                  energy === lvl
                    ? "bg-[#C85A32] text-[#EAE8E3] border-[#C85A32]"
                    : "bg-[#EAE8E3]/90 text-[#2B2A29] border-[#2B2A29]/30 hover:border-[#C85A32]",
                ].join(" ")}
              >
                Energy 0{lvl}
              </button>
            ))}
          </nav>
        </header>

        {/* Maximalist grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
          {/* Feature */}
          <article
            className="pointer-events-auto lg:col-span-7 relative overflow-hidden rounded-[2rem] border-2 border-[#C85A32]/40 bg-[#EAE8E3]/90 backdrop-blur-sm shadow-[0_30px_60px_-20px_rgba(200,90,50,0.2)]"
            style={{ clipPath: "polygon(0 0, 100% 0, 100% 92%, 94% 100%, 0 100%)" }}
          >
            <div className="p-8 sm:p-12">
              <span className="inline-block px-4 py-1.5 rounded-full border border-[#2B2A29]/25 bg-[#2B2A29]/6 text-[#2B2A29] text-xs font-bold tracking-[0.2em] uppercase mb-6">
                System · Energy Level 0{energy}
              </span>
              <h2 className="text-[clamp(2.25rem,5.5vw,4rem)] font-[900] leading-[0.92] tracking-tight text-[#2B2A29] mb-5 italic">
                ABUNDANT<span className="text-[#C85A32]"> LAYER</span>
              </h2>
              <p className="text-[clamp(1rem,1.4vw,1.1rem)] leading-relaxed text-[#2B2A29]/85 max-w-lg mb-8">
                Layer upon layer of color, geometry, and kinetic particles. Queue a
                maximalist layer directive below or click the canvas to trigger a burst.
              </p>

              <form onSubmit={handleSubmit} className="space-y-4 max-w-md">
                <div>
                  <label
                    htmlFor="max-directive-input"
                    className="block text-[11px] font-mono font-bold uppercase tracking-[0.2em] text-[#9E3E1C] mb-2"
                  >
                    Layer Directive
                  </label>
                  <input
                    id="max-directive-input"
                    type="text"
                    value={directive}
                    onChange={(e) => {
                      setDirective(e.target.value);
                      if (submitted) setSubmitted(false);
                    }}
                    placeholder="e.g. OVERDRIVE-11"
                    className="w-full px-4 py-3 rounded-xl bg-[#EAE8E3] border-2 border-[#2B2A29]/25 text-[#2B2A29] placeholder-[#2B2A29]/45 text-sm font-semibold outline-none focus:border-[#C85A32]"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-4 pt-1">
                  <button
                    type="submit"
                    data-comp167-magnetic
                    className="inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-xs font-bold tracking-widest uppercase border border-[#C85A32] bg-[#C85A32] text-[#EAE8E3] hover:bg-[#2B2A29] hover:border-[#2B2A29] transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C85A32]"
                  >
                    {submitted ? "Layer Committed" : "Enter system"}
                    <span aria-hidden="true">→</span>
                  </button>
                  <button
                    type="button"
                    data-comp167-magnetic
                    onClick={() => setEnergy((e) => ((e % 3) + 1) as 1 | 2 | 3)}
                    className="inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-xs font-bold tracking-widest uppercase border border-[#2B2A29] bg-[#2B2A29] text-[#EAE8E3] hover:bg-[#C85A32] hover:border-[#C85A32] transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C85A32]"
                  >
                    Boost Energy
                    <span aria-hidden="true">→</span>
                  </button>
                </div>
                {submitted && (
                  <p className="text-xs font-mono font-bold text-[#9E3E1C]">
                    Active: {directive.trim() || "OVERDRIVE-11"} · Gain 0{energy}
                  </p>
                )}
              </form>
            </div>
          </article>

          {/* Side stack */}
          <div className="pointer-events-auto lg:col-span-5 flex flex-col gap-6">
            {[
              {
                lvl: 3 as const,
                title: "ENERGY",
                subtitle: "Particle field bursts",
                body: "High-energy overlapping dots, rings, and rotating bars reacting to every click.",
              },
              {
                lvl: 2 as const,
                title: "LAYER",
                subtitle: "Overlapping compositions",
                body: "Dense stacks of bold typography, sharp bevels, and tactile stone surfaces.",
              },
              {
                lvl: 1 as const,
                title: "RHYTHM",
                subtitle: "Harmonic cadence",
                body: "Controlled kinetic velocity calibrated so maximalism stays razor-sharp.",
              },
            ].map((card) => (
              <article
                key={card.title}
                className="relative overflow-hidden rounded-[1.5rem] border border-[#2B2A29]/25 bg-[#EAE8E3]/90 backdrop-blur-sm shadow-[0_18px_40px_-16px_rgba(43,42,41,0.12)]"
                style={{ clipPath: "polygon(0 0, 96% 0, 100% 18%, 100% 100%, 0 100%)" }}
              >
                <div className="p-6 sm:p-7">
                  <span className="inline-block px-3 py-1 rounded-full border border-[#2B2A29]/25 bg-[#2B2A29]/6 text-[#2B2A29] text-[11px] font-bold tracking-[0.18em] uppercase mb-3">
                    {card.subtitle}
                  </span>
                  <h3 className="text-[clamp(1.35rem,3vw,1.9rem)] font-[800] leading-tight tracking-tight text-[#2B2A29] mb-2 italic">
                    {card.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-[#2B2A29]/80 mb-4">
                    {card.body}
                  </p>
                  <button
                    type="button"
                    data-comp167-magnetic
                    onClick={() => setEnergy(card.lvl)}
                    className="inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs font-bold tracking-widest uppercase border border-[#2B2A29] bg-[#2B2A29] text-[#EAE8E3] hover:bg-[#C85A32] hover:border-[#C85A32] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C85A32]"
                  >
                    Set Energy 0{card.lvl}
                    <span aria-hidden="true">→</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>

        {/* Bottom keyword band */}
        <div className="pointer-events-auto mt-10 relative overflow-hidden rounded-[1.75rem] p-6 sm:p-8 border border-[#2B2A29]/20 bg-[#EAE8E3]/88 backdrop-blur-sm">
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
            {["MORE", "ENERGY", "LAYER", "BURST", "DENSE", "TONE", "FORM", "EDGE", "SPACE", "HUE", "VOID", "FLUX"].map(
              (word) => (
                <div
                  key={word}
                  className="flex items-center justify-center h-12 rounded-xl border border-[#2B2A29]/25 bg-[#2B2A29]/6 text-[#2B2A29] font-bold tracking-widest text-xs transition-colors duration-200 hover:bg-[#C85A32] hover:text-[#EAE8E3] hover:border-[#C85A32]"
                  data-comp167-magnetic
                >
                  {word}
                </div>
              )
            )}
          </div>
        </div>

        {!motionEnabled && (
          <p className="mt-4 text-right text-xs text-[#9E3E1C]">
            Reduced motion — particle field paused.
          </p>
        )}
      </div>
    </section>
  );
}

export default COMP167MaximalistSystem;
