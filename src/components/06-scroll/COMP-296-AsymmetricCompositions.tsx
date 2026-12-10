import * as React from "react";
import * as THREE from "three";
import { CursorReticle } from "../../motion/legacy-cursor";
import { usePrefersReducedMotion } from "../../motion/reduced-motion";

/**
 * COMP-296 — Asymmetric Compositions
 *
 * Asymmetric editorial composition engine: overlapping rotated fragments
 * choreographed to scroll progress, paired with a WebGL constellation point-cloud
 * using circular soft shader sprites and Swiss print typography.
 */
interface AsymmetricCompositionsProps {
  className?: string;
  state?: "idle" | "loading" | "empty" | "error";
}

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const FRAGMENT_VERTEX = `
uniform float uTime;
uniform float uScroll;
uniform vec2 uPointer;
attribute float aIndex;
attribute vec3 aOffset;
varying float vIndex;

void main() {
  vIndex = aIndex;
  vec3 pos = position + aOffset * (0.4 + uScroll * 0.55);
  float seed = fract(aIndex * 0.618);
  float swirl = uScroll * 4.2 + uTime * (0.22 + uScroll * 0.9);
  float ang = swirl * (0.35 + seed * 0.65);
  float c = cos(ang);
  float s = sin(ang);
  pos.xy = mat2(c, -s, s, c) * pos.xy * (0.78 + uScroll * 1.15);
  pos.x += sin(uTime * 0.55 + aIndex * 0.35 + uScroll * 5.0) * (0.45 + uScroll * 0.65);
  pos.y += cos(uTime * 0.45 + aIndex * 0.27 + uScroll * 4.0) * (0.4 + uScroll * 0.55);
  pos.z += sin(aIndex * 0.4 + uScroll * 6.2831) * (0.5 + uScroll * 1.85);
  pos.xy += uPointer * (0.55 + 0.65 * seed);
  vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
  gl_PointSize = clamp((16.0 + uScroll * 16.0 + 12.0 * seed) / max(-mvPosition.z, 1.0), 2.5, 11.0);
  gl_Position = projectionMatrix * mvPosition;
}`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const FRAGMENT_FRAGMENT = `
uniform float uTime;
uniform float uScroll;
varying float vIndex;

void main() {
  float d = distance(gl_PointCoord, vec2(0.5));
  if (d > 0.5) discard;
  float soft = 1.0 - smoothstep(0.08, 0.5, d);
  float pulse = 0.45 + 0.45 * sin(uTime * 1.4 + vIndex * 0.5 + uScroll * 6.0);
  vec3 cobalt = vec3(0.38, 0.54, 0.97);
  vec3 sienna = vec3(0.88, 0.35, 0.28);
  vec3 bone = vec3(0.94, 0.92, 0.88);
  vec3 color = mix(cobalt, sienna, fract(vIndex * 0.618 + uScroll * 0.35));
  color = mix(color, bone, 0.22 + uScroll * 0.22);
  gl_FragColor = vec4(color, soft * (0.48 + pulse * 0.42 + uScroll * 0.14));
}`;

function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v));
}

function resolveScrollHost(el: HTMLElement | null): HTMLElement | null {
  if (!el || typeof window === "undefined") return null;
  const stage = el.closest('[data-showcase-scroll-stage="true"]');
  if (stage instanceof HTMLElement) return stage;
  let cur: HTMLElement | null = el.parentElement;
  while (cur) {
    const oy = window.getComputedStyle(cur).overflowY;
    if (oy === "auto" || oy === "scroll" || oy === "overlay") return cur;
    cur = cur.parentElement;
  }
  return null;
}

