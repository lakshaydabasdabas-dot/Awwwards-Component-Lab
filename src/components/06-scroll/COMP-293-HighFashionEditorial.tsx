import * as React from "react";
import * as THREE from "three";
import { CursorReticle } from "../../motion/legacy-cursor";
import { usePrefersReducedMotion } from "../../motion/reduced-motion";

/**
 * COMP-293 — High-Fashion Editorial
 *
 * Asymmetric high-fashion editorial layout: a Three.js WebGL undulating
 * silk/chiffon fabric surface with analytical surface normals and specular
 * atelier lighting, paired with interactive couture look cards.
 */
interface HighFashionEditorialProps {
  className?: string;
  looks?: Array<{ id: string; title: string; designer: string; season: string }>;
  state?: "idle" | "loading" | "empty" | "error";
}

// <----INSERT YOUR GALLERY ITEMS----->
const DEFAULT_LOOKS = [
  { id: "l1", title: "Silence in Concrete", designer: "Atelier Null", season: "AW26" },
  { id: "l2", title: "Opaque Horizon", designer: "Maison Flou", season: "SS27" },
  { id: "l3", title: "Structural Void", designer: "Studio A", season: "AW27" },
];

// <----INSERT YOUR CARD DESIGN----->
const CHAPTER_NOTES = [
  "Act I · Bias tension & longitudinal silk fall across the studio floor.",
  "Act II · Asymmetric chiffon pleating opens as camera orbits into the crease.",
  "Act III · Full architectural drape lock with gilt rim speculars.",
];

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

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const FABRIC_VERTEX = `
uniform float uTime;
uniform float uScroll;
uniform float uLook;
varying vec3 vNormal;
varying vec2 vUv;
varying float vCrease;

void main() {
  vUv = uv;
  vec3 pos = position;
  float freq = 1.0 + uLook * 0.35 + uScroll * 1.35;
  float amp = 0.32 + uScroll * 0.92;
  float wave = sin(pos.x * freq + uTime * 0.9) * cos(pos.y * 0.85 + uTime * 0.65) * amp;
  float fold = sin(pos.x * 2.2 - pos.y * 1.4 + uTime * 0.5) * (0.16 + uScroll * 0.28);
  float twist = sin(pos.x * 0.55 + uScroll * 3.14159) * uScroll * 0.45;

  float dx = cos(pos.x * freq + uTime * 0.9) * freq * cos(pos.y * 0.85 + uTime * 0.65) * amp
           + cos(pos.x * 2.2 - pos.y * 1.4 + uTime * 0.5) * 2.2 * (0.16 + uScroll * 0.28)
           + cos(pos.x * 0.55 + uScroll * 3.14159) * 0.55 * uScroll * 0.45;
  float dy = -sin(pos.x * freq + uTime * 0.9) * sin(pos.y * 0.85 + uTime * 0.65) * 0.85 * amp
           - cos(pos.x * 2.2 - pos.y * 1.4 + uTime * 0.5) * 1.4 * (0.16 + uScroll * 0.28);

  pos.z += wave + fold + twist;
  vCrease = wave + fold + twist;
  vNormal = normalize(vec3(-dx, -dy, 1.0));
  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
}`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const FABRIC_FRAGMENT = `
uniform vec3 uWeaveA;
uniform vec3 uWeaveB;
uniform vec3 uAccent;
uniform vec2 uPointer;
uniform float uScroll;
varying vec3 vNormal;
varying vec2 vUv;
varying float vCrease;

void main() {
  vec3 n = normalize(vNormal);
  float weave = sin(vUv.x * 140.0) * cos(vUv.y * 140.0) * 0.5 + 0.5;
  vec3 base = mix(uWeaveA, uWeaveB, weave * 0.65);

  vec3 lightDir = normalize(vec3(0.45 + (uPointer.x - 0.5) * 0.9, 0.7 + (0.5 - uPointer.y) * 0.9, 0.85));
  float diff = max(dot(n, lightDir), 0.0);
  float rim = pow(1.0 - max(dot(n, vec3(0.0, 0.0, 1.0)), 0.0), 2.2);
  vec3 accentShift = mix(uAccent, vec3(0.85, 0.72, 0.53), uScroll * 0.65);

  vec3 color = base * (0.52 + diff * (0.95 + uScroll * 0.45))
             + accentShift * rim * (0.42 + uScroll * 0.45)
             + vec3(0.22) * smoothstep(0.12, 0.55, vCrease + uScroll * 0.15);
  gl_FragColor = vec4(color, 0.94);
}`;

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
function HighFashionEditorialGod({
  className,
  looks: propsLooks,
  state: propState = "idle",
}: HighFashionEditorialProps) {
  const reduced = usePrefersReducedMotion();
  const looks = React.useMemo(
    () => (propsLooks && propsLooks.length ? propsLooks : DEFAULT_LOOKS),
    [propsLooks]
  );

  const sectionRef = React.useRef<HTMLElement>(null);
  const stageRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const scrollProgressRef = React.useRef(0);
  const lastScrollLookRef = React.useRef(0);
  const prevScrollRef = React.useRef(0);
  const [scrollProgress, setScrollProgress] = React.useState(0);
  const pointerTargetRef = React.useRef({ x: 0.5, y: 0.5, active: false });
  const smoothPointerRef = React.useRef({ x: 0.5, y: 0.5 });
  const [activeLook, setActiveLook] = React.useState(0);
  const activeLookRef = React.useRef(0);
  activeLookRef.current = activeLook;

  const [error, setError] = React.useState(propState === "error");
  const [loading, setLoading] = React.useState(propState === "loading");

  React.useEffect(() => {
    setLoading(propState === "loading");
    setError(propState === "error");
  }, [propState]);

  React.useEffect(() => {
    if (propState === "empty") return;
    const section = sectionRef.current;
    if (!section) return;
    const host = findScrollHost(section);
    let wheelRaf = 0;

    const onScroll = () => {
      const cur = sectionRef.current;
      if (!cur) return;
      const next = measureScrollProgress(cur);
      const prev = prevScrollRef.current;
      prevScrollRef.current = next;
      scrollProgressRef.current = next;
      setScrollProgress((curr) => (Math.abs(curr - next) > 0.001 || next === 0 || next === 1 ? next : curr));

      if (Math.abs(next - prev) > 0.004 && looks.length > 0) {
        const nextChapter = Math.min(looks.length - 1, Math.floor(next * looks.length));
        if (nextChapter !== lastScrollLookRef.current) {
          lastScrollLookRef.current = nextChapter;
          setActiveLook(nextChapter);
        }
      }
    };

    const onWheel = () => {
      onScroll();
      cancelAnimationFrame(wheelRaf);
      wheelRaf = requestAnimationFrame(onScroll);
    };

    onScroll();
    host?.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true, capture: true });
    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(onScroll) : null;
    ro?.observe(section);
    if (host) ro?.observe(host);

    return () => {
      cancelAnimationFrame(wheelRaf);
      host?.removeEventListener("scroll", onScroll);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("resize", onScroll);
      ro?.disconnect();
    };
  }, [propState, looks.length]);

  React.useEffect(() => {
    if (reduced || propState !== "idle") return;
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;

    const width = Math.max(canvas.clientWidth, stage.clientWidth, 320);
    const height = Math.max(canvas.clientHeight, stage.clientHeight, 480);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, -1.65, 5.8);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    renderer.setSize(width, height, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x0d0a0e, 0);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const fabricGeo = new THREE.PlaneGeometry(11, 8.5, 72, 56);
    const fabricMat = new THREE.ShaderMaterial({
      vertexShader: FABRIC_VERTEX,
      fragmentShader: FABRIC_FRAGMENT,
      uniforms: {
        uTime: { value: 0 },
        uScroll: { value: scrollProgressRef.current },
        uLook: { value: 0 },
        uWeaveA: { value: new THREE.Color(0x2d1e28) },
        uWeaveB: { value: new THREE.Color(0x161118) },
        uAccent: { value: new THREE.Color(0xd14d63) },
        uPointer: { value: new THREE.Vector2(0.5, 0.5) },
      },
      transparent: true,
      side: THREE.DoubleSide,
    });
    // <----3D-DESIGN OF YOUR CHOICE----->
    const fabric = new THREE.Mesh(fabricGeo, fabricMat);
    fabric.rotation.x = -0.38;
    scene.add(fabric);

    let disposed = false;
    let rafId = 0;
    const start = performance.now();

    const animate = (t: number) => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const elapsed = (t - start) / 1000;
      const spVal = scrollProgressRef.current;
      const pTarget = pointerTargetRef.current;
      const pSmooth = smoothPointerRef.current;
      const tx = pTarget.active ? pTarget.x : 0.5;
      const ty = pTarget.active ? pTarget.y : 0.5;
      pSmooth.x += (tx - pSmooth.x) * 0.1;
      pSmooth.y += (ty - pSmooth.y) * 0.1;
      const px = pSmooth.x - 0.5;
      const py = pSmooth.y - 0.5;

      fabricMat.uniforms.uScroll.value = spVal;
      fabricMat.uniforms.uTime.value = elapsed;
      fabricMat.uniforms.uLook.value = activeLookRef.current;
      (fabricMat.uniforms.uPointer.value as THREE.Vector2).set(pSmooth.x, pSmooth.y);

      fabric.rotation.x = -0.38 + spVal * 0.64 + py * 0.14;
      fabric.rotation.y = (spVal - 0.5) * 0.85 + px * 0.18;
      fabric.rotation.z = (spVal - 0.5) * 0.22;
      camera.position.x = Math.sin(spVal * Math.PI * 1.35) * 1.8 + px * 0.45;
      camera.position.y = -1.65 + spVal * 2.05 - py * 0.35;
      camera.position.z = 5.8 - Math.sin(spVal * Math.PI) * 1.85 - spVal * 0.55;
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
      fabricGeo.dispose();
      fabricMat.dispose();
      renderer.dispose();
    };
  }, [reduced, propState]);

  const handlePointerMove = React.useCallback((e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    pointerTargetRef.current.x = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    pointerTargetRef.current.y = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
    pointerTargetRef.current.active = true;
  }, []);

  const handlePointerLeave = React.useCallback(() => {
    pointerTargetRef.current.active = false;
  }, []);

  if (propState === "empty") {
    return (
      <section className="relative w-full min-h-[680px] bg-[#0d0a0e] text-[#f6f1ea] flex items-center justify-center p-8">
        <p className="font-serif text-lg opacity-70">No runway looks archived.</p>
      </section>
    );
  }

  const scrollPct = Math.round(scrollProgress * 100);

  return (
    <section
      ref={sectionRef}
      className={[
        "relative w-full min-h-[260vh] bg-[#0d0a0e] text-[#f6f1ea] overflow-x-clip",
        className ?? "",
      ].join(" ").trim()}
      aria-label="High-Fashion Editorial"
    >
      <div
        ref={stageRef}
        onPointerMove={handlePointerMove}
        onMouseMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onMouseLeave={handlePointerLeave}
        className="sticky top-0 z-10 h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-x-clip flex flex-col justify-between"
      >
        {!reduced && (
          <canvas
            ref={canvasRef}
            className="absolute inset-0 w-full h-full z-0 block"
            aria-hidden="true"
          />
        )}

        <div className="relative z-10 w-full max-w-7xl mx-auto pt-6 md:pt-10 px-6 md:px-10 pb-6 flex-1 flex flex-col justify-between gap-4">
          {/* Live scroll telemetry strip */}
          <div className="flex items-center justify-between gap-4 border-b border-[#d8b888]/20 pb-3">
            <span className="text-[10px] font-mono uppercase tracking-[0.28em] text-[#d8b888]">
              Look 0{activeLook + 1} / 0{looks.length} · {looks[activeLook]?.season ?? "AW26"}
            </span>
            <div className="flex items-center gap-3">
              <div className="w-28 sm:w-40 h-1 bg-white/10 overflow-hidden" aria-hidden="true">
                <div
                  className="h-full bg-gradient-to-r from-[#d14d63] to-[#d8b888]"
                  style={{ width: `${scrollPct}%` }}
                />
              </div>
              <span className="text-[10px] font-mono uppercase tracking-[0.24em] text-[#f6f1ea]">
                SCROLL {scrollPct}%
              </span>
            </div>
          </div>

          {/* Asymmetric hero block */}
          <div className="relative p-6 md:p-9 lg:max-w-3xl bg-[#140e16]/75 backdrop-blur-md border border-[#d8b888]/20">
            <span className="inline-block mb-3 px-3 py-1 text-[10px] uppercase tracking-[0.35em] text-[#d14d63] border border-[#d14d63]/40 bg-[#0d0a0e]/70 font-mono">
              Editorial Feature · Issue 0{activeLook + 1}
            </span>
            <h1
              className="text-5xl sm:text-6xl lg:text-8xl font-serif font-bold text-[#f6f1ea] leading-[0.94] tracking-tighter mb-4 will-change-transform"
              style={
                reduced
                  ? undefined
                  : {
                      transform: `translate3d(${(scrollProgress - 0.5) * -28}px, ${scrollProgress * -16}px, 0) skewX(${(scrollProgress - 0.5) * -8}deg)`,
                    }
              }
            >
              The Cut
            </h1>
            <p
              className="text-sm lg:text-lg text-[#ddd3c7] font-serif leading-relaxed max-w-[46ch]"
              style={
                reduced
                  ? undefined
                  : {
                      transform: `translate3d(0, ${scrollProgress * -10}px, 0)`,
                    }
              }
            >
              A study in tension and release — where sculpted silk meets architectural structure, and the page becomes the runway.
            </p>
          </div>

          {/* Asymmetric looks grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 lg:max-w-4xl">
            {looks.map((look, idx) => {
              const isSelected = idx === activeLook;
              return (
                <button
                  key={look.id}
                  type="button"
                  onClick={() => setActiveLook(idx)}
                  aria-pressed={isSelected}
                  className={`group relative h-44 md:h-48 text-left overflow-hidden border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d14d63] ${
                    isSelected
                      ? "border-[#d14d63] bg-[#18101b]/90 shadow-[0_0_28px_rgba(209,77,99,0.25)]"
                      : "border-white/15 bg-[#0f0b12]/80 hover:border-[#d8b888]/60"
                  }`}
                >
                  {/* Couture silhouette wireframe artwork */}
                  <svg
                    viewBox="0 0 240 160"
                    className="absolute inset-0 w-full h-full opacity-35 group-hover:opacity-55 transition-opacity"
                    aria-hidden="true"
                  >
                    <path
                      d={`M ${30 + idx * 14} 145 Q 120 ${25 + idx * 18} ${210 - idx * 12} 145`}
                      fill="none"
                      stroke={isSelected ? "#d14d63" : "#d8b888"}
                      strokeWidth="1.2"
                    />
                    <path
                      d={`M ${55 + idx * 8} 15 Q 120 ${110 - idx * 10} ${185 - idx * 8} 20`}
                      fill="none"
                      stroke="#f6f1ea"
                      strokeOpacity="0.25"
                      strokeWidth="1"
                      strokeDasharray="4 4"
                    />
                  </svg>

                  <div className="absolute inset-0 bg-gradient-to-t from-[#0d0a0e]/95 via-[#0d0a0e]/40 to-transparent" />
                  <div className="relative z-10 w-full h-full flex items-end p-5">
                    <div>
                      <span className="text-[10px] font-mono uppercase tracking-[0.25em] text-[#d8b888] block mb-1.5">
                        {look.season}
                      </span>
                      <h3
                        className={`text-lg font-serif tracking-tight transition-colors ${
                          isSelected ? "text-[#f6f1ea]" : "text-[#f6f1ea] group-hover:text-[#d14d63]"
                        }`}
                      >
                        {look.title}
                      </h3>
                      <p className="text-xs text-[#b7aca1] font-mono mt-0.5">{look.designer}</p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <CursorReticle color="#d14d63" variant="ring" />

        {loading && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#0d0a0e]/95 backdrop-blur">
            <p className="text-lg text-[#f6f1ea]/80 font-mono animate-pulse">Cutting fabric…</p>
          </div>
        )}
        {error && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#0d0a0e]/90 backdrop-blur">
            <div className="text-center text-[#f6f1ea]/80 font-mono">
              <p className="text-lg">Scene unavailable</p>
              <button
                type="button"
                onClick={() => setError(false)}
                className="mt-4 inline-block text-sm text-[#d14d63] underline cursor-pointer"
              >
                Retry
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Scrolled runway chapters along the 260vh travel */}
      <div className="relative z-20 pointer-events-none mx-auto w-full max-w-7xl px-6 md:px-10 pt-[14vh] pb-[20vh] flex flex-col gap-[32vh]">
        {looks.map((look, idx) => {
          const isCurrent = idx === activeLook;
          return (
            <div key={look.id} className="ml-auto w-full max-w-xs sm:max-w-sm pointer-events-auto">
              <button
                type="button"
                onClick={() => setActiveLook(idx)}
                className={`w-full text-left p-5 border backdrop-blur-md transition-colors cursor-pointer ${
                  isCurrent
                    ? "border-[#d14d63] bg-[#160f1a]/90 shadow-[0_0_24px_rgba(209,77,99,0.22)]"
                    : "border-[#d8b888]/25 bg-[#120d15]/80 hover:border-[#d8b888]/60"
                }`}
              >
                <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.26em] text-[#d14d63] mb-2">
                  <span>Chapter 0{idx + 1}</span>
                  <span className="text-[#d8b888]">{look.season}</span>
                </div>
                <h4 className="text-lg font-serif text-[#f6f1ea] mb-1">{look.title}</h4>
                <p className="text-xs font-serif text-[#cfc5b9] leading-relaxed">
                  {CHAPTER_NOTES[idx % CHAPTER_NOTES.length]}
                </p>
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export default HighFashionEditorialGod;
