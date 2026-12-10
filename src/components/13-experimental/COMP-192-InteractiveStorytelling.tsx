import * as React from "react";
import { useRef, useEffect, useState, useCallback } from "react";
import { useInteractionMode, useScrollProgress } from "../../lib/interaction/modeContext";

/**
 * COMP-192 — Interactive Storytelling
 * World: Bauhaus Cream #FFFDF7 / Cobalt #2563EB / Onyx #141414
 *
 * Interactive chapter-driven spatial narrative on Canvas 2D:
 *  - Constellation topology morphs uniquely across all 5 story chapters
 *  - Pre-baked radial glow sprites + magnetic pointer tethers
 *  - Full React state synchronization for clickable chapters, Prev/Next, and arrow keys
 *  - Instant mount at frame 0 with clean ResizeObserver & lifecycle cleanup
 */

interface StoryChapter {
  id: string;
  title: string;
  body: string;
  color: string;
}

// <----INSERT YOUR CARD DESIGN----->
const CHAPTERS: StoryChapter[] = [
  {
    id: "prologue",
    title: "Prologue",
    body: "The canvas breathes before the first mark.",
    color: "#2563eb",
  },
  {
    id: "genesis",
    title: "Genesis",
    body: "Particles bind into meaning under motion.",
    color: "#1d4ed8",
  },
  {
    id: "ascent",
    title: "Ascent",
    body: "The web rises, chapter by chapter.",
    color: "#2563eb",
  },
  {
    id: "apex",
    title: "Apex",
    body: "Tension holds the story in equilibrium.",
    color: "#1e40af",
  },
  {
    id: "resolution",
    title: "Resolution",
    body: "The curtain closes on a new beginning.",
    color: "#2563eb",
  },
];

export interface COMP_192_InteractiveStorytellingProps {
  className?: string;
  nodeCount?: number;
  springStiffness?: number;
}

