import * as React from "react";
import * as THREE from "three";

/**
 * COMP-095 — Generative and Procedural Visuals
 *
 * Scroll-driven generative canvas: a particle field that reorganizes into
 * shifting glyphs/patterns as the user scrolls. Built with Three.js, it
 * degrades gracefully (falls back to a CSS particle layer) when WebGL is
 * unavailable or reduced motion is active. Keyboard-navigable, responsive,
 * honours prefers-reduced-motion.
 *
 * States: idle (default), loading, empty, error.
 */
interface GenerativeProceduralVisualsProps {
  className?: string;
  particleCount?: number;
  state?: "idle" | "loading" | "empty" | "error";
}

type FieldMode = "drift" | "vortex" | "lattice";

// <----INSERT YOUR FORM INPUTS----->
const FIELD_MODES: readonly FieldMode[] = ["drift", "vortex", "lattice"];

// <----INSERT YOUR CARD DESIGN----->
const FIELD_CHAPTERS: ReadonlyArray<{ mode: FieldMode; code: string; title: string; note: string }> = [
  {
    mode: "drift",
    code: "01 · DISPERSION",
    title: "Bioluminescent Drift",
    note: "Particles expand outward along harmonic curl vectors as the runway begins.",
  },
  {
    mode: "vortex",
    code: "02 · SINGULARITY",
    title: "Helical Vortex Acceleration",
    note: "Angular velocity surges and deepens into a multi-turn Z-axis spiral.",
  },
  {
    mode: "lattice",
    code: "03 · CRYSTALLISE",
    title: "Harmonic Lattice Lock",
    note: "Nodes snap into an undulating matrix under full camera push-in.",
  },
];

const DEFAULT_PARTICLE_COUNT = 720;

function findScrollHost(el: HTMLElement | null): HTMLElement | null {
  if (!el || typeof window === "undefined") return null;
  const stage = el.closest('[data-showcase-scroll-stage="true"]');
  if (stage instanceof HTMLElement) return stage;
  let cur: HTMLElement | null = el.parentElement;
  while (cur && cur !== document.body && cur !== document.documentElement) {
    const oy = window.getComputedStyle(cur).overflowY;
    if ((oy === "auto" || oy === "scroll") && cur.scrollHeight > cur.clientHeight + 1) {
      return cur;
    }
    cur = cur.parentElement;
  }
  return null;
}

function measureScrollProgress(el: HTMLElement): number {
  const host = findScrollHost(el);
  if (host) {
    const maxScroll = Math.max(1, host.scrollHeight - host.clientHeight);
    return Math.min(1, Math.max(0, host.scrollTop / maxScroll));
  }
  const doc = document.documentElement;
  const vh = window.innerHeight || doc.clientHeight || 800;
  const rect = el.getBoundingClientRect();
  if (rect.height > vh + 2) {
    const runway = Math.max(1, rect.height - vh);
    return Math.min(1, Math.max(0, -rect.top / runway));
  }
  const winMax = Math.max(1, doc.scrollHeight - vh);
  const winTop = window.scrollY || doc.scrollTop || 0;
  return Math.min(1, Math.max(0, winTop / winMax));
}