// <----INSERT YOUR CHART DATA----->
const ASYMMETRIC_SPREADS = [
  {
    id: "A" as const,
    chapter: "Chapter I · 00%",
    title: "The margin is the message",
    body: "What sits outside the column defines the column. Asymmetry is not accident — it is intent made visible.",
    tag: "FRAGMENT A",
    offset: "OFFSET -2°",
    caption: "Cantilevered folio axis · Click to isolate",
    accent: "#e05a47",
    targetProgress: 0,
  },
  {
    id: "B" as const,
    chapter: "Chapter II · 50%",
    title: "Fragments in orbit",
    body: "Each block rotates away from the grid, held in tension by constellation coordinates and vortex drift.",
    tag: "FRAGMENT B",
    offset: "OFFSET +2°",
    caption: "Counter-balanced orbit plane · Click to isolate",
    accent: "#6089f7",
    targetProgress: 0.52,
  },
  {
    id: "B" as const,
    chapter: "Chapter III · 100%",
    title: "Equilibrium at full travel",
    body: "At full scroll extension, parallax shear and deep constellation zoom lock the spread into Swiss precision.",
    tag: "AXIS LOCK",
    offset: "OFFSET 0°",
    caption: "Terminal constellation alignment · Click to inspect",
    accent: "#f0ece1",
    targetProgress: 1,
  },
];

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
function AsymmetricCompositionsGod({
  className,
  state: propState = "idle",
}: AsymmetricCompositionsProps) {
  const reduced = usePrefersReducedMotion();
  const sectionRef = React.useRef<HTMLElement>(null);
  const stageRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const scrollProgressRef = React.useRef(0);
  const [scrollProgress, setScrollProgress] = React.useState(0);
  const pointerTargetRef = React.useRef({ x: 0.5, y: 0.5, active: false });
  const smoothPointerRef = React.useRef({ x: 0.5, y: 0.5 });
  const [activeFragment, setActiveFragment] = React.useState<"A" | "B">("A");
  const [activeSpread, setActiveSpread] = React.useState(0);
  const [error, setError] = React.useState(propState === "error");
  const [loading, setLoading] = React.useState(propState === "loading");

  React.useEffect(() => {
    setLoading(propState === "loading");
    setError(propState === "error");
  }, [propState]);

  React.useEffect(() => {
    if (propState === "empty") return;
    const outer = sectionRef.current;
    if (!outer) return;

    let lastQuantized = -1;
    let rafMeasure = 0;

    const measure = () => {
      const host = resolveScrollHost(outer);
      let p = 0;
      if (host && host.scrollHeight - host.clientHeight > 1) {
        p = clamp01(host.scrollTop / Math.max(1, host.scrollHeight - host.clientHeight));
      } else {
        const doc = document.documentElement;
        const winTop = window.scrollY || doc.scrollTop || 0;
        const winMax = doc.scrollHeight - window.innerHeight;
        if (winMax > 1 && outer.offsetHeight >= doc.scrollHeight * 0.6) {
          p = clamp01(winTop / Math.max(1, winMax));
        } else {
          const rect = outer.getBoundingClientRect();
          const vh = window.innerHeight || 800;
          p = clamp01(-rect.top / Math.max(1, rect.height - vh));
        }
      }

      scrollProgressRef.current = p;
      const quantized = Math.round(p * 250);
      if (quantized !== lastQuantized) {
        lastQuantized = quantized;
        setScrollProgress(p);
        const spreadIdx = Math.min(2, Math.max(0, Math.round(p * 2)));
        setActiveSpread((prev) => (prev === spreadIdx ? prev : spreadIdx));
        setActiveFragment((prev) => {
          const nextFrag = p < 0.48 ? "A" : "B";
          return prev === nextFrag ? prev : nextFrag;
        });
      }
    };

    const scheduleMeasure = () => {
      measure();
      cancelAnimationFrame(rafMeasure);
      rafMeasure = requestAnimationFrame(measure);
    };

    const host = resolveScrollHost(outer);
    measure();
    host?.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("scroll", measure, { passive: true, capture: true });
    window.addEventListener("wheel", scheduleMeasure, { passive: true, capture: true });
    window.addEventListener("resize", measure, { passive: true });
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    ro?.observe(outer);
    if (host) ro?.observe(host);

    return () => {
      cancelAnimationFrame(rafMeasure);
      host?.removeEventListener("scroll", measure);
      window.removeEventListener("scroll", measure, true);
      window.removeEventListener("wheel", scheduleMeasure, true);
      window.removeEventListener("resize", measure);
      ro?.disconnect();
    };
  }, [propState]);

  React.useEffect(() => {
    if (reduced || propState !== "idle") return;
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;

    const width = Math.max(canvas.clientWidth, stage.clientWidth, 320);
    const height = Math.max(canvas.clientHeight, stage.clientHeight, 480);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 100);
    camera.position.set(0, 0, 8.4);
    camera.lookAt(0, 0, 0);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    } catch {
      return;
    }
    renderer.setSize(width, height, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x0d0e11, 0);

    const count = 540;
    // <----3D-DESIGN OF YOUR CHOICE----->
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const offsets = new Float32Array(count * 3);
    const indices = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 12;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 9;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 4.5;
      offsets[i * 3] = (Math.random() - 0.5) * 6;
      offsets[i * 3 + 1] = (Math.random() - 0.5) * 5;
      offsets[i * 3 + 2] = (Math.random() - 0.5) * 3.5;
      indices[i] = i;
    }

    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("aOffset", new THREE.BufferAttribute(offsets, 3));
    geo.setAttribute("aIndex", new THREE.BufferAttribute(indices, 1));

    // <----3D-DESIGN OF YOUR CHOICE----->
    const mat = new THREE.ShaderMaterial({
      vertexShader: FRAGMENT_VERTEX,
      fragmentShader: FRAGMENT_FRAGMENT,
      uniforms: {
        uTime: { value: 0 },
        uScroll: { value: scrollProgressRef.current },
        uPointer: { value: new THREE.Vector2(0, 0) },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    // <----3D-DESIGN OF YOUR CHOICE----->
    const cloud = new THREE.Points(geo, mat);
    scene.add(cloud);

    let disposed = false;
    let rafId = 0;
    const start = performance.now();

    const animate = (t: number) => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const elapsed = (t - start) / 1000;
      const p = scrollProgressRef.current;
      const target = pointerTargetRef.current;
      const smooth = smoothPointerRef.current;
      const tx = target.active ? target.x : 0.5;
      const ty = target.active ? target.y : 0.5;
      smooth.x += (tx - smooth.x) * 0.08;
      smooth.y += (ty - smooth.y) * 0.08;
      const px = smooth.x - 0.5;
      const py = smooth.y - 0.5;

      mat.uniforms.uScroll.value = p;
      mat.uniforms.uTime.value = elapsed;
      mat.uniforms.uPointer.value.set(px, -py);

      cloud.rotation.y = (p - 0.5) * 2.15 + Math.sin(elapsed * 0.14) * 0.18 + px * 0.45;
      cloud.rotation.x = (p - 0.5) * 0.85 - py * 0.3;
      cloud.rotation.z = p * 0.95;

      camera.position.x = Math.sin(p * Math.PI * 1.25) * 2.2 + px * 1.05;
      camera.position.y = (p - 0.5) * 1.4 - py * 0.75;
      camera.position.z = 8.4 - p * 3.4;
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };
    rafId = requestAnimationFrame(animate);

    const onResize = () => {
      if (disposed) return;
      const w = Math.max(stage.clientWidth, 1);
      const h = Math.max(stage.clientHeight, 1);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };

    window.addEventListener("resize", onResize);
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(onResize) : null;
    ro?.observe(stage);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
      ro?.disconnect();
      geo.dispose();
      mat.dispose();
      renderer.dispose();
    };
  }, [reduced, propState]);

  const jumpToSpread = (frag: "A" | "B", spreadIdx: number, targetProgress: number) => {
    setActiveFragment(frag);
    setActiveSpread(spreadIdx);
    const outer = sectionRef.current;
    if (!outer) return;
    const host = resolveScrollHost(outer);
    const behavior: ScrollBehavior = reduced ? "auto" : "smooth";
    if (host && host.scrollHeight - host.clientHeight > 1) {
      host.scrollTo({ top: targetProgress * (host.scrollHeight - host.clientHeight), behavior });
    } else {
      const doc = document.documentElement;
      const winMax = doc.scrollHeight - window.innerHeight;
      if (winMax > 1) window.scrollTo({ top: targetProgress * winMax, behavior });
    }
  };

  if (propState === "empty") {
    return (
      <section className="relative w-full min-h-[640px] bg-[#0d0e11] text-[#f0ece1] flex items-center justify-center p-8">
        <p className="font-serif text-lg opacity-70">No asymmetric spreads composed.</p>
      </section>
    );
  }

  const updatePointer = (clientX: number, clientY: number, el: HTMLElement) => {
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    pointerTargetRef.current = {
      x: Math.max(0, Math.min(1, (clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (clientY - rect.top) / rect.height)),
      active: true,
    };
  };

  const scrollPct = Math.round(scrollProgress * 100);

  return (
    <section
      ref={sectionRef}
      onPointerMove={(e) => updatePointer(e.clientX, e.clientY, e.currentTarget)}
      onMouseMove={(e) => updatePointer(e.clientX, e.clientY, e.currentTarget)}
      onPointerLeave={() => { pointerTargetRef.current.active = false; }}
      onMouseLeave={() => { pointerTargetRef.current.active = false; }}
      className={[
        "relative w-full min-h-[260vh] bg-[#0d0e11] text-[#f0ece1] overflow-x-clip",
        className ?? "",
      ].join(" ").trim()}
      aria-label="Asymmetric Compositions"
    >
      {/* Sticky WebGL stage + pinned Swiss editorial HUD */}
      <div
        ref={stageRef}
        className="sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-x-clip flex flex-col justify-between z-10"
      >
        {!reduced && (
          <canvas
            ref={canvasRef}
            className="absolute inset-0 w-full h-full z-0 block pointer-events-none"
            aria-hidden="true"
          />
        )}

        {/* Scroll-choreographed geometric Swiss wireframes */}
        <div
          className="pointer-events-none hidden md:block absolute top-14 right-12 w-56 h-56 border border-[#6089f7]/35 z-0"
          style={
            reduced
              ? { transform: "rotate(8deg)" }
              : {
                  transform: `translate3d(${(scrollProgress * -52).toFixed(1)}px, ${(scrollProgress * 28).toFixed(1)}px, 0) rotate(${(8 + scrollProgress * 82).toFixed(1)}deg)`,
                }
          }
          aria-hidden="true"
        />
        <div
          className="pointer-events-none hidden md:block absolute bottom-20 left-1/3 w-48 h-48 border border-[#e05a47]/35 z-0"
          style={
            reduced
              ? { transform: "rotate(-6deg)" }
              : {
                  transform: `translate3d(${(scrollProgress * 56).toFixed(1)}px, ${(scrollProgress * -36).toFixed(1)}px, 0) rotate(${(-6 - scrollProgress * 76).toFixed(1)}deg)`,
                }
          }
          aria-hidden="true"
        />

        <div className="relative z-10 w-full max-w-7xl mx-auto pt-8 md:pt-14 px-6 md:px-12 pb-6 flex-1 flex flex-col justify-between pointer-events-none">
          <div className="lg:w-[44%] pointer-events-auto">
            <div className="flex items-center justify-between gap-4 mb-3">
              <span className="text-[10px] font-mono uppercase tracking-[0.38em] text-[#e05a47]">
                SWISS EDITORIAL · ASYMMETRY
              </span>
              <span className="text-[11px] font-mono uppercase tracking-[0.22em] px-2.5 py-0.5 border border-[#6089f7]/60 bg-[#0d0e11]/85 text-[#f0ece1]">
                SCROLL {String(scrollPct).padStart(2, "0")}%
              </span>
            </div>

            <h1
              className="text-5xl sm:text-6xl lg:text-7xl xl:text-8xl font-serif font-bold text-[#f0ece1] leading-[0.95] tracking-tighter mb-4 origin-left"
              style={
                reduced
                  ? undefined
                  : {
                      transform: `translate3d(${((scrollProgress - 0.5) * -42).toFixed(1)}px, ${((0.5 - scrollProgress) * 16).toFixed(1)}px, 0) skewX(${((scrollProgress - 0.5) * -10).toFixed(2)}deg)`,
                    }
              }
            >
              Off-Grid
            </h1>

            <div className="w-full max-w-sm mb-5">
              <div className="h-[3px] w-full bg-[#f0ece1]/15 overflow-hidden">
                <div
                  className="h-full"
                  style={{
                    width: `${Math.max(4, scrollPct)}%`,
                    backgroundColor: activeFragment === "A" ? "#e05a47" : "#6089f7",
                    transition: reduced ? "none" : "width 120ms linear, background-color 200ms ease",
                  }}
                />
              </div>
            </div>

            <p className="text-sm md:text-base text-[#ccc6b8] font-serif leading-relaxed max-w-[42ch] mb-6">
              Editorial fragments break the column — overlapping, tilted, and choreographed to scroll progress with asymmetric precision.
            </p>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => jumpToSpread("A", 0, 0)}
                aria-pressed={activeFragment === "A"}
                className={`px-3.5 py-2 text-[11px] font-mono uppercase tracking-[0.22em] border transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e05a47] ${
                  activeFragment === "A"
                    ? "border-[#e05a47] bg-[#16141a]/90 text-[#f0ece1] -rotate-1"
                    : "border-[#f0ece1]/20 bg-[#0d0e11]/75 text-[#ccc6b8] hover:border-[#f0ece1]/50"
                }`}
              >
                Fragment A · -2°
              </button>
              <button
                type="button"
                onClick={() => jumpToSpread("B", 1, 0.52)}
                aria-pressed={activeFragment === "B"}
                className={`px-3.5 py-2 text-[11px] font-mono uppercase tracking-[0.22em] border transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6089f7] ${
                  activeFragment === "B"
                    ? "border-[#6089f7] bg-[#121622]/90 text-[#f0ece1] rotate-1"
                    : "border-[#f0ece1]/20 bg-[#0d0e11]/75 text-[#ccc6b8] hover:border-[#f0ece1]/50"
                }`}
              >
                Fragment B · +2°
              </button>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-[#f0ece1]/12 flex flex-wrap items-center justify-between gap-4 text-[11px] font-mono text-[#a9a397] pointer-events-auto">
            <span>ACTIVE AXIS: FRAGMENT {activeFragment} · SPREAD 0{activeSpread + 1}/03</span>
            <span style={{ color: activeFragment === "A" ? "#e05a47" : "#6089f7" }}>
              SCROLL {scrollPct}% · VORTEX CONSTELLATION
            </span>
          </div>
        </div>

        {loading && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#0d0e11]/95 backdrop-blur">
            <p className="text-lg text-[#f0ece1]/80 font-mono animate-pulse">Laying out fragments…</p>
          </div>
        )}
        {error && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#0d0e11]/90 backdrop-blur">
            <div className="text-center text-[#f0ece1]/80 font-mono">
              <p className="text-lg">Scene unavailable</p>
              <button
                type="button"
                onClick={() => setError(false)}
                className="mt-4 inline-block text-sm text-[#e05a47] underline cursor-pointer"
              >
                Retry
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Scrolled asymmetric checkpoint spreads */}
      <div className="relative z-20 mt-6 lg:-mt-[54vh] w-full max-w-7xl mx-auto px-6 md:px-12 pb-36 pointer-events-none">
        <div className="lg:ml-auto lg:w-[52%] space-y-[46vh]">
          {ASYMMETRIC_SPREADS.map((spread, idx) => {
            const isSelected = activeSpread === idx;
            const tilt = idx === 0 ? -1.5 : idx === 1 ? 1.5 : 0;
            const delta = scrollProgress - spread.targetProgress;
            return (
              <article
                key={spread.chapter}
                style={
                  reduced
                    ? undefined
                    : {
                        transform: `translate3d(${(delta * (idx % 2 === 0 ? 22 : -22)).toFixed(1)}px, ${(delta * -20).toFixed(1)}px, 0) rotate(${(tilt + delta * (idx % 2 === 0 ? -4 : 4)).toFixed(2)}deg)`,
                      }
                }
                className="pointer-events-auto"
              >
                <button
                  type="button"
                  onClick={() => jumpToSpread(spread.id, idx, spread.targetProgress)}
                  aria-pressed={isSelected}
                  className={`w-full p-6 border backdrop-blur-md flex flex-col justify-between text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 ${
                    isSelected
                      ? idx === 0
                        ? "border-[#e05a47] bg-[#16141a]/90 focus-visible:ring-[#e05a47]"
                        : "border-[#6089f7] bg-[#121622]/90 focus-visible:ring-[#6089f7]"
                      : "border-[#f0ece1]/20 bg-[#0d0e11]/82 hover:border-[#f0ece1]/45 focus-visible:ring-[#e05a47]"
                  }`}
                >
                  <div className="flex justify-between items-center text-[10px] font-mono uppercase tracking-widest mb-2" style={{ color: spread.accent }}>
                    <span>{spread.chapter} · {spread.tag}</span>
                    <span>{spread.offset}</span>
                  </div>
                  <h3 className="text-2xl lg:text-3xl font-serif text-[#f0ece1] tracking-tight leading-tight">
                    {spread.title}
                  </h3>
                  <p className="mt-2.5 text-sm text-[#bdb7aa] font-serif leading-relaxed">
                    {spread.body}
                  </p>
                  <svg viewBox="0 0 320 68" className="w-full h-14 my-3" aria-hidden="true">
                    {idx === 0 && (
                      <>
                        <line x1="8" y1="36" x2="312" y2="18" stroke="#e05a47" strokeOpacity="0.7" strokeWidth="1.3" />
                        <circle cx="96" cy="29" r="18" fill="none" stroke="#f0ece1" strokeOpacity="0.5" strokeWidth="1" />
                        <rect x="200" y="14" width="64" height="40" fill="none" stroke="#6089f7" strokeOpacity="0.7" strokeWidth="1" transform="rotate(-6 232 34)" />
                      </>
                    )}
                    {idx === 1 && (
                      <>
                        <circle cx="72" cy="34" r="22" fill="none" stroke="#6089f7" strokeOpacity="0.75" strokeWidth="1.2" strokeDasharray="3 3" />
                        <circle cx="164" cy="34" r="14" fill="none" stroke="#e05a47" strokeOpacity="0.75" strokeWidth="1.2" />
                        <line x1="20" y1="52" x2="300" y2="16" stroke="#f0ece1" strokeOpacity="0.4" strokeWidth="1" />
                      </>
                    )}
                    {idx === 2 && (
                      <>
                        <rect x="40" y="12" width="240" height="44" fill="none" stroke="#f0ece1" strokeOpacity="0.35" strokeWidth="1" />
                        <line x1="40" y1="56" x2="280" y2="12" stroke="#6089f7" strokeOpacity="0.7" strokeWidth="1.2" />
                        <circle cx="160" cy="34" r="16" fill="none" stroke="#e05a47" strokeOpacity="0.8" strokeWidth="1.3" />
                      </>
                    )}
                  </svg>
                  <span className="text-xs font-mono text-[#ccc6b8]">
                    {spread.caption}
                  </span>
                </button>
              </article>
            );
          })}
        </div>
      </div>

      <CursorReticle color={activeFragment === "A" ? "#e05a47" : "#6089f7"} variant="ring" />
    </section>
  );
}

export default AsymmetricCompositionsGod;
