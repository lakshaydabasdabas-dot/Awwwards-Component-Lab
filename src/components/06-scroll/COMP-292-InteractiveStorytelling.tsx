import * as React from "react";
import * as THREE from "three";
import { CursorReticle } from "../../motion/legacy-cursor";
import { usePrefersReducedMotion } from "../../motion/reduced-motion";

/**
 * COMP-292 — Interactive Storytelling
 *
 * Scroll-driven narrative engine: a Three.js WebGL stack of translucent
 * editorial pages that curl and illuminate as you switch chapters or scroll.
 * Warm literary espresso-parchment palette, accessible chapter controls,
 * and prefers-reduced-motion support.
 */
interface InteractiveStorytellingProps {
  className?: string;
  chapters?: Array<{ id: string; title: string; body: string }>;
  state?: "idle" | "loading" | "empty" | "error";
}

// <----INSERT YOUR CARD DESIGN----->
const DEFAULT_CHAPTERS = [
  {
    id: "c1",
    title: "Prologue",
    body: "The grid was never empty. It waited, silent, for a hand to turn the page.",
  },
  {
    id: "c2",
    title: "Interlude",
    body: "Each scroll is a gesture — a breath drawn across the surface of the story.",
  },
  {
    id: "c3",
    title: "Epilogue",
    body: "And when the final page settles, the reader becomes the architecture.",
  },
];

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const PAGE_VERTEX = `
uniform float uScroll;
uniform float uTime;
uniform float uActive;
attribute float aIndex;
varying float vIndex;
varying vec2 vUv;
varying float vHighlight;

void main() {
  vIndex = aIndex;
  vUv = uv;
  vHighlight = 1.0 - step(0.5, abs(aIndex - uActive));

  vec4 pos = instanceMatrix * vec4(position, 1.0);
  float phase = uTime * 0.9 + aIndex * 1.25;
  float scrollPhase = uScroll * 9.0;
  float curl = sin(uv.x * 3.14159 + phase + scrollPhase) * (0.28 + uScroll * 0.62);
  float fanSpread = (aIndex - 1.0) * (uScroll * 1.15);
  pos.x += fanSpread + sin(uv.y * 2.6 + scrollPhase) * (0.08 + uScroll * 0.24);
  pos.z += curl + vHighlight * 0.55 + cos(uv.y * 3.14159 + scrollPhase * 0.7) * uScroll * 0.35;
  pos.y += cos(uv.y * 2.0 + phase) * (0.06 + uScroll * 0.14);
  gl_Position = projectionMatrix * modelViewMatrix * pos;
}`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const PAGE_FRAGMENT = `
uniform float uScroll;
uniform vec3 uInk;
uniform vec3 uPaper;
uniform vec3 uAccent;
varying float vIndex;
varying vec2 vUv;
varying float vHighlight;

void main() {
  // Subtle ruled editorial lines across parchment leaf
  float line = smoothstep(0.92, 0.98, abs(sin(vUv.y * 54.0 + uScroll * 6.0)));
  float margin = step(0.08, vUv.x) * step(vUv.x, 0.92);
  vec3 base = mix(uInk, uPaper, 0.22 + vHighlight * 0.25 + uScroll * 0.14);
  base = mix(base, uAccent, line * margin * (0.25 + vHighlight * 0.35 + uScroll * 0.2));

  float edgeGlow = smoothstep(0.45, 0.5, max(abs(vUv.x - 0.5), abs(vUv.y - 0.5)));
  base = mix(base, uAccent, edgeGlow * (0.35 + vHighlight * 0.45 + uScroll * 0.2));
  gl_FragColor = vec4(base, 0.66 + vHighlight * 0.28);
}`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const DUST_VERTEX = `
uniform float uScroll;
uniform float uTime;
attribute float aSeed;
varying float vSeed;

void main() {
  vSeed = aSeed;
  vec3 pos = position;
  float angle = uScroll * (2.6 + aSeed * 2.4) + uTime * (0.18 + uScroll * 0.55);
  float c = cos(angle);
  float s = sin(angle);
  pos.xz = mat2(c, -s, s, c) * pos.xz * (0.85 + uScroll * 0.95);
  pos.y += sin(uTime * 0.7 + aSeed * 12.0 + uScroll * 6.28) * (0.2 + uScroll * 0.55);
  vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
  gl_PointSize = clamp((14.0 + uScroll * 18.0) / max(-mvPosition.z, 1.0), 2.0, 7.5);
  gl_Position = projectionMatrix * mvPosition;
}`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const DUST_FRAGMENT = `
uniform vec3 uPaper;
uniform vec3 uAccent;
uniform float uScroll;
varying float vSeed;

void main() {
  float d = distance(gl_PointCoord, vec2(0.5));
  if (d > 0.5) discard;
  float alpha = (1.0 - smoothstep(0.1, 0.5, d)) * (0.35 + uScroll * 0.5);
  vec3 color = mix(uPaper, uAccent, fract(vSeed * 7.31));
  gl_FragColor = vec4(color, alpha);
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

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
function InteractiveStorytellingGod({
  className,
  chapters: propsChapters,
  state: propState = "idle",
}: InteractiveStorytellingProps) {
  const reduced = usePrefersReducedMotion();
  const chapters = React.useMemo(
    () => (propsChapters && propsChapters.length ? propsChapters : DEFAULT_CHAPTERS),
    [propsChapters]
  );

  const sectionRef = React.useRef<HTMLElement>(null);
  const stageRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const scrollProgressRef = React.useRef(0);
  const [scrollProgress, setScrollProgress] = React.useState(0);
  const [activeChapter, setActiveChapter] = React.useState(0);
  const activeChapterRef = React.useRef(0);
  activeChapterRef.current = activeChapter;
  const pointerTargetRef = React.useRef({ x: 0.5, y: 0.5, active: false });
  const smoothPointerRef = React.useRef({ x: 0.5, y: 0.5 });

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
        if (chapters.length > 1) {
          const nextChapter = Math.min(
            chapters.length - 1,
            Math.max(0, Math.round(p * (chapters.length - 1)))
          );
          setActiveChapter((prev) => (prev === nextChapter ? prev : nextChapter));
        }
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
  }, [chapters.length, propState]);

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
    camera.position.set(0.4, 0.2, 6.2);
    camera.lookAt(0, 0, 0);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    } catch {
      return;
    }
    renderer.setSize(width, height, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x110e0d, 0);

    const pageCount = Math.max(chapters.length, 3);
    // <----3D-DESIGN OF YOUR CHOICE----->
    const pageGeo = new THREE.PlaneGeometry(2.5, 3.3, 28, 28);
    const indices = new Float32Array(pageCount);
    for (let i = 0; i < pageCount; i++) indices[i] = i;
    pageGeo.setAttribute("aIndex", new THREE.InstancedBufferAttribute(indices, 1));

    // <----INSERT YOUR CARD DESIGN----->
    const pageMat = new THREE.ShaderMaterial({
      vertexShader: PAGE_VERTEX,
      fragmentShader: PAGE_FRAGMENT,
      uniforms: {
        uScroll: { value: scrollProgressRef.current },
        uTime: { value: 0 },
        uActive: { value: activeChapterRef.current },
        uInk: { value: new THREE.Color(0x1c1715) },
        uPaper: { value: new THREE.Color(0xd6c7b2) },
        uAccent: { value: new THREE.Color(0xe07a5f) },
      },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    // <----3D-DESIGN OF YOUR CHOICE----->
    const pages = new THREE.InstancedMesh(pageGeo, pageMat, pageCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < pageCount; i++) {
      const offset = i - (pageCount - 1) / 2;
      dummy.position.set(offset * 1.15 - 0.15, offset * -0.18, -Math.abs(offset) * 0.45);
      dummy.rotation.y = -0.25 + offset * 0.22;
      dummy.rotation.x = 0.08;
      dummy.updateMatrix();
      pages.setMatrixAt(i, dummy.matrix);
    }
    pages.instanceMatrix.needsUpdate = true;
    scene.add(pages);

    const dustCount = 240;
    // <----3D-DESIGN OF YOUR CHOICE----->
    const dustGeo = new THREE.BufferGeometry();
    const dustPos = new Float32Array(dustCount * 3);
    const dustSeed = new Float32Array(dustCount);
    for (let i = 0; i < dustCount; i++) {
      dustPos[i * 3] = (Math.random() - 0.5) * 8.5;
      dustPos[i * 3 + 1] = (Math.random() - 0.5) * 6.5;
      dustPos[i * 3 + 2] = (Math.random() - 0.5) * 4.5;
      dustSeed[i] = Math.random();
    }
    dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
    dustGeo.setAttribute("aSeed", new THREE.BufferAttribute(dustSeed, 1));
    // <----3D-DESIGN OF YOUR CHOICE----->
    const dustMat = new THREE.ShaderMaterial({
      vertexShader: DUST_VERTEX,
      fragmentShader: DUST_FRAGMENT,
      uniforms: {
        uScroll: { value: scrollProgressRef.current },
        uTime: { value: 0 },
        uPaper: { value: new THREE.Color(0xd6c7b2) },
        uAccent: { value: new THREE.Color(0xe07a5f) },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    // <----3D-DESIGN OF YOUR CHOICE----->
    const dust = new THREE.Points(dustGeo, dustMat);
    scene.add(dust);

    let disposed = false;
    let rafId = 0;
    const start = performance.now();

    const animate = (t: number) => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const elapsed = (t - start) / 1000;
      const p = scrollProgressRef.current;
      const pt = pointerTargetRef.current;
      const sp = smoothPointerRef.current;
      const tx = pt.active ? pt.x : 0.5;
      const ty = pt.active ? pt.y : 0.5;
      sp.x += (tx - sp.x) * 0.08;
      sp.y += (ty - sp.y) * 0.08;
      const px = sp.x - 0.5;
      const py = sp.y - 0.5;

      pageMat.uniforms.uScroll.value = p;
      pageMat.uniforms.uTime.value = elapsed;
      pageMat.uniforms.uActive.value = activeChapterRef.current;
      dustMat.uniforms.uScroll.value = p;
      dustMat.uniforms.uTime.value = elapsed;

      pages.rotation.y = (p - 0.5) * 1.85 + Math.sin(elapsed * 0.25) * 0.14 + px * 0.42;
      pages.rotation.x = (p - 0.5) * 0.46 + py * 0.25;
      pages.rotation.z = Math.sin(p * Math.PI) * 0.22;

      const orbitAngle = (p - 0.5) * 1.45;
      const zoomDist = 6.2 - Math.sin(p * Math.PI) * 2.0 - p * 0.85;
      camera.position.x = Math.sin(orbitAngle) * 2.4 + px * 1.05;
      camera.position.y = (p - 0.5) * 1.4 - py * 0.65;
      camera.position.z = zoomDist;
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
      pageGeo.dispose();
      pageMat.dispose();
      dustGeo.dispose();
      dustMat.dispose();
      renderer.dispose();
    };
  }, [chapters.length, reduced, propState]);

  const selectChapter = (idx: number) => {
    setActiveChapter(idx);
    const outer = sectionRef.current;
    if (!outer) return;
    const host = resolveScrollHost(outer);
    const targetProgress = chapters.length > 1 ? idx / (chapters.length - 1) : 0;
    const behavior: ScrollBehavior = reduced ? "auto" : "smooth";
    if (host && host.scrollHeight - host.clientHeight > 1) {
      const maxScroll = host.scrollHeight - host.clientHeight;
      host.scrollTo({ top: targetProgress * maxScroll, behavior });
    } else {
      const doc = document.documentElement;
      const winMax = doc.scrollHeight - window.innerHeight;
      if (winMax > 1) {
        window.scrollTo({ top: targetProgress * winMax, behavior });
      }
    }
  };

  if (propState === "empty") {
    return (
      <section className="relative w-full min-h-[640px] bg-[#110e0d] text-[#f4efe6] flex items-center justify-center p-8">
        <p className="font-serif text-lg opacity-70">No story chapters provided.</p>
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

  const scrollPct = Math.round(scrollProgress * 100);
  const currentChapter = chapters[activeChapter] ?? chapters[0];

  return (
    <section
      ref={sectionRef}
      onPointerMove={(e) => updatePointer(e.currentTarget, e.clientX, e.clientY)}
      onMouseMove={(e) => updatePointer(e.currentTarget, e.clientX, e.clientY)}
      onPointerLeave={resetPointer}
      onMouseLeave={resetPointer}
      className={[
        "relative w-full min-h-[260vh] bg-[#110e0d] text-[#f4efe6] overflow-x-clip",
        className ?? "",
      ].join(" ").trim()}
      aria-label="Interactive Storytelling"
    >
      {/* Sticky WebGL stage + pinned interactive HUD */}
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

        <div className="relative z-10 w-full max-w-6xl mx-auto pt-8 md:pt-14 px-6 md:px-10 pb-6 flex-1 flex flex-col justify-between pointer-events-none">
          <div className="lg:w-[44%] pointer-events-auto">
            <div className="flex items-center justify-between gap-4 mb-3">
              <span className="text-[11px] font-mono uppercase tracking-[0.35em] text-[#e07a5f]">
                CHAPTER 0{activeChapter + 1} / 0{chapters.length}
              </span>
              <span className="text-[11px] font-mono uppercase tracking-[0.22em] px-2.5 py-0.5 border border-[#e07a5f]/50 bg-[#1b1513]/85 text-[#f4efe6]">
                SCROLL {String(scrollPct).padStart(2, "0")}%
              </span>
            </div>

            <h2
              className="text-5xl md:text-6xl xl:text-7xl font-serif font-bold text-[#f4efe6] leading-[0.98] tracking-tight origin-left"
              style={
                reduced
                  ? undefined
                  : {
                      transform: `translate3d(${((scrollProgress - 0.5) * -28).toFixed(1)}px, ${((0.5 - scrollProgress) * 18).toFixed(1)}px, 0) skewX(${((scrollProgress - 0.5) * -7).toFixed(2)}deg)`,
                    }
              }
            >
              Narrative
            </h2>

            <div className="mt-4 w-full max-w-sm">
              <div className="h-[3px] w-full bg-[#f4efe6]/15 overflow-hidden rounded-full">
                <div
                  className="h-full bg-[#e07a5f]"
                  style={{
                    width: `${Math.max(4, scrollPct)}%`,
                    transition: reduced ? "none" : "width 120ms linear",
                  }}
                />
              </div>
            </div>

            <p className="mt-5 text-sm md:text-base text-[#d6cec2] font-serif leading-relaxed max-w-md">
              {currentChapter?.body ??
                "Chapters turn and illuminate as you scroll or select a folio — a living story engine choreographed in 3D space."}
            </p>

            <div className="mt-5 flex flex-wrap gap-2" role="tablist" aria-label="Story folios">
              {chapters.map((ch, idx) => {
                const isActive = idx === activeChapter;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => selectChapter(idx)}
                    aria-pressed={isActive}
                    className={`px-3 py-1.5 text-[11px] font-mono uppercase tracking-[0.22em] border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e07a5f] ${
                      isActive
                        ? "border-[#e07a5f] bg-[#e07a5f]/20 text-[#f4efe6]"
                        : "border-[#f4efe6]/20 bg-[#110e0d]/75 text-[#c7beb2] hover:border-[#f4efe6]/50"
                    }`}
                  >
                    0{idx + 1} · {ch.title}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-[#f4efe6]/12 flex flex-wrap items-center justify-between gap-4 text-[11px] font-mono text-[#a89f93] pointer-events-auto">
            <span>ACTIVE FOLIO: {currentChapter?.title.toUpperCase()}</span>
            <span className="text-[#e07a5f]">SCROLL {scrollPct}% · TURN PAGE</span>
          </div>
        </div>

        {loading && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#110e0d]/95 backdrop-blur">
            <p className="text-lg text-[#f4efe6]/80 font-mono animate-pulse">Turning pages…</p>
          </div>
        )}
        {error && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#110e0d]/90 backdrop-blur">
            <div className="text-center text-[#f4efe6]/80 font-mono">
              <p className="text-lg">Scene unavailable</p>
              <button
                type="button"
                onClick={() => setError(false)}
                className="mt-4 inline-block text-sm text-[#e07a5f] underline cursor-pointer"
              >
                Retry
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Scrolled narrative checkpoint chapters */}
      <div className="relative z-20 mt-6 lg:-mt-[54vh] w-full max-w-6xl mx-auto px-6 md:px-10 pb-36 pointer-events-none">
        <div className="lg:ml-auto lg:w-[52%] space-y-[52vh]">
          {chapters.map((ch, idx) => {
            const isActive = idx === activeChapter;
            const checkpointPct = chapters.length > 1 ? Math.round((idx / (chapters.length - 1)) * 100) : 0;
            const delta = scrollProgress - (chapters.length > 1 ? idx / (chapters.length - 1) : 0);
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => selectChapter(idx)}
                aria-pressed={isActive}
                style={
                  reduced
                    ? undefined
                    : {
                        transform: `translate3d(0, ${(delta * -24).toFixed(1)}px, 0)`,
                      }
                }
                className={`pointer-events-auto group relative w-full text-left pl-7 pr-6 py-6 border-l-2 backdrop-blur-md transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e07a5f] ${
                  isActive
                    ? "border-[#e07a5f] bg-[#1b1513]/92 shadow-[0_18px_45px_rgba(0,0,0,0.55)]"
                    : "border-[#f4efe6]/20 bg-[#110e0d]/80 hover:border-[#f4efe6]/50"
                }`}
              >
                <div className="flex items-center justify-between gap-3 mb-2">
                  <span className="text-[10px] font-mono uppercase tracking-[0.3em] text-[#e07a5f]">
                    FOLIO 0{idx + 1} · {checkpointPct}%
                  </span>
                  <span className="text-[10px] font-mono uppercase tracking-[0.22em] text-[#a89f93]">
                    {isActive ? "ACTIVE" : "JUMP →"}
                  </span>
                </div>
                <h3 className="text-2xl md:text-3xl font-serif text-[#f4efe6] tracking-tight">
                  {ch.title}
                </h3>
                <p className="mt-2.5 text-sm md:text-base text-[#c7beb2] font-serif leading-relaxed">
                  {ch.body}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      <CursorReticle color="#e07a5f" variant="dot" />
    </section>
  );
}

export default InteractiveStorytellingGod;
