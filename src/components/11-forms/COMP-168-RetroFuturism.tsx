import * as React from "react";

/**
 * COMP-168 | Retro-Futurism — "Cyber Phosphor / Terminal Amber"
 * Museum-grade retro-futurism interface (Teenage Engineering / Active Theory caliber).
 *
 * Visual world: Cyber Phosphor (#0AFFEA) / Terminal Amber (#FFB900) / Deep Terminal (#05070A).
 * Techniques:
 *   • Canvas 2D CRT scanline + pointer-reactive phosphor sweep + glitch bursts
 *   • Dynamic telemetry glyph ticks along signal carrier waves
 *   • Rich clip-path masks on terminal cards
 *   • Magnetic spring choreography on interactive channels/buttons
 *   • Retro-futurist typography: monospace, blocky, high-contrast phosphor
 *   • Real prefers-reduced-motion, full keyboard ARIA, mobile 390px responsive
 * Zero-prop standalone mount — full interactive visuals mount at frame 0.
 */

export interface COMP168RetroFuturismProps {
  className?: string;
  style?: React.CSSProperties;
  reducedMotion?: boolean;
  onSubmit?: (data: { channel: string; carrier: string }) => void;
}

export function COMP168RetroFuturism(props: COMP168RetroFuturismProps = {}) {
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
  const manualGlitchRef = React.useRef(0);

  const [carrier, setCarrier] = React.useState<"Phosphor" | "Amber" | "Glitch">("Phosphor");
  const [channelCode, setChannelCode] = React.useState("");
  const [locked, setLocked] = React.useState(false);

  const carrierRef = React.useRef(carrier);
  carrierRef.current = carrier;

  // ---------- Canvas 2D CRT phosphor + scanline simulation ----------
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

    const lineCount = motionEnabled ? 18 : 8;
    const lines: { yFrac: number; offset: number; speed: number; amp: number }[] = [];
    for (let i = 0; i < lineCount; i++) {
      lines.push({
        yFrac: (i + 0.5) / lineCount,
        offset: i * 0.65,
        speed: 0.7 + (i % 4) * 0.35,
        amp: 12 + (i % 5) * 6,
      });
    }

    const glitchChars = "0123456789ABCDEF#@$%&*";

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
    let glitch = 0;
    const animate = () => {
      if (disposed) return;
      if (motionEnabled) {
        time += 0.016;
        if (manualGlitchRef.current > 0) {
          glitch = Math.max(glitch, manualGlitchRef.current);
          manualGlitchRef.current = 0;
        }
        if (Math.random() < 0.008 || carrierRef.current === "Glitch") {
          glitch = Math.max(glitch, carrierRef.current === "Glitch" ? 8 : 14);
        }
        if (glitch > 0) glitch = Math.max(0, glitch - 0.5);
      }

      ctx.fillStyle = "#05070A";
      ctx.fillRect(0, 0, width, height);

      // CRT horizontal scanlines (spaced at 6px for crisp clarity)
      ctx.strokeStyle = "rgba(10, 255, 234, 0.07)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i < height; i += 6) {
        ctx.moveTo(0, i + 0.5);
        ctx.lineTo(width, i + 0.5);
      }
      ctx.stroke();

      // Phosphor scanline sweep
      const sweepY = motionEnabled ? (time * 85) % height : height * 0.35;
      const sweepGrad = ctx.createLinearGradient(0, sweepY - 50, 0, sweepY + 50);
      const isAmber = carrierRef.current === "Amber";
      sweepGrad.addColorStop(0, "rgba(10, 255, 234, 0)");
      sweepGrad.addColorStop(0.5, isAmber ? "rgba(255, 185, 0, 0.2)" : "rgba(10, 255, 234, 0.2)");
      sweepGrad.addColorStop(1, "rgba(10, 255, 234, 0)");
      ctx.fillStyle = sweepGrad;
      ctx.fillRect(0, sweepY - 50, width, 100);

      // Pointer phosphor hotspot
      if (mouseRef.current.x >= 0) {
        const spot = ctx.createRadialGradient(
          mouseRef.current.x,
          mouseRef.current.y,
          0,
          mouseRef.current.x,
          mouseRef.current.y,
          200
        );
        spot.addColorStop(0, isAmber ? "rgba(255, 185, 0, 0.16)" : "rgba(10, 255, 234, 0.16)");
        spot.addColorStop(1, "rgba(5, 7, 10, 0)");
        ctx.fillStyle = spot;
        ctx.beginPath();
        ctx.arc(mouseRef.current.x, mouseRef.current.y, 200, 0, Math.PI * 2);
        ctx.fill();
      }

      // Oscillating signal carrier waves
      ctx.lineWidth = 1.25;
      lines.forEach((l, i) => {
        const baseY = l.yFrac * height;
        ctx.beginPath();
        ctx.strokeStyle =
          i % 3 === 0 || isAmber ? "rgba(255, 185, 0, 0.24)" : "rgba(10, 255, 234, 0.24)";
        for (let x = 0; x <= width; x += 24) {
          const pointerPull =
            mouseRef.current.x >= 0
              ? Math.max(0, 1 - Math.hypot(x - mouseRef.current.x, baseY - mouseRef.current.y) / 180) * 18
              : 0;
          const wave = Math.sin(time * l.speed + l.offset + x * 0.008) * l.amp * (glitch > 0 ? 1.5 : 1);
          const y = baseY + wave + pointerPull;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      });

      // Glitch blocks & telemetry glyph flashes
      if (glitch > 0 && motionEnabled) {
        ctx.font = "700 12px ui-monospace, monospace";
        for (let i = 0; i < 16; i++) {
          const gx = Math.random() * width;
          const gy = Math.random() * height;
          ctx.fillStyle = `rgba(255, 185, 0, ${0.12 + Math.random() * 0.22})`;
          ctx.fillRect(gx, gy, 24 + Math.random() * 50, 2 + Math.random() * 3);
          if (i % 3 === 0) {
            ctx.fillStyle = "rgba(10, 255, 234, 0.45)";
            ctx.fillText(glitchChars[i % glitchChars.length], gx, gy - 4);
          }
        }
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
    const els = root.querySelectorAll("[data-comp168-magnetic]");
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    manualGlitchRef.current = 18;
    setLocked(true);
    onSubmit?.({ channel: channelCode.trim() || "CH-08-ALPHA", carrier });
  };

  return (
    <section
      ref={sectionRef}
      className={[
        "relative w-full min-h-[760px] overflow-hidden",
        "bg-[#05070A] text-[#0AFFEA] selection:bg-[#FFB900] selection:text-[#05070A] font-mono",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      style={style}
      role="region"
      aria-label="Retro-futurism interface — Cyber Phosphor / Terminal Amber visual world"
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
            <span className="inline-block px-4 py-1.5 rounded-full border border-[#0AFFEA]/45 bg-[#0AFFEA]/10 text-[#0AFFEA] text-xs font-bold tracking-[0.2em] uppercase mb-5">
              RETRO-FUTURISM // TERMINAL 08
            </span>
            <h1 className="text-[clamp(2.75rem,8.5vw,5.75rem)] font-[900] leading-[0.92] tracking-[-0.03em] mb-5 text-[#0AFFEA]">
              SIGNAL<span className="text-[#FFB900]">_<wbr />LOSS</span>
            </h1>
            <p className="text-[clamp(0.95rem,1.4vw,1.1rem)] leading-relaxed text-[#9EFDF2]/85 max-w-[44ch]">
              Analog-digital hybrid interface. CRT phosphor sweeps, carrier
              harmonics, and terminal amber telemetry on Deep Terminal.
            </p>
          </div>

          <nav className="pointer-events-auto flex flex-wrap gap-3 items-center shrink-0" aria-label="Signal carrier mode">
            {(["Phosphor", "Amber", "Glitch"] as const).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => {
                  setCarrier(item);
                  if (item === "Glitch") manualGlitchRef.current = 18;
                }}
                aria-pressed={carrier === item}
                className={[
                  "px-4 py-2 rounded-full text-xs font-bold tracking-widest uppercase border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0AFFEA]",
                  carrier === item
                    ? item === "Amber"
                      ? "bg-[#FFB900] text-[#05070A] border-[#FFB900]"
                      : "bg-[#0AFFEA] text-[#05070A] border-[#0AFFEA]"
                    : "border-[#0AFFEA]/35 text-[#9EFDF2] hover:border-[#0AFFEA]",
                ].join(" ")}
              >
                {item}
              </button>
            ))}
          </nav>
        </header>

        {/* Retro grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
          {/* Feature */}
          <article
            className="pointer-events-auto lg:col-span-7 relative overflow-hidden rounded-[2rem] border border-[#0AFFEA]/35 bg-[#071115]/85 backdrop-blur-md shadow-[0_30px_65px_-20px_rgba(10,255,234,0.16)]"
            style={{ clipPath: "polygon(0 0, 100% 0, 100% 92%, 94% 100%, 0 100%)" }}
          >
            <div className="p-8 sm:p-12">
              <span className="inline-block px-4 py-1.5 rounded-full border border-[#0AFFEA]/30 bg-[#0AFFEA]/8 text-[#0AFFEA] text-xs font-bold tracking-[0.2em] uppercase mb-6">
                Channel · {carrier} Carrier
              </span>
              <h2 className="text-[clamp(1.9rem,4.5vw,3.4rem)] font-[900] leading-[0.95] tracking-tight text-[#0AFFEA] mb-5">
                TERMINAL<span className="text-[#FFB900]">_<wbr />PHOSPHOR</span>
              </h2>
              <p className="text-[clamp(0.95rem,1.4vw,1.05rem)] leading-relaxed text-[#9EFDF2]/85 max-w-lg mb-8">
                The signal breaks down and rebuilds in phosphor. Tune a carrier
                frequency identifier below to lock onto the live broadcast channel.
              </p>

              <form onSubmit={handleSubmit} className="space-y-4 max-w-md">
                <div>
                  <label
                    htmlFor="retro-channel-input"
                    className="block text-[11px] font-bold uppercase tracking-[0.2em] text-[#FFB900] mb-2"
                  >
                    Channel Frequency ID
                  </label>
                  <input
                    id="retro-channel-input"
                    type="text"
                    value={channelCode}
                    onChange={(e) => {
                      setChannelCode(e.target.value);
                      if (locked) setLocked(false);
                    }}
                    placeholder="e.g. CH-08-ALPHA"
                    className="w-full px-4 py-3 rounded-xl bg-[#05070A]/90 border border-[#0AFFEA]/40 text-[#0AFFEA] placeholder-[#0AFFEA]/40 text-sm outline-none focus:border-[#FFB900]"
                  />
                </div>
                <div className="flex flex-wrap gap-3 pt-1 items-center">
                  <button
                    type="submit"
                    data-comp168-magnetic
                    className="inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-xs font-bold tracking-widest uppercase border border-[#0AFFEA] bg-[#0AFFEA] text-[#05070A] hover:bg-[#FFB900] hover:border-[#FFB900] transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0AFFEA]"
                  >
                    {locked ? "Signal Locked" : "Enter channel"}
                    <span aria-hidden="true">→</span>
                  </button>
                  <button
                    type="button"
                    data-comp168-magnetic
                    onClick={() => {
                      manualGlitchRef.current = 20;
                    }}
                    className="inline-flex items-center gap-2 rounded-full px-6 py-3.5 text-xs font-bold tracking-widest uppercase border border-[#FFB900] bg-[#FFB900] text-[#05070A] hover:bg-[#0AFFEA] hover:border-[#0AFFEA] transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFB900]"
                  >
                    Pulse Burst
                    <span aria-hidden="true">→</span>
                  </button>
                </div>
                {locked && (
                  <p className="text-xs text-[#FFB900]">
                    LOCKED: {channelCode.trim() || "CH-08-ALPHA"} // {carrier.toUpperCase()}
                  </p>
                )}
              </form>
            </div>
          </article>

          {/* Side stack */}
          <div className="pointer-events-auto lg:col-span-5 flex flex-col gap-6">
            {[
              {
                key: "Phosphor" as const,
                title: "PHOSPHOR",
                subtitle: "CRT glow simulation",
                body: "Cyan phosphor scanlines and sweeping electron beam responding to cursor position.",
              },
              {
                key: "Amber" as const,
                title: "AMBER",
                subtitle: "Terminal amber carrier",
                body: "Warm vintage monochrome amber wave modulation across the broadcast grid.",
              },
              {
                key: "Glitch" as const,
                title: "GLITCH",
                subtitle: "Signal interference",
                body: "Triggered static interference bursts and telemetry hex artifacts.",
              },
            ].map((card) => (
              <article
                key={card.key}
                className={[
                  "relative overflow-hidden rounded-[1.5rem] border backdrop-blur-md transition-colors",
                  carrier === card.key
                    ? "border-[#FFB900]/75 bg-[#09161D]/90"
                    : "border-[#0AFFEA]/25 bg-[#071115]/82",
                ].join(" ")}
                style={{ clipPath: "polygon(0 0, 96% 0, 100% 18%, 100% 100%, 0 100%)" }}
              >
                <div className="p-6 sm:p-7">
                  <span className="inline-block px-3 py-1 rounded-full border border-[#0AFFEA]/25 bg-[#0AFFEA]/6 text-[#0AFFEA] text-[11px] font-bold tracking-[0.18em] uppercase mb-3">
                    {card.subtitle}
                  </span>
                  <h3 className="text-[clamp(1.35rem,3vw,1.9rem)] font-[800] leading-tight tracking-tight text-[#0AFFEA] mb-2">
                    {card.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-[#9EFDF2]/82 mb-4">
                    {card.body}
                  </p>
                  <button
                    type="button"
                    data-comp168-magnetic
                    onClick={() => {
                      setCarrier(card.key);
                      if (card.key === "Glitch") manualGlitchRef.current = 18;
                    }}
                    className="inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs font-bold tracking-widest uppercase border border-[#0AFFEA] bg-[#0AFFEA] text-[#05070A] hover:bg-[#FFB900] hover:border-[#FFB900] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0AFFEA]"
                  >
                    Tune {card.key}
                    <span aria-hidden="true">→</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>

        {/* Bottom keyword band */}
        <div className="pointer-events-auto mt-10 relative overflow-hidden rounded-[1.75rem] p-6 sm:p-8 border border-[#0AFFEA]/20 bg-[#071115]/85 backdrop-blur-md">
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
            {["SIGNAL", "PHOSPHOR", "TERMINAL", "AMBER", "NOISE", "CHANNEL", "GLITCH", "TONE", "EDGE", "FLUX", "VOID", "SYNC"].map(
              (word) => (
                <div
                  key={word}
                  className="flex items-center justify-center h-12 rounded-xl border border-[#0AFFEA]/25 bg-[#0AFFEA]/6 text-[#9EFDF2] font-bold tracking-widest text-xs transition-colors duration-200 hover:bg-[#0AFFEA] hover:text-[#05070A] hover:border-[#0AFFEA]"
                  data-comp168-magnetic
                >
                  {word}
                </div>
              )
            )}
          </div>
        </div>

        {!motionEnabled && (
          <p className="mt-4 text-right text-xs text-[#0AFFEA]">
            Reduced motion — CRT paused.
          </p>
        )}
      </div>
    </section>
  );
}

export default COMP168RetroFuturism;
