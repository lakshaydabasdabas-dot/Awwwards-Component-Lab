import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react';
import * as THREE from 'three';

/**
 * COMP-269 — MaterialCard-God
 *
 * Three-specimen PBR-inspired WebGL material study (Glass, Metal, Liquid)
 * with clean non-overlapping editorial header above a responsive 3-panel shader
 * grid, interactive specimen selection, and full Three.js resource cleanup.
 */

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const GLASS_VERTEX = `
  varying vec2 vUv;
  varying vec3 vNormal;
  uniform float uTime;
  uniform vec2 uMouse;

  void main() {
    vUv = uv;
    vNormal = normal;
    vec3 pos = position;
    pos.z += sin(pos.x * 3.0 + uTime * 1.8) * cos(pos.y * 3.0 + uTime * 1.6) * 0.08;
    vec2 m = uMouse - 0.5;
    pos.x += m.x * 0.08;
    pos.y += m.y * 0.08;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const GLASS_FRAGMENT = `
  varying vec2 vUv;
  varying vec3 vNormal;
  uniform float uTime;
  uniform vec3 uTint;

  void main() {
    float fresnel = pow(1.0 - abs(dot(normalize(vNormal), vec3(0.0, 0.0, 1.0))), 2.2);
    float caustic = sin(vUv.x * 12.0 + uTime * 1.4) * cos(vUv.y * 10.0 - uTime) * 0.14 + 0.86;
    vec3 base = mix(vec3(0.16, 0.28, 0.42), uTint, 0.42 + fresnel * 0.5);
    base *= caustic;
    float spec = pow(smoothstep(0.6, 1.0, vUv.x * 0.7 + vUv.y * 0.3), 3.0) * 0.35;
    gl_FragColor = vec4(base + vec3(spec), 0.94);
  }
