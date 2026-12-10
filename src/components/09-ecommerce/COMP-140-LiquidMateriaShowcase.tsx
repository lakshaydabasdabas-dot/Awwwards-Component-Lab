import * as React from "react";
import * as THREE from "three";
import { useInteractionMode, useScrollProgress } from "../../lib/interaction/modeContext";

/**
 * COMP-140 — Liquid Materia Showcase
 * Glass, metallic and liquid material treatments for luxury e-commerce.
 * Obsidian Indigo (#06070A) / Mercury (#6366F1) world.
 *
 * Features:
 * - Three.js raymarched metaballs liquid surface (full-screen GLSL pass, smin blending)
 * - Pointer-reactive metaball field with iridescent fresnel & specular highlights
 * - Interactive alloy finish selector + glassmorphic product inspection
 * - Full lifecycle cleanup, prefers-reduced-motion support, zero-prop mount
 */

// <----3D-DESIGN OF YOUR CHOICE----->
const LIQUID_VERTEX = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

// <----3D-DESIGN OF YOUR CHOICE----->
const LIQUID_FRAGMENT = `
precision highp float;
varying vec2 vUv;
uniform float uAspect;
uniform float uTime;
uniform vec2 uPointer;
uniform vec3 uColorA;
uniform vec3 uColorB;

float sdSphere(vec3 p, vec3 c, float s) {
  return length(p - c) - s;
}

float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

float mapTheScene(vec3 p) {
  vec3 c1 = vec3(sin(uTime * 0.6) * 1.45, cos(uTime * 0.45) * 0.85, sin(uTime * 0.3) * 0.7);
  vec3 c2 = vec3(cos(uTime * 0.4) * 1.35, sin(uTime * 0.7) * 0.95, cos(uTime * 0.55) * 0.65);
  vec3 c3 = vec3(uPointer.x * 1.6, uPointer.y * 1.1, 0.2);
  float d1 = sdSphere(p, c1, 0.95);
  float d2 = sdSphere(p, c2, 0.85);
  float d3 = sdSphere(p, c3, 0.78);
  float d = smin(d1, d2, 0.75);
  d = smin(d, d3, 0.75);
  return d;
}

float raymarch(vec3 ro, vec3 rd, out vec3 hitPos, out vec3 hitNorm) {
  float dO = 0.0;
  for (int i = 0; i < 64; i++) {
    vec3 p = ro + rd * dO;
    float dS = mapTheScene(p);
    if (dS < 0.002) {
      hitPos = p;
      vec2 eps = vec2(0.002, 0.0);
      hitNorm = normalize(vec3(
        mapTheScene(p + eps.xyy) - mapTheScene(p - eps.xyy),
        mapTheScene(p + eps.yxy) - mapTheScene(p - eps.yxy),
        mapTheScene(p + eps.yyx) - mapTheScene(p - eps.yyx)
      ));
      return dO;
    }
    dO += dS;
    if (dO > 12.0) break;
  }
  hitPos = ro + rd * dO;
  hitNorm = vec3(0.0, 0.0, 1.0);
  return dO;
}

float rand(vec2 co) {
  return fract(sin(dot(co.xy, vec2(12.9898, 78.233))) * 43758.5453);
}

void main() {
  vec2 uv = (vUv - 0.5) * vec2(uAspect, 1.0) * 2.0;
  vec3 ro = vec3(0.0, 0.0, -4.4);
  vec3 rd = normalize(vec3(uv, 1.5));

  vec3 hitPos, hitNorm;
  float d = raymarch(ro, rd, hitPos, hitNorm);

  vec3 bg = mix(uColorA, uColorB * 0.25, 0.35 + 0.25 * (1.0 - length(vUv - 0.5)));
  if (d > 11.5) {
    float grain = (rand(vUv + uTime * 0.01) - 0.5) * 0.04;
    gl_FragColor = vec4(bg + grain, 1.0);
    return;
  }

  vec3 lightDir = normalize(vec3(0.5, 0.85, -0.6));
  float diff = max(dot(hitNorm, lightDir), 0.0);
  float spec = pow(max(dot(reflect(-lightDir, hitNorm), -rd), 0.0), 28.0);
  float fresnel = pow(1.0 - clamp(dot(hitNorm, -rd), 0.0, 1.0), 3.2);

  vec3 liquid = mix(uColorA, uColorB, hitPos.y * 0.35 + 0.55);
  liquid = liquid * (0.35 + diff * 0.65) + vec3(0.92, 0.94, 1.0) * spec * 0.65;
  liquid = mix(liquid, vec3(0.88, 0.9, 1.0), fresnel * 0.68);

  float grain = (rand(hitPos.xy + uTime * 0.02) - 0.5) * 0.045;
  gl_FragColor = vec4(liquid + grain, 1.0);
}
`;

