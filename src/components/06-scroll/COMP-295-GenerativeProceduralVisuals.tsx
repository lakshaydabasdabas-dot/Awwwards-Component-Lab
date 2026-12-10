import * as React from "react";
import * as THREE from "three";
import { CursorReticle } from "../../motion/legacy-cursor";
import { usePrefersReducedMotion } from "../../motion/reduced-motion";

/**
 * COMP-295 — Generative & Procedural Visuals
 *
 * Three.js WebGL generative noise terrain: vertex-displaced topography driven
 * by multi-octave fBM noise, scroll elevation, and interactive seed/layer
 * controls. Uses ref-backed uniforms so re-seeding never recreates WebGL.
 */
interface GenerativeProceduralVisualsProps {
  className?: string;
  state?: "idle" | "loading" | "empty" | "error";
}

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
const LAYERS = [
  { id: 1, name: "Layer 1", detail: "Low-frequency tectonic swell", octaves: 1.0, color: "#38bdf8" },
  { id: 2, name: "Layer 2", detail: "Mid-band harmonic ridge", octaves: 1.75, color: "#5eead4" },
  { id: 3, name: "Layer 3", detail: "High-frequency thermal crest", octaves: 2.6, color: "#fb7185" },
] as const;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const SURFACE_VERTEX = `
uniform float uTime;
uniform float uScroll;
uniform float uSeed;
uniform float uOctave;
varying vec3 vPosition;
varying float vElevation;
varying vec2 vUv;

float hash3(vec3 p) {
  p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}

float vnoise(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hash3(i + vec3(0,0,0)), hash3(i + vec3(1,0,0)), f.x),
        mix(hash3(i + vec3(0,1,0)), hash3(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(hash3(i + vec3(0,0,1)), hash3(i + vec3(1,0,1)), f.x),
        mix(hash3(i + vec3(0,1,1)), hash3(i + vec3(1,1,1)), f.x), f.y),
    f.z
  );
}

void main() {
  vUv = uv;
  vec3 pos = position;
  vec3 q = pos * (0.38 * uOctave * (1.0 + uScroll * 0.85))
         + vec3(uSeed * 19.0 + uScroll * 2.4, uSeed * 7.0 - uScroll * 1.6, uScroll * 1.2);
  float n = vnoise(q + vec3(0.0, uTime * 0.35, 0.0)) * 0.6
          + vnoise(q * 2.1 - vec3(uTime * 0.25, 0.0, 0.0)) * 0.3
          + vnoise(q * 4.3 + vec3(0.0, 0.0, uTime * 0.4)) * 0.15;
  float wave = sin(pos.x * 0.75 + uScroll * 8.0) * cos(pos.y * 0.65 - uScroll * 5.0) * (0.12 + uScroll * 0.55);
  float lift = max(0.0, n) * (1.15 + uScroll * 3.1) + wave;
  pos.z += lift;
  vPosition = pos;
  vElevation = lift;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
}`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const SURFACE_FRAGMENT = `
uniform float uTime;
uniform float uScroll;
uniform float uSeed;
uniform vec2 uPointer;
uniform float uPointerActive;
varying vec3 vPosition;
varying float vElevation;
varying vec2 vUv;

void main() {
  float contourFreq = 10.0 + uScroll * 16.0;
  float contour = smoothstep(0.82, 0.96, abs(sin(vElevation * contourFreq + uSeed)));
  vec3 abyss = vec3(0.04, 0.06, 0.11);
  vec3 cyan = vec3(0.22, 0.74, 0.97);
  vec3 thermal = vec3(0.98, 0.44, 0.52);
  vec3 crest = vec3(0.99, 0.84, 0.46);

  vec3 color = mix(abyss, cyan, smoothstep(0.15, 1.35, vElevation));
  color = mix(color, thermal, smoothstep(1.15, 2.35 - uScroll * 0.45, vElevation));
  color = mix(color, crest, smoothstep(2.1, 3.4, vElevation) * (0.35 + uScroll * 0.65));
  color += vec3(0.35, 0.85, 0.82) * contour * (0.4 + uScroll * 0.35);
  float ptrDist = distance(vUv, vec2(uPointer.x, 1.0 - uPointer.y));
  float ptrGlow = smoothstep(0.38, 0.0, ptrDist) * 0.32 * uPointerActive;
  color += vec3(0.38, 0.88, 0.98) * ptrGlow;
  float edge = 1.0 - smoothstep(0.25, 0.54, distance(vUv, vec2(0.5)));
  gl_FragColor = vec4(color * (0.45 + 0.55 * edge), 0.95);
}`;

