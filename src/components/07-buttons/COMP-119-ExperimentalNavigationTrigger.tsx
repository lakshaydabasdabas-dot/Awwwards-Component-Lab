import { useCallback, useEffect, useRef, useState } from "react";
import { useReducedMotion } from "../../motion/useReducedMotion";

// Mineral Stone / Burnt Orange experimental navigation world (#EAE8E3 / #C85A32)
const BURNT = "#C85A32";
const DEEP = "#4B3F3A";
const MUTED = "#9B8B7E";

export interface COMP119ExperimentalNavigationTriggerProps {
  label?: string;
  onClick?: () => void;
  size?: "sm" | "md" | "lg";
  disabled?: boolean;
  menuOpen?: boolean;
}

// <----INSERT YOUR NAV LINKS----->
const NAV_WAYPOINTS = [
  { id: "index", code: "01", label: "INDEX", coord: "AZ 014° · 1.2 AU" },
  { id: "archive", code: "02", label: "ARCHIVE", coord: "AZ 088° · 2.4 AU" },
  { id: "studio", code: "03", label: "STUDIO", coord: "AZ 162° · 0.9 AU" },
  { id: "labs", code: "04", label: "LABS", coord: "AZ 238° · 3.1 AU" },
  { id: "telemetry", code: "05", label: "TELEMETRY", coord: "AZ 312° · 1.8 AU" },
] as const;

interface OrbitNode {
  angle: number;
  speed: number;
  radiusRatio: number;
  dotR: number;
}

/**
 * COMP-119 — ExperimentalNavigationTrigger
 * Category: 07-buttons · Experimental orbital navigation
 *
 * Full-stage Mineral Stone / Burnt Orange navigation showcase with an unoccluded
 * Canvas 2D radar sweep + orbital vector constellation and open-by-default
 * asymmetric waypoint triggers (respecting controlled `menuOpen` when passed).
 */
