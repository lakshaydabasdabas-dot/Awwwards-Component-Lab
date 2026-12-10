/**
 * COMP-104 — Luxury Scroll
 * Category: 06-scroll · Visual style: Minimalist luxury (Botanical Deep Green #0B1712 / #8FD694)
 *
 * A minimalist luxury scroll component built on a single Three.js WebGL plane with a
 * GLSL displacement + iridescent fresnel fragment shader. WebGL initializes once per mount
 * and reads scroll/pointer/mode from refs cleanly without context recreation.
 */
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import * as THREE from 'three';
import { useReducedMotion } from '../../motion/useReducedMotion';

interface COMP104Props {
  className?: string;
  title?: string;
  body?: string;
}

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const VERTEX_SHADER = `
varying vec2 vUv;
varying float vElevation;
varying vec3 vNormalDir;
uniform float uTime;
uniform float uScroll;
uniform float uEase;
uniform vec2 uPointer;

void main() {
  vUv = uv;
  vec3 pos = position;
  float phase = uScroll * 3.2;
  float waveX = sin((uv.x + phase * 0.2) * 6.28318 * 1.8 + uTime * 0.9);
  float waveY = cos((uv.y - phase * 0.15) * 6.28318 * 1.4 + uTime * 0.65);
  float ripple = sin(distance(uv, uPointer) * 14.0 - uTime * 2.2) * exp(-distance(uv, uPointer) * 2.8);
  float elevation = (waveX * 0.14 + waveY * 0.11 + ripple * 0.16) * uEase;

  vElevation = elevation;
  pos.z += elevation * 0.35;

  float dx = cos((uv.x + phase * 0.2) * 6.28318 * 1.8 + uTime * 0.9) * 0.45;
  float dy = -sin((uv.y - phase * 0.15) * 6.28318 * 1.4 + uTime * 0.65) * 0.35;
  vNormalDir = normalize(vec3(-dx * uEase, -dy * uEase, 1.0));

  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
}
`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const FRAGMENT_SHADER = `
varying vec2 vUv;
varying float vElevation;
varying vec3 vNormalDir;
uniform vec3 uColorDeep;
uniform vec3 uColorMid;
uniform vec3 uColorAccent;
uniform float uTime;
uniform float uGrain;

float rand(vec2 co) {
  return fract(sin(dot(co, vec2(12.9898, 78.233))) * 43758.5453);
}

void main() {
  vec2 uv = vUv;
  vec3 viewDir = vec3(0.0, 0.0, 1.0);
  float fresnel = pow(1.0 - max(dot(normalize(vNormalDir), viewDir), 0.0), 1.8);

  float band = smoothstep(-0.22, 0.24, vElevation);
  vec3 silk = mix(uColorDeep, uColorMid, band);
  vec3 specular = uColorAccent * (fresnel * 0.72 + smoothstep(0.08, 0.26, vElevation) * 0.28);

  float grain = (rand(uv * 2.0 + fract(uTime * 0.35)) - 0.5) * uGrain;
  vec3 color = silk + specular + grain;

  vec2 center = uv - 0.5;
  float vignette = 1.0 - dot(center, center) * 0.55;
  color *= vignette;

  gl_FragColor = vec4(color, 1.0);
}
`;

// <----INSERT YOUR CARD DESIGN----->
const MAISON_CHAPTERS = [
  { name: 'Botanical Silk', scroll: 0, note: 'Low-frequency tidal contour with sage fresnel sheen.' },
  { name: 'Nocturne Crest', scroll: 0.5, note: 'Amplified harmonic elevation driven by scroll phase.' },
  { name: 'Atelier Stillness', scroll: 1, note: 'Deep emerald velvet trough with specular mineral grain.' },
] as const;

function getScrollHost(outerEl: HTMLElement): HTMLElement | null {
  const modalStage = outerEl.closest<HTMLElement>('[data-showcase-scroll-stage="true"]');
  if (modalStage) return modalStage;
  let cur = outerEl.parentElement;
  while (cur && cur !== document.body && cur !== document.documentElement) {
    const oy = window.getComputedStyle(cur).overflowY;
    if ((oy === 'auto' || oy === 'scroll' || oy === 'overlay') && cur.scrollHeight > cur.clientHeight + 2) {
      return cur;
    }
    cur = cur.parentElement;
  }
  return null;
}