// <----INSERT YOUR CARD DESIGN----->
const CHAPTERS = [
  { id: "c1", tag: "PHASE 01", title: "Abyssal Seed", desc: "Low-frequency tectonic floor establishing base contour harmonics.", metric: "0.0× AMPLITUDE", layerIdx: 0 },
  { id: "c2", tag: "PHASE 02", title: "Tectonic Swell", desc: "Mid-scroll crustal lift amplifies fBM octaves across the mesh.", metric: "1.8× AMPLITUDE", layerIdx: 1 },
  { id: "c3", tag: "PHASE 03", title: "Harmonic Ridge", desc: "Standing cross-waves shear contour spacing into dense ridges.", metric: "2.7× AMPLITUDE", layerIdx: 1 },
  { id: "c4", tag: "PHASE 04", title: "Thermal Crest", desc: "Peak camera dive illuminates superheated ridge peaks in gold.", metric: "3.9× AMPLITUDE", layerIdx: 2 },
] as const;

function findScrollHost(el: HTMLElement | null): HTMLElement | null {
  if (!el) return null;
  const stage = el.closest('[data-showcase-scroll-stage="true"]');
  if (stage instanceof HTMLElement) return stage;
  let parent = el.parentElement;
  while (parent) {
    const oy = window.getComputedStyle(parent).overflowY;
    if ((oy === "auto" || oy === "scroll") && parent.scrollHeight > parent.clientHeight + 1) {
      return parent;
    }
    parent = parent.parentElement;
  }
  return null;
}

