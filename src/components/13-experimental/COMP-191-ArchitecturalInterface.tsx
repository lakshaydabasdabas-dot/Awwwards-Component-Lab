import * as React from "react";
import { useRef, useEffect, useState, useCallback } from "react";

/**
 * COMP-191 — Architectural Interface
 * World: Mineral Stone #EAE8E3 / Terracotta #C85A32 / Charcoal #141413
 *
 * Structural cantilever & isometric lattice interface on Canvas 2D:
 *  - Full-bleed isometric blueprint grid (clean stone contrast, no RGB color wash)
 *  - Triangulated load-bearing truss system with dynamic pointer force deflection
 *  - Interactive topology modes (Radial Truss / Cantilever Bridge) + Load Test impulse
 *  - Clean header & structural telemetry strip with high contrast
 */

export interface COMP_191_ArchitecturalInterfaceProps {
  className?: string;
  beamCount?: number;
  loadIntensity?: number;
}

type TrussMode = "truss" | "cantilever";

export function COMP_191_ArchitecturalInterface(
  props: COMP_191_ArchitecturalInterfaceProps = {}
) {
  // <----INSERT YOUR CUSTOM CONTENT / INPUT----->
  const { className = "", beamCount = 16, loadIntensity = 1 } = props;

  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);
  const mouseRef = useRef({ x: 0, y: 0, active: false });
  const impulseRef = useRef(0);

  const [mode, setMode] = useState<TrussMode>("truss");
  const modeRef = useRef<TrussMode>("truss");
  const [stressLevel, setStressLevel] = useState(18);
  const stressUiRef = useRef(18);

  modeRef.current = mode;

  const triggerLoadTest = useCallback(() => {
    impulseRef.current = 1;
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
      load: number;
    }

    const innerNodes: Node[] = Array.from({ length: beamCount }, () => ({
      x: width * 0.5,
      y: height * 0.5,
      vx: 0,
      vy: 0,
      load: 0,
    }));
    const outerNodes: Node[] = Array.from({ length: beamCount }, () => ({
      x: width * 0.5,
      y: height * 0.5,
      vx: 0,
      vy: 0,
      load: 0,
    }));

    const initTargets = () => {
      const cx = width * 0.5;
      const cy = height * 0.5;
      const rIn = Math.min(width, height) * 0.16;
      const rOut = Math.min(width, height) * 0.34;
      for (let i = 0; i < beamCount; i++) {
        const a = (i / Math.max(1, beamCount)) * Math.PI * 2;
        innerNodes[i].x = cx + Math.cos(a) * rIn;
        innerNodes[i].y = cy + Math.sin(a) * rIn;
        outerNodes[i].x = cx + Math.cos(a + 0.12) * rOut;
        outerNodes[i].y = cy + Math.sin(a + 0.12) * rOut;
      }
    };
    initTargets();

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
    let frameCounter = 0;

    const drawIsometricGrid = (cx: number, cy: number) => {
      ctx.save();
      ctx.strokeStyle = "rgba(20, 20, 19, 0.065)";
      ctx.lineWidth = 1;
      const step = 44;
      const maxSpan = Math.max(width, height) * 1.3;
      const cos30 = Math.cos(Math.PI / 6);
      const sin30 = Math.sin(Math.PI / 6);

      for (let offset = -maxSpan; offset <= maxSpan; offset += step) {
        ctx.beginPath();
        ctx.moveTo(cx - maxSpan * cos30, cy - maxSpan * sin30 + offset);
        ctx.lineTo(cx + maxSpan * cos30, cy + maxSpan * sin30 + offset);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(cx - maxSpan * cos30, cy + maxSpan * sin30 + offset);
        ctx.lineTo(cx + maxSpan * cos30, cy - maxSpan * sin30 + offset);
        ctx.stroke();
      }
      ctx.restore();
    };

    const renderFrame = () => {
      if (disposed) return;
      const cx = width * 0.5;
      const cy = height * 0.5;

      if (!motionReduced) t += 0.018;
      impulseRef.current *= 0.92;

      ctx.fillStyle = "#eae8e3";
      ctx.fillRect(0, 0, width, height);

      drawIsometricGrid(cx, cy);

      const minDim = Math.min(width, height);
      const rIn = minDim * 0.16;
      const rOut = minDim * 0.34;
      let totalLoad = 0;

      for (let i = 0; i < beamCount; i++) {
        let txIn: number;
        let tyIn: number;
        let txOut: number;
        let tyOut: number;

        if (modeRef.current === "cantilever") {
          const spanX = Math.min(width * 0.72, 620);
          const frac = i / Math.max(1, beamCount - 1);
          const xPos = cx - spanX * 0.5 + frac * spanX;
          const arch = Math.sin(frac * Math.PI) * minDim * 0.11;
          txIn = xPos;
          tyIn = cy - minDim * 0.09 - arch * 0.4 + Math.sin(t + i * 0.4) * 4;
          txOut = xPos;
          tyOut = cy + minDim * 0.12 + arch * 0.25 + impulseRef.current * Math.sin(frac * Math.PI) * 38;
        } else {
          const angle = (i / Math.max(1, beamCount)) * Math.PI * 2 + t * 0.08;
          const breathe = Math.sin(t * 1.3 + i * 0.6) * 8 + impulseRef.current * 44;
          txIn = cx + Math.cos(angle) * rIn;
          tyIn = cy + Math.sin(angle) * rIn;
          txOut = cx + Math.cos(angle + 0.12) * (rOut + breathe);
          tyOut = cy + Math.sin(angle + 0.12) * (rOut + breathe);
        }

        const inNode = innerNodes[i];
        const outNode = outerNodes[i];

        inNode.vx = (inNode.vx + (txIn - inNode.x) * 0.12) * 0.82;
        inNode.vy = (inNode.vy + (tyIn - inNode.y) * 0.12) * 0.82;
        outNode.vx = (outNode.vx + (txOut - outNode.x) * 0.1) * 0.82;
        outNode.vy = (outNode.vy + (tyOut - outNode.y) * 0.1) * 0.82;

        let localLoad = impulseRef.current * 0.75;
        if (mouseRef.current.active) {
          const dx = mouseRef.current.x - outNode.x;
          const dy = mouseRef.current.y - outNode.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 1 && dist < 190) {
            const f = ((190 - dist) / 190) * loadIntensity;
            outNode.vx -= (dx / dist) * f * 4.5;
            outNode.vy -= (dy / dist) * f * 4.5;
            localLoad = Math.max(localLoad, f);
          }
        }

        if (!motionReduced) {
          inNode.x += inNode.vx;
          inNode.y += inNode.vy;
          outNode.x += outNode.vx;
          outNode.y += outNode.vy;
        } else {
          inNode.x = txIn;
          inNode.y = tyIn;
          outNode.x = txOut;
          outNode.y = tyOut;
        }

        outNode.load = outNode.load * 0.86 + localLoad * 0.14;
        totalLoad += outNode.load;
      }

      // Draw structural chords & diagonal bracing
      for (let i = 0; i < beamCount; i++) {
        const nextIdx = (i + 1) % beamCount;
        const aIn = innerNodes[i];
        const aOut = outerNodes[i];
        const bIn = innerNodes[nextIdx];
        const bOut = outerNodes[nextIdx];

        const shouldBridge = modeRef.current === "truss" || i < beamCount - 1;
        if (shouldBridge) {
          ctx.strokeStyle = "rgba(20, 20, 19, 0.22)";
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.moveTo(aIn.x, aIn.y);
          ctx.lineTo(bIn.x, bIn.y);
          ctx.moveTo(aOut.x, aOut.y);
          ctx.lineTo(bOut.x, bOut.y);
          ctx.stroke();

          // Diagonal shear brace
          ctx.strokeStyle = "rgba(200, 90, 50, 0.2)";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(aIn.x, aIn.y);
          ctx.lineTo(bOut.x, bOut.y);
          ctx.stroke();
        }

        // Primary radial / vertical member
        const stress = Math.min(1, aOut.load);
        ctx.strokeStyle =
          stress > 0.15
            ? `rgba(200, 90, 50, ${0.6 + stress * 0.4})`
            : "rgba(20, 20, 19, 0.65)";
        ctx.lineWidth = 2 + stress * 2.5;
        ctx.beginPath();
        ctx.moveTo(aIn.x, aIn.y);
        ctx.lineTo(aOut.x, aOut.y);
        ctx.stroke();

        // Anchor pins
        ctx.fillStyle = "#141413";
        ctx.beginPath();
        ctx.arc(aIn.x, aIn.y, 3.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = stress > 0.2 ? "#c85a32" : "#141413";
        ctx.beginPath();
        ctx.arc(aOut.x, aOut.y, 4 + stress * 2.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Pointer load reticle
      if (mouseRef.current.active) {
        ctx.strokeStyle = "rgba(200, 90, 50, 0.55)";
        ctx.lineWidth = 1.25;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(mouseRef.current.x, mouseRef.current.y, 42, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      frameCounter += 1;
      if (frameCounter % 8 === 0) {
        const nextStress = Math.round(14 + (totalLoad / Math.max(1, beamCount)) * 86);
        if (nextStress !== stressUiRef.current) {
          stressUiRef.current = nextStress;
          setStressLevel(nextStress);
        }
      }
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
  }, [beamCount, loadIntensity]);

  return (
    <section
      ref={containerRef}
      className={`relative w-full min-h-[680px] bg-[#eae8e3] text-[#141413] overflow-hidden flex flex-col justify-between p-6 md:p-8 border border-[#141413]/15 ${className}`}
      style={{
        fontFamily: "'Inter var', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
      }}
      aria-label="Architectural structural truss interface"
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full block z-0"
        aria-hidden="true"
      />

      {/* Top Architectural Header */}
      <header className="relative z-10 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 text-xs uppercase tracking-[0.18em] font-mono">
          <span className="px-2.5 py-1 bg-[#c85a32] text-[#eae8e3] font-bold">STRUCT-191</span>
          <span className="font-bold text-[#141413]">ARCHITECTURAL TRUSS</span>
          <span className="text-[#4a4845] hidden sm:inline">ISOMETRIC LOAD MATRIX</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMode((m) => (m === "truss" ? "cantilever" : "truss"))}
            className="px-3 py-1.5 text-[11px] font-mono uppercase tracking-[0.14em] border border-[#141413]/30 bg-[#eae8e3]/90 text-[#141413] hover:border-[#141413] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c85a32]"
          >
            System: {mode}
          </button>
          <button
            type="button"
            onClick={triggerLoadTest}
            className="px-3 py-1.5 text-[11px] font-mono uppercase tracking-[0.14em] bg-[#c85a32] text-[#eae8e3] hover:bg-[#141413] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c85a32]"
          >
            Load Pulse
          </button>
        </div>
      </header>

      {/* Bottom Structural Telemetry Strip */}
      <footer className="relative z-10 border-t border-[#141413]/20 pt-4 grid grid-cols-2 md:grid-cols-4 gap-4 text-xs font-mono bg-[#eae8e3]/80 backdrop-blur-xs px-4 py-3">
        <div>
          <div className="text-[#c85a32] text-[10px] font-bold tracking-[0.18em]">MEMBERS</div>
          <div className="text-[#141413] font-semibold mt-0.5">{beamCount} TRUSS CHORDS</div>
        </div>
        <div>
          <div className="text-[#c85a32] text-[10px] font-bold tracking-[0.18em]">SHEAR_LOAD</div>
          <div className="text-[#141413] font-semibold mt-0.5">{stressLevel}% PEAK</div>
        </div>
        <div>
          <div className="text-[#c85a32] text-[10px] font-bold tracking-[0.18em]">GRID_PROJECTION</div>
          <div className="text-[#141413] font-semibold mt-0.5">30° ISOMETRIC</div>
        </div>
        <div className="md:text-right">
          <div className="text-[#c85a32] text-[10px] font-bold tracking-[0.18em]">SPECIFICATION</div>
          <div className="text-[#4a4845] font-semibold mt-0.5">STONE / TERRACOTTA</div>
        </div>
      </footer>
    </section>
  );
}

export default COMP_191_ArchitecturalInterface;
