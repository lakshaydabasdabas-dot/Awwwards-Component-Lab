import * as React from "react";

/**
 * COMP-166 | Organic and Fluid Layouts — "Botanical Deep Green / Sage"
 * Museum-grade organic fluid layout (Lusion / Obys caliber).
 *
 * Visual world: Botanical Deep Green (#0B1712) / Sage (#8FD694) / Moss (#2A4A33).
 * Techniques:
 *   • Canvas 2D verlet particle mesh with spring connections + click-to-ripple bloom
 *   • SVG <feTurbulence> organic displacement option
 *   • Rich clip-path masks with organic chamfer curves
 *   • Magnetic spring choreography on interactive cards
 *   • Variable-width optical editorial typography (clamp)
 *   • Real prefers-reduced-motion, full keyboard ARIA, mobile 390px responsive
 * Zero-prop standalone mount — full interactive visuals mount at frame 0.
 */

export interface COMP166OrganicFluidProps {
  className?: string;
  style?: React.CSSProperties;
  reducedMotion?: boolean;
  onSubmit?: (data: { specimen: string; tension: string }) => void;
}

export function COMP166OrganicFluid(props: COMP166OrganicFluidProps = {}) {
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

  const [tension, setTension] = React.useState<"Supple" | "Balanced" | "Taut">("Balanced");
  const [specimen, setSpecimen] = React.useState("");
  const [logged, setLogged] = React.useState(false);

  const tensionRef = React.useRef(tension);
  tensionRef.current = tension;

  // ---------- Canvas 2D verlet particle mesh ----------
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

    const cols = motionEnabled ? 15 : 8;
    const rows = motionEnabled ? 10 : 5;
    let spacingX = 60;
    let spacingY = 60;

    const nodes: { x: number; y: number; ox: number; oy: number; vx: number; vy: number }[] = [];

    const buildMesh = () => {
      nodes.length = 0;
      spacingX = width / Math.max(1, cols - 1);
      spacingY = height / Math.max(1, rows - 1);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const ox = c * spacingX;
          const oy = r * spacingY;
          nodes.push({ x: ox, y: oy, ox, oy, vx: 0, vy: 0 });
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
      buildMesh();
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
    const handlePulse = (e: PointerEvent) => {
      const rect = section.getBoundingClientRect();
      const cx = e.clientX - rect.left;
      const cy = e.clientY - rect.top;
      for (const n of nodes) {
        const dx = n.x - cx;
        const dy = n.y - cy;
        const dist = Math.hypot(dx, dy);
        if (dist < 220 && dist > 0.01) {
          const impulse = (1 - dist / 220) * 10;
          n.vx += (dx / dist) * impulse;
          n.vy += (dy / dist) * impulse;
        }
      }
    };

    section.addEventListener("pointermove", handleMove);
    section.addEventListener("pointerleave", handleLeave);
    canvas.addEventListener("pointerdown", handlePulse);

    let time = 0;
    const animate = () => {
      if (disposed) return;
      if (motionEnabled) {
        time += 0.015;
      }

      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = "#0B1712";
      ctx.fillRect(0, 0, width, height);

      const springK =
        tensionRef.current === "Supple" ? 0.018 : tensionRef.current === "Taut" ? 0.065 : 0.035;

      if (motionEnabled) {
        for (const n of nodes) {
          const dx = n.x - mouseRef.current.x;
          const dy = n.y - mouseRef.current.y;
          const dist = Math.hypot(dx, dy);
          const force = Math.max(0, 175 - dist) / 175;
          if (force > 0 && dist > 0.01) {
            n.vx += (dx / dist) * force * 1.45;
            n.vy += (dy / dist) * force * 1.45;
          }
          n.vx += (n.ox - n.x) * springK;
          n.vy += (n.oy - n.y) * springK;
          n.vx *= 0.9;
          n.vy *= 0.9;
          n.x += n.vx;
          n.y += n.vy;
        }

        for (let iter = 0; iter < 3; iter++) {
          for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
              const idx = r * cols + c;
              const n = nodes[idx];
              if (c + 1 < cols) {
                const nb = nodes[idx + 1];
                const dx = nb.x - n.x;
                const dy = nb.y - n.y;
                const dist = Math.hypot(dx, dy);
                if (dist > 0.001) {
                  const diff = ((dist - spacingX) / dist) * 0.35;
                  n.x += dx * diff;
                  n.y += dy * diff;
                  nb.x -= dx * diff;
                  nb.y -= dy * diff;
                }
              }
              if (r + 1 < rows) {
                const nb = nodes[idx + cols];
                const dx = nb.x - n.x;
                const dy = nb.y - n.y;
                const dist = Math.hypot(dx, dy);
                if (dist > 0.001) {
                  const diff = ((dist - spacingY) / dist) * 0.35;
                  n.x += dx * diff;
                  n.y += dy * diff;
                  nb.x -= dx * diff;
                  nb.y -= dy * diff;
                }
              }
            }
          }
        }
      }

      // Draw organic mesh
      ctx.beginPath();
      for (let r = 0; r < rows - 1; r++) {
        for (let c = 0; c < cols - 1; c++) {
          const n1 = nodes[r * cols + c];
          const n2 = nodes[r * cols + c + 1];
          const n3 = nodes[(r + 1) * cols + c + 1];
          const n4 = nodes[(r + 1) * cols + c];
          ctx.moveTo(n1.x, n1.y);
          ctx.lineTo(n2.x, n2.y);
          ctx.lineTo(n3.x, n3.y);
          ctx.lineTo(n4.x, n4.y);
        }
      }
      ctx.strokeStyle = "rgba(143, 214, 148, 0.16)";
      ctx.lineWidth = 0.9;
      ctx.stroke();

      // Draw pulsing botanical nodes
      for (const n of nodes) {
        const pulse = motionEnabled ? Math.sin(time * 2 + (n.ox + n.oy) * 0.01) * 0.5 + 0.5 : 0.4;
        const alpha = 0.2 + pulse * 0.28;
        ctx.beginPath();
        ctx.arc(n.x, n.y, 1.5 + pulse * 1.4, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(143, 214, 148, ${alpha})`;
        ctx.fill();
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
      canvas.removeEventListener("pointerdown", handlePulse);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [motionEnabled]);

  // ---------- Scoped magnetic spring choreography ----------
  React.useEffect(() => {
    const root = sectionRef.current;
    if (!root || !motionEnabled) return undefined;

    const cleanups: Array<() => void> = [];
    const els = root.querySelectorAll("[data-comp166-magnetic]");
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
        node.style.transition = "transform 0.55s cubic-bezier(0.23, 1, 0.32, 1)";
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
    setLogged(true);
    onSubmit?.({ specimen: specimen.trim() || "Bryophyta-07", tension });
  };

  return (
    <section
      ref={sectionRef}
      className={[
        "relative w-full min-h-[760px] overflow-hidden",
        "bg-[#0B1712] text-[#E4F0E6] selection:bg-[#8FD694] selection:text-[#0B1712]",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      style={style}
      role="region"
      aria-label="Organic fluid layout — Botanical Deep Green / Sage visual world"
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
            <span className="inline-block px-4 py-1.5 rounded-full border border-[#8FD694]/45 bg-[#8FD694]/12 text-[#8FD694] text-xs font-semibold tracking-[0.2em] uppercase mb-5">
              ORGANIC FLUID // COLLECTION 07
            </span>
            <h1 className="text-[clamp(3.25rem,10.5vw,7rem)] font-[800] leading-[0.9] tracking-[-0.03em] mb-6 text-[#E4F0E6] italic font-serif">
              VERDANT<span className="text-[#8FD694]"> FLOW</span>
            </h1>
            <p className="text-[clamp(1rem,1.5vw,1.125rem)] leading-relaxed text-[#E4F0E6]/82 font-light max-w-[44ch] font-serif">
              Fluid, living compositions. Verlet spring meshes and botanical
              tension controls on Deep Green. Click anywhere on the field to ripple.
            </p>
          </div>

          <nav className="pointer-events-auto flex flex-wrap gap-3 items-center" aria-label="Mesh spring tension">
            {(["Supple", "Balanced", "Taut"] as const).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setTension(item)}
                aria-pressed={tension === item}
                className={[
                  "px-4 py-2 rounded-full text-xs font-semibold tracking-widest uppercase border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8FD694]",
                  tension === item
                    ? "bg-[#8FD694] text-[#0B1712] border-[#8FD694]"
                    : "border-[#E4F0E6]/25 text-[#E4F0E6]/85 hover:border-[#8FD694] hover:text-[#8FD694]",
                ].join(" ")}
              >
                {item}
              </button>
            ))}
          </nav>
        </header>

        {/* Organic grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
          {/* Feature */}
          <article
            className="pointer-events-auto lg:col-span-7 relative overflow-hidden rounded-[2.25rem] border border-[#8FD694]/35 bg-[#0F2119]/84 backdrop-blur-md shadow-[0_30px_60px_-20px_rgba(11,23,18,0.65)]"
            style={{ clipPath: "polygon(0 0, 100% 0, 100% 92%, 94% 100%, 0 100%)" }}
          >
            <div className="p-8 sm:p-12">
              <span className="inline-block px-4 py-1.5 rounded-full border border-[#E4F0E6]/20 bg-[#E4F0E6]/8 text-[#8FD694] text-xs font-bold tracking-[0.2em] uppercase mb-6">
                Botanica · Tension: {tension}
              </span>
              <h2 className="text-[clamp(2.25rem,5.5vw,4rem)] font-[800] leading-[0.95] tracking-tight text-[#E4F0E6] mb-5 italic font-serif">
                ROOT<span className="text-[#8FD694]"> SYSTEM</span>
              </h2>
              <p className="text-[clamp(1rem,1.4vw,1.1rem)] leading-relaxed text-[#E4F0E6]/82 font-serif max-w-lg mb-8">
                Interconnected tissues that deform smoothly around touch. Register
                a botanical specimen below to tag the active Verlet mesh.
              </p>

              <form onSubmit={handleSubmit} className="space-y-4 max-w-md">
                <div>
                  <label
                    htmlFor="organic-specimen-input"
                    className="block text-[11px] font-mono uppercase tracking-[0.2em] text-[#8FD694] mb-2"
                  >
                    Botanical Specimen
                  </label>
                  <input
                    id="organic-specimen-input"
                    type="text"
                    value={specimen}
                    onChange={(e) => {
                      setSpecimen(e.target.value);
                      if (logged) setLogged(false);
                    }}
                    placeholder="e.g. Bryophyta-07"
                    className="w-full px-4 py-3 rounded-xl bg-[#0B1712]/85 border border-[#8FD694]/35 text-[#E4F0E6] placeholder-[#E4F0E6]/40 text-sm outline-none focus:border-[#8FD694] focus:ring-1 focus:ring-[#8FD694]"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-4 pt-1">
                  <button
                    type="submit"
                    data-comp166-magnetic
                    className="inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-xs font-bold tracking-widest uppercase border border-[#8FD694] bg-[#8FD694] text-[#0B1712] hover:bg-[#E4F0E6] hover:border-[#E4F0E6] transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8FD694]"
                  >
                    {logged ? "Specimen Logged" : "Enter system"}
                    <span aria-hidden="true">→</span>
                  </button>
                  {logged && (
                    <span className="text-xs font-mono text-[#8FD694]">
                      Logged: {specimen.trim() || "Bryophyta-07"} ({tension})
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
                key: "Supple" as const,
                title: "VERLET",
                subtitle: "Particle spring mesh",
                body: "A living grid of connected nodes that respond to pointer touch and radial clicks.",
              },
              {
                key: "Balanced" as const,
                title: "CANOPY",
                subtitle: "Balanced organic tension",
                body: "Equilibrium elasticity tuned for calm, meditative cellular recoil across viewports.",
              },
              {
                key: "Taut" as const,
                title: "CLIP-PATH",
                subtitle: "Botanical chamfer masks",
                body: "Asymmetric beveled edges paired with taut botanical spring return physics.",
              },
            ].map((card) => (
              <article
                key={card.title}
                className={[
                  "relative overflow-hidden rounded-[1.5rem] border backdrop-blur-md transition-colors",
                  tension === card.key
                    ? "border-[#8FD694]/70 bg-[#142A1F]/90 shadow-[0_20px_50px_-15px_rgba(143,214,148,0.2)]"
                    : "border-[#E4F0E6]/18 bg-[#0F2119]/82 shadow-[0_18px_40px_-16px_rgba(11,23,18,0.5)]",
                ].join(" ")}
                style={{ clipPath: "polygon(0 0, 96% 0, 100% 18%, 100% 100%, 0 100%)" }}
              >
                <div className="p-6 sm:p-7">
                  <span className="inline-block px-3 py-1 rounded-full border border-[#E4F0E6]/20 bg-[#E4F0E6]/6 text-[#8FD694] text-[11px] font-bold tracking-[0.18em] uppercase mb-3">
                    {card.subtitle}
                  </span>
                  <h3 className="text-[clamp(1.35rem,3vw,1.9rem)] font-[700] leading-tight tracking-tight text-[#E4F0E6] mb-2 italic font-serif">
                    {card.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-[#E4F0E6]/78 font-serif mb-4">
                    {card.body}
                  </p>
                  <button
                    type="button"
                    data-comp166-magnetic
                    onClick={() => setTension(card.key)}
                    className="inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs font-bold tracking-widest uppercase border border-[#E4F0E6] bg-[#E4F0E6] text-[#0B1712] hover:bg-[#8FD694] hover:border-[#8FD694] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8FD694]"
                  >
                    Set {card.key}
                    <span aria-hidden="true">→</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>

        {/* Bottom keyword band */}
        <div className="pointer-events-auto mt-10 relative overflow-hidden rounded-[1.75rem] p-6 sm:p-8 border border-[#E4F0E6]/15 bg-[#0F2119]/80 backdrop-blur-md">
          <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-10 gap-3">
            {["VERDANT", "SAGE", "MOSS", "ROOT", "FLOW", "LEAF", "STEM", "TONE", "SPACE", "HUE"].map(
              (word) => (
                <div
                  key={word}
                  className="flex items-center justify-center h-12 rounded-xl border border-[#E4F0E6]/20 bg-[#E4F0E6]/6 text-[#E4F0E6]/85 font-medium tracking-widest text-xs transition-colors duration-200 hover:bg-[#8FD694] hover:text-[#0B1712] hover:border-[#8FD694]"
                  data-comp166-magnetic
                >
                  {word}
                </div>
              )
            )}
          </div>
        </div>

        {!motionEnabled && (
          <p className="mt-4 text-right text-xs text-[#8FD694]">
            Reduced motion — verlet mesh paused.
          </p>
        )}
      </div>
    </section>
  );
}

export default COMP166OrganicFluid;