`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const METAL_VERTEX = `
  varying vec2 vUv;
  uniform float uTime;
  uniform vec2 uMouse;

  void main() {
    vUv = uv;
    vec3 pos = position;
    pos.z += sin(pos.x * 4.5 + uTime) * cos(pos.y * 4.5 + uTime) * 0.05;
    vec2 m = uMouse - 0.5;
    pos.x += m.x * 0.08;
    pos.y += m.y * 0.08;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const METAL_FRAGMENT = `
  varying vec2 vUv;
  uniform float uTime;
  uniform vec3 uMetalColor;
  uniform vec2 uMouse;

  void main() {
    float brushed = sin(vUv.y * 140.0) * 0.12 + 0.88;
    float sweep = 1.0 - abs((vUv.x - uMouse.x) * 1.6 + sin(uTime * 0.7) * 0.25);
    float highlight = pow(clamp(sweep, 0.0, 1.0), 4.0) * 0.65;
    vec3 col = uMetalColor * brushed + vec3(highlight);
    gl_FragColor = vec4(col, 0.96);
  }
`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const LIQUID_VERTEX = `
  varying vec2 vUv;
  uniform float uTime;
  uniform vec2 uMouse;

  void main() {
    vUv = uv;
    vec3 pos = position;
    pos.z += sin(vUv.x * 7.0 + uTime * 2.0) * cos(vUv.y * 7.0 + uTime * 1.6) * 0.12;
    vec2 m = uMouse - 0.5;
    pos.x += m.x * 0.1;
    pos.y += m.y * 0.1;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const LIQUID_FRAGMENT = `
  varying vec2 vUv;
  uniform float uTime;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uColorC;

  void main() {
    float d1 = sin(vUv.x * 5.0 + uTime) * 0.5 + 0.5;
    float d2 = cos(vUv.y * 5.0 - uTime * 1.2) * 0.5 + 0.5;
    float d3 = sin((vUv.x + vUv.y) * 4.0 + uTime * 0.8) * 0.5 + 0.5;
    vec3 col = mix(uColorA, uColorB, d1);
    col = mix(col, uColorC, d2 * d3 * 0.65);
    gl_FragColor = vec4(col, 0.96);
  }
`;

interface MaterialCardGodProps {
  heading?: string;
  body?: string;
  accent?: string;
  className?: string;
}

const DEFAULT_HEADING = 'MATERIAL SYSTEMS';
const DEFAULT_BODY =
  'Glass, brushed metal, and liquid mercury material treatments rendered through custom Three.js shaders with pointer reactivity.';

// <----INSERT YOUR TYPOGRAPHY / COPY----->
const SPECIMENS = [
  { id: 'glass', title: 'GLASS', index: 'IOR 1.52', desc: 'Dielectric caustic refraction' },
  { id: 'metal', title: 'METAL', index: 'ANISO 0.18', desc: 'Brushed titanium specular' },
  { id: 'liquid', title: 'LIQUID', index: 'FLOW 0.72', desc: 'Iridescent amber-cyan fluid' },
] as const;

// <----INSERT YOUR CARD DESIGN----->
export const MaterialCardGod = ({
  heading = DEFAULT_HEADING,
  body = DEFAULT_BODY,
  accent = '#38bdf8',
  className = '',
}: MaterialCardGodProps) => {
  const containerRef = useRef<HTMLElement>(null);
  const glassRef = useRef<HTMLCanvasElement>(null);
  const metalRef = useRef<HTMLCanvasElement>(null);
  const liquidRef = useRef<HTMLCanvasElement>(null);
  const pointerRef = useRef({ x: 0.5, y: 0.5 });
  const timerRef = useRef<number | null>(null);

  const [selected, setSelected] = useState<'glass' | 'metal' | 'liquid'>('glass');
  const [state, setState] = useState<'idle' | 'loading' | 'empty' | 'error'>('idle');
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

  // Shared helper to mount each material shader panel safely
  useEffect(() => {
    if (state !== 'idle') return;
    const configs: Array<{
      canvas: HTMLCanvasElement | null;
      vertexShader: string;
      fragmentShader: string;
      uniforms: Record<string, THREE.IUniform>;
      rotSpeed: number;
    }> = [
      {
        canvas: glassRef.current,
        vertexShader: GLASS_VERTEX,
        fragmentShader: GLASS_FRAGMENT,
        uniforms: {
          uTime: { value: 0 },
          uMouse: { value: new THREE.Vector2(0.5, 0.5) },
          uTint: { value: new THREE.Color(accent) },
        },
        rotSpeed: 0.35,
      },
      {
        canvas: metalRef.current,
        vertexShader: METAL_VERTEX,
        fragmentShader: METAL_FRAGMENT,
        uniforms: {
          uTime: { value: 0 },
          uMouse: { value: new THREE.Vector2(0.5, 0.5) },
          uMetalColor: { value: new THREE.Color(0x526074) },
        },
        rotSpeed: 0.25,
      },
      {
        canvas: liquidRef.current,
        vertexShader: LIQUID_VERTEX,
        fragmentShader: LIQUID_FRAGMENT,
        uniforms: {
          uTime: { value: 0 },
          uMouse: { value: new THREE.Vector2(0.5, 0.5) },
          uColorA: { value: new THREE.Color(0x0f172a) },
          uColorB: { value: new THREE.Color(accent) },
          uColorC: { value: new THREE.Color(0xf59e0b) },
        },
        rotSpeed: 0.45,
      },
    ];

    const cleanups: Array<() => void> = [];

    for (const cfg of configs) {
      const canvas = cfg.canvas;
      if (!canvas) continue;
      let renderer: THREE.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
      } catch {
        continue;
      }

      const w0 = canvas.clientWidth || 300;
      const h0 = canvas.clientHeight || 240;
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(45, w0 / h0, 0.1, 100);
      camera.position.z = 2.4;

      renderer.setSize(w0, h0, false);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

      // <----INSERT YOUR SHADER / VISUAL EFFECT----->
      const geometry = new THREE.PlaneGeometry(2.6, 1.9, 32, 32);
      const material = new THREE.ShaderMaterial({
        uniforms: cfg.uniforms,
        vertexShader: cfg.vertexShader,
        fragmentShader: cfg.fragmentShader,
        transparent: true,
        side: THREE.DoubleSide,
      });

      const mesh = new THREE.Mesh(geometry, material);
      scene.add(mesh);

      const resize = () => {
        const w = canvas.clientWidth || 300;
        const h = canvas.clientHeight || 240;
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
        const elapsed = reducedMotion ? 0.5 : (now - start) / 1000;
        material.uniforms.uTime.value = elapsed;
        material.uniforms.uMouse.value.set(pointerRef.current.x, pointerRef.current.y);
        if (!reducedMotion) {
          mesh.rotation.y = Math.sin(elapsed * cfg.rotSpeed) * 0.12;
          mesh.rotation.x = Math.cos(elapsed * cfg.rotSpeed * 0.8) * 0.08;
        }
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

      cleanups.push(() => {
        disposed = true;
        cancelAnimationFrame(rafId);
        ro.disconnect();
        geometry.dispose();
        material.dispose();
        renderer.dispose();
      });
    }

    return () => {
      for (const fn of cleanups) fn();
    };
  }, [accent, reducedMotion, state]);

  const handleKeyDown = useCallback((e: ReactKeyboardEvent<HTMLElement>) => {
    if ((e.key === 'Enter' || e.key === ' ') && document.activeElement?.tagName !== 'BUTTON') {
      e.preventDefault();
      setState('loading');
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setState('idle'), 450);
    }
  }, []);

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
      aria-label="Material systems card"
      tabIndex={0}
      className={`relative w-full min-h-[680px] flex flex-col justify-between bg-[#090d16] text-[#f8fafc] overflow-hidden p-6 md:p-12 ${className}`}
    >
      {/* Top Editorial Header (cleanly separated from shader grid) */}
      <header className="relative z-10 max-w-6xl mx-auto w-full flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <span className="text-[11px] font-mono tracking-[0.26em] uppercase" style={{ color: accent }}>
            SHADER SPECIMEN LAB // ACTIVE: {selected.toUpperCase()}
          </span>
          <div className="flex flex-wrap gap-2">
            {(['idle', 'loading', 'empty', 'error'] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setState(s)}
                aria-pressed={state === s}
                className="px-3 py-1 rounded-full text-[10px] font-mono font-bold uppercase tracking-[0.2em] border cursor-pointer"
                style={{
                  backgroundColor: state === s ? accent : 'rgba(9,13,22,0.75)',
                  color: state === s ? '#090d16' : '#cbd5e1',
                  borderColor: state === s ? accent : 'rgba(255,255,255,0.2)',
                }}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-white/15 pb-6">
          <div>
            <h2 className="flex flex-wrap gap-x-4 gap-y-1 text-3xl md:text-5xl font-black leading-none tracking-tight text-white">
              {words.map((word, wi) => (
                <span key={`${word}-${wi}`} className="inline-flex">
                  {word.split('').map((ch, ci) => (
                    <span
                      key={ci}
                      className="inline-block"
                      style={{
                        transform: reducedMotion
                          ? 'none'
                          : `translateY(${Math.cos((wi * 5 + ci) * 0.8) * 3}px)`,
                      }}
                    >
                      {ch}
                    </span>
                  ))}
                </span>
              ))}
            </h2>
            <p className="mt-3 text-sm md:text-base text-[#cbd5e1] font-mono max-w-2xl leading-relaxed">
              {body}
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0" aria-hidden="true">
            <span className="w-8 h-8 rounded-full border border-white/30 bg-gradient-to-br from-white/40 to-white/10" />
            <span className="w-8 h-8 rounded-full border border-white/30 bg-gradient-to-br from-slate-300 to-slate-700" />
            <span
              className="w-8 h-8 rounded-full border border-white/30"
              style={{ background: `linear-gradient(135deg, ${accent}, #f59e0b)` }}
            />
          </div>
        </div>
      </header>

      {/* Main Material Specimen Grid */}
      <div className="relative z-10 max-w-6xl mx-auto w-full my-auto py-6">
        {state === 'loading' && (
          <div className="mx-auto max-w-md p-10 rounded-2xl bg-white/[0.04] border border-white/15 flex flex-col items-center gap-4">
            <div
              className="w-10 h-10 rounded-full border-4 border-white/15 animate-spin"
              style={{ borderTopColor: accent }}
            />
            <p className="text-xs font-mono tracking-[0.26em] uppercase text-[#cbd5e1]">
              Compiling shader materials…
            </p>
          </div>
        )}

        {state === 'empty' && (
          <div className="mx-auto max-w-md p-10 rounded-2xl bg-white/[0.04] border border-white/15 text-center">
            <p className="text-sm font-mono text-[#cbd5e1] mb-4">Material field empty.</p>
            <button
              type="button"
              onClick={() => setState('idle')}
              className="px-5 py-2 rounded-full text-xs font-mono font-bold uppercase text-[#090d16] cursor-pointer"
              style={{ backgroundColor: accent }}
            >
              Restore Specimens
            </button>
          </div>
        )}

        {state === 'error' && (
          <div className="mx-auto max-w-md p-10 rounded-2xl bg-white/[0.04] border border-[#fb7185] text-center">
            <p className="text-sm font-mono text-[#fb7185] mb-4">Material load error</p>
            <button
              type="button"
              onClick={() => setState('idle')}
              className="px-5 py-2 rounded-full text-xs font-mono font-bold uppercase bg-[#fb7185] text-[#090d16] cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {state === 'idle' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {SPECIMENS.map((spec) => {
              const isSelected = selected === spec.id;
              const canvasTarget =
                spec.id === 'glass' ? glassRef : spec.id === 'metal' ? metalRef : liquidRef;
              return (
                <button
                  key={spec.id}
                  type="button"
                  onClick={() => setSelected(spec.id)}
                  aria-pressed={isSelected}
                  className="group relative flex flex-col text-left rounded-2xl overflow-hidden border transition-all duration-300 bg-[#0e1525] cursor-pointer"
                  style={{
                    borderColor: isSelected ? accent : 'rgba(255,255,255,0.14)',
                    boxShadow: isSelected ? `0 18px 40px -12px ${accent}44` : 'none',
                  }}
                >
                  <span className="relative block w-full h-56 overflow-hidden bg-[#060911]">
                    <canvas
                      ref={canvasTarget}
                      className="block w-full h-full"
                      aria-hidden="true"
                    />
                  </span>
                  <span className="p-5 border-t border-white/10 flex flex-col gap-1.5">
                    <span className="flex items-center justify-between gap-2">
                      <span className="text-xs font-mono font-black tracking-[0.24em] text-white">
                        {spec.title}
                      </span>
                      <span className="text-[10px] font-mono" style={{ color: accent }}>
                        {spec.index}
                      </span>
                    </span>
                    <span className="text-xs text-[#94a3b8] font-mono">{spec.desc}</span>
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer */}
      <footer className="relative z-10 max-w-6xl mx-auto w-full pt-4 border-t border-white/15 flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono tracking-[0.24em] uppercase text-[#94a3b8]">
        <span>THREE.JS MULTI-SHADER SPECIMENS</span>
        <span>CLICK PANEL TO INSPECT</span>
      </footer>
    </section>
  );
};

export default MaterialCardGod;
