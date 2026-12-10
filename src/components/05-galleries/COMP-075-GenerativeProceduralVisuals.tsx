import React, { useCallback, useEffect, useRef, useState } from "react";
import { useInteractionMode } from "../../lib/interaction/modeContext";

/*
 * COMP-075 GenerativeProceduralVisuals — Gallery & Distortion Builder (sub_4_w1)
 * Palette: Botanical Deep Green #0B1712 / Moss #8FD694 / Sage #6B8E6B / Lichen #D8F3DC
 * Craft: Full-bleed offscreen-upscaled Gray-Scott reaction-diffusion + interactive verlet
 *        particle mesh, pointer chemical seeding, presets, ARIA keyboard navigation,
 *        prefers-reduced-motion.
 */

interface Props {
  className?: string;
  ariaLabel?: string;
  reducedMotion?: boolean;
}

// <----INSERT YOUR GALLERY ITEMS----->
const PALETTE = {
  bg: "#0B1712",
  moss: "#8FD694",
  sage: "#6B8E6B",
  lichen: "#D8F3DC",
} as const;

// <----INSERT YOUR GALLERY ITEMS----->
const PRESETS = [
  { code: "A", name: "MITOSIS", F: 0.0367, k: 0.0649 },
  { code: "B", name: "CORAL", F: 0.0545, k: 0.062 },
  { code: "C", name: "LABYRINTH", F: 0.029, k: 0.057 },
  { code: "D", name: "SOLITONS", F: 0.03, k: 0.062 },
];

interface VerletNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
}