// <----INSERT YOUR BUTTON / CTA DESIGN----->
export function COMP_119_ExperimentalNavigationTrigger({
  label = "NAVIGATE",
  onClick,
  size = "md",
  disabled = false,
  menuOpen,
}: COMP119ExperimentalNavigationTriggerProps = {}) {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hoveredRef = useRef(false);
  const activeRef = useRef(false);
  const openRef = useRef(menuOpen ?? true);
  const pointerRef = useRef({ x: 0.5, y: 0.5 });
  const reduced = useReducedMotion();
  const reducedRef = useRef(reduced);

  const [isOpen, setIsOpen] = useState<boolean>(menuOpen ?? true);
  const [hovered, setHovered] = useState(false);
  const [active, setActive] = useState(false);
  const [selectedWaypoint, setSelectedWaypoint] = useState<(typeof NAV_WAYPOINTS)[number]>(NAV_WAYPOINTS[0]);

  useEffect(() => {
    reducedRef.current = reduced;
  }, [reduced]);

  useEffect(() => {
    if (menuOpen !== undefined) {
      setIsOpen(menuOpen);
      openRef.current = menuOpen;
    }
  }, [menuOpen]);

  useEffect(() => {
    openRef.current = isOpen;
  }, [isOpen]);

  const sizeMap = {
    sm: { w: 184, h: 102 },
    md: { w: 232, h: 124 },
    lg: { w: 280, h: 148 },
  };
  const triggerBox = sizeMap[size];

  // Single unoccluded JSX <canvas> initialized once per mount.
  useEffect(() => {
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    if (!section || !canvas) return;
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let disposed = false;
    let rafId = 0;
    let width = Math.max(360, section.clientWidth);
    let height = Math.max(480, section.clientHeight);
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const orbits: OrbitNode[] = [
      { angle: 0.4, speed: 0.34, radiusRatio: 0.24, dotR: 6 },
      { angle: 1.7, speed: -0.26, radiusRatio: 0.34, dotR: 8 },
      { angle: 2.9, speed: 0.42, radiusRatio: 0.19, dotR: 5 },
      { angle: 4.1, speed: -0.31, radiusRatio: 0.41, dotR: 7 },
      { angle: 5.3, speed: 0.28, radiusRatio: 0.30, dotR: 6 },
    ];

    const resize = () => {
      if (!section || !canvas) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(360, section.clientWidth);
      height = Math.max(480, section.clientHeight);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
    ro?.observe(section);
    window.addEventListener("resize", resize);

    let last = performance.now();
    let elapsed = 0;
    const draw = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, (now - last) * 0.001);
      last = now;
      if (!reducedRef.current) elapsed += dt;

      ctx.clearRect(0, 0, width, height);

      const cx = width * 0.5 + (pointerRef.current.x - 0.5) * 18;
      const cy = height * 0.5 + (pointerRef.current.y - 0.5) * 14;
      const maxR = Math.min(width, height) * 0.44;

      // Concentric dashed orbital compass rings
      ctx.save();
      ctx.setLineDash([5, 7]);
      ctx.lineWidth = 1;
      for (const ratio of [0.46, 0.72, 0.98]) {
        ctx.strokeStyle = openRef.current ? "rgba(200, 90, 50, 0.24)" : "rgba(155, 139, 126, 0.22)";
        ctx.beginPath();
        ctx.arc(cx, cy, maxR * ratio, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();

      // Magnetic radar sweep wedge
      const sweep = elapsed * (openRef.current ? 0.95 : 0.45);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, maxR * 0.98, sweep - 0.48, sweep);
      ctx.closePath();
      ctx.fillStyle = hoveredRef.current ? "rgba(200, 90, 50, 0.14)" : "rgba(200, 90, 50, 0.08)";
      ctx.fill();

      ctx.strokeStyle = "rgba(200, 90, 50, 0.48)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(sweep) * maxR * 0.98, Math.sin(sweep) * maxR * 0.98);
      ctx.stroke();

      // Compute orbital coordinates
      const speedMult = (hoveredRef.current ? 1.65 : 1) * (activeRef.current ? 2.2 : 1) * (openRef.current ? 1.25 : 0.75);
      const pts = orbits.map((o) => {
        if (!reducedRef.current) o.angle += o.speed * speedMult * dt;
        const r = Math.min(width, height) * o.radiusRatio;
        return {
          x: Math.cos(o.angle) * r,
          y: Math.sin(o.angle) * r,
          dotR: o.dotR,
        };
      });

      // Chords between orbital waypoints
      ctx.strokeStyle = "rgba(200, 90, 50, 0.22)";
      ctx.lineWidth = 1.1;
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i];
        const b = pts[(i + 1) % pts.length];
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }

      // Navigation spokes & crisp orbital nodes
      for (const p of pts) {
        ctx.strokeStyle = "rgba(75, 63, 58, 0.2)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();

        ctx.fillStyle = "rgba(200, 90, 50, 0.16)";
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.dotR * 2.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = hoveredRef.current ? "#E06D44" : BURNT;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.dotR, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      if (!reducedRef.current) {
        rafId = requestAnimationFrame(draw);
      }
    };
    rafId = requestAnimationFrame(draw);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener("resize", resize);
    };
  }, [reduced]);

  const toggleMenu = useCallback(() => {
    if (disabled) return;
    setIsOpen((prev) => !prev);
    onClick?.();
  }, [disabled, onClick]);

  return (
    <section
      ref={sectionRef}
      onPointerMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        pointerRef.current = {
          x: (e.clientX - rect.left) / Math.max(1, rect.width),
          y: (e.clientY - rect.top) / Math.max(1, rect.height),
        };
      }}
      className="relative w-full min-h-[680px] rounded-[2rem] overflow-hidden border border-[#C9BEAB] bg-[#EAE8E3] text-[#4B3F3A] px-8 py-10 md:px-14 md:py-12 flex flex-col justify-between"
      data-component="COMP-119"
      role="region"
      aria-label="Experimental orbital navigation trigger studio"
    >
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full z-0 block" />

      <header className="relative z-10 pointer-events-none flex flex-wrap items-center justify-between gap-4 border-b border-[#4B3F3A]/15 pb-5">
        <div className="flex items-center gap-3">
          <span className="h-2.5 w-2.5 rounded-full bg-[#C85A32]" aria-hidden="true" />
          <span className="font-mono text-xs font-bold uppercase tracking-[0.22em] text-[#9A4223]">
            COMP-119 · EXPERIMENTAL NAVIGATION
          </span>
        </div>

        <span className="font-mono text-xs uppercase tracking-wider text-[#4B3F3A]">
          ARRAY: {isOpen ? "OPEN" : "DOCKED"} · {selectedWaypoint.label}
        </span>
      </header>

      <div className="relative z-10 pointer-events-none my-auto py-6 grid grid-cols-1 md:grid-cols-3 items-center gap-6">
        {/* Left Orbital Waypoint Column */}
        <div
          role="menu"
          aria-label="Primary orbital routes"
          className="pointer-events-auto flex flex-col items-center md:items-end gap-4 transition-all duration-200"
          style={{
            opacity: isOpen ? 1 : 0.25,
            transform: isOpen ? "translateX(0)" : "translateX(12px)",
          }}
        >
          {NAV_WAYPOINTS.slice(0, 2).map((wp) => {
            const isSel = selectedWaypoint.id === wp.id;
            return (
              <button
                key={wp.id}
                type="button"
                role="menuitem"
                disabled={!isOpen || disabled}
                onClick={() => setSelectedWaypoint(wp)}
                className="inline-flex items-center gap-3 rounded-full border px-4 py-2 font-mono text-xs font-bold uppercase tracking-wider shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C85A32]"
                style={{
                  borderColor: isSel ? BURNT : "rgba(75,63,58,0.28)",
                  backgroundColor: isSel ? BURNT : "rgba(245,243,238,0.92)",
                  color: isSel ? "#FFFDF7" : DEEP,
                }}
              >
                <span className="opacity-70">{wp.code}</span>
                <span>{wp.label}</span>
              </button>
            );
          })}
        </div>

        {/* Center Orbital Trigger Core */}
        <div className="flex justify-center">
          <div
            data-preview-ready="true"
            role="button"
            tabIndex={disabled ? -1 : 0}
            aria-label={label}
            aria-disabled={disabled || undefined}
            aria-pressed={active || undefined}
            aria-haspopup="menu"
            aria-expanded={isOpen}
            onPointerEnter={() => {
              hoveredRef.current = true;
              setHovered(true);
            }}
            onPointerLeave={() => {
              hoveredRef.current = false;
              activeRef.current = false;
              setHovered(false);
              setActive(false);
            }}
            onPointerDown={() => {
              if (disabled) return;
              activeRef.current = true;
              setActive(true);
            }}
            onPointerUp={() => {
              activeRef.current = false;
              setActive(false);
            }}
            onClick={(e) => {
              e.preventDefault();
              toggleMenu();
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                toggleMenu();
              }
            }}
            className="pointer-events-auto relative inline-flex flex-col items-center justify-center gap-1.5 rounded-[28px] border-2 border-[#9B8B7E] bg-[#EAE8E3]/92 backdrop-blur-sm px-8 select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C85A32]"
            style={{
              minWidth: triggerBox.w,
              height: triggerBox.h,
              cursor: disabled ? "not-allowed" : "pointer",
              transition: reduced ? "none" : "transform 0.2s cubic-bezier(0.4, 0, 0.2, 1), box-shadow 0.2s ease, border-color 0.2s ease",
              transform: active ? "scale(0.96)" : hovered ? "scale(1.03) rotate(1deg)" : "scale(1)",
              borderColor: hovered || isOpen ? BURNT : MUTED,
              boxShadow: hovered
                ? "0 0 0 2px rgba(200,90,50,0.35), 0 24px 48px -12px rgba(75,63,58,0.22)"
                : "0 20px 42px -12px rgba(75,63,58,0.18)",
            }}
          >
            <span className="pointer-events-none font-mono text-[10px] tracking-[0.2em] uppercase text-[#9A4223]">
              {isOpen ? "COLLAPSE RADAR" : "EXPAND RADAR"}
            </span>
            <span
              className="pointer-events-none font-mono text-sm md:text-base font-bold uppercase tracking-[0.18em]"
              style={{ color: disabled ? MUTED : DEEP }}
            >
              {label}
            </span>
          </div>
        </div>

        {/* Right Orbital Waypoint Column */}
        <div
          role="menu"
          aria-label="Secondary orbital routes"
          className="pointer-events-auto flex flex-col items-center md:items-start gap-4 transition-all duration-200"
          style={{
            opacity: isOpen ? 1 : 0.25,
            transform: isOpen ? "translateX(0)" : "translateX(-12px)",
          }}
        >
          {NAV_WAYPOINTS.slice(2).map((wp) => {
            const isSel = selectedWaypoint.id === wp.id;
            return (
              <button
                key={wp.id}
                type="button"
                role="menuitem"
                disabled={!isOpen || disabled}
                onClick={() => setSelectedWaypoint(wp)}
                className="inline-flex items-center gap-3 rounded-full border px-4 py-2 font-mono text-xs font-bold uppercase tracking-wider shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C85A32]"
                style={{
                  borderColor: isSel ? BURNT : "rgba(75,63,58,0.28)",
                  backgroundColor: isSel ? BURNT : "rgba(245,243,238,0.92)",
                  color: isSel ? "#FFFDF7" : DEEP,
                }}
              >
                <span className="opacity-70">{wp.code}</span>
                <span>{wp.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <footer className="relative z-10 pointer-events-none border-t border-[#4B3F3A]/15 pt-5 flex flex-wrap items-center justify-between gap-4 text-xs font-mono text-[#5C4D44]">
        <span>Orbital radar sweep · magnetic navigation chords</span>
        <span className="font-bold text-[#9A4223] tabular-nums">
          VECTOR: {selectedWaypoint.coord}
        </span>
      </footer>
    </section>
  );
}

export default COMP_119_ExperimentalNavigationTrigger;