function measureScrollProgress(outerEl: HTMLElement): {
  progress: number | null;
  host: HTMLElement | null;
  scrollable: boolean;
} {
  const host = getScrollHost(outerEl);
  if (host && host.scrollHeight > host.clientHeight + 2) {
    const hostMax = Math.max(1, host.scrollHeight - host.clientHeight);
    if (host.scrollHeight <= outerEl.offsetHeight + 240) {
      return {
        progress: Math.min(1, Math.max(0, host.scrollTop / hostMax)),
        host,
        scrollable: true,
      };
    }
    const hostRect = host.getBoundingClientRect();
    const outerRect = outerEl.getBoundingClientRect();
    const travel = Math.max(1, outerEl.offsetHeight - host.clientHeight);
    return {
      progress: Math.min(1, Math.max(0, (hostRect.top - outerRect.top) / travel)),
      host,
      scrollable: true,
    };
  }

  const docEl = document.documentElement;
  const winMax = docEl.scrollHeight - window.innerHeight;
  if (winMax > 2) {
    if (docEl.scrollHeight <= outerEl.offsetHeight + 240) {
      return {
        progress: Math.min(1, Math.max(0, window.scrollY / Math.max(1, winMax))),
        host: null,
        scrollable: true,
      };
    }
    const outerRect = outerEl.getBoundingClientRect();
    const travel = Math.max(1, outerEl.offsetHeight - window.innerHeight);
    return {
      progress: Math.min(1, Math.max(0, -outerRect.top / travel)),
      host: null,
      scrollable: true,
    };
  }

  return { progress: null, host: null, scrollable: false };
}

