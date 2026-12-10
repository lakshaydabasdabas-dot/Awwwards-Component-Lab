import * as React from "react";

interface COMP067Props {
  title?: string;
  body?: string;
  accent?: string;
  className?: string;
}

// <----INSERT YOUR CARD DESIGN----->
const NOISE_SEEDS = [
  { label: "OCTAVE 06", seed: 9, scale: 18, freq: "0.025 0.025" },
  { label: "TURBULENT 12", seed: 24, scale: 32, freq: "0.045 0.025" },
  { label: "OVERDRIVE", seed: 42, scale: 44, freq: "0.065 0.05" },
];

/**
 * COMP-067 MaximalistCard — Swiss Ivory / Vermilion (#F5F3EE / #FF3B00)
 * Maximalist visual systems: bold SVG <filter> feTurbulence + feDisplacementMap
 * decorative frame distortion, ornate multi-border layering, radial glow fields,
 * interactive turbulence seed switcher, variable-width clamp typography, magnetic
 * hover tilt, prefers-reduced-motion safe, full ARIA, standalone zero-props.
 */
// <----INSERT YOUR CARD DESIGN----->
export function COMP067MaximalistCard({
  title = "MAXIMALIST VISUAL SYSTEM",
  body = "Ornate layers, clashing gradients, and procedural texture collide in a museum-grade maximalist container that rejects minimalist orthodoxy.",
  accent = "#FF3B00",
  className = "",
}: COMP067Props): React.ReactElement {
  const [prefersReducedMotion, setPrefersReducedMotion] = React.useState(false);
  const [hovered, setHovered] = React.useState(false);
  const [seedIndex, setSeedIndex] = React.useState(0);
  const [tilt, setTilt] = React.useState({ x: 0, y: 0 });

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPrefersReducedMotion(mql.matches);
    const onChange = () => setPrefersReducedMotion(mql.matches);
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);

  const currentSeed = NOISE_SEEDS[seedIndex];

  const handlePointerMove = React.useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      if (prefersReducedMotion) return;
      const rect = e.currentTarget.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      setTilt({ x: nx * 6, y: ny * -6 });
    },
    [prefersReducedMotion]
  );

  const cardTransform =
    hovered && !prefersReducedMotion
      ? `perspective(1000px) rotateX(${tilt.y}deg) rotateY(${tilt.x}deg) scale(1.015)`
      : "none";

  return (
    <section
      className={
        "relative min-h-[680px] md:min-h-screen w-full flex items-center justify-center bg-[#F5F3EE] p-4 sm:p-8 md:p-12 overflow-hidden " +
        className
      }
      style={{ ["--accent" as string]: accent }}
      role="region"
      aria-label="Maximalist visual system card"
    >
      {/* Procedural turbulence texture backdrop + layered radial glow */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none" aria-hidden="true">
        <svg
          width="100%"
          height="100%"
          viewBox="0 0 1440 900"
          preserveAspectRatio="none"
        >
          <defs>
            <filter id="maxTexture067" x="0%" y="0%" width="100%" height="100%">
              <feTurbulence
                type="fractalNoise"
                baseFrequency={currentSeed.freq}
                numOctaves="5"
                seed={currentSeed.seed}
                result="noise"
              />
              <feColorMatrix
                in="noise"
                type="matrix"
                values="0.65 0 0 0 0.06  0 0.42 0 0 0.02  0 0 0.3 0 0  0 0 0 0.72 0"
                result="tinted"
              />
              <feComposite in="tinted" in2="SourceGraphic" operator="over" />
            </filter>
            <filter id="maxDisplace067" x="-20%" y="-20%" width="140%" height="140%">
              <feTurbulence
                type="turbulence"
                baseFrequency={currentSeed.freq}
                numOctaves="3"
                seed={currentSeed.seed}
                result="dispNoise"
              />
              <feDisplacementMap
                in="SourceGraphic"
                in2="dispNoise"
                scale={prefersReducedMotion ? 0 : currentSeed.scale}
                xChannelSelector="R"
                yChannelSelector="G"
              />
            </filter>
          </defs>
          <rect width="100%" height="100%" fill="#F5F3EE" filter="url(#maxTexture067)" />
        </svg>

        <div
          className="absolute -top-44 -left-44 w-[680px] h-[680px] rounded-full blur-[150px]"
          style={{ backgroundColor: accent, opacity: 0.34 }}
        />
        <div
          className="absolute -bottom-44 -right-44 w-[680px] h-[680px] rounded-full blur-[150px]"
          style={{ backgroundColor: "#8B2635", opacity: 0.28 }}
        />
      </div>

      {/* Maximalist card container */}
      <article
        onPointerEnter={() => setHovered(true)}
        onPointerMove={handlePointerMove}
        onPointerLeave={() => {
          setHovered(false);
          setTilt({ x: 0, y: 0 });
        }}
        className="relative z-10 w-full max-w-[780px] p-7 sm:p-10 md:p-12 rounded-[36px] bg-white/95 backdrop-blur-2xl border-4 border-[#FF3B00] shadow-[0_50px_130px_-28px_rgba(255,59,0,0.38)]"
        style={{
          transform: cardTransform,
          transition: prefersReducedMotion ? "none" : "transform 0.35s cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        {/* Displaced decorative geometric crest (keeps typography razor-sharp!) */}
        <svg
          className="absolute top-6 right-6 w-24 sm:w-28 h-24 sm:h-28 pointer-events-none opacity-85"
          viewBox="0 0 120 120"
          aria-hidden="true"
        >
          <g filter={!prefersReducedMotion ? "url(#maxDisplace067)" : undefined}>
            <circle cx="60" cy="60" r="42" fill="none" stroke={accent} strokeWidth="4" strokeDasharray="8 5" />
            <polygon points="60,16 98,60 60,104 22,60" fill="none" stroke="#8B2635" strokeWidth="3" />
            <circle cx="60" cy="60" r="14" fill={accent} opacity="0.25" />
          </g>
        </svg>

        {/* Top header bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-7 pr-20 sm:pr-24">
          <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-[#FF3B00] text-[0.72rem] font-black tracking-widest text-white uppercase shadow-[0_6px_20px_rgba(255,59,0,0.45)]">
            <span className="w-2 h-2 rounded-full bg-white" aria-hidden="true" />
            ACTIVE SYSTEM
          </div>
          <span className="text-[0.72rem] font-mono font-bold tracking-[0.22em] text-[#8B2635] uppercase">
            {currentSeed.label}
          </span>
        </div>

        {/* Category label */}
        <div className="flex items-center gap-3 mb-5">
          <span className="w-1.5 h-5 bg-[#FF3B00] rounded-full" aria-hidden="true" />
          <span className="text-[0.78rem] font-black tracking-[0.34em] uppercase text-[#D63200]">
            04 · Cards · Maximalist Visual Systems
          </span>
        </div>

        {/* Title */}
        <h1
          className="font-black tracking-tighter text-[#111813] leading-[0.96] mb-5"
          style={{ fontSize: "clamp(2.4rem, 5vw + 1rem, 4.4rem)" }}
        >
          {title}
        </h1>

        {/* Body */}
        <p className="text-[clamp(0.95rem,0.9rem+0.4vw,1.18rem)] leading-relaxed text-[#4E473D] max-w-[60ch] mb-8">
          {body}
        </p>

        {/* Ornate triple-border spec frame */}
        <div className="relative p-[4px] bg-gradient-to-br from-[#FF3B00] via-[#F5F3EE] to-[#B91C00] rounded-[28px]">
          <div className="relative bg-white rounded-[24px] border-2 border-[#FF3B00]/35 p-6 sm:p-7">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5">
              {[
                { label: "TEXTURE", value: `NOISE · ${currentSeed.label}` },
                { label: "DISPLACE", value: `SCALE · ${currentSeed.scale}PX` },
                {
                  label: "SATURATION",
                  value: hovered ? "MAX · 120%" : "FULL · 100%",
                },
              ].map((item) => (
                <div key={item.label} className="pt-2.5 border-t-2 border-[#F5F3EE]">
                  <span className="block text-[0.7rem] font-black tracking-wider text-[#D63200] uppercase">
                    {item.label}
                  </span>
                  <span className="block text-sm sm:text-base font-black text-[#111813] mt-0.5">
                    {item.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Interactive layer controls + non-overlapping seal */}
        <div className="mt-7 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Turbulence intensity preset">
            {NOISE_SEEDS.map((preset, idx) => {
              const active = idx === seedIndex;
              return (
                <button
                  key={preset.label}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSeedIndex(idx)}
                  className={`px-3.5 py-1.5 rounded-full text-[0.7rem] font-black tracking-[0.16em] uppercase border-2 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111813] ${
                    active
                      ? "bg-[#FF3B00] text-white border-[#FF3B00]"
                      : "bg-[#F5F3EE] text-[#111813] border-[#FF3B00]/40 hover:border-[#FF3B00]"
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          <div
            className="w-14 h-14 sm:w-16 sm:h-16 rounded-full border-4 border-[#FF3B00] bg-[#F5F3EE] flex items-center justify-center text-[0.65rem] font-black tracking-tight text-[#FF3B00] uppercase rotate-[-12deg] shadow-[0_8px_20px_rgba(255,59,0,0.3)]"
            aria-hidden="true"
          >
            M·X·I·M
          </div>
        </div>

        {/* Bottom accent rail */}
        <div
          className="mt-7 h-2 w-full bg-gradient-to-r from-[#FF3B00] via-[#F5F3EE] to-[#FF3B00] rounded-full opacity-85"
          aria-hidden="true"
        />
      </article>
    </section>
  );
}

export default COMP067MaximalistCard;