export function COMP_192_InteractiveStorytelling(
  props: COMP_192_InteractiveStorytellingProps = {}
) {
  // <----INSERT YOUR CUSTOM CONTENT / INPUT----->
  const { className = "", nodeCount = 16, springStiffness = 0.085 } = props;

  const containerRef = useRef<HTMLDivElement>(null);
  const scrollWrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);

  const [chapterIndex, setChapterIndex] = useState(0);
  const chapterIndexRef = useRef(0);
  const mouseRef = useRef({ x: 0, y: 0, active: false });

  chapterIndexRef.current = chapterIndex;

  const setChapter = useCallback((idx: number) => {
    const next = ((idx % CHAPTERS.length) + CHAPTERS.length) % CHAPTERS.length;
    chapterIndexRef.current = next;
    setChapterIndex(next);
  }, []);

  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === "scroll";
  const scrollProgress = useScrollProgress(scrollWrapRef, isScrollMode);

  useEffect(() => {
    if (!isScrollMode) return;
    const nextIdx = Math.min(CHAPTERS.length - 1, Math.floor(scrollProgress * CHAPTERS.length));
    setChapter(nextIdx);
    const cw = containerRef.current?.clientWidth || 900;
    const ch = containerRef.current?.clientHeight || 680;
    mouseRef.current = {
      x: cw * (0.24 + scrollProgress * 0.56),
      y: ch * (0.44 + Math.sin(scrollProgress * Math.PI * 2) * 0.22),
      active: true,
    };
  }, [isScrollMode, scrollProgress, setChapter]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "ArrowRight") {
        e.preventDefault();
        setChapter(chapterIndexRef.current + 1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        setChapter(chapterIndexRef.current - 1);
      }
    },
    [setChapter]
  );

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

    // Pre-bake cobalt glow sprites
    const makeSprite = (alpha: number) => {
      const c = document.createElement("canvas");
      c.width = 64;
      c.height = 64;
      // <----INSERT YOUR SHADER / VISUAL EFFECT----->
      const gctx = c.getContext("2d");
      if (gctx) {
        const g = gctx.createRadialGradient(32, 32, 0, 32, 32, 32);
        g.addColorStop(0, `rgba(37, 99, 235, ${alpha})`);
        g.addColorStop(0.45, `rgba(37, 99, 235, ${alpha * 0.35})`);
        g.addColorStop(1, "rgba(37, 99, 235, 0)");
        gctx.fillStyle = g;
        gctx.fillRect(0, 0, 64, 64);
      }
      return c;
    };
    const activeSprite = makeSprite(0.95);
    const idleSprite = makeSprite(0.45);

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
      chapterIdx: number;
    }

    const nodes: Node[] = Array.from({ length: nodeCount }, (_, i) => {
      const angle = (i / Math.max(1, nodeCount)) * Math.PI * 2;
      const r = Math.min(width, height) * 0.25;
      return {
        x: width * 0.5 + Math.cos(angle) * r,
        y: height * 0.44 + Math.sin(angle) * r,
        vx: 0,
        vy: 0,
        radius: 6 + (i % 4) * 2.5,
        chapterIdx: i % CHAPTERS.length,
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

    const getChapterTarget = (i: number, ch: number, cx: number, cy: number, scale: number) => {
      const frac = i / Math.max(1, nodeCount);
      const a = frac * Math.PI * 2;
      switch (ch) {
        case 0: // Prologue — calm circular halo
          return {
            x: cx + Math.cos(a + t * 0.2) * scale * 0.85,
            y: cy + Math.sin(a + t * 0.2) * scale * 0.52,
          };
        case 1: // Genesis — intertwined double wave
          return {
            x: cx + (frac - 0.5) * scale * 2.1,
            y: cy + Math.sin(frac * Math.PI * 3 + t * 0.9) * scale * 0.48 * (i % 2 === 0 ? 1 : -1),
          };
        case 2: // Ascent — rising diagonal stepped constellation
          return {
            x: cx + (frac - 0.5) * scale * 1.9,
            y: cy + (0.45 - frac) * scale * 1.0 + Math.cos(t + i) * 12,
          };
        case 3: // Apex — crystalline pentagonal star web
          {
            const starR = i % 2 === 0 ? scale * 0.95 : scale * 0.44;
            return {
              x: cx + Math.cos(a - Math.PI / 2 + t * 0.15) * starR,
              y: cy + Math.sin(a - Math.PI / 2 + t * 0.15) * starR * 0.72,
            };
          }
        default: // Resolution — golden spiral convergence
          {
            const r = (0.25 + frac * 0.7) * scale * 0.9;
            return {
              x: cx + Math.cos(a * 2 + t * 0.25) * r,
              y: cy + Math.sin(a * 2 + t * 0.25) * r * 0.68,
            };
          }
      }
    };

    const renderFrame = () => {
      if (disposed) return;
      const cx = width * 0.52;
      const cy = height * 0.44;
      const scale = Math.min(width, height) * 0.34;
      const ch = chapterIndexRef.current;

      if (!motionReduced) t += 0.016;

      ctx.fillStyle = "#fffdf7";
      ctx.fillRect(0, 0, width, height);

      // Subtle architectural blueprint rule circles
      ctx.strokeStyle = "rgba(37, 99, 235, 0.08)";
      ctx.lineWidth = 1;
      [0.48, 0.92].forEach((rMul) => {
        ctx.beginPath();
        ctx.arc(cx, cy, scale * rMul, 0, Math.PI * 2);
        ctx.stroke();
      });

      nodes.forEach((node, i) => {
        const target = getChapterTarget(i, ch, cx, cy, scale);
        node.vx += (target.x - node.x) * springStiffness;
        node.vy += (target.y - node.y) * springStiffness;

        if (mouseRef.current.active) {
          const dx = mouseRef.current.x - node.x;
          const dy = mouseRef.current.y - node.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 1 && dist < 190) {
            const f = (190 - dist) / 190;
            node.vx += (dx / dist) * f * 1.4;
            node.vy += (dy / dist) * f * 1.4;
          }
        }

        node.vx *= 0.84;
        node.vy *= 0.84;
        if (!motionReduced) {
          node.x += node.vx;
          node.y += node.vy;
        } else {
          node.x = target.x;
          node.y = target.y;
        }
      });

      // Story web chords
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        const b = nodes[(i + 1) % nodes.length];
        ctx.strokeStyle = "rgba(37, 99, 235, 0.38)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();

        // Cross-links for harmonic richness
        const c = nodes[(i + 3) % nodes.length];
        ctx.strokeStyle = "rgba(37, 99, 235, 0.14)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(c.x, c.y);
        ctx.stroke();
      }

      // Pointer magnetic tethers
      if (mouseRef.current.active) {
        nodes.forEach((n) => {
          const d = Math.hypot(mouseRef.current.x - n.x, mouseRef.current.y - n.y);
          if (d < 170) {
            ctx.strokeStyle = `rgba(37, 99, 235, ${(1 - d / 170) * 0.45})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(mouseRef.current.x, mouseRef.current.y);
            ctx.lineTo(n.x, n.y);
            ctx.stroke();
          }
        });
      }

      // Draw nodes with cached glow sprites
      nodes.forEach((node) => {
        const active = node.chapterIdx === ch;
        const size = node.radius * (active ? 5.2 : 3.4);
        ctx.drawImage(active ? activeSprite : idleSprite, node.x - size * 0.5, node.y - size * 0.5, size, size);
        ctx.fillStyle = active ? "#2563eb" : "#1e3a8a";
        ctx.beginPath();
        ctx.arc(node.x, node.y, active ? 4.5 : 2.8, 0, Math.PI * 2);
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
  }, [nodeCount, springStiffness]);

  const current = CHAPTERS[chapterIndex];

  return (
    <div
      ref={scrollWrapRef}
      className={isScrollMode ? "relative min-h-[250vh] w-full overflow-x-clip bg-[#fffdf7]" : "relative w-full"}
    >
      <section
        ref={containerRef}
        tabIndex={0}
        onKeyDown={handleKeyDown}
        className={`${
          isScrollMode
            ? "sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px]"
            : "relative min-h-[680px]"
        } w-full bg-[#fffdf7] text-[#141414] overflow-hidden flex flex-col justify-between p-6 md:p-8 border border-[#141414]/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] ${className}`}
        style={{
          fontFamily: "'Inter var', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
        }}
        aria-label="Interactive storytelling constellation"
      >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full block z-0"
        aria-hidden="true"
      />

      {/* Top Chapter Navigation */}
      <header className="relative z-10 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 text-xs uppercase tracking-[0.2em] font-mono">
          <span className="px-2.5 py-1 bg-[#2563eb] text-white font-bold">CHAPTERS</span>
          <span className="text-[#141414] font-semibold">INTERACTIVE STORYTELLING</span>
        </div>

        <nav className="flex items-center gap-1.5" role="tablist" aria-label="Story chapters">
          {CHAPTERS.map((ch, i) => {
            const active = i === chapterIndex;
            return (
              <button
                key={ch.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setChapter(i)}
                className={`px-3 py-1.5 text-[11px] font-mono uppercase tracking-[0.12em] border cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] ${
                  active
                    ? "bg-[#2563eb] text-white border-[#2563eb]"
                    : "bg-[#fffdf7]/90 text-[#141414] border-[#141414]/20 hover:border-[#2563eb]"
                }`}
              >
                0{i + 1}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Bottom Narrative Reader */}
      <footer className="relative z-10 flex flex-col md:flex-row md:items-end justify-between gap-6 border-t border-[#141414]/15 pt-6 bg-[#fffdf7]/82 backdrop-blur-xs">
        <div
          role="region"
          aria-live="polite"
          aria-label={`Story chapter: ${current.title}`}
          className="max-w-lg"
        >
          <span className="text-[11px] font-mono uppercase tracking-[0.2em] font-bold text-[#2563eb]">
            Chapter {chapterIndex + 1} / {CHAPTERS.length} · {current.id.toUpperCase()}
          </span>
          <h2 className="text-4xl md:text-5xl font-black mt-1 leading-tight tracking-tight text-[#141414]">
            {current.title}
          </h2>
          <p className="text-sm md:text-base mt-2 leading-relaxed text-[#2c2c2c] italic">
            {current.body}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setChapter(chapterIndex - 1)}
            aria-label="Previous chapter"
            className="px-4 py-2 text-xs font-mono uppercase tracking-[0.14em] border border-[#141414]/25 bg-white text-[#141414] hover:border-[#2563eb] hover:text-[#2563eb] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb]"
          >
            ← Prev
          </button>
          <button
            type="button"
            onClick={() => setChapter(chapterIndex + 1)}
            aria-label="Next chapter"
            className="px-4 py-2 text-xs font-mono uppercase tracking-[0.14em] bg-[#2563eb] text-white hover:bg-[#1d4ed8] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb]"
          >
            Next →
          </button>
        </div>
      </footer>
      </section>
    </div>
  );
}

export default COMP_192_InteractiveStorytelling;