// <----INSERT YOUR GALLERY ITEMS----->
export function COMP_075_GenerativeProceduralVisuals({
  className = "",
  ariaLabel = "Generative and procedural visuals gallery",
  reducedMotion: forcedReduced = false,
}: Props = {}) {
  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === "scroll";

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const scrollOuterRef = useRef<HTMLDivElement>(null);
  const wrapRef = useRef<HTMLElement>(null);
  const sizeRef = useRef({ w: 960, h: 680, dpr: 1 });
  const nodesRef = useRef<VerletNode[]>([]);
  const presetIdxRef = useRef(1);
  const reseedRef = useRef(false);
  const drawOnceRef = useRef<(() => void) | null>(null);
  const isScrollModeRef = useRef(isScrollMode);
  isScrollModeRef.current = isScrollMode;
  const scrollProgressRef = useRef(0);
  const scrollVelocityRef = useRef(0);
  const pointerSeedRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0.5,
    y: 0.5,
    active: false,
  });

  const [presetIdx, setPresetIdx] = useState(1);
  const [prefersReduced, setPrefersReduced] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPrefersReduced(mql.matches);
    const onChange = () => setPrefersReduced(mql.matches);
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);

  const isReduced = forcedReduced || prefersReduced;

  useEffect(() => {
    presetIdxRef.current = presetIdx;
    reseedRef.current = true;
    drawOnceRef.current?.();
  }, [presetIdx]);

  useEffect(() => {
    if (!isScrollMode) {
      scrollProgressRef.current = 0;
      scrollVelocityRef.current = 0;
      setScrollProgress(0);
      return;
    }

    const outer = scrollOuterRef.current;
    if (!outer) return;

    const findScroller = (el: HTMLElement): HTMLElement | null => {
      const stage = el.closest<HTMLElement>('[data-showcase-scroll-stage="true"]');
      if (stage) return stage;
      let cur = el.parentElement;
      while (cur && cur !== document.body && cur !== document.documentElement) {
        const oy = window.getComputedStyle(cur).overflowY;
        if ((oy === "auto" || oy === "scroll") && cur.scrollHeight > cur.clientHeight + 1) {
          return cur;
        }
        cur = cur.parentElement;
      }
      return null;
    };

    const scroller = findScroller(outer);
    let disposed = false;
    let rafPending = 0;
    let idleTimer = 0;
    let lastRaw = -1;
    let lastTime = performance.now();

    const readProgress = () => {
      if (scroller) {
        const max = scroller.scrollHeight - scroller.clientHeight;
        if (max > 1) {
          return { progress: Math.min(1, Math.max(0, scroller.scrollTop / max)), hasRange: true };
        }
        return { progress: scrollProgressRef.current, hasRange: false };
      }
      const rect = outer.getBoundingClientRect();
      const travel = outer.offsetHeight - window.innerHeight;
      if (travel > 1) {
        return { progress: Math.min(1, Math.max(0, -rect.top / travel)), hasRange: true };
      }
      const docMax = document.documentElement.scrollHeight - window.innerHeight;
      if (docMax > 1) {
        return { progress: Math.min(1, Math.max(0, window.scrollY / docMax)), hasRange: true };
      }
      return { progress: scrollProgressRef.current, hasRange: false };
    };

    const applyProgress = (next: number, now: number, force = false) => {
      const clamped = Math.min(1, Math.max(0, next));
      if (!force && Math.abs(clamped - lastRaw) < 1e-5) return;
      const dt = Math.max(8, now - lastTime);
      const vel = lastRaw < 0 ? 0 : (clamped - lastRaw) / (dt / 16);
      lastRaw = clamped;
      lastTime = now;

      scrollProgressRef.current = clamped;
      scrollVelocityRef.current = Math.max(-0.25, Math.min(0.25, vel));

      window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(() => {
        scrollVelocityRef.current = 0;
      }, 140);

      if (!rafPending) {
        rafPending = requestAnimationFrame(() => {
          rafPending = 0;
          if (disposed) return;
          const p = scrollProgressRef.current;
          setScrollProgress((prev) => (Math.abs(prev - p) > 0.001 ? p : prev));
          const nextIdx = Math.min(PRESETS.length - 1, Math.floor(p * PRESETS.length));
          setPresetIdx((prev) => (prev === nextIdx ? prev : nextIdx));
          if (isReduced) drawOnceRef.current?.();
        });
      }
    };

    const onScroll = () => {
      const { progress, hasRange } = readProgress();
      if (hasRange) applyProgress(progress, performance.now());
    };

    const onWheel = (e: WheelEvent) => {
      const { hasRange } = readProgress();
      if (!hasRange && Math.abs(e.deltaY) > 0.1) {
        applyProgress(scrollProgressRef.current + e.deltaY * 0.00075, performance.now());
      }
    };

    const initial = readProgress();
    applyProgress(initial.hasRange ? initial.progress : 0, performance.now(), true);

    scroller?.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    outer.addEventListener("wheel", onWheel, { passive: true });

    return () => {
      disposed = true;
      cancelAnimationFrame(rafPending);
      window.clearTimeout(idleTimer);
      scroller?.removeEventListener("scroll", onScroll);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      outer.removeEventListener("wheel", onWheel);
    };
  }, [isScrollMode, isReduced]);

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLElement>) => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const rect = wrap.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    pointerSeedRef.current = {
      x: (e.clientX - rect.left) / rect.width,
      y: (e.clientY - rect.top) / rect.height,
      active: true,
    };
  }, []);

  const handlePointerLeave = useCallback(() => {
    pointerSeedRef.current.active = false;
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    // <----INSERT YOUR GALLERY ITEMS----->
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let disposed = false;
    let rafId = 0;

    // Reaction-diffusion offscreen buffer for crisp full-bleed upscaling
    const W = 112;
    const H = 84;
    const offscreen = document.createElement("canvas");
    offscreen.width = W;
    offscreen.height = H;
    // <----INSERT YOUR GALLERY ITEMS----->
    const offCtx = offscreen.getContext("2d");
    const img = offCtx ? offCtx.createImageData(W, H) : null;

    // Cache verlet node glow sprite once instead of calling createRadialGradient per node per frame
    const nodeSprite = document.createElement("canvas");
    nodeSprite.width = 32;
    nodeSprite.height = 32;
    // <----INSERT YOUR GALLERY ITEMS----->
    const nctx = nodeSprite.getContext("2d");
    if (nctx) {
      const ng = nctx.createRadialGradient(16, 16, 0, 16, 16, 16);
      ng.addColorStop(0, "rgba(216, 243, 220, 0.9)");
      ng.addColorStop(0.48, "rgba(143, 214, 148, 0.38)");
      ng.addColorStop(1, "rgba(11, 23, 18, 0)");
      nctx.fillStyle = ng;
      nctx.fillRect(0, 0, 32, 32);
    }

    let U = new Float32Array(W * H).fill(1);
    let V = new Float32Array(W * H).fill(0);
    let nextU = new Float32Array(W * H);
    let nextV = new Float32Array(W * H);

    const seedSpot = (cx: number, cy: number, radius: number) => {
      for (let dy = -radius; dy <= radius; dy++) {
        for (let dx = -radius; dx <= radius; dx++) {
          const x = cx + dx;
          const y = cy + dy;
          if (x > 1 && x < W - 1 && y > 1 && y < H - 1 && dx * dx + dy * dy <= radius * radius) {
            U[y * W + x] = 0.5;
            V[y * W + x] = 0.28;
          }
        }
      }
    };

    const stepRD = (F: number, k: number) => {
      const Du = 0.16;
      const Dv = 0.08;
      for (let y = 1; y < H - 1; y++) {
        const base = y * W;
        for (let x = 1; x < W - 1; x++) {
          const i = base + x;
          const u = U[i];
          const v = V[i];
          const uv2 = u * v * v;
          const lapU =
            U[i - 1] + U[i + 1] + U[i - W] + U[i + W] - 4 * u;
          const lapV =
            V[i - 1] + V[i + 1] + V[i - W] + V[i + W] - 4 * v;
          nextU[i] = Math.max(0, Math.min(1, u + Du * lapU - uv2 + F * (1 - u)));
          nextV[i] = Math.max(0, Math.min(1, v + Dv * lapV + uv2 - (F + k) * v));
        }
      }
      [U, nextU] = [nextU, U];
      [V, nextV] = [nextV, V];
    };

    const resetField = () => {
      U.fill(1);
      V.fill(0);
      const seeds = [
        [0.18, 0.24],
        [0.34, 0.18],
        [0.62, 0.22],
        [0.82, 0.3],
        [0.22, 0.5],
        [0.46, 0.44],
        [0.72, 0.54],
        [0.86, 0.68],
        [0.16, 0.78],
        [0.38, 0.72],
        [0.58, 0.8],
        [0.78, 0.82],
      ];
      for (let idx = 0; idx < seeds.length; idx++) {
        const [sx, sy] = seeds[idx];
        const gx = Math.floor(sx * W);
        const gy = Math.floor(sy * H);
        seedSpot(gx, gy, 3);
        seedSpot(gx + ((idx % 3) - 1) * 3, gy + 2, 2);
      }
      // Warm up simulation 220 steps so frame 0 renders rich branching Turing coral patterns
      const p = PRESETS[presetIdxRef.current];
      for (let stepIdx = 0; stepIdx < 220; stepIdx++) {
        stepRD(p.F, p.k);
      }
    };

    nodesRef.current = Array.from({ length: isReduced ? 10 : 24 }, (_, i) => ({
      x: ((i * 37) % 100) / 100,
      y: ((i * 61) % 100) / 100,
      vx: Math.cos(i * 1.4) * 0.0014,
      vy: Math.sin(i * 1.4) * 0.0014,
      r: 0.06 + (i % 4) * 0.03,
    }));

    const resize = () => {
      if (disposed || !wrap || !canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(300, wrap.clientWidth);
      const h = Math.max(400, wrap.clientHeight);
      sizeRef.current = { w, h, dpr };
      canvas.width = Math.ceil(w * dpr);
      canvas.height = Math.ceil(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      if (isReduced) drawOnceRef.current?.();
    };

    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    resize();
    resetField();

    let last = performance.now();

    const loop = (now: number) => {
      if (disposed) return;
      const dt = Math.min((now - last) / 16, 1.5);
      last = now;

      if (reseedRef.current) {
        reseedRef.current = false;
        resetField();
      }

      const { w, h, dpr } = sizeRef.current;
      const preset = PRESETS[presetIdxRef.current];
      const sp = scrollProgressRef.current;
      const sv = scrollVelocityRef.current;
      scrollVelocityRef.current *= 0.88;

      let simF = preset.F;
      let simK = preset.k;
      if (isScrollModeRef.current) {
        const fPos = sp * (PRESETS.length - 1);
        const i0 = Math.min(PRESETS.length - 2, Math.floor(fPos));
        const t = fPos - i0;
        simF = PRESETS[i0].F + (PRESETS[i0 + 1].F - PRESETS[i0].F) * t;
        simK = PRESETS[i0].k + (PRESETS[i0 + 1].k - PRESETS[i0].k) * t;
      }

      if (!isReduced) {
        if (pointerSeedRef.current.active) {
          seedSpot(
            Math.floor(pointerSeedRef.current.x * W),
            Math.floor(pointerSeedRef.current.y * H),
            2
          );
        } else if (isScrollModeRef.current && Math.abs(sv) > 0.0008) {
          const angle = sp * Math.PI * 6;
          seedSpot(
            Math.floor((0.5 + Math.cos(angle) * 0.3) * W),
            Math.floor((0.5 + Math.sin(angle * 0.75) * 0.28) * H),
            2
          );
        }
        stepRD(simF, simK);
        stepRD(simF, simK);
        if (isScrollModeRef.current && Math.abs(sv) > 0.012) {
          stepRD(simF, simK);
        }
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // Draw upscaled reaction-diffusion offscreen buffer across 100% of stage
      if (offCtx && img) {
        const data = img.data;
        const tintShift = isScrollModeRef.current ? sp * 28 : 0;
        for (let i = 0; i < W * H; i++) {
          const v = Math.min(1, V[i] * 2.2);
          data[i * 4] = Math.round(11 + v * (95 + tintShift));
          data[i * 4 + 1] = Math.round(23 + v * 175);
          data[i * 4 + 2] = Math.round(18 + v * (115 + tintShift * 0.6));
          data[i * 4 + 3] = 255;
        }
        offCtx.putImageData(img, 0, 0);
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(offscreen, 0, 0, w, h);
      } else {
        ctx.fillStyle = PALETTE.bg;
        ctx.fillRect(0, 0, w, h);
      }

      // Overlay verlet botanical filament mesh
      const nodes = nodesRef.current;
      const linkDist = isScrollModeRef.current ? 185 + sp * 45 + Math.min(40, Math.abs(sv) * 320) : 185;
      const nodeCoords = (node: VerletNode, idx: number) => {
        if (!isScrollModeRef.current) return { x: node.x * w, y: node.y * h };
        const px = Math.sin(sp * Math.PI * 2 + idx * 0.45) * 0.025 + sv * ((idx % 3) - 1) * 0.25;
        const py = (sp - 0.5) * -0.09 * ((idx % 3) - 1);
        return { x: (node.x + px) * w, y: (node.y + py) * h };
      };

      ctx.save();
      ctx.lineWidth = 1.1;
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        if (!isReduced) {
          n.x += n.vx * dt;
          n.y += n.vy * dt;
          if (n.x < 0.04 || n.x > 0.96) n.vx *= -1;
          if (n.y < 0.04 || n.y > 0.96) n.vy *= -1;
        }
        const { x: nx, y: ny } = nodeCoords(n, i);

        for (let j = i + 1; j < nodes.length; j++) {
          const { x: mx, y: my } = nodeCoords(nodes[j], j);
          const dist = Math.hypot(mx - nx, my - ny);
          if (dist < linkDist) {
            ctx.strokeStyle = `rgba(143, 214, 148, ${(1 - dist / linkDist) * 0.42})`;
            ctx.beginPath();
            ctx.moveTo(nx, ny);
            ctx.lineTo(mx, my);
            ctx.stroke();
          }
        }

        ctx.drawImage(nodeSprite, nx - 14, ny - 14, 28, 28);
      }
      ctx.restore();

      if (!isReduced) {
        rafId = requestAnimationFrame(loop);
      }
    };

    drawOnceRef.current = () => loop(performance.now());
    rafId = requestAnimationFrame(loop);

    return () => {
      disposed = true;
      drawOnceRef.current = null;
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [isReduced]);

  const currentPreset = PRESETS[presetIdx];
  const scrollPct = Math.round(scrollProgress * 100);

  return (
    <div
      ref={scrollOuterRef}
      className={
        isScrollMode
          ? "relative w-full min-h-[250vh] overflow-x-clip bg-[#0B1712]"
          : "relative w-full min-h-[540px] md:min-h-[min(100vh,720px)] bg-[#0B1712]"
      }
    >
      <section
        ref={wrapRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") {
            e.preventDefault();
            setPresetIdx((p) => (p + 1) % PRESETS.length);
          } else if (e.key === "ArrowLeft") {
            e.preventDefault();
            setPresetIdx((p) => (p - 1 + PRESETS.length) % PRESETS.length);
          }
        }}
        className={[
          isScrollMode
            ? "sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-x-clip flex flex-col justify-between bg-transparent text-[#D8F3DC] p-5 sm:p-8"
            : "relative w-full min-h-[540px] md:min-h-[min(100vh,720px)] flex flex-col justify-between bg-transparent text-[#D8F3DC] overflow-hidden p-5 sm:p-8",
          className,
        ]
          .filter(Boolean)
          .join(" ")}
        aria-label={ariaLabel}
        role="region"
      >
        <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none" aria-hidden="true">
          <canvas
            ref={canvasRef}
            className="absolute inset-0 z-0 w-full h-full"
            aria-hidden="true"
          />

          {/* Subtle readability radial backdrop behind center typography */}
          <div
            className="absolute inset-0 z-0 pointer-events-none"
            style={{
              background:
                "radial-gradient(circle at 50% 48%, rgba(11,23,18,0.68) 0%, rgba(11,23,18,0.22) 55%, rgba(11,23,18,0.5) 100%)",
            }}
            aria-hidden="true"
          />
        </div>

        <header className="relative z-10 flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono tracking-[0.22em] uppercase text-[#D8F3DC]/80">
            <span>GRAY-SCOTT · VERLET</span>
            <div className="flex items-center gap-4">
              {isScrollMode && (
                <span className="text-[#D8F3DC]/90">
                  SCROLL · {String(scrollPct).padStart(2, "0")}% · 0{presetIdx + 1}/0{PRESETS.length}
                </span>
              )}
              <span className="text-[#8FD694] font-bold">
                {currentPreset.name} · F={currentPreset.F}
              </span>
            </div>
          </div>
          {isScrollMode && (
            <div className="h-[2px] w-full bg-[#8FD694]/20 overflow-hidden" aria-hidden="true">
              <div
                className="h-full bg-[#8FD694]"
                style={{ width: `${scrollPct}%` }}
              />
            </div>
          )}
        </header>

        <div className="relative z-10 my-auto py-3 flex flex-col items-center justify-center pointer-events-none px-4">
          <span className="inline-block px-4 py-1.5 rounded-full bg-[#0B1712]/70 text-[#8FD694] text-xs font-bold tracking-[0.35em] uppercase mb-5 border border-[#8FD694]/40">
            Procedural Systems
          </span>
          <h1
            className="text-center text-[#ECFDF5] font-serif tracking-tighter leading-none"
            style={{ fontSize: "clamp(2.2rem, 5vw + 1rem, 4.6rem)", lineHeight: 0.92, letterSpacing: "-0.02em" }}
          >
            REACTION
            <br />
            <span style={{ color: "#8FD694", fontWeight: 700 }}>DIFFUSION&nbsp;MESH</span>
          </h1>
          <p className="mt-4 max-w-2xl text-center text-[#D8F3DC]/90 font-sans tracking-wide text-sm md:text-base">
            {isScrollMode
              ? "Scroll to morph Gray-Scott chemical presets and drive live Verlet botanical filaments."
              : "Move pointer to seed live chemical waves — Gray-Scott reaction-diffusion + verlet botanical filaments."}
          </p>
        </div>

        {/* Generative preset switcher */}
        <div className="relative z-20 flex flex-col items-center gap-3 pb-1">
          {isScrollMode && (
            <div className="w-full max-w-md h-1 rounded-full bg-[#8FD694]/15 overflow-hidden" aria-hidden="true">
              <div
                className="h-full bg-[#8FD694]"
                style={{ width: `${Math.max(4, scrollPct)}%` }}
              />
            </div>
          )}
          <div
            className="flex flex-wrap gap-3 sm:gap-4 justify-center items-center"
            role="tablist"
            aria-label="Reaction-diffusion presets"
          >
            {PRESETS.map((p, idx) => {
              const active = idx === presetIdx;
              return (
                <button
                  key={p.code}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-label={`Generative preset ${p.code}: ${p.name}`}
                  className={`relative px-4 py-2 rounded-full border backdrop-blur-md transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8FD694] flex items-center gap-2.5 ${
                    active
                      ? "border-[#8FD694] bg-[#8FD694] text-[#0B1712] shadow-[0_12px_28px_rgba(143,214,148,0.32)] scale-105"
                      : "border-[#8FD694]/35 bg-[#0B1712]/75 text-[#D8F3DC] hover:border-[#8FD694]"
                  }`}
                  onClick={() => setPresetIdx(idx)}
                >
                  <span className="font-mono text-xs font-black">{p.code}</span>
                  <span className="font-mono text-[0.68rem] tracking-widest uppercase">{p.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}

export default COMP_075_GenerativeProceduralVisuals;
