import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react';
import * as THREE from 'three';

/**
 * COMP-268 — ExperimentalNavCard-God
 *
 * Experimental liquid navigation showcase with:
 * - Full-bleed Three.js oceanic liquid shader reacting live via pointerRef
 * - Accessible role="tablist" + live role="tabpanel" switching on click/arrows
 * - Clean non-hook-loop tab ref tracking & SVG gooey animated underline bar
 */

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const LIQUID_VERTEX = `
  varying vec2 vUv;
  varying float vWave;
  uniform float uTime;
  uniform vec2 uMouse;

  void main() {
    vUv = uv;
    vec3 pos = position;
    vec2 m = (uMouse - 0.5) * 2.0;
    float wave = sin(pos.x * 2.6 + uTime * 1.4) * cos(pos.y * 2.2 - uTime * 1.1) * 0.14;
    float d = length(pos.xy - m * 1.6);
    wave += exp(-d * 1.3) * 0.22;
    pos.z += wave;
    vWave = wave;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const LIQUID_FRAGMENT = `
  varying vec2 vUv;
  varying float vWave;
  uniform float uTime;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uColorC;

  void main() {
    float ripple = sin(vUv.x * 9.0 + uTime * 1.3) * cos(vUv.y * 7.0 - uTime * 0.9) * 0.5 + 0.5;
    float mixAmt = clamp(ripple * 0.65 + vWave * 1.4, 0.0, 1.0);
    vec3 col = mix(uColorA, uColorB, mixAmt * 0.55);
    float highlight = smoothstep(0.68, 0.96, mixAmt);
    col = mix(col, uColorC, highlight * 0.45);
    float vig = 1.0 - dot(vUv - 0.5, vUv - 0.5) * 0.75;
    gl_FragColor = vec4(col * clamp(vig, 0.35, 1.0), 1.0);
  }
