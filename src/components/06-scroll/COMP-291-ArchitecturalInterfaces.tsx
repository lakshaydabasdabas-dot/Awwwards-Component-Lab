import * as React from "react";
import * as THREE from "three";
import { CursorReticle } from "../../motion/legacy-cursor";
import { usePrefersReducedMotion } from "../../motion/reduced-motion";

/**
 * COMP-291 — Architectural Interfaces
 *
 * Scroll-driven architectural interface: Three.js WebGL perspective grid with
 * instanced architectural slabs choreographed to scroll progress and pointer
 * parallax via a bespoke vertex shader. Swiss monospace typography, interactive
 * structural index, and full prefers-reduced-motion support.
 */
interface ArchitecturalInterfacesProps {
  className?: string;
  items?: Array<{ id: string; title: string; caption: string }>;
  state?: "idle" | "loading" | "empty" | "error";
}

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
const DEFAULT_ITEMS = [
  { id: "a1", title: "Foundation", caption: "Load-bearing grid, poured in place" },
  { id: "a2", title: "Facade", caption: "Cladding that reads light at dawn" },
  { id: "a3", title: "Section", caption: "Vertical cut through materiality" },
  { id: "a4", title: "Detail", caption: "Joint tolerance at the millimetre" },
  { id: "a5", title: "Plinth", caption: "The ground that holds the frame" },
];

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const SLAB_VERTEX = `
uniform float uScroll;
uniform float uTime;
uniform float uActive;
attribute float aIndex;
varying float vIndex;
varying float vY;
varying float vActive;

void main() {
  vIndex = aIndex;
  vY = position.y;
  vActive = 1.0 - step(0.5, abs(aIndex - uActive));

  vec4 worldBase = instanceMatrix * vec4(position, 1.0);
  float delay = aIndex * 0.14;
  float cascade = smoothstep(0.0, 1.0, clamp(uScroll * 1.45 - delay * 0.85, 0.0, 1.0));
  float spread = mix(-0.35, 0.9, uScroll);
  worldBase.x *= (1.0 + spread * 0.42);
  worldBase.y += mix(-1.15 + aIndex * 0.1, 0.45 + aIndex * 0.34, cascade)
               + sin(uTime * 1.05 + aIndex * 1.15) * 0.11
               + vActive * 0.46;
  worldBase.z += sin(uScroll * 3.14159 + aIndex * 0.95) * 0.95;

  gl_Position = projectionMatrix * viewMatrix * worldBase;
}`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const SLAB_FRAGMENT = `
uniform float uScroll;
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform vec3 uAccent;
varying float vIndex;
varying float vY;
varying float vActive;

void main() {
  float band = fract(vIndex * 0.6180339887 + vY * 2.5 + uScroll * 0.4);
  vec3 color = mix(uColorA, uColorB, band);
  float edge = smoothstep(0.07, 0.14, abs(vY));
  color = mix(color, vec3(0.95), edge * (0.25 + uScroll * 0.25));
  color = mix(color, uAccent, vActive * (0.65 + uScroll * 0.25));
  gl_FragColor = vec4(color, 0.94);
}`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const GRID_VERTEX = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const GRID_FRAGMENT = `
uniform float uTime;
uniform float uScroll;
varying vec2 vUv;

void main() {
  float density = 24.0 + uScroll * 20.0;
  vec2 cell = step(0.955, fract(vUv * density + vec2(uScroll * 0.65, uScroll * 2.2)));
  float grid = max(cell.x, cell.y);
  float dist = distance(vUv, vec2(0.5));
  float fade = 1.0 - smoothstep(0.14, 0.62, dist);
  float sweep = smoothstep(0.05, 0.0, abs(dist - fract(uScroll * 1.4 + uTime * 0.12) * 0.55));
  vec3 bg = vec3(0.043, 0.055, 0.082);
  vec3 line = vec3(0.38, 0.65, 0.98);
  vec3 color = mix(bg, line, grid * (0.48 + uScroll * 0.38) * fade);
  color += line * sweep * 0.35 * fade;
  color += vec3(0.04, 0.07, 0.12) * sin(vUv.y * 18.0 - uScroll * 12.0 + uTime * 1.1) * fade;
  gl_FragColor = vec4(color, 1.0);
}`;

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
function ArchitecturalInterfacesGod({
  className,
  items: propsItems,
  state: propState = "idle",
}: ArchitecturalInterfacesProps) {
  const reduced = usePrefersReducedMotion();
  const items = React.useMemo(
    () => (propsItems && propsItems.length ? propsItems : DEFAULT_ITEMS),
    [propsItems]
  );

  const sectionRef = React.useRef<HTMLElement>(null);
  const stageRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const scrollProgressRef = React.useRef(0);
  const lastScrollStepRef = React.useRef(0);
  const pointerRef = React.useRef({ x: 0, y: 0 });
  const [progress, setProgress] = React.useState(0);
  const [activeIndex, setActiveIndex] = React.useState(0);
  const activeIndexRef = React.useRef(0);
  activeIndexRef.current = activeIndex;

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
      const step = Math.min(items.length - 1, Math.floor(p * items.length));
      if (step !== lastScrollStepRef.current) {
        lastScrollStepRef.current = step;
        setActiveIndex(step);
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
  }, [items.length, propState]);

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
    camera.position.set(0, 3.8, 8.6);
    camera.lookAt(0, -0.2, 0);

    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    renderer.setSize(width, height, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x0b0e14, 0);

    const slabCount = items.length;
    // <----INSERT YOUR CARD DESIGN----->
    const slabGeo = new THREE.BoxGeometry(1.45, 0.24, 1.45);
    const indices = new Float32Array(slabCount);
    for (let i = 0; i < slabCount; i++) indices[i] = i;
    slabGeo.setAttribute("aIndex", new THREE.InstancedBufferAttribute(indices, 1));

    // <----INSERT YOUR CARD DESIGN----->
    const slabMat = new THREE.ShaderMaterial({
      vertexShader: SLAB_VERTEX,
      fragmentShader: SLAB_FRAGMENT,
      uniforms: {
        uScroll: { value: scrollProgressRef.current },
        uTime: { value: 0 },
        uActive: { value: 0 },
        uColorA: { value: new THREE.Color(0x334155) },
        uColorB: { value: new THREE.Color(0xcbd5e1) },
        uAccent: { value: new THREE.Color(0x60a5fa) },
      },
      transparent: true,
    });

    // <----3D-DESIGN OF YOUR CHOICE----->
    const slabs = new THREE.InstancedMesh(slabGeo, slabMat, slabCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < slabCount; i++) {
      const x = (i - (slabCount - 1) / 2) * 1.85;
      const z = Math.sin(i * 0.9) * 1.1 - 0.6;
      dummy.position.set(x, -0.3, z);
      dummy.rotation.y = (i - 2) * 0.14;
      dummy.updateMatrix();
      slabs.setMatrixAt(i, dummy.matrix);
    }
    slabs.instanceMatrix.needsUpdate = true;
    scene.add(slabs);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const gridGeo = new THREE.PlaneGeometry(34, 34, 1, 1);
    const gridMat = new THREE.ShaderMaterial({
      vertexShader: GRID_VERTEX,
      fragmentShader: GRID_FRAGMENT,
      uniforms: { uTime: { value: 0 }, uScroll: { value: scrollProgressRef.current } },
    });
    const grid = new THREE.Mesh(gridGeo, gridMat);
    grid.rotation.x = -Math.PI / 2;
    grid.position.y = -1.65;
    scene.add(grid);

    let disposed = false;
    let rafId = 0;
    const start = performance.now();

    const animate = (t: number) => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const elapsed = (t - start) / 1000;
      const p = scrollProgressRef.current;

      slabMat.uniforms.uScroll.value = p;
      slabMat.uniforms.uTime.value = elapsed;
      slabMat.uniforms.uActive.value = activeIndexRef.current;
      gridMat.uniforms.uScroll.value = p;
      gridMat.uniforms.uTime.value = elapsed;

      const orbit = (p - 0.5) * 1.9 + pointerRef.current.x * 0.55 + Math.sin(elapsed * 0.25) * 0.15;
      const radius = 8.6 - p * 4.0;
      camera.position.x = Math.sin(orbit) * radius;
      camera.position.z = Math.cos(orbit) * radius;
      camera.position.y = 3.8 - p * 2.35 - pointerRef.current.y * 0.5;
      camera.lookAt((p - 0.5) * 0.9, -0.3 + p * 0.45, 0);
      slabs.rotation.y = (p - 0.5) * 0.55;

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

    const onMouseMove = (e: MouseEvent) => {
      const rect = stage.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      pointerRef.current.x = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      pointerRef.current.y = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };

    window.addEventListener("resize", onResize);
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(onResize) : null;
    ro?.observe(stage);
    stage.addEventListener("mousemove", onMouseMove);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
      ro?.disconnect();
      stage.removeEventListener("mousemove", onMouseMove);
      slabGeo.dispose();
      slabMat.dispose();
      gridGeo.dispose();
      gridMat.dispose();
      renderer.dispose();
    };
  }, [items.length, reduced, propState]);

  if (propState === "empty") {
    return (
      <section className="relative w-full min-h-[680px] bg-[#0b0e14] text-white flex items-center justify-center p-8">
        <p className="font-mono text-sm text-slate-400">No architectural blueprints loaded.</p>
      </section>
    );
  }

  const pct = Math.round(progress * 100);

  return (
    <section
      ref={sectionRef}
      className={[
        "relative w-full min-h-[260vh] bg-[#0b0e14] text-slate-100 overflow-x-clip",
        className ?? "",
      ].join(" ").trim()}
      aria-label="Architectural Interfaces"
    >
      <div
        ref={stageRef}
        className="sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-x-clip flex flex-col justify-between"
      >
        {!reduced && (
          <canvas
            ref={canvasRef}
            className="absolute inset-0 w-full h-full z-0 block"
            aria-hidden="true"
          />
        )}

        <div className="relative z-10 w-full max-w-7xl mx-auto pt-10 md:pt-14 px-6 md:px-10 pb-8 flex-1 flex flex-col justify-between">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            <div
              className="lg:col-span-5"
              style={{
                transform: reduced
                  ? undefined
                  : `translate3d(0, ${(progress - 0.5) * -22}px, 0)`,
              }}
            >
              <span className="inline-block mb-3 text-[10px] font-mono uppercase tracking-[0.35em] text-[#60a5fa]">
                STRUCTURAL SYSTEM · 0{activeIndex + 1} / 0{items.length}
              </span>
              <h2
                className="text-4xl sm:text-5xl xl:text-6xl font-mono font-bold tracking-tighter leading-[1.02] break-words"
                style={{
                  background: "linear-gradient(135deg, #ffffff 0%, #94a3b8 75%)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                  transform: reduced ? undefined : `skewX(${(progress - 0.5) * -6}deg)`,
                  transformOrigin: "left center",
                }}
              >
                Architectural
              </h2>
              <div className="mt-4 h-1 w-40 bg-white/10 rounded-full overflow-hidden">
                <span
                  className="block h-full bg-[#60a5fa] rounded-full transition-[width] duration-150"
                  style={{ width: `${Math.max(15, pct)}%` }}
                />
              </div>
              <p className="mt-5 text-sm text-slate-300 font-mono leading-relaxed max-w-sm">
                Structural grid systems and perspective slabs choreographed to scroll elevation and camera orbit.
              </p>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {items.map((it, idx) => {
                const selected = idx === activeIndex;
                return (
                  <button
                    key={it.id}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    onMouseEnter={() => setActiveIndex(idx)}
                    aria-pressed={selected}
                    className={`text-left p-4 border backdrop-blur-sm transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#60a5fa] ${
                      selected
                        ? "bg-[#111827]/85 border-[#60a5fa]/80 shadow-[0_0_24px_rgba(96,165,250,0.22)]"
                        : "bg-[#0b0e14]/70 border-white/12 hover:border-white/30"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[10px] font-mono tracking-widest text-[#60a5fa]">
                        AXIS · 0{idx + 1}
                      </span>
                      <span
                        className={`w-2 h-2 rounded-full ${selected ? "bg-[#60a5fa]" : "bg-white/20"}`}
                        aria-hidden="true"
                      />
                    </div>
                    <h3 className="text-base font-mono text-white tracking-tight">{it.title}</h3>
                    <p className="mt-1 text-xs text-slate-400 font-mono leading-snug">{it.caption}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-4 text-[11px] font-mono text-slate-400">
            <span>ACTIVE SLAB: {items[activeIndex]?.title.toUpperCase()}</span>
            <div className="flex items-center gap-3">
              <span className="text-[#60a5fa] tracking-widest">SCROLL {String(pct).padStart(2, "0")}%</span>
              <div className="w-28 h-1.5 bg-white/10 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#60a5fa] transition-[width] duration-100"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <span className="hidden sm:inline">PERSPECTIVE GRID · 32×32 MATRIX</span>
            </div>
          </div>
        </div>

        <CursorReticle color="#60a5fa" variant="ring" />

        {loading && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#0b0e14]/95 backdrop-blur">
            <p className="text-base text-white/80 font-mono animate-pulse">Rendering architectural grid…</p>
          </div>
        )}
        {error && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#0b0e14]/90 backdrop-blur">
            <div className="text-center text-white/80 font-mono">
              <p className="text-lg">Scene unavailable</p>
              <button
                type="button"
                onClick={() => setError(false)}
                className="mt-4 inline-block text-sm text-[#60a5fa] underline cursor-pointer"
              >
                Retry
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Scrolled narrative checkpoints across the runway */}
      <div className="relative z-20 w-full max-w-7xl mx-auto px-6 md:px-10 pt-10 pb-24 pointer-events-none">
        <div className="max-w-sm space-y-[20vh]">
          {items.map((it, idx) => {
            const active = idx === activeIndex;
            return (
              <article
                key={it.id}
                className={`pointer-events-auto border p-5 backdrop-blur-md transition-colors ${
                  active
                    ? "bg-[#0f172a]/90 border-[#60a5fa]/70 shadow-[0_12px_36px_rgba(96,165,250,0.18)]"
                    : "bg-[#0b0e14]/80 border-white/12"
                }`}
              >
                <div className="flex items-center justify-between text-[10px] font-mono tracking-[0.25em] uppercase text-[#60a5fa] mb-2">
                  <span>CHAPTER 0{idx + 1}</span>
                  <span>ELEV +{Math.round((idx / Math.max(1, items.length - 1)) * 100)}%</span>
                </div>
                <h4 className="text-base font-mono font-bold text-white">{it.title}</h4>
                <p className="mt-1.5 text-xs font-mono text-slate-300 leading-relaxed">{it.caption}</p>
                <button
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  className="mt-3 text-[10px] font-mono uppercase tracking-[0.2em] text-[#60a5fa] hover:underline cursor-pointer"
                >
                  Focus slab 0{idx + 1}
                </button>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default ArchitecturalInterfacesGod;