// <----INSERT YOUR FORM INPUTS----->
const ALLOYS = [
  { id: "mercury", label: "Obsidian Mercury", colorA: "#06070a", colorB: "#6366f1" },
  { id: "amethyst", label: "Amethyst Alloy", colorA: "#0a0612", colorB: "#a855f7" },
  { id: "cobalt", label: "Cobalt Glass", colorA: "#040812", colorB: "#38bdf8" },
];

// <----INSERT YOUR CARD DESIGN----->
const PRODUCTS = [
  {
    id: "vesper",
    title: "Vesper Timepiece",
    subtitle: "Hand-finished obsidian dial with brushed mercury bezel",
    price: "€4,200",
    spec: "Grade-5 Titanium · 38 mm",
    accent: "#818cf8",
  },
  {
    id: "materia",
    title: "Materia Vessel",
    subtitle: "Liquid-cast ceramic form finished with mineral glaze",
    price: "€1,850",
    spec: "Stoneware · Limited 25",
    accent: "#c084fc",
  },
  {
    id: "lume",
    title: "Lume Object",
    subtitle: "Molten smoked glass sculpture with internal prism core",
    price: "€3,100",
    spec: "Borosilicate · Numbered",
    accent: "#e879f9",
  },
];

export function COMP_140_LiquidMateriaShowcase(): React.JSX.Element {
  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === "scroll";
  const scrollWrapRef = React.useRef<HTMLDivElement>(null);
  const scrollProgress = useScrollProgress(scrollWrapRef, isScrollMode);

  const containerRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const [selectedIdx, setSelectedIdx] = React.useState<number>(0);
  const [alloyIdx, setAlloyIdx] = React.useState<number>(0);
  const alloyRef = React.useRef<number>(0);
  const isScrollRef = React.useRef<boolean>(isScrollMode);
  const scrollProgressRef = React.useRef<number>(0);
  const targetPointer = React.useRef({ x: 0, y: 0 });
  const currentPointer = React.useRef({ x: 0, y: 0 });

  isScrollRef.current = isScrollMode;
  scrollProgressRef.current = scrollProgress;

  React.useEffect(() => {
    if (!isScrollMode) return;
    setSelectedIdx(Math.min(PRODUCTS.length - 1, Math.floor(scrollProgress * PRODUCTS.length)));
    setAlloyIdx(Math.min(ALLOYS.length - 1, Math.floor(scrollProgress * ALLOYS.length)));
  }, [isScrollMode, scrollProgress]);

  const [reduced, setReduced] = React.useState<boolean>(() =>
    typeof window !== "undefined" && window.matchMedia
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false
  );

  React.useEffect(() => {
    alloyRef.current = alloyIdx;
  }, [alloyIdx]);

  React.useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return undefined;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  React.useEffect(() => {
    const el = containerRef.current;
    const canvas = canvasRef.current;
    if (!el || !canvas) return undefined;

    let disposed = false;
    let rafId = 0;

    const getSize = () => ({
      w: Math.max(1, el.clientWidth || 800),
      h: Math.max(1, el.clientHeight || 600),
    });

    const { w: initW, h: initH } = getSize();
    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: false,
      antialias: true,
      powerPreference: "high-performance",
    });
    renderer.setSize(initW, initH);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x06070a, 1);

    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const geometry = new THREE.PlaneGeometry(2, 2);
    // <----3D-DESIGN OF YOUR CHOICE----->
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uAspect: { value: initW / initH },
        uTime: { value: 0 },
        uPointer: { value: new THREE.Vector2(0, 0) },
        uColorA: { value: new THREE.Color(ALLOYS[0].colorA) },
        uColorB: { value: new THREE.Color(ALLOYS[0].colorB) },
      },
      vertexShader: LIQUID_VERTEX,
      fragmentShader: LIQUID_FRAGMENT,
      depthTest: false,
      depthWrite: false,
    });
    // <----3D-DESIGN OF YOUR CHOICE----->
    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    const onPointerMove = (e: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      targetPointer.current.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      targetPointer.current.y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    };
    const onPointerLeave = () => {
      targetPointer.current.x = 0;
      targetPointer.current.y = 0;
    };
    el.addEventListener("pointermove", onPointerMove);
    el.addEventListener("pointerleave", onPointerLeave);

    const onResize = () => {
      if (disposed || !el) return;
      const { w, h } = getSize();
      renderer.setSize(w, h);
      material.uniforms.uAspect.value = w / h;
    };
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(onResize) : null;
    ro?.observe(el);
    window.addEventListener("resize", onResize);

    const targetColorA = new THREE.Color();
    const targetColorB = new THREE.Color();
    const start = performance.now();

    const tick = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const t = reduced ? 0 : (performance.now() - start) / 1000;
      const alloy = ALLOYS[alloyRef.current] ?? ALLOYS[0];

      targetColorA.set(alloy.colorA);
      targetColorB.set(alloy.colorB);
      material.uniforms.uColorA.value.lerp(targetColorA, 0.1);
      material.uniforms.uColorB.value.lerp(targetColorB, 0.1);

      const sp = isScrollRef.current ? scrollProgressRef.current : 0;
      const gx = isScrollRef.current ? Math.sin(sp * Math.PI * 2) * 0.72 : targetPointer.current.x;
      const gy = isScrollRef.current ? (sp - 0.5) * 0.9 : targetPointer.current.y;
      currentPointer.current.x += (gx - currentPointer.current.x) * 0.08;
      currentPointer.current.y += (gy - currentPointer.current.y) * 0.08;
      material.uniforms.uPointer.value.set(currentPointer.current.x, currentPointer.current.y);
      material.uniforms.uTime.value = t + sp * 2.4;

      renderer.render(scene, camera);
      if (!reduced) {
        rafId = requestAnimationFrame(tick);
      }
    };
    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      el.removeEventListener("pointermove", onPointerMove);
      el.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("resize", onResize);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    };
  }, [reduced]);

  const activeProduct = PRODUCTS[selectedIdx] ?? PRODUCTS[0];

  return (
    <div
      ref={scrollWrapRef}
      className={isScrollMode ? "relative w-full min-h-[250vh] overflow-x-clip rounded-[2rem] bg-[#06070a]" : "relative w-full"}
    >
    <section
      ref={containerRef}
      className={
        isScrollMode
          ? "sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full flex flex-col justify-between rounded-[2rem] overflow-hidden border border-[#6366f1]/20 bg-[#06070a] text-[#f4f4f0] shadow-2xl"
          : "relative w-full min-h-[680px] flex flex-col justify-between rounded-[2rem] overflow-hidden border border-[#6366f1]/20 bg-[#06070a] text-[#f4f4f0] shadow-2xl"
      }
      aria-label="Liquid materia product gallery"
      role="region"
    >
      {/* Single full-stage WebGL canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block z-0" />

      <div className="relative z-10 flex-1 flex flex-col justify-between p-6 sm:p-10 pointer-events-none">
        {/* Top Masthead + Alloy Switcher */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-white/10 pb-5">
          <div>
            <span className="block text-[11px] font-mono uppercase tracking-[0.24em] text-[#a5b4fc] mb-1.5">
              {isScrollMode
                ? `SCROLL · ${String(Math.round(scrollProgress * 100)).padStart(2, "0")}% · ${ALLOYS[alloyIdx]?.label ?? "LIQUID"}`
                : "09 · E-Commerce · Liquid Materia"}
            </span>
            <h2 className="m-0 font-serif text-3xl sm:text-5xl font-bold tracking-tight text-white">
              Molten Editions
            </h2>
          </div>

          <div
            className="pointer-events-auto flex flex-wrap items-center gap-2 bg-[#06070a]/75 backdrop-blur-md border border-white/15 rounded-full px-3 py-1.5"
            role="group"
            aria-label="Shader alloy treatment"
          >
            {ALLOYS.map((a, idx) => {
              const isSel = idx === alloyIdx;
              return (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => setAlloyIdx(idx)}
                  aria-pressed={isSel}
                  className={`px-3 py-1 rounded-full text-[11px] font-mono uppercase tracking-wider transition-colors cursor-pointer ${
                    isSel
                      ? "bg-white text-[#06070a] font-bold"
                      : "text-slate-300 hover:text-white"
                  }`}
                >
                  {a.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Product Grid */}
        <div
          className="my-auto py-8 grid grid-cols-1 md:grid-cols-3 gap-6 pointer-events-auto"
          aria-label="Product cards"
        >
          {PRODUCTS.map((p, i) => {
            const isSelected = selectedIdx === i;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedIdx(i)}
                aria-pressed={isSelected}
                aria-label={`${p.title} — ${p.price}`}
                className="group relative text-left rounded-[24px] p-7 min-h-[290px] flex flex-col justify-between transition-all duration-300 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#818cf8] hover:-translate-y-1.5"
                style={{
                  background: isSelected
                    ? "linear-gradient(145deg, rgba(255,255,255,0.16), rgba(15,17,34,0.78))"
                    : "linear-gradient(145deg, rgba(255,255,255,0.09), rgba(8,10,20,0.72))",
                  backdropFilter: "blur(20px)",
                  WebkitBackdropFilter: "blur(20px)",
                  border: isSelected
                    ? `1.5px solid ${p.accent}`
                    : "1px solid rgba(255,255,255,0.18)",
                  boxShadow: isSelected
                    ? `0 24px 50px -15px ${p.accent}55`
                    : "0 16px 36px -14px rgba(0,0,0,0.5)",
                }}
              >
                <div>
                  <div
                    className="w-14 h-14 rounded-2xl mb-5 flex items-center justify-center text-2xl transition-transform duration-300 group-hover:scale-110"
                    style={{
                      background: `radial-gradient(circle at 30% 30%, ${p.accent}44, ${p.accent}12)`,
                      border: `1px solid ${p.accent}66`,
                      color: p.accent,
                      boxShadow: `0 0 28px ${p.accent}33`,
                    }}
                    aria-hidden="true"
                  >
                    ◆
                  </div>
                  <h3 className="m-0 mb-2 text-xl font-bold tracking-tight text-white">
                    {p.title}
                  </h3>
                  <p className="m-0 text-sm leading-relaxed text-slate-300/90">
                    {p.subtitle}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-white/12 flex items-center justify-between gap-3">
                  <span className="text-lg font-bold" style={{ color: p.accent }}>
                    {p.price}
                  </span>
                  <span className="text-xs font-mono uppercase tracking-wider text-slate-300">
                    {isSelected ? "Selected" : "Inspect →"}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Bottom Active Specimen Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-4 text-xs font-mono">
          <div className="flex items-center gap-3">
            <span className="text-[#a5b4fc] uppercase tracking-[0.2em]">Active:</span>
            <span className="text-white font-semibold">{activeProduct.title}</span>
            <span className="text-slate-400">· {activeProduct.spec}</span>
          </div>
          <span className="text-[11px] text-slate-400 uppercase tracking-widest">
            SDF Raymarch Metaballs · WebGL2
          </span>
        </div>
      </div>
    </section>
    </div>
  );
}

export default COMP_140_LiquidMateriaShowcase;