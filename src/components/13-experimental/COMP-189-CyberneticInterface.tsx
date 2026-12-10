import * as React from "react";
import { useRef, useEffect, useState, useCallback } from "react";

/**
 * COMP-189 — Cybernetic Interface
 * World: Obsidian Indigo #06070A / Mercury #6366F1
 *
 * Cybernetic neural telemetry interface on Canvas 2D:
 *  - Pre-baked glow sprite for high-FPS metaball nodes
 *  - Concentric radar calibration rings + synapse arc web
 *  - Pointer repulsion + click-to-ping shockwave
 *  - Clean edge-framed HUD telemetry with readable WCAG contrast
 */

export interface COMP_189_CyberneticInterfaceProps {
  className?: string;
  particleCount?: number;
  glowIntensity?: number;
}

type CyberMode = "orbit" | "lattice";

export function COMP_189_CyberneticInterface(
  props: COMP_189_CyberneticInterfaceProps = {}
) {
  // <----INSERT YOUR CUSTOM CONTENT / INPUT----->
  const { className = "", particleCount = 24, glowIntensity = 1 } = props;

  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);
  const mouseRef = useRef({ x: 0, y: 0, active: false });
  const shockRef = useRef(0);

  const [mode, setMode] = useState<CyberMode>("orbit");
  const modeRef = useRef<CyberMode>("orbit");
  const [pingCount, setPingCount] = useState(0);

  modeRef.current = mode;

  const triggerPing = useCallback(() => {
    shockRef.current = 1;
    setPingCount((c) => c + 1);
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let disposed = false;
    const motionReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    let width = Math.max(1, container.clientWidth || 720);
    let height = Math.max(1, container.clientHeight || 640);

    // Pre-bake reusable mercury glow sprite and center aura sprite
    const sprite = document.createElement("canvas");
    sprite.width = 64;
    sprite.height = 64;
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const sctx = sprite.getContext("2d");
    if (sctx) {
      const g = sctx.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, "rgba(165, 180, 252, 0.95)");
      g.addColorStop(0.35, "rgba(99, 102, 241, 0.55)");
      g.addColorStop(1, "rgba(99, 102, 241, 0)");
      sctx.fillStyle = g;
      sctx.fillRect(0, 0, 64, 64);
    }

    const auraSprite = document.createElement("canvas");
    auraSprite.width = 256;
    auraSprite.height = 256;
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const actx = auraSprite.getContext("2d");
    if (actx) {
      const g = actx.createRadialGradient(128, 128, 0, 128, 128, 128);
      g.addColorStop(0, `rgba(99, 102, 241, ${0.22 * glowIntensity})`);
      g.addColorStop(1, "rgba(6, 7, 10, 0)");
      actx.fillStyle = g;
      actx.fillRect(0, 0, 256, 256);
    }

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, container.clientWidth || 720);
      height = Math.max(1, container.clientHeight || 640);
      canvas.width = Math.ceil(width * dpr);
      canvas.height = Math.ceil(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    interface Node {
      x: number;
      y: number;
      vx: number;
      vy: number;
      radius: number;
      angle: number;
      orbitSpeed: number;
      ringFactor: number;
    }

    const nodes: Node[] = Array.from({ length: particleCount }, (_, i) => {
      const angle = (i / Math.max(1, particleCount)) * Math.PI * 2;
      const ringFactor = 0.55 + (i % 3) * 0.24;
      const baseR = Math.min(width, height) * 0.28 * ringFactor;
      return {
        x: width * 0.5 + Math.cos(angle) * baseR,
        y: height * 0.5 + Math.sin(angle) * baseR,
        vx: 0,
        vy: 0,
        radius: 5 + (i % 4) * 2,
        angle,
        orbitSpeed: (i % 2 === 0 ? 1 : -1) * (0.004 + (i % 5) * 0.0015),
        ringFactor,
      };
    });

    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      mouseRef.current.x = e.clientX - rect.left;
      mouseRef.current.y = e.clientY - rect.top;
      mouseRef.current.active = true;
    };

    const onPointerLeave = () => {
      mouseRef.current.active = false;
    };

    container.addEventListener("pointermove", onPointerMove);
    container.addEventListener("pointerleave", onPointerLeave);

    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => {
      resize();
      if (motionReduced) renderFrame();
    }) : null;
    ro?.observe(container);
    window.addEventListener("resize", resize);

    let t = 0;

    const renderFrame = () => {
      if (disposed) return;
      const cx = width * 0.5;
      const cy = height * 0.5;
      const maxR = Math.min(width, height) * 0.31;

      if (!motionReduced) t += 0.016;
      shockRef.current *= 0.92;

      ctx.fillStyle = motionReduced ? "#06070a" : "rgba(6, 7, 10, 0.36)";
      ctx.fillRect(0, 0, width, height);

      // Center aura
      const auraR = maxR * 1.4;
      ctx.drawImage(auraSprite, cx - auraR, cy - auraR, auraR * 2, auraR * 2);

      // Calibration reticle rings
      ctx.strokeStyle = "rgba(129, 140, 248, 0.16)";
      ctx.lineWidth = 1;
      [0.55, 0.82, 1.08].forEach((f) => {
        ctx.beginPath();
        ctx.arc(cx, cy, maxR * f + shockRef.current * 18, 0, Math.PI * 2);
        ctx.stroke();
      });

      const cols = Math.max(4, Math.ceil(Math.sqrt(particleCount)));

      nodes.forEach((node, i) => {
        if (!motionReduced) node.angle += node.orbitSpeed;

        let targetX: number;
        let targetY: number;

        if (modeRef.current === "lattice") {
          const col = i % cols;
          const row = Math.floor(i / cols);
          const rows = Math.ceil(particleCount / cols);
          const spanX = Math.min(width * 0.55, 420);
          const spanY = Math.min(height * 0.44, 280);
          targetX = cx + ((col / Math.max(1, cols - 1)) - 0.5) * spanX + Math.sin(t + i) * 8;
          targetY = cy + ((row / Math.max(1, rows - 1)) - 0.5) * spanY + Math.cos(t + i) * 8;
        } else {
          const r = maxR * node.ringFactor + Math.sin(t * 1.5 + i) * 10 + shockRef.current * 45;
          targetX = cx + Math.cos(node.angle + t * 0.45) * r;
          targetY = cy + Math.sin(node.angle + t * 0.45) * r;
        }

        node.vx += (targetX - node.x) * 0.18;
        node.vy += (targetY - node.y) * 0.18;

        if (mouseRef.current.active) {
          const dx = mouseRef.current.x - node.x;
          const dy = mouseRef.current.y - node.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 1 && dist < 170) {
            const force = (170 - dist) / 170;
            node.vx -= (dx / dist) * force * 2.2;
            node.vy -= (dy / dist) * force * 2.2;
          }
        }

        node.vx *= 0.84;
        node.vy *= 0.84;
        if (!motionReduced) {
          node.x += node.vx;
          node.y += node.vy;
        } else {
          node.x = targetX;
          node.y = targetY;
        }
      });

      // Synapse edges
      ctx.lineWidth = 1;
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const a = nodes[i];
          const b = nodes[j];
          const dist = Math.hypot(a.x - b.x, a.y - b.y);
          if (dist < 155) {
            const alpha = (1 - dist / 155) * 0.55 * glowIntensity;
            ctx.strokeStyle = `rgba(129, 140, 248, ${alpha})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }

      // Draw pre-baked glow sprites + crisp cores
      nodes.forEach((node) => {
        const size = node.radius * 4.2;
        ctx.drawImage(sprite, node.x - size * 0.5, node.y - size * 0.5, size, size);
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(node.x, node.y, Math.max(2, node.radius * 0.35), 0, Math.PI * 2);
        ctx.fill();
      });
    };

    const draw = () => {
      if (disposed) return;
      renderFrame();
      if (!motionReduced) {
        rafRef.current = requestAnimationFrame(draw);
      }
    };

    renderFrame();
    if (!motionReduced) {
      rafRef.current = requestAnimationFrame(draw);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(rafRef.current);
      container.removeEventListener("pointermove", onPointerMove);
      container.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("resize", resize);
      ro?.disconnect();
    };
  }, [particleCount, glowIntensity]);

  return (
    <section
      ref={containerRef}
      className={`relative w-full min-h-[680px] bg-[#06070a] text-[#f4f4f0] overflow-hidden flex flex-col justify-between p-6 md:p-8 border border-[#6366f1]/25 ${className}`}
      style={{
        fontFamily: "'Inter var', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
      }}
      aria-label="Cybernetic neural telemetry interface"
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full block z-0"
        aria-hidden="true"
      />

      {/* Top HUD */}
      <header className="relative z-10 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 text-xs uppercase tracking-[0.2em] font-mono">
          <span className="text-[#a5b4fc] font-bold">CYBERNETIC</span>
          <span className="text-[#f4f4f0]">NODE_SYSTEM</span>
          <span className="px-2 py-0.5 bg-[#6366f1]/20 border border-[#6366f1]/40 text-[#c7d2fe]">
            SYNAPSE_WEB
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMode((m) => (m === "orbit" ? "lattice" : "orbit"))}
            className="px-3 py-1.5 text-[11px] font-mono uppercase tracking-[0.14em] border border-[#6366f1]/50 bg-[#06070a]/80 text-[#c7d2fe] hover:bg-[#6366f1] hover:text-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#818cf8]"
          >
            Topology: {mode}
          </button>
          <button
            type="button"
            onClick={triggerPing}
            className="px-3 py-1.5 text-[11px] font-mono uppercase tracking-[0.14em] bg-[#6366f1] text-white hover:bg-[#4f46e5] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#818cf8]"
          >
            Emit Pulse
          </button>
        </div>
      </header>

      {/* Bottom Telemetry Strip (unobstructed canvas center) */}
      <footer className="relative z-10 border-t border-[#6366f1]/25 pt-5 grid grid-cols-2 md:grid-cols-4 gap-4 text-xs font-mono bg-[#06070a]/75 backdrop-blur-xs px-4 py-3">
        <div>
          <div className="text-[#a5b4fc] text-[10px] tracking-[0.18em]">NODE_COUNT</div>
          <div className="text-[#f4f4f0] text-sm font-semibold mt-0.5">{particleCount} ACTIVE</div>
        </div>
        <div>
          <div className="text-[#a5b4fc] text-[10px] tracking-[0.18em]">SYNAPSE_TENSION</div>
          <div className="text-[#f4f4f0] text-sm font-semibold mt-0.5">{Math.round(glowIntensity * 100)}% NOMINAL</div>
        </div>
        <div>
          <div className="text-[#a5b4fc] text-[10px] tracking-[0.18em]">PULSE_COUNTER</div>
          <div className="text-[#f4f4f0] text-sm font-semibold mt-0.5">#{pingCount} EMITTED</div>
        </div>
        <div className="md:text-right">
          <div className="text-[#a5b4fc] text-[10px] tracking-[0.18em]">PALETTE_WORLD</div>
          <div className="text-[#c7d2fe] text-sm font-semibold mt-0.5">OBSIDIAN / MERCURY</div>
        </div>
      </footer>
    </section>
  );
}

export default COMP_189_CyberneticInterface;
