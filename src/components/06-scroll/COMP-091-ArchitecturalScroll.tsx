import React, {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';
import * as THREE from 'three';

/**
 * COMP-091 — Architectural Scroll
 * Visual world: Swiss Ivory #f5f3ee / Vermilion #ff3b00 / ink #111111
 * Technique: Three.js custom GLSL displacement + iridescent fresnel rim +
 * fine mineral grain, scrolling concrete slabs driven by real scroll & wheel input.
 */

interface COMP091Props {
  className?: string;
  height?: number;
  speed?: number;
}

// <----INSERT YOUR CARD DESIGN----->
const ARCHITECTURAL_CHAPTERS = [
  {
    code: '01',
    title: 'Baseline Cantilever',
    scroll: 0,
    note: 'Nine cast-travertine slabs suspended in equilibrium along the primary axis.',
  },
  {
    code: '02',
    title: 'Harmonic Torsion',
    scroll: 0.5,
    note: 'Vertical travel torques the slab array while GLSL wave displacement amplifies shear.',
  },
  {
    code: '03',
    title: 'Vermilion Elevation',
    scroll: 1,
    note: 'Full cantilever separation reveals edge-lit Fresnel strata and stacked depth spacing.',
  },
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

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
export function COMP_091_ArchitecturalScroll({
  className = '',
  height,
  speed = 1.2,
}: COMP091Props): React.ReactElement {
  const uid = useId().replace(/:/g, '');
  const outerRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number>(0);
  const timeRef = useRef(0);
  const speedRef = useRef(speed);
  const pausedRef = useRef(false);
  const reducedRef = useRef(false);
  const progressRef = useRef(0);
  const pointerRef = useRef({ x: 0, y: 0 });

  const [paused, setPaused] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [chapterIdx, setChapterIdx] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mql.matches);
    reducedRef.current = mql.matches;
    const onChange = () => {
      setReducedMotion(mql.matches);
      reducedRef.current = mql.matches;
    };
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  const updateProgress = useCallback((next: number) => {
    const clamped = Math.min(1, Math.max(0, next));
    progressRef.current = clamped;
    if (progressBarRef.current) {
      progressBarRef.current.style.transform = `scaleX(${clamped})`;
    }
    const pct = Math.round(clamped * 100);
    setProgressPct((prev) => (prev === pct ? prev : pct));
    const nextChapter = clamped < 0.34 ? 0 : clamped < 0.72 ? 1 : 2;
    setChapterIdx((prev) => (prev === nextChapter ? prev : nextChapter));
  }, []);

  const scrollToProgress = useCallback(
    (next: number, smooth = true) => {
      const clamped = Math.min(1, Math.max(0, next));
      const outerEl = outerRef.current;
      if (!outerEl) {
        updateProgress(clamped);
        return;
      }
      const info = measureScrollProgress(outerEl);
      if (!info.scrollable) {
        updateProgress(clamped);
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
        updateProgress(clamped);
      }
    },
    [updateProgress],
  );

  // Unified scroll & wheel listener across modal scroll stage, window, and fixed fallbacks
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
        updateProgress(info.progress);
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (e.deltaY === 0) return;
      const info = measureScrollProgress(outerEl);
      const step = e.deltaY * 0.0008;
      if (!info.scrollable) {
        updateProgress(progressRef.current + step);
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
            updateProgress(progressRef.current + delta);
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
  }, [updateProgress]);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return undefined;

    let disposed = false;
    let smoothProgress = progressRef.current;
    const w0 = Math.max(1, el.clientWidth);
    const h0 = Math.max(1, el.clientHeight);
    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, w0 / h0, 0.1, 100);
    camera.position.set(0, 0, 3.6);
    camera.lookAt(0, 0, 0);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return undefined;
    }

    renderer.setSize(w0, h0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.domElement.className = 'absolute inset-0 w-full h-full block z-0';
    renderer.domElement.setAttribute('aria-hidden', 'true');
    el.appendChild(renderer.domElement);

    // Architectural travertine / raw concrete GLSL shader — crisp lighting & subtle grain
    // <----INSERT YOUR CARD DESIGN----->
    const slabMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uProgress: { value: progressRef.current },
        uColor: { value: new THREE.Color('#eae5dc') },
        uAccent: { value: new THREE.Color('#ff3b00') },
        uDepth: { value: new THREE.Color('#c7bfb3') },
        uRimGlow: { value: new THREE.Color('#ff6a33') },
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vViewPos;
        varying float vDisp;
        uniform float uTime;
        uniform float uProgress;
        void main() {
          vUv = uv;
          vec3 pos = position;
          float wave = sin(pos.x * 2.8 + uTime * 1.4 + uProgress * 4.2) * cos(pos.y * 4.0 + uTime) * 0.08;
          vDisp = wave;
          pos += normal * wave * (0.4 + 0.7 * uProgress);
          vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
          vViewPos = -mvPos.xyz;
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vViewPos;
        varying float vDisp;
        uniform float uTime;
        uniform float uProgress;
        uniform vec3 uColor;
        uniform vec3 uAccent;
        uniform vec3 uDepth;
        uniform vec3 uRimGlow;
        void main() {
          vec3 N = normalize(vNormal);
          vec3 V = normalize(vViewPos);
          vec3 L = normalize(vec3(0.6, 0.85, 0.7));
          float diff = max(dot(N, L), 0.0) * 0.55 + 0.45;
          float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.0);

          vec3 base = mix(uColor, uDepth, clamp(0.25 - vDisp * 2.0 + (1.0 - diff) * 0.45, 0.0, 1.0));
          float strata = sin(vUv.x * 16.0 + uProgress * 6.0) * 0.03;
          base += vec3(strata);

          vec3 color = base * diff + uRimGlow * fresnel * (0.55 + uProgress * 0.55);
          // Subtle architectural concrete micro-grain (never harsh binary static)
          float grain = fract(sin(dot(vUv * 90.0, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
          color += grain * 0.035;

          float edge = step(vUv.y, 0.06) + step(0.94, vUv.y);
          color = mix(color, uAccent, clamp(edge, 0.0, 1.0) * (0.22 + uProgress * 0.16));

          gl_FragColor = vec4(color, 1.0);
        }
      `,
      side: THREE.DoubleSide,
    });

    const slabCount = 9;
    const slabs: THREE.Mesh[] = [];
    // <----3D-DESIGN OF YOUR CHOICE----->
    const geometry = new THREE.BoxGeometry(2.35, 0.19, 0.22, 48, 6, 6);

    for (let i = 0; i < slabCount; i++) {
      // <----INSERT YOUR CARD DESIGN----->
      const slab = new THREE.Mesh(geometry, slabMaterial);
      const t = i / (slabCount - 1);
      slab.position.y = -1.05 + t * 2.1;
      slab.position.z = (t - 0.5) * -0.45;
      slab.position.x = Math.sin(t * Math.PI) * 0.16;
      slab.rotation.z = Math.sin(t * Math.PI * 0.5) * 0.04;
      slabs.push(slab);
      scene.add(slab);
    }

    const onResize = () => {
      if (disposed) return;
      const w = Math.max(1, el.clientWidth);
      const h = Math.max(1, el.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    ro?.observe(el);
    window.addEventListener('resize', onResize);

    const animate = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      rafRef.current = requestAnimationFrame(animate);

      if (!reducedRef.current && !pausedRef.current) {
        timeRef.current += 0.015 * speedRef.current;
      }

      smoothProgress = reducedRef.current
        ? progressRef.current
        : smoothProgress + (progressRef.current - smoothProgress) * 0.14;

      const p = smoothProgress;
      slabMaterial.uniforms.uTime.value = timeRef.current;
      slabMaterial.uniforms.uProgress.value = p;

      slabs.forEach((slab, i) => {
        const t = i / (slabCount - 1);
        const baseY = -1.05 + t * 2.1;
        const drift = reducedRef.current ? 0 : Math.sin(timeRef.current + i * 0.85) * 0.055;
        const spread = (t - 0.5) * p * 0.82;
        slab.position.y = baseY + drift + spread - (p - 0.5) * 0.25;
        slab.position.x = Math.sin(t * Math.PI + p * 2.4) * (0.16 + p * 0.22);
        slab.position.z = (t - 0.5) * -0.45 + Math.cos(t * Math.PI * 1.5 - p * 3.14) * p * 0.38;
        slab.rotation.y = (p - 0.5) * 0.95 + Math.sin(timeRef.current * 0.4 + i * 0.3) * 0.08 + pointerRef.current.x * 0.14;
        slab.rotation.x = Math.sin(timeRef.current * 0.45 + i) * 0.04 - pointerRef.current.y * 0.1;
      });

      const targetCamX = pointerRef.current.x * 0.24;
      const targetCamY = (0.5 - p) * 0.22 + pointerRef.current.y * 0.18;
      const targetCamZ = 3.65 - p * 0.72;
      camera.position.x += (targetCamX - camera.position.x) * 0.08;
      camera.position.y += (targetCamY - camera.position.y) * 0.08;
      camera.position.z += (targetCamZ - camera.position.z) * 0.08;
      camera.lookAt(0, 0, 0);

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafRef.current);
      ro?.disconnect();
      window.removeEventListener('resize', onResize);
      if (el.contains(renderer.domElement)) {
        el.removeChild(renderer.domElement);
      }
      geometry.dispose();
      slabMaterial.dispose();
      renderer.dispose();
    };
  }, []);

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLElement>) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    pointerRef.current = {
      x: ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1,
      y: -(((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1),
    };
  }, []);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key.toLowerCase() === 'p') {
        e.preventDefault();
        setPaused((prev) => !prev);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        scrollToProgress(progressRef.current + 0.1, true);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        scrollToProgress(progressRef.current - 0.1, true);
      }
    },
    [scrollToProgress],
  );

  const activeChapter = ARCHITECTURAL_CHAPTERS[chapterIdx];

  return (
    <section
      ref={outerRef}
      data-preview-ready="true"
      data-component="COMP-091"
      onPointerMove={handlePointerMove}
      onKeyDown={handleKeyDown}
      className={`relative w-full min-h-[245vh] bg-[#f5f3ee] text-[#111111] overflow-x-clip ${className}`.trim()}
      style={height ? { minHeight: Math.round(height * 2.45) } : undefined}
      aria-label="Architectural scroll narrative with displaced volumetric concrete slabs"
      role="region"
      tabIndex={0}
    >
      {/* Sticky full-bleed WebGL stage */}
      <div
        ref={stageRef}
        className="sticky top-0 z-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-hidden"
        style={height ? { height } : undefined}
      />

      {/* Scrolled editorial chapters descending past the sticky 3D monoliths */}
      <div className="relative z-10 pointer-events-none px-6 md:px-10 pt-10 pb-36 space-y-[28vh]">
        {ARCHITECTURAL_CHAPTERS.map((ch, idx) => {
          const isActive = idx === chapterIdx;
          const alignClass = idx === 1 ? 'md:ml-auto md:mr-4' : 'md:ml-4';
          return (
            <article
              key={ch.code}
              className={`max-w-sm bg-[#f5f3ee]/90 backdrop-blur-xs border border-[#111111]/15 border-l-4 p-5 transition-opacity ${alignClass}`}
              style={{
                borderLeftColor: isActive ? '#ff3b00' : '#111111',
                opacity: isActive ? 1 : 0.72,
              }}
            >
              <div className="font-mono text-[11px] font-bold uppercase tracking-[0.22em] text-[#ff3b00]">
                DATUM {ch.code} · {Math.round(ch.scroll * 100)}%
              </div>
              <h3 className="mt-1.5 text-xl font-black tracking-tight uppercase text-[#111111]">
                {ch.title}
              </h3>
              <p className="mt-2 text-sm text-[#111111]/80 leading-relaxed">
                {ch.note}
              </p>
            </article>
          );
        })}
      </div>

      {/* Pinned HUD overlay spanning the full scroll height */}
      <div className="pointer-events-none absolute inset-0 z-20">
        <div
          className="sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full flex flex-col justify-between p-6 md:p-10"
          style={height ? { height } : undefined}
        >
          {/* Top architectural masthead */}
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="bg-[#f5f3ee]/88 backdrop-blur-xs border-l-4 border-[#ff3b00] pl-4 pr-5 py-2">
              <div className="font-mono text-[0.7rem] font-bold tracking-[0.26em] uppercase text-[#ff3b00]">
                DATUM 091 · TRAVERTINE MONOLITHS
              </div>
              <h2 className="mt-1 text-[clamp(1.8rem,4.5vw,3.5rem)] font-black tracking-tighter text-[#111111] leading-none italic uppercase">
                Architectural Narrative
              </h2>
            </div>

            <div className="pointer-events-auto bg-[#f5f3ee]/92 border border-[#111111]/15 px-3.5 py-2 flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-1">
                {ARCHITECTURAL_CHAPTERS.map((ch, idx) => (
                  <button
                    key={ch.code}
                    type="button"
                    onClick={() => scrollToProgress(ch.scroll, true)}
                    aria-pressed={chapterIdx === idx}
                    className="px-2 py-1 font-mono text-[11px] font-bold uppercase tracking-wider border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff3b00]"
                    style={{
                      borderColor: chapterIdx === idx ? '#ff3b00' : 'rgba(17,17,17,0.2)',
                      backgroundColor: chapterIdx === idx ? '#ff3b00' : 'transparent',
                      color: chapterIdx === idx ? '#ffffff' : '#111111',
                    }}
                  >
                    {ch.code}
                  </button>
                ))}
              </div>
              <label
                htmlFor={`arch-scroll-${uid}`}
                className="font-mono text-xs uppercase tracking-widest text-[#111111]/80 tabular-nums"
              >
                Elevation {progressPct}%
              </label>
              <input
                id={`arch-scroll-${uid}`}
                type="range"
                min={0}
                max={100}
                value={progressPct}
                onChange={(e) => scrollToProgress(Number(e.target.value) / 100, false)}
                className="w-24 accent-[#ff3b00] cursor-pointer"
              />
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                aria-pressed={paused}
                className="px-2.5 py-1 border border-[#111111] text-xs font-mono uppercase tracking-wider hover:bg-[#ff3b00] hover:border-[#ff3b00] hover:text-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff3b00]"
              >
                {paused ? 'Resume' : 'Pause'}
              </button>
            </div>
          </div>

          {/* Bottom status + live scroll progress bar */}
          <div className="pointer-events-auto bg-[#f5f3ee]/90 backdrop-blur-xs border border-[#111111]/15 px-4 py-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-mono uppercase tracking-widest">
              <span className="text-[#ff3b00] font-bold">
                {activeChapter.code} · {activeChapter.title}
              </span>
              <span className="text-[#111111]/75 hidden sm:inline">
                {reducedMotion ? 'reduced motion active' : 'scroll page / wheel to elevate slabs · press p to pause'}
              </span>
              <span className="font-bold tabular-nums text-[#111111]">
                SCROLL {progressPct}% · 9 SLABS
              </span>
            </div>
            <div className="h-1.5 w-full bg-[#111111]/12 overflow-hidden" aria-hidden="true">
              <div
                ref={progressBarRef}
                className="h-full w-full bg-[#ff3b00] origin-left"
                style={{ transform: `scaleX(${progressPct / 100})` }}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default COMP_091_ArchitecturalScroll;