export function COMP_104_LuxuryScroll(props: COMP104Props = {}) {
  const {
    className = '',
    title = 'Stillness in motion',
    body = 'A minimalist luxury scroll surface — WebGL displacement with iridescent fresnel.',
  } = props;

  const uid = useId().replace(/:/g, '');
  const outerRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<number>(0);
  const pointerRef = useRef<{ x: number; y: number }>({ x: 0.55, y: 0.45 });
  const easeRef = useRef<number>(1.0);
  const reducedRef = useRef<boolean>(false);

  const [scrollPct, setScrollPct] = useState(0);
  const [entered, setEntered] = useState(false);
  const [chapterIdx, setChapterIdx] = useState(0);
  const reduced = useReducedMotion();

  useEffect(() => {
    reducedRef.current = reduced;
    easeRef.current = reduced ? 0.28 : entered ? 1.35 : 1.0;
  }, [reduced, entered]);

  const updateScroll = useCallback((next: number) => {
    const clamped = Math.min(1, Math.max(0, next));
    scrollRef.current = clamped;
    if (progressBarRef.current) {
      progressBarRef.current.style.transform = `scaleX(${clamped})`;
    }
    const pct = Math.round(clamped * 100);
    setScrollPct((prev) => (prev === pct ? prev : pct));
    const nextChapter = clamped < 0.34 ? 0 : clamped < 0.72 ? 1 : 2;
    setChapterIdx((prev) => (prev === nextChapter ? prev : nextChapter));
  }, []);

  const scrollToProgress = useCallback(
    (next: number, smooth = true) => {
      const clamped = Math.min(1, Math.max(0, next));
      const outerEl = outerRef.current;
      if (!outerEl) {
        updateScroll(clamped);
        return;
      }
      const info = measureScrollProgress(outerEl);
      if (!info.scrollable) {
        updateScroll(clamped);
        return;
      }
      const behavior: ScrollBehavior = smooth && !reducedRef.current ? 'smooth' : 'auto';
      if (info.host) {
        const host = info.host;
        const targetTop =
          host.scrollHeight <= outerEl.offsetHeight + 240
            ? clamped * Math.max(0, host.scrollHeight - host.clientHeight)
            : host.scrollTop +
              (outerEl.getBoundingClientRect().top - host.getBoundingClientRect().top) +
              clamped * Math.max(0, outerEl.offsetHeight - host.clientHeight);
        host.scrollTo({ top: targetTop, behavior });
      } else {
        const docEl = document.documentElement;
        const targetTop =
          docEl.scrollHeight <= outerEl.offsetHeight + 240
            ? clamped * Math.max(0, docEl.scrollHeight - window.innerHeight)
            : window.scrollY +
              outerEl.getBoundingClientRect().top +
              clamped * Math.max(0, outerEl.offsetHeight - window.innerHeight);
        window.scrollTo({ top: targetTop, behavior });
      }
      if (behavior === 'auto') {
        updateScroll(clamped);
      }
    },
    [updateScroll],
  );

  // Unified scroll & wheel tracking across modal scroll stage, window, and non-scrollable fallback
  useEffect(() => {
    const outerEl = outerRef.current;
    if (!outerEl) return undefined;

    let disposed = false;
    let wheelRafId = 0;
    let pendingWheelDelta = 0;
    let wheelBeforePos: number | null = null;

    const syncFromScroll = () => {
      const info = measureScrollProgress(outerEl);
      if (info.progress !== null) {
        updateScroll(info.progress);
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (e.deltaY === 0) return;
      const info = measureScrollProgress(outerEl);
      const step = e.deltaY * 0.0008;
      if (!info.scrollable) {
        updateScroll(scrollRef.current + step);
        return;
      }
      if (wheelBeforePos === null) {
        wheelBeforePos = info.host ? info.host.scrollTop : window.scrollY;
      }
      pendingWheelDelta += step;
      if (wheelRafId) return;
      wheelRafId = requestAnimationFrame(() => {
        wheelRafId = 0;
        const before = wheelBeforePos ?? 0;
        const delta = pendingWheelDelta;
        wheelBeforePos = null;
        pendingWheelDelta = 0;
        if (disposed) return;
        const afterInfo = measureScrollProgress(outerEl);
        const afterPos = afterInfo.host ? afterInfo.host.scrollTop : window.scrollY;
        if (Math.abs(afterPos - before) < 0.5) {
          const maxPos = afterInfo.host
            ? afterInfo.host.scrollHeight - afterInfo.host.clientHeight
            : document.documentElement.scrollHeight - window.innerHeight;
          const atStart = afterPos <= 1 && delta < 0;
          const atEnd = afterPos >= maxPos - 1 && delta > 0;
          if (!atStart && !atEnd) {
            updateScroll(scrollRef.current + delta);
          }
        }
      });
    };

    const host = getScrollHost(outerEl);
    syncFromScroll();

    host?.addEventListener('scroll', syncFromScroll, { passive: true });
    window.addEventListener('scroll', syncFromScroll, { passive: true });
    document.addEventListener('scroll', syncFromScroll, { passive: true, capture: true });
    window.addEventListener('resize', syncFromScroll, { passive: true });
    outerEl.addEventListener('wheel', onWheel, { passive: true });

    return () => {
      disposed = true;
      cancelAnimationFrame(wheelRafId);
      host?.removeEventListener('scroll', syncFromScroll);
      window.removeEventListener('scroll', syncFromScroll);
      document.removeEventListener('scroll', syncFromScroll, { capture: true });
      window.removeEventListener('resize', syncFromScroll);
      outerEl.removeEventListener('wheel', onWheel);
    };
  }, [updateScroll]);

  // Single Three.js WebGL context initialized once per mount — zero per-scroll re-creation.
  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;

    let disposed = false;
    let rafId = 0;
    let timeAcc = 0;
    let lastNow = performance.now();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      42,
      Math.max(1, stage.clientWidth) / Math.max(1, stage.clientHeight),
      0.1,
      50
    );
    camera.position.set(0, 0, 2.25);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const geometry = new THREE.PlaneGeometry(4.2, 2.8, 96, 96);
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uScroll: { value: scrollRef.current },
        uEase: { value: easeRef.current },
        uPointer: { value: new THREE.Vector2(0.55, 0.45) },
        uColorDeep: { value: new THREE.Color(0x07110d) },
        uColorMid: { value: new THREE.Color(0x132b21) },
        uColorAccent: { value: new THREE.Color(0x8fd694) },
        uGrain: { value: reducedRef.current ? 0.0 : 0.025 },
      },
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
    });
    // <----3D-DESIGN OF YOUR CHOICE----->
    const mesh = new THREE.Mesh(geometry, material);
    mesh.rotation.x = -0.18;
    scene.add(mesh);

    const resize = () => {
      if (disposed || !stage) return;
      const w = Math.max(320, stage.clientWidth);
      const h = Math.max(480, stage.clientHeight);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
    };
    resize();

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(stage);
    window.addEventListener('resize', resize);

    const renderFrame = (now: number) => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const dt = Math.min(0.05, Math.max(0, (now - lastNow) * 0.001));
      lastNow = now;
      if (!reducedRef.current) {
        timeAcc += dt;
      }

      const lerpFactor = reducedRef.current ? 1 : 0.1;
      material.uniforms.uTime.value = timeAcc;
      material.uniforms.uGrain.value = reducedRef.current ? 0.0 : 0.025;
      material.uniforms.uScroll.value += (scrollRef.current - material.uniforms.uScroll.value) * lerpFactor;
      material.uniforms.uEase.value += (easeRef.current - material.uniforms.uEase.value) * lerpFactor;
      material.uniforms.uPointer.value.set(pointerRef.current.x, 1.0 - pointerRef.current.y);

      const s = material.uniforms.uScroll.value as number;
      mesh.rotation.x = -0.18 + s * 0.16;
      mesh.rotation.y = (s - 0.5) * 0.22;
      camera.position.z = 2.25 - s * 0.35;

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(renderFrame);
    };
    rafId = requestAnimationFrame(renderFrame);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener('resize', resize);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    };
  }, []);

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLElement>) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    pointerRef.current = {
      x: (e.clientX - rect.left) / Math.max(1, rect.width),
      y: (e.clientY - rect.top) / Math.max(1, rect.height),
    };
  }, []);

  return (
    <section
      ref={outerRef}
      onPointerMove={handlePointerMove}
      className={[
        'relative w-full min-h-[245vh] rounded-[2.5rem] overflow-x-clip border border-[#8fd694]/25 bg-[#0b1712] text-[#e8f3ea]',
        className,
      ]
        .join(' ')
        .trim()}
      data-preview-ready="true"
      data-component="COMP-104"
      role="region"
      aria-label="Minimalist luxury WebGL scroll surface"
    >
      {/* Sticky full-bleed WebGL silk displacement stage */}
      <div
        ref={stageRef}
        className="sticky top-0 z-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full rounded-[2.5rem] overflow-hidden"
      >
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full z-0 block" />
      </div>

      {/* Scrolled Maison editorial chapters along right gallery rail */}
      <div className="relative z-10 pointer-events-none px-8 md:px-14 pt-10 pb-36 space-y-[28vh]">
        {MAISON_CHAPTERS.map((ch, idx) => {
          const isActive = idx === chapterIdx;
          return (
            <article
              key={ch.name}
              className="md:ml-auto max-w-sm rounded-2xl bg-[#0b1712]/82 backdrop-blur-md border border-[#8fd694]/25 border-l-2 p-6 transition-opacity"
              style={{
                borderLeftColor: isActive ? '#8fd694' : 'rgba(143,214,148,0.35)',
                opacity: isActive ? 1 : 0.72,
              }}
            >
              <div className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#8fd694]">
                CHAPTER 0{idx + 1} · {Math.round(ch.scroll * 100)}%
              </div>
              <h3 className="mt-1.5 font-serif italic text-2xl text-[#e8f3ea]">
                {ch.name}
              </h3>
              <p className="mt-2 text-sm text-[#cde6d3]/85 leading-relaxed font-serif">
                {ch.note}
              </p>
            </article>
          );
        })}
      </div>

      {/* Pinned Maison HUD Overlay */}
      <div className="pointer-events-none absolute inset-0 z-20">
        <div className="sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full flex flex-col justify-between">
          {/* Top Atelier Header */}
          <div className="flex flex-wrap items-center justify-between gap-4 px-8 pt-8 md:px-14 md:pt-10">
            <div className="flex items-center gap-3">
              <span className="h-[1px] w-10 bg-[#8fd694]/60" aria-hidden="true" />
              <span className="font-mono text-xs uppercase tracking-[0.24em] text-[#8fd694]">
                MAISON 104 · FRESNEL SILK
              </span>
            </div>
            <div className="pointer-events-auto flex items-center gap-2">
              {MAISON_CHAPTERS.map((ch, idx) => (
                <button
                  key={ch.name}
                  type="button"
                  onClick={() => scrollToProgress(ch.scroll, true)}
                  aria-pressed={chapterIdx === idx}
                  className="rounded-full border px-3.5 py-1 font-mono text-[11px] uppercase tracking-wider transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8fd694]"
                  style={{
                    borderColor: chapterIdx === idx ? '#8fd694' : 'rgba(143,214,148,0.28)',
                    backgroundColor: chapterIdx === idx ? '#8fd694' : 'rgba(11,23,18,0.65)',
                    color: chapterIdx === idx ? '#0b1712' : '#cde6d3',
                  }}
                >
                  0{idx + 1}
                </button>
              ))}
            </div>
          </div>

          {/* Main Editorial Centerpiece */}
          <div className="px-8 py-8 md:px-14 max-w-xl">
            <div className="w-12 h-[1px] bg-[#8fd694]/50 mb-8" aria-hidden="true" />
            <h2
              className="m-0 text-[#e8f3ea] font-serif tracking-tight italic"
              style={{ fontSize: 'clamp(2.1rem, 1.5rem + 2.4vw, 3.6rem)', lineHeight: 1.06 }}
            >
              {title}
            </h2>
            <p
              className="mt-6 max-w-lg text-[#cde6d3] leading-relaxed font-serif opacity-95"
              style={{ fontSize: 'clamp(1rem, 0.85rem + 0.8vw, 1.25rem)' }}
            >
              {body}
            </p>

            <div className="pointer-events-auto mt-8 inline-flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => setEntered((v) => !v)}
                className="inline-flex items-center justify-center gap-2 rounded-full border border-[#8fd694]/50 px-8 py-3 text-sm font-medium transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8fd694]"
                style={{
                  backgroundColor: entered ? '#8fd694' : 'rgba(11,23,18,0.6)',
                  color: entered ? '#0b1712' : '#8fd694',
                }}
                aria-pressed={entered}
              >
                {entered ? 'Resonance Active' : 'Enter maison'}
              </button>
              <span className="font-mono text-xs text-[#8fd694]/90">
                {MAISON_CHAPTERS[chapterIdx].note}
              </span>
            </div>
          </div>

          {/* Bottom Scroll Phase Scrub Bar + Live Progress Track */}
          <div className="pointer-events-auto border-t border-[#8fd694]/20 bg-[#0b1712]/78 backdrop-blur-md px-8 py-4 md:px-14 space-y-2.5 rounded-b-[2.5rem]">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="h-2 w-2 rounded-full bg-[#8fd694]" aria-hidden="true" />
                <span className="font-mono text-xs uppercase tracking-widest text-[#cde6d3]">
                  {MAISON_CHAPTERS[chapterIdx].name}
                </span>
              </div>
              <div className="flex items-center gap-3 w-full sm:w-80">
                <label
                  htmlFor={`maison-scroll-${uid}`}
                  className="font-mono text-[11px] uppercase tracking-wider text-[#8fd694]/80"
                >
                  Elevation
                </label>
                <input
                  id={`maison-scroll-${uid}`}
                  type="range"
                  min={0}
                  max={100}
                  value={scrollPct}
                  onChange={(e) => scrollToProgress(Number(e.target.value) / 100, false)}
                  aria-label="Displacement scroll phase"
                  className="w-full accent-[#8fd694] cursor-pointer"
                />
                <span className="font-mono text-xs font-bold tabular-nums text-[#8fd694] w-11 text-right">
                  {scrollPct}%
                </span>
              </div>
            </div>
            <div className="h-1 w-full bg-[#8fd694]/15 overflow-hidden rounded-full" aria-hidden="true">
              <div
                ref={progressBarRef}
                className="h-full w-full bg-[#8fd694] origin-left"
                style={{ transform: `scaleX(${scrollPct / 100})` }}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default COMP_104_LuxuryScroll;