function readHostProgress(host: HTMLElement | null): number {
  if (host) {
    const max = Math.max(1, host.scrollHeight - host.clientHeight);
    return Math.min(1, Math.max(0, host.scrollTop / max));
  }
  const doc = document.documentElement;
  const max = Math.max(1, doc.scrollHeight - window.innerHeight);
  const top = window.scrollY || doc.scrollTop || 0;
  return Math.min(1, Math.max(0, top / max));
}

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
function GenerativeProceduralVisualsGod({
  className,
  state: propState = "idle",
}: GenerativeProceduralVisualsProps) {
  const reduced = usePrefersReducedMotion();
  const sectionRef = React.useRef<HTMLElement>(null);
  const stageRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);

  const scrollProgressRef = React.useRef(0);
  const lastScrollLayerRef = React.useRef(1);
  const pointerTargetRef = React.useRef({ x: 0.5, y: 0.5, active: false });
  const smoothPointerRef = React.useRef({ x: 0.5, y: 0.5 });

  const handlePointerMove = React.useCallback((e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    pointerTargetRef.current.x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    pointerTargetRef.current.y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    pointerTargetRef.current.active = true;
  }, []);

  const handlePointerLeave = React.useCallback(() => {
    pointerTargetRef.current.active = false;
  }, []);

  const [progress, setProgress] = React.useState(0);
  const [seed, setSeed] = React.useState(0.42);
  const seedRef = React.useRef(seed);
  seedRef.current = seed;

  const [activeLayer, setActiveLayer] = React.useState(1);
  const octaveRef = React.useRef<number>(LAYERS[1].octaves);
  octaveRef.current = LAYERS[activeLayer].octaves;

  const [error, setError] = React.useState(propState === "error");
  const [loading, setLoading] = React.useState(propState === "loading");

  React.useEffect(() => {
    setLoading(propState === "loading");
    setError(propState === "error");
  }, [propState]);

  React.useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const host = findScrollHost(section);
    let wheelRaf = 0;

    const measure = () => {
      const p = readHostProgress(host);
      scrollProgressRef.current = p;
      setProgress((prev) => (Math.abs(prev - p) >= 0.002 ? p : prev));
      const nextLayer = p < 0.34 ? 0 : p < 0.67 ? 1 : 2;
      if (nextLayer !== lastScrollLayerRef.current) {
        lastScrollLayerRef.current = nextLayer;
        setActiveLayer(nextLayer);
      }
    };

    const onWheel = () => {
      cancelAnimationFrame(wheelRaf);
      wheelRaf = requestAnimationFrame(measure);
    };

    measure();
    host?.addEventListener("scroll", measure, { passive: true });
    host?.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("scroll", measure, { passive: true, capture: true });
    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("resize", measure, { passive: true });
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    ro?.observe(section);
    if (host) ro?.observe(host);

    return () => {
      cancelAnimationFrame(wheelRaf);
      host?.removeEventListener("scroll", measure);
      host?.removeEventListener("wheel", onWheel);
      window.removeEventListener("scroll", measure, true);
      window.removeEventListener("wheel", onWheel);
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
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 2.8, 7.6);
    camera.lookAt(0, -0.3, 0);

    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    renderer.setSize(width, height, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x070b12, 0);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const geo = new THREE.PlaneGeometry(16, 14, 96, 84);
    const mat = new THREE.ShaderMaterial({
      vertexShader: SURFACE_VERTEX,
      fragmentShader: SURFACE_FRAGMENT,
      uniforms: {
        uTime: { value: 0 },
        uScroll: { value: scrollProgressRef.current },
        uSeed: { value: seedRef.current },
        uOctave: { value: octaveRef.current },
        uPointer: { value: new THREE.Vector2(0.5, 0.5) },
        uPointerActive: { value: 0 },
      },
      transparent: true,
    });
    // <----3D-DESIGN OF YOUR CHOICE----->
    const surface = new THREE.Mesh(geo, mat);
    surface.rotation.x = -Math.PI / 2.8;
    surface.position.y = -0.6;
    scene.add(surface);

    let disposed = false;
    let rafId = 0;
    let smoothActive = 0;
    const start = performance.now();

    const animate = (t: number) => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const elapsed = (t - start) / 1000;
      const p = scrollProgressRef.current;
      const ptr = pointerTargetRef.current;
      const sm = smoothPointerRef.current;
      const tx = ptr.active ? ptr.x : 0.5;
      const ty = ptr.active ? ptr.y : 0.5;
      sm.x += (tx - sm.x) * 0.08;
      sm.y += (ty - sm.y) * 0.08;
      smoothActive += ((ptr.active ? 1 : 0) - smoothActive) * 0.08;
      const ox = sm.x - 0.5;
      const oy = sm.y - 0.5;

      mat.uniforms.uScroll.value = p;
      mat.uniforms.uTime.value = elapsed;
      mat.uniforms.uSeed.value = seedRef.current;
      mat.uniforms.uOctave.value = octaveRef.current;
      mat.uniforms.uPointer.value.set(sm.x, sm.y);
      mat.uniforms.uPointerActive.value = smoothActive;

      surface.rotation.z = -ox * 0.2 + (p - 0.5) * 1.15;
      surface.rotation.x = -Math.PI / 2.8 + oy * 0.14 + (p - 0.5) * 0.42;
      camera.position.set(
        ox * 0.9 + Math.sin(p * Math.PI) * 1.35,
        2.8 - p * 1.4 - oy * 0.45,
        7.6 - p * 3.1
      );
      camera.lookAt(0, -0.35 + p * 0.45, 0);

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

  if (propState === "empty") {
    return (
      <section className="relative w-full min-h-[680px] bg-[#070b12] text-white flex items-center justify-center p-8">
        <p className="font-mono text-sm text-slate-400">Procedural terrain seed unavailable.</p>
      </section>
    );
  }

  const pct = Math.round(progress * 100);
  const activeChapterIdx = Math.min(CHAPTERS.length - 1, Math.floor(progress * CHAPTERS.length));

  return (
    <section
      ref={sectionRef}
      className={[
        "relative w-full min-h-[260vh] bg-[#070b12] text-slate-100 overflow-x-clip",
        className ?? "",
      ].join(" ").trim()}
      aria-label="Generative & Procedural Visuals"
    >
      <div
        ref={stageRef}
        onPointerMove={handlePointerMove}
        onMouseMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onMouseLeave={handlePointerLeave}
        className="sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-x-clip flex flex-col justify-between"
      >
        {!reduced && (
          <canvas
            ref={canvasRef}
            className="absolute inset-0 w-full h-full z-0 block"
            aria-hidden="true"
          />
        )}

        <div className="relative z-10 w-full max-w-6xl mx-auto pt-12 md:pt-16 px-6 md:px-10 pb-8 flex-1 flex flex-col justify-between">
          <div className="flex flex-col lg:flex-row gap-8 lg:gap-12 items-start justify-between">
            <div
              className="lg:w-5/12"
              style={{
                transform: reduced
                  ? undefined
                  : `translate3d(0, ${(progress - 0.5) * -20}px, 0)`,
              }}
            >
              <span className="inline-block mb-3 text-[10px] font-mono uppercase tracking-[0.35em] text-[#5eead4]">
                TOPOGRAPHIC fBM · SEED {seed.toFixed(3)} · {CHAPTERS[activeChapterIdx]?.tag}
              </span>
              <h2
                className="text-5xl lg:text-7xl font-mono font-bold text-white tracking-tighter leading-none mb-4"
                style={{
                  transform: reduced ? undefined : `skewX(${(progress - 0.5) * -6}deg)`,
                  transformOrigin: "left center",
                }}
              >
                Noise
              </h2>
              <div className="h-1 w-40 bg-white/10 rounded-full overflow-hidden">
                <span
                  className="block h-full bg-[#38bdf8] rounded-full transition-[width] duration-150"
                  style={{ width: `${Math.max(15, pct)}%` }}
                />
              </div>
              <p className="mt-5 text-sm text-slate-300 font-mono leading-relaxed max-w-md">
                A procedural fBM noise field displaces a living WebGL topographic surface. Scroll to climb from abyssal floor to thermal crest.
              </p>
              <button
                type="button"
                onClick={() => setSeed(Number((Math.random() * 9.9 + 0.1).toFixed(3)))}
                className="mt-5 px-5 py-2.5 border border-[#5eead4]/50 bg-[#0b1320]/80 text-[#5eead4] text-xs font-mono uppercase tracking-[0.2em] hover:bg-[#5eead4] hover:text-[#070b12] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5eead4]"
              >
                Reseed Terrain
              </button>
            </div>

            <div className="lg:w-7/12 grid grid-cols-1 sm:grid-cols-3 gap-4 w-full">
              {LAYERS.map((layer, idx) => {
                const selected = idx === activeLayer;
                return (
                  <button
                    key={layer.id}
                    type="button"
                    onClick={() => setActiveLayer(idx)}
                    aria-pressed={selected}
                    className={`flex flex-col justify-between text-left p-5 h-36 border backdrop-blur-sm transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                      selected
                        ? "border-white bg-[#0d1526]/85 shadow-[0_0_24px_rgba(56,189,248,0.24)]"
                        : "border-white/12 bg-[#070b12]/65 hover:border-white/35"
                    }`}
                  >
                    <div
                      className="h-2 w-full"
                      style={{
                        background: `linear-gradient(90deg, ${layer.color}, transparent)`,
                      }}
                    />
                    <div>
                      <span className="text-[10px] uppercase tracking-[0.25em] font-mono block mb-1" style={{ color: layer.color }}>
                        {layer.name}
                      </span>
                      <p className="text-xs text-slate-300 font-mono leading-snug">{layer.detail}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-8 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-4 text-[11px] font-mono text-slate-400">
            <span>ACTIVE OCTAVE SCALE: ×{LAYERS[activeLayer].octaves.toFixed(2)}</span>
            <div className="flex items-center gap-3">
              <span className="text-[#5eead4] tracking-widest">SCROLL {String(pct).padStart(2, "0")}%</span>
              <div className="w-28 h-1.5 bg-white/10 rounded-full overflow-hidden">
                <div
                  className="h-full transition-[width] duration-100"
                  style={{ width: `${pct}%`, backgroundColor: LAYERS[activeLayer].color }}
                />
              </div>
              <span className="hidden sm:inline">CONTOUR SHADER · GLSL 3D NOISE</span>
            </div>
          </div>
        </div>

        <CursorReticle color={LAYERS[activeLayer].color} variant="glow" />

        {loading && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#070b12]/95 backdrop-blur">
            <p className="text-lg text-white/80 font-mono animate-pulse">Generating surface…</p>
          </div>
        )}
        {error && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#070b12]/90 backdrop-blur">
            <div className="text-center text-white/80 font-mono">
              <p className="text-lg">Scene unavailable</p>
              <button
                type="button"
                onClick={() => setError(false)}
                className="mt-4 inline-block text-sm text-[#5eead4] underline cursor-pointer"
              >
                Retry
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Scrolled narrative chapters */}
      <div className="relative z-20 w-full max-w-6xl mx-auto px-6 md:px-10 pt-10 pb-24 pointer-events-none">
        <div className="max-w-sm space-y-[26vh]">
          {CHAPTERS.map((ch, idx) => {
            const active = idx === activeChapterIdx;
            const color = LAYERS[ch.layerIdx].color;
            return (
              <article
                key={ch.id}
                className={`pointer-events-auto border p-5 backdrop-blur-md transition-colors ${
                  active
                    ? "bg-[#0d1526]/90 border-white/60 shadow-[0_12px_36px_rgba(56,189,248,0.2)]"
                    : "bg-[#070b12]/80 border-white/12"
                }`}
              >
                <div className="flex items-center justify-between text-[10px] font-mono tracking-[0.25em] uppercase mb-2" style={{ color }}>
                  <span>{ch.tag}</span>
                  <span>{ch.metric}</span>
                </div>
                <h4 className="text-base font-mono font-bold text-white">{ch.title}</h4>
                <p className="mt-1.5 text-xs font-mono text-slate-300 leading-relaxed">{ch.desc}</p>
                <button
                  type="button"
                  onClick={() => setActiveLayer(ch.layerIdx)}
                  className="mt-3 text-[10px] font-mono uppercase tracking-[0.2em] hover:underline cursor-pointer"
                  style={{ color }}
                >
                  Apply {LAYERS[ch.layerIdx].name}
                </button>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default GenerativeProceduralVisualsGod;