`;

interface ExperimentalNavCardGodProps {
  heading?: string;
  items?: string[];
  accent?: string;
  className?: string;
}

const DEFAULT_HEADING = 'EXPERIMENTAL NAVIGATION';
// <----INSERT YOUR CARD DESIGN----->
const DEFAULT_ITEMS = ['Protocol', 'Surface', 'Flux', 'Node', 'Field'];
const TAB_DETAILS: Record<string, { code: string; metric: string; summary: string }> = {
  Protocol: {
    code: 'NAV-01',
    metric: 'LATENCY 4.2ms',
    summary: 'Spring-damped tab indicator anchored to measured DOM bounding boxes via ResizeObserver.',
  },
  Surface: {
    code: 'NAV-02',
    metric: 'SHADER 60FPS',
    summary: 'Continuous WebGL wave displacement coupling pointer vectors to optical mesh curvature.',
  },
  Flux: {
    code: 'NAV-03',
    metric: 'VISCOSITY 0.64',
    summary: 'SVG feGaussianBlur + alpha matrix contrast creates a cohesive gooey liquid indicator.',
  },
  Node: {
    code: 'NAV-04',
    metric: 'ARIA TABLIST',
    summary: 'Full Left/Right arrow traversal, Home/End focus jump, and semantic tabpanel linkage.',
  },
  Field: {
    code: 'NAV-05',
    metric: 'DPR CAPPED 2X',
    summary: 'Bounded pixel ratio and full WebGL resource disposal guarantee leak-free remounting.',
  },
};

// <----INSERT YOUR CARD DESIGN----->
export const ExperimentalNavCardGod = ({
  heading = DEFAULT_HEADING,
  items = DEFAULT_ITEMS,
  accent = '#38bdf8',
  className = '',
}: ExperimentalNavCardGodProps) => {
  const containerRef = useRef<HTMLElement>(null);
  const tablistRef = useRef<HTMLDivElement>(null);
  const tabElRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pointerRef = useRef({ x: 0.5, y: 0.5 });
  const timerRef = useRef<number | null>(null);

  const [activeIndex, setActiveIndex] = useState(0);
  const [state, setState] = useState<'idle' | 'loading' | 'empty' | 'error'>('idle');
  const [underline, setUnderline] = useState({ left: 0, width: 0 });
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const measureUnderline = useCallback(() => {
    const activeTab = tabElRefs.current[activeIndex];
    const list = tablistRef.current;
    if (!activeTab || !list) return;
    const tabRect = activeTab.getBoundingClientRect();
    const listRect = list.getBoundingClientRect();
    setUnderline({
      left: tabRect.left - listRect.left,
      width: tabRect.width,
    });
  }, [activeIndex]);

  useLayoutEffect(() => {
    measureUnderline();
    const list = tablistRef.current;
    if (!list) return;
    const ro = new ResizeObserver(measureUnderline);
    ro.observe(list);
    return () => ro.disconnect();
  }, [measureUnderline, items.length, state]);

  // Three.js full-stage liquid field
  useEffect(() => {
    if (state !== 'idle') return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    } catch {
      return;
    }

    const w0 = canvas.clientWidth || 960;
    const h0 = canvas.clientHeight || 680;
    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(46, w0 / h0, 0.1, 100);
    camera.position.z = 3.4;

    renderer.setSize(w0, h0, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    // <----3D-DESIGN OF YOUR CHOICE----->
    const geometry = new THREE.PlaneGeometry(6.4, 4.4, 48, 48);
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uMouse: { value: new THREE.Vector2(0.5, 0.5) },
        uColorA: { value: new THREE.Color(0x070a18) },
        uColorB: { value: new THREE.Color(0x1e3a8a) },
        uColorC: { value: new THREE.Color(accent) },
      },
      vertexShader: LIQUID_VERTEX,
      fragmentShader: LIQUID_FRAGMENT,
      side: THREE.DoubleSide,
    });

    // <----3D-DESIGN OF YOUR CHOICE----->
    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    const resize = () => {
      const w = canvas.clientWidth || 960;
      const h = canvas.clientHeight || 680;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    let disposed = false;
    let rafId = 0;
    const start = performance.now();

    const animate = (now: number) => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const elapsed = reducedMotion ? 0.6 : (now - start) / 1000;
      material.uniforms.uTime.value = elapsed;
      material.uniforms.uMouse.value.set(pointerRef.current.x, 1 - pointerRef.current.y);
      renderer.render(scene, camera);
      if (!reducedMotion) {
        rafId = requestAnimationFrame(animate);
      }
    };

    if (reducedMotion) {
      animate(start);
    } else {
      rafId = requestAnimationFrame(animate);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    };
  }, [accent, reducedMotion, state]);

  const handleKeyDown = useCallback(
    (e: ReactKeyboardEvent<HTMLElement>) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((i) => (i + 1) % items.length);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((i) => (i - 1 + items.length) % items.length);
      } else if (e.key === 'Home') {
        e.preventDefault();
        setActiveIndex(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        setActiveIndex(items.length - 1);
      }
    },
    [items.length],
  );

  const activeName = items[activeIndex] ?? items[0];
  const detail = TAB_DETAILS[activeName] ?? {
    code: `NAV-0${activeIndex + 1}`,
    metric: 'ACTIVE NODE',
    summary: 'Pointer-tracking liquid underline with gooey displacement and magnetic tab physics.',
  };

  const words = heading.split(/\s+/).filter(Boolean);

  return (
    <section
      ref={containerRef}
      onPointerMove={(e) => {
        const rect = containerRef.current?.getBoundingClientRect();
        if (!rect || !rect.width || !rect.height) return;
        pointerRef.current = {
          x: (e.clientX - rect.left) / rect.width,
          y: (e.clientY - rect.top) / rect.height,
        };
      }}
      onKeyDown={handleKeyDown}
      role="region"
      aria-label="Experimental navigation card"
      tabIndex={0}
      className={`relative w-full min-h-[680px] flex flex-col justify-between bg-[#070a18] text-[#f8fafc] overflow-hidden p-6 md:p-14 ${className}`}
    >
      {/* SVG gooey filter for liquid underline */}
      <svg className="hidden" width="0" height="0" aria-hidden="true">
        <defs>
          <filter id="gooey-nav-268" x="-25%" y="-25%" width="150%" height="150%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="6" result="blur" />
            <feColorMatrix
              in="blur"
              mode="matrix"
              values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 19 -7"
              result="gooey"
            />
            <feBlend in="SourceGraphic" in2="gooey" />
          </filter>
        </defs>
      </svg>

      {/* WebGL Liquid Field */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full z-0" aria-hidden="true" />

      {/* Top Header */}
      <header className="relative z-10 max-w-5xl mx-auto w-full flex flex-wrap items-center justify-between gap-4 pointer-events-none">
        <span className="text-[11px] font-mono tracking-[0.26em] uppercase" style={{ color: accent }}>
          {detail.code} // {detail.metric}
        </span>

        <div className="flex flex-wrap gap-2 pointer-events-auto">
          {(['idle', 'loading', 'empty', 'error'] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setState(s)}
              aria-pressed={state === s}
              className="px-3 py-1 rounded-full text-[10px] font-mono font-bold uppercase tracking-[0.2em] border cursor-pointer"
              style={{
                backgroundColor: state === s ? accent : 'rgba(7,10,24,0.75)',
                color: state === s ? '#070a18' : '#cbd5e1',
                borderColor: state === s ? accent : 'rgba(255,255,255,0.2)',
              }}
            >
              {s}
            </button>
          ))}
        </div>
      </header>

      {/* Main Navigation Stage */}
      <div className="relative z-10 my-auto py-8 max-w-5xl mx-auto w-full pointer-events-none">
        {state === 'loading' && (
          <div className="pointer-events-auto mx-auto max-w-md p-10 rounded-2xl bg-[#070a18]/85 border border-white/15 flex flex-col items-center gap-4">
            <div
              className="w-10 h-10 rounded-full border-4 border-white/15 animate-spin"
              style={{ borderTopColor: accent }}
            />
            <p className="text-xs font-mono tracking-[0.26em] uppercase text-[#cbd5e1]">
              Calibrating liquid underline…
            </p>
          </div>
        )}

        {state === 'empty' && (
          <div className="pointer-events-auto mx-auto max-w-md p-10 rounded-2xl bg-[#070a18]/85 border border-white/15 text-center">
            <p className="text-sm font-mono text-[#cbd5e1] mb-4">Navigation empty.</p>
            <button
              type="button"
              onClick={() => setState('idle')}
              className="px-5 py-2 rounded-full text-xs font-mono font-bold uppercase text-[#070a18] cursor-pointer"
              style={{ backgroundColor: accent }}
            >
              Restore Tabs
            </button>
          </div>
        )}

        {state === 'error' && (
          <div className="pointer-events-auto mx-auto max-w-md p-10 rounded-2xl bg-[#070a18]/90 border border-[#fb7185] text-center">
            <p className="text-sm font-mono text-[#fb7185] mb-4">Navigation load error</p>
            <button
              type="button"
              onClick={() => {
                setState('loading');
                if (timerRef.current !== null) window.clearTimeout(timerRef.current);
                timerRef.current = window.setTimeout(() => setState('idle'), 450);
              }}
              className="px-5 py-2 rounded-full text-xs font-mono font-bold uppercase bg-[#fb7185] text-[#070a18] cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {state === 'idle' && (
          <div className="p-7 md:p-10 rounded-3xl bg-[#070a18]/65 border border-white/15 backdrop-blur-md">
            {/* Word-spaced kinetic heading */}
            <h2 className="flex flex-wrap gap-x-4 gap-y-2 text-3xl md:text-5xl font-black leading-tight tracking-tight text-white mb-8">
              {words.map((word, wi) => (
                <span key={`${word}-${wi}`} className="inline-flex">
                  {word.split('').map((ch, ci) => (
                    <span
                      key={ci}
                      className="inline-block"
                      style={{
                        transform: reducedMotion
                          ? 'none'
                          : `translateY(${Math.sin((wi * 5 + ci) * 0.7) * 4}px)`,
                      }}
                    >
                      {ch}
                    </span>
                  ))}
                </span>
              ))}
            </h2>

            {/* Accessible Tablist + Liquid Gooey Underline */}
            <div
              ref={tablistRef}
              role="tablist"
              aria-label="Experimental navigation tabs"
              className="relative flex flex-wrap gap-3 md:gap-5 pb-4 border-b border-white/15 pointer-events-auto"
            >
              {items.map((item, i) => {
                const isActive = i === activeIndex;
                return (
                  <button
                    key={item}
                    ref={(el) => {
                      tabElRefs.current[i] = el;
                    }}
                    id={`tab-268-${i}`}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-controls={`tab-panel-268-${i}`}
                    onClick={() => setActiveIndex(i)}
                    className={`px-5 py-2.5 rounded-xl text-xs md:text-sm font-mono font-bold tracking-[0.2em] uppercase transition-all duration-300 cursor-pointer ${
                      isActive
                        ? 'text-white bg-white/10'
                        : 'text-[#94a3b8] hover:text-white hover:bg-white/5'
                    }`}
                    style={{
                      transform: isActive && !reducedMotion ? 'translateY(-3px)' : 'none',
                    }}
                  >
                    {item}
                  </button>
                );
              })}

              {/* Liquid gooey underline bar */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-0 h-[4px] rounded-full"
                style={{
                  left: `${underline.left}px`,
                  width: `${underline.width}px`,
                  background: `linear-gradient(90deg, #818cf8, ${accent}, #34d399)`,
                  filter: reducedMotion ? 'none' : 'url(#gooey-nav-268)',
                  transition: reducedMotion
                    ? 'none'
                    : 'left 0.45s cubic-bezier(0.22,1,0.36,1), width 0.45s cubic-bezier(0.22,1,0.36,1)',
                }}
              />
            </div>

            {/* Active Tab Panel */}
            <div
              id={`tab-panel-268-${activeIndex}`}
              role="tabpanel"
              aria-labelledby={`tab-268-${activeIndex}`}
              className="mt-7 p-5 rounded-2xl bg-white/[0.04] border border-white/10"
            >
              <div className="flex items-center justify-between gap-3 mb-2">
                <span className="text-sm font-bold tracking-wide text-white">{activeName}</span>
                <span className="text-[11px] font-mono" style={{ color: accent }}>
                  {detail.metric}
                </span>
              </div>
              <p className="text-sm leading-relaxed font-mono text-[#cbd5e1]">{detail.summary}</p>
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <footer className="relative z-10 max-w-5xl mx-auto w-full pt-4 border-t border-white/15 flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono tracking-[0.24em] uppercase text-[#94a3b8] pointer-events-none">
        <span>ARROW KEYS: SWITCH TABS · HOME/END: JUMP</span>
        <span>LIQUID GOOEY NAVIGATION</span>
      </footer>
    </section>
  );
};

export default ExperimentalNavCardGod;