function useScrollProgress(
  ref: React.RefObject<HTMLElement | null>,
  onProgress?: (next: number, prev: number) => void
) {
  const [progress, setProgress] = React.useState(0);
  const prevRef = React.useRef(0);
  const onProgressRef = React.useRef(onProgress);
  onProgressRef.current = onProgress;

  React.useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const host = findScrollHost(node);
    let wheelRaf = 0;

    const update = () => {
      const cur = ref.current;
      if (!cur) return;
      const next = measureScrollProgress(cur);
      const prev = prevRef.current;
      prevRef.current = next;
      onProgressRef.current?.(next, prev);
      setProgress((curr) => (Math.abs(curr - next) > 0.001 || next === 0 || next === 1 ? next : curr));
    };

    const onWheel = () => {
      update();
      cancelAnimationFrame(wheelRaf);
      wheelRaf = requestAnimationFrame(update);
    };

    update();
    host?.addEventListener("scroll", update, { passive: true });
    window.addEventListener("scroll", update, { passive: true, capture: true });
    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("resize", update, { passive: true });
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(update) : null;
    ro?.observe(node);
    if (host) ro?.observe(host);

    return () => {
      cancelAnimationFrame(wheelRaf);
      host?.removeEventListener("scroll", update);
      window.removeEventListener("scroll", update, true);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("resize", update);
      ro?.disconnect();
    };
  }, [ref]);

  return progress;
}

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
export function GenerativeProceduralVisuals({
  className,
  particleCount: propsParticleCount = DEFAULT_PARTICLE_COUNT,
  state: forcedState = "idle",
}: GenerativeProceduralVisualsProps) {
  const [error, setError] = React.useState<Error | null>(null);
  const [mode, setMode] = React.useState<FieldMode>("drift");
  const reducedMotion = React.useMemo(
    () =>
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    []
  );
  const sectionRef = React.useRef<HTMLElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const progressRef = React.useRef(0);
  const lastScrollModeIdxRef = React.useRef(0);
  const progress = useScrollProgress(sectionRef, (next, prev) => {
    progressRef.current = next;
    if (Math.abs(next - prev) > 0.004) {
      const idx = Math.min(FIELD_MODES.length - 1, Math.floor(next * FIELD_MODES.length));
      if (idx !== lastScrollModeIdxRef.current) {
        lastScrollModeIdxRef.current = idx;
        setMode(FIELD_MODES[idx]);
      }
    }
  });
  progressRef.current = progress;
  const modeRef = React.useRef<FieldMode>(mode);
  modeRef.current = mode;
  const pointerTargetRef = React.useRef({ x: 0.5, y: 0.5, active: false });
  const smoothPointerRef = React.useRef({ x: 0.5, y: 0.5 });
  const [webglReady, setWebglReady] = React.useState(false);

  React.useEffect(() => {
    if (reducedMotion || forcedState !== "idle") {
      setWebglReady(false);
      return;
    }
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    let disposed = false;
    let raf = 0;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    } catch (err) {
      setWebglReady(false);
      setError(err instanceof Error ? err : new Error("WebGL unavailable"));
      return;
    }

    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(56, w / h, 0.1, 100);
    camera.position.set(0, 0, 5.0);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);

    const count = Math.max(60, propsParticleCount);
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const bases = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      const bx = (Math.random() - 0.5) * 4.4;
      const by = (Math.random() - 0.5) * 3.2;
      const bz = (Math.random() - 0.5) * 2.2;
      bases[i * 3] = bx;
      bases[i * 3 + 1] = by;
      bases[i * 3 + 2] = bz;
      positions[i * 3] = bx;
      positions[i * 3 + 1] = by;
      positions[i * 3 + 2] = bz;

      // Bioluminescent sky-cyan to coral-amber palette
      const hue = i % 3 === 0 ? 0.96 : 0.52 + (i % 17) * 0.008;
      const c = new THREE.Color().setHSL(hue, 0.88, 0.64);
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    // Soft radial sprite texture created once per mount so points render as luminous orbs
    let spriteTexture: THREE.CanvasTexture | null = null;
    if (typeof document !== "undefined") {
      const spriteCanvas = document.createElement("canvas");
      spriteCanvas.width = 64;
      spriteCanvas.height = 64;
      // <----INSERT YOUR SHADER / VISUAL EFFECT----->
      const sctx = spriteCanvas.getContext("2d");
      if (sctx) {
        const grad = sctx.createRadialGradient(32, 32, 2, 32, 32, 32);
        grad.addColorStop(0, "rgba(255,255,255,1)");
        grad.addColorStop(0.45, "rgba(255,255,255,0.65)");
        grad.addColorStop(1, "rgba(255,255,255,0)");
        sctx.fillStyle = grad;
        sctx.fillRect(0, 0, 64, 64);
        spriteTexture = new THREE.CanvasTexture(spriteCanvas);
      }
    }

    // <----3D-DESIGN OF YOUR CHOICE----->
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    const baseSize = spriteTexture ? 0.095 : 0.055;
    const material = new THREE.PointsMaterial({
      size: baseSize,
      map: spriteTexture ?? undefined,
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    // <----3D-DESIGN OF YOUR CHOICE----->
    const points = new THREE.Points(geometry, material);
    scene.add(points);

    const start = performance.now();
    const posAttr = geometry.attributes.position as THREE.BufferAttribute;

    const animate = (time: number) => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const t = (time - start) * 0.001;
      const p = progressRef.current;
      const activeMode = modeRef.current;
      const pt = pointerTargetRef.current;
      const sp = smoothPointerRef.current;
      const tx = pt.active ? pt.x : 0.5;
      const ty = pt.active ? pt.y : 0.5;
      sp.x += (tx - sp.x) * 0.08;
      sp.y += (ty - sp.y) * 0.08;
      const px = sp.x - 0.5;
      const py = sp.y - 0.5;
      const cursorX = px * 3.8;
      const cursorY = -py * 2.6;

      for (let i = 0; i < count; i++) {
        const bx = bases[i * 3];
        const by = bases[i * 3 + 1];
        const bz = bases[i * 3 + 2];
        let nx = bx;
        let ny = by;
        let nz = bz;

        if (activeMode === "vortex") {
          const angle = i * 0.14 + t * (0.75 + p * 1.9) + p * 9.5;
          const rad = 0.25 + ((i % 40) / 40) * (1.2 + p * 1.45);
          nx = Math.cos(angle) * rad;
          ny = Math.sin(angle) * rad * 0.74;
          nz = bz + Math.sin(t + i * 0.2 + p * 5.0) * (0.35 + p * 0.85);
        } else if (activeMode === "lattice") {
          const cols = Math.ceil(Math.sqrt(count));
          const gx = ((i % cols) / cols - 0.5) * (3.6 + p * 0.9);
          const gy = (Math.floor(i / cols) / cols - 0.5) * (2.6 + p * 0.6);
          nx = gx;
          ny = gy + Math.sin(gx * (2.0 + p * 3.0) + t * 1.6 + p * 8.5) * (0.18 + p * 0.45);
          nz = Math.cos(gy * 2.2 + t + p * 6.0) * (0.25 + p * 0.65);
        } else {
          const spread = 0.8 + p * 1.15;
          nx = bx * spread + Math.sin(t * 0.8 + i * 0.37 + p * 5.5) * (0.35 + p * 0.75);
          ny = by * spread + Math.cos(t * 0.65 + i * 0.29 + p * 4.5) * (0.32 + p * 0.65);
          nz = bz + Math.sin(t * 0.5 + i + p * 4.0) * (0.28 + p * 0.7);
        }

        if (pt.active) {
          const dx = nx - cursorX;
          const dy = ny - cursorY;
          const d2 = dx * dx + dy * dy;
          if (d2 > 0.0001 && d2 < 1.8) {
            const d = Math.sqrt(d2);
            const push = (1 - d / 1.34) * 0.28;
            if (push > 0) {
              nx += (dx / d) * push;
              ny += (dy / d) * push;
              nz += push * 0.6;
            }
          }
        }
        posAttr.setXYZ(i, nx, ny, nz);
      }
      posAttr.needsUpdate = true;
      material.size = baseSize * (1 + p * 0.55);
      points.rotation.y = t * 0.16 + (p - 0.5) * 2.8 + px * 0.45;
      points.rotation.x = Math.sin(t * 0.18) * 0.14 + (p - 0.5) * 1.05 + py * 0.3;
      points.rotation.z = (p - 0.5) * 0.65;
      camera.position.x = Math.sin(p * Math.PI * 1.4) * 1.35 + px * 0.55;
      camera.position.y = Math.cos(p * Math.PI) * 0.55 - py * 0.45;
      camera.position.z = 5.0 - p * 2.15;
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
      raf = requestAnimationFrame(animate);
    };

    raf = requestAnimationFrame(animate);
    setWebglReady(true);

    const onResize = () => {
      if (disposed) return;
      const rw = Math.max(1, container.clientWidth);
      const rh = Math.max(1, container.clientHeight);
      camera.aspect = rw / rh;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(rw, rh, false);
    };
    window.addEventListener("resize", onResize);
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(onResize) : null;
    ro?.observe(container);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      ro?.disconnect();
      geometry.dispose();
      material.dispose();
      spriteTexture?.dispose();
      renderer.dispose();
      setWebglReady(false);
    };
  }, [reducedMotion, forcedState, propsParticleCount]);

  // Fallback CSS particle layer when WebGL is off/reduced-motion
  const fallbackDots = React.useMemo(() => {
    const dots = [];
    for (let i = 0; i < Math.min(propsParticleCount, 96); i++) {
      dots.push(i);
    }
    return dots;
  }, [propsParticleCount]);

  if (forcedState === "loading") {
    return (
      <section
        ref={sectionRef}
        className={`relative min-h-[70vh] w-full bg-[#070b14] flex flex-col items-center justify-center ${className ?? ""}`}
        aria-busy="true"
        aria-label="Loading generative visuals"
      >
        <div className="flex flex-col items-center gap-4 text-[#94a3b8]">
          <span className="text-[11px] font-mono tracking-[0.3em] uppercase text-[#38bdf8]">
            Generating particles&hellip;
          </span>
          <div className="w-28 h-1 bg-[#38bdf8]/20 rounded-full overflow-hidden relative">
            <div className="absolute left-0 top-0 h-full w-1/3 bg-[#38bdf8] animate-pulse" />
          </div>
        </div>
      </section>
    );
  }
  if (forcedState === "error" || error) {
    return (
      <section
        ref={sectionRef}
        className={`min-h-[70vh] w-full bg-[#070b14] flex items-center justify-center p-8 text-center ${className ?? ""}`}
        role="alert"
        aria-live="polite"
      >
        <div className="max-w-md">
          <h2 className="text-2xl font-semibold tracking-tight text-[#f8fafc]">Generative visual unavailable</h2>
          <p className="mt-2 text-[#cbd5e1]">{error?.message ?? "The particle field could not initialise."}</p>
          <button
            type="button"
            onClick={() => setError(null)}
            className="mt-6 inline-flex items-center gap-2 rounded border border-[#38bdf8]/40 bg-[#38bdf8]/10 px-4 py-2 text-[#38bdf8] text-sm font-medium transition-colors hover:bg-[#38bdf8]/20 focus:outline-none focus:ring-2 focus:ring-[#38bdf8]"
            aria-label="Retry generative visuals"
          >
            Retry
          </button>
        </div>
      </section>
    );
  }
  if (forcedState === "empty") {
    return (
      <section
        ref={sectionRef}
        className={`min-h-[70vh] w-full bg-[#070b14] flex items-center justify-center p-8 text-center ${className ?? ""}`}
      >
        <div className="max-w-md">
          <h2 className="text-2xl font-semibold tracking-tight text-[#f8fafc]">No field to render</h2>
          <p className="mt-2 text-[#cbd5e1]">The generative canvas is empty.</p>
        </div>
      </section>
    );
  }

  const updatePointer = (el: HTMLElement, clientX: number, clientY: number) => {
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    pointerTargetRef.current.x = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    pointerTargetRef.current.y = Math.min(1, Math.max(0, (clientY - rect.top) / rect.height));
    pointerTargetRef.current.active = true;
  };
  const resetPointer = () => {
    pointerTargetRef.current.active = false;
  };

  const scrollPct = Math.round(progress * 100);

  return (
    <section
      ref={sectionRef}
      className={`relative min-h-[260vh] w-full bg-[#070b14] text-[#f8fafc] overflow-x-clip ${className ?? ""}`}
      aria-label="Generative and procedural visuals"
    >
      <div
        onPointerMove={(e) => updatePointer(e.currentTarget, e.clientX, e.clientY)}
        onMouseMove={(e) => updatePointer(e.currentTarget, e.clientX, e.clientY)}
        onPointerLeave={resetPointer}
        onMouseLeave={resetPointer}
        className="sticky top-0 z-10 h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-x-clip flex flex-col justify-between"
      >
        <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
          <div
            className="absolute -top-24 left-1/4 w-[48vw] h-[48vw] rounded-full bg-[#38bdf8]/12 blur-[130px]"
            style={
              reducedMotion
                ? undefined
                : { transform: `translate(${progress * -120}px, ${progress * 100}px) scale(${1 + progress * 0.25})` }
            }
          />
          <div
            className="absolute bottom-0 right-1/5 w-[42vw] h-[42vw] rounded-full bg-[#fb7185]/12 blur-[130px]"
            style={
              reducedMotion
                ? undefined
                : { transform: `translate(${progress * 110}px, ${progress * -95}px) scale(${1 + progress * 0.2})` }
            }
          />
        </div>

        <div className="relative z-10 mx-auto w-full max-w-6xl px-6 py-8 md:px-10 md:py-10 flex flex-col lg:flex-row gap-8 lg:gap-12 items-center flex-1">
          <div className="w-full lg:w-5/12 shrink-0">
            <div
              className="inline-block rounded border border-[#38bdf8]/35 bg-[#38bdf8]/10 px-3 py-1 text-[11px] font-mono tracking-[0.28em] uppercase text-[#7dd3fc] font-medium mb-4"
              style={{
                transform: reducedMotion
                  ? "skewX(-6deg)"
                  : `skewX(${-6 - progress * 8}deg) translate3d(${progress * -14}px, ${(0.5 - progress) * 20}px, 0)`,
              }}
            >
              03 · Generative field
            </div>
            <h2
              className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-[#f8fafc] leading-[1.05] will-change-transform"
              style={{
                transform: reducedMotion
                  ? undefined
                  : `translate3d(0, ${(0.5 - progress) * 26}px, 0) skewX(${(progress - 0.5) * -6}deg)`,
              }}
            >
              Procedural particles
            </h2>
            <p className="mt-4 text-[#cbd5e1] text-sm md:text-base leading-relaxed max-w-md">
              A Three.js point cloud that drifts and reorganises into shifting glyphs with scroll position and field topology.
            </p>

            {/* Live scroll progress bar */}
            <div className="mt-5 max-w-sm">
              <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.24em] text-[#7dd3fc] mb-1.5">
                <span>Topology {mode}</span>
                <span className="text-[#fda4af]">SCROLL {scrollPct}%</span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden" aria-hidden="true">
                <div
                  className="h-full bg-gradient-to-r from-[#38bdf8] to-[#fb7185]"
                  style={{ width: `${scrollPct}%` }}
                />
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-2" role="group" aria-label="Particle topology mode">
              {FIELD_MODES.map((item) => {
                const active = mode === item;
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setMode(item)}
                    aria-pressed={active}
                    className={`px-3.5 py-1.5 rounded text-xs font-mono uppercase tracking-[0.18em] border transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#38bdf8] ${
                      active
                        ? "bg-[#38bdf8]/20 border-[#38bdf8] text-[#f8fafc]"
                        : "bg-white/[0.03] border-white/15 text-[#94a3b8] hover:text-[#f8fafc] hover:border-white/30"
                    }`}
                  >
                    {item}
                  </button>
                );
              })}
            </div>
          </div>

          <div
            ref={containerRef}
            className="relative w-full lg:w-7/12 aspect-[16/10] md:h-[400px] rounded-lg border border-[#38bdf8]/25 bg-[#0b1220]/80 overflow-hidden shadow-[0_24px_80px_rgba(8,145,178,0.16)]"
            role="region"
            aria-label="Generative particle canvas"
          >
            <canvas
              ref={canvasRef}
              className="absolute inset-0 z-0 w-full h-full block pointer-events-none"
              aria-hidden="true"
            />
            {!webglReady && (
              <div className="relative z-10 h-full w-full flex items-center justify-center p-6">
                <div
                  className="grid grid-cols-8 gap-3"
                  style={
                    reducedMotion
                      ? undefined
                      : { transform: `scale(${0.92 + progress * 0.2}) rotate(${(progress - 0.5) * 18}deg)` }
                  }
                >
                  {fallbackDots.slice(0, 64).map((i) => (
                    <div
                      key={i}
                      className="w-2 h-2 rounded-full"
                      style={{
                        backgroundColor: i % 3 === 0 ? "rgba(251, 113, 133, 0.6)" : "rgba(56, 189, 248, 0.55)",
                        opacity: reducedMotion ? 0.75 : 0.45 + 0.45 * Math.sin(i + progress * 6),
                      }}
                      aria-hidden="true"
                    />
                  ))}
                </div>
              </div>
            )}
            <div className="absolute inset-x-0 bottom-0 z-10 pointer-events-none flex justify-between items-center p-4">
              <span className="text-[10px] font-mono uppercase tracking-[0.22em] text-[#7dd3fc]/85">
                {propsParticleCount} nodes · {mode}
              </span>
              <span className="text-[10px] font-mono uppercase tracking-[0.22em] text-[#fda4af]/85">
                SCROLL {scrollPct}%
              </span>
            </div>
          </div>
        </div>

        <footer className="relative z-10 mx-auto w-full max-w-6xl px-6 py-4 border-t border-white/10 flex items-center justify-between text-[11px] font-mono tracking-[0.2em] uppercase text-[#94a3b8]">
          <span>Field stabilised</span>
          <span>WebGL · Three.js</span>
        </footer>
      </div>

      {/* Scrolled topology chapters along the 260vh travel */}
      <div className="relative z-20 pointer-events-none mx-auto w-full max-w-6xl px-6 md:px-10 pt-[14vh] pb-[20vh] flex flex-col gap-[32vh]">
        {FIELD_CHAPTERS.map((ch) => {
          const isCurrent = mode === ch.mode;
          return (
            <div key={ch.mode} className="ml-auto w-full max-w-xs sm:max-w-sm pointer-events-auto">
              <button
                type="button"
                onClick={() => setMode(ch.mode)}
                className={`w-full text-left p-5 rounded-lg border backdrop-blur-md transition-colors cursor-pointer ${
                  isCurrent
                    ? "bg-[#0e192d]/90 border-[#38bdf8] shadow-[0_0_24px_rgba(56,189,248,0.2)]"
                    : "bg-[#09101f]/80 border-white/15 hover:border-[#38bdf8]/50"
                }`}
              >
                <div className="text-[10px] font-mono uppercase tracking-[0.26em] text-[#7dd3fc] mb-1.5">
                  {ch.code}
                </div>
                <h3 className="text-base font-bold text-[#f8fafc] mb-1">{ch.title}</h3>
                <p className="text-xs text-[#cbd5e1] leading-relaxed">{ch.note}</p>
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}

GenerativeProceduralVisuals.displayName = "GenerativeProceduralVisuals";
