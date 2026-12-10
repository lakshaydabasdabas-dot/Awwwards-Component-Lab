import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import * as THREE from 'three';

type ProcItem = {
  id: string;
  label: string;
  rule: string;
  accent: string;
  formula: string;
};

// <----INSERT YOUR NAV LINKS----->
const PROC_ITEMS: ProcItem[] = [
  { id: 'perlin', label: 'Perlin Noise', rule: 'coherent gradient field', accent: '#38bdf8', formula: 'f(p) = Σ octaves(∇·N)' },
  { id: 'voronoi', label: 'Voronoi', rule: 'cellular distance partition', accent: '#a855f7', formula: 'd(x) = min‖x - sᵢ‖₂' },
  { id: 'field', label: 'Vector Field', rule: 'curl noise advection', accent: '#2dd4bf', formula: 'v(p) = ∇ × Ψ(x, y, t)' },
  { id: 'attractor', label: 'Strange Attractor', rule: 'phase-space trajectory', accent: '#f472b6', formula: 'dx/dt = σ(y - x)' },
  { id: 'lattice', label: 'Lattice', rule: 'recursive harmonic interference', accent: '#818cf8', formula: 'L(u,v) = sin(ku)·cos(kv)' },
];

// ── Three.js procedural generative shader field ─────────────────────────
// <----INSERT YOUR NAV LINKS----->
function GenerativeField({
  modeIndex,
  reduced,
}: {
  modeIndex: number;
  reduced: boolean;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const modeRef = useRef<number>(modeIndex);
  const [webglFallback, setWebglFallback] = useState(false);

  useEffect(() => {
    modeRef.current = modeIndex;
  }, [modeIndex]);

  useEffect(() => {
    const el = hostRef.current;
    const canvas = canvasRef.current;
    if (!el || !canvas) return;

    let disposed = false;
    let rafId = 0;
    let renderer: THREE.WebGLRenderer | null = null;
    let geo: THREE.PlaneGeometry | null = null;
    let material: THREE.ShaderMaterial | null = null;

    const getSize = () => ({
      w: Math.max(1, el.clientWidth || 640),
      h: Math.max(1, el.clientHeight || 320),
    });

    try {
      const { w, h } = getSize();
      const scene = new THREE.Scene();
      const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
      camera.position.z = 1;

      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
      renderer.setSize(w, h, false);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

      const vertexShader = `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `;

      const fragmentShader = `
        uniform float uTime;
        uniform vec2 uMouse;
        uniform vec2 uResolution;
        uniform float uMode;
        varying vec2 vUv;

        float hash21(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }

        float valueNoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          float a = hash21(i);
          float b = hash21(i + vec2(1.0, 0.0));
          float c = hash21(i + vec2(0.0, 1.0));
          float d = hash21(i + vec2(1.0, 1.0));
          return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
        }

        void main() {
          float aspect = uResolution.x / max(1.0, uResolution.y);
          vec2 uv = (vUv - 0.5) * vec2(aspect, 1.0);
          vec2 m = (uMouse - 0.5) * vec2(aspect, 1.0);
          float t = uTime * 0.55;

          // Blend smooth coherent waves with cellular & harmonic interference
          float n1 = valueNoise(uv * (3.2 + uMode * 0.4) + vec2(t * 0.4, -t * 0.3));
          float n2 = valueNoise(uv * 6.5 - vec2(t * 0.25, t * 0.35) + n1 * 1.4);

          float distMouse = length(uv - m);
          float ripple = sin(distMouse * (10.0 + uMode * 2.5) - t * 2.5) * exp(-distMouse * 1.8);

          float lattice = sin(uv.x * (8.0 + uMode * 2.0) + t) * cos(uv.y * (8.0 + uMode * 2.0) - t);
          float field = mix(n2, 0.5 + 0.5 * lattice, clamp(uMode / 4.0, 0.0, 0.75)) + ripple * 0.28;

          vec3 deep = vec3(0.031, 0.035, 0.086);
          vec3 cerulean = vec3(0.220, 0.741, 0.973);
          vec3 violet = vec3(0.659, 0.333, 0.969);
          vec3 rose = vec3(0.957, 0.447, 0.714);

          vec3 col = mix(deep, violet, smoothstep(0.18, 0.72, field));
          col = mix(col, cerulean, smoothstep(0.55, 0.92, field + 0.12 * sin(uMode + t)));
          col += rose * smoothstep(0.75, 1.05, field + ripple * 0.5) * 0.55;

          // Subtle contour isolines
          float contour = abs(fract(field * 6.0) - 0.5);
          float line = 1.0 - smoothstep(0.0, 0.045, contour);
          col += vec3(0.75, 0.92, 1.0) * line * 0.16;

          gl_FragColor = vec4(col, 1.0);
        }
      `;

      const uniforms = {
        uTime: { value: 0 },
        uMouse: { value: new THREE.Vector2(0.5, 0.5) },
        uResolution: { value: new THREE.Vector2(w, h) },
        uMode: { value: 0 },
      };

      material = new THREE.ShaderMaterial({
        vertexShader,
        fragmentShader,
        uniforms,
      });

      // <----INSERT YOUR SHADER / VISUAL EFFECT----->
      geo = new THREE.PlaneGeometry(2, 2);
      const mesh = new THREE.Mesh(geo, material);
      scene.add(mesh);

      const targetPointer = new THREE.Vector2(0.5, 0.5);
      const onMove = (e: MouseEvent) => {
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) return;
        targetPointer.set(
          Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)),
          Math.min(1, Math.max(0, 1 - (e.clientY - r.top) / r.height))
        );
      };
      el.addEventListener('mousemove', onMove);

      const onResize = () => {
        if (disposed || !renderer) return;
        const next = getSize();
        renderer.setSize(next.w, next.h, false);
        uniforms.uResolution.value.set(next.w, next.h);
      };
      window.addEventListener('resize', onResize);

      const start = performance.now();
      const animate = (now: number) => {
        if (disposed || !renderer) return;
        const gl = renderer.getContext();
        if (gl && gl.isContextLost()) return;

        uniforms.uTime.value = reduced ? 1.2 : (now - start) * 0.001;
        uniforms.uMouse.value.lerp(targetPointer, 0.08);
        uniforms.uMode.value += (modeRef.current - uniforms.uMode.value) * 0.08;

        renderer.render(scene, camera);
        if (!reduced) {
          rafId = requestAnimationFrame(animate);
        }
      };

      animate(start);

      return () => {
        disposed = true;
        cancelAnimationFrame(rafId);
        el.removeEventListener('mousemove', onMove);
        window.removeEventListener('resize', onResize);
        geo?.dispose();
        material?.dispose();
        renderer?.dispose();
      };
    } catch {
      setWebglFallback(true);
      return () => {
        disposed = true;
        cancelAnimationFrame(rafId);
      };
    }
  }, [reduced]);

  return (
    <div
      ref={hostRef}
      className="relative w-full h-full bg-[#0a0c1d] rounded-2xl border border-[#38bdf8]/20 overflow-hidden"
    >
      <canvas ref={canvasRef} className="w-full h-full block" />
      {webglFallback && (
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 30% 40%, rgba(56,189,248,0.35), transparent 50%), radial-gradient(circle at 75% 60%, rgba(168,85,247,0.38), transparent 55%)',
          }}
          aria-hidden="true"
        />
      )}
    </div>
  );
}

function useReducedMotion(): boolean {
  const [v, set] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const h = () => set(mq.matches);
    mq.addEventListener('change', h);
    return () => mq.removeEventListener('change', h);
  }, []);
  return v;
}

export default function GenerativeNav() {
  const [active, setActive] = useState<string>('perlin');
  const [state, setState] = useState<'idle' | 'loading' | 'empty' | 'error'>('idle');
  const [focusIdx, setFocusIdx] = useState<number>(0);
  const reduced = useReducedMotion();

  const activeIdx = Math.max(
    0,
    PROC_ITEMS.findIndex((p) => p.id === active)
  );
  const currentItem = PROC_ITEMS[activeIdx] ?? PROC_ITEMS[0];

  const handleKey = useCallback(
    (e: KeyboardEvent<HTMLElement>) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        e.preventDefault();
        const next = (focusIdx + 1) % PROC_ITEMS.length;
        setFocusIdx(next);
        setActive(PROC_ITEMS[next].id);
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        e.preventDefault();
        const prev = (focusIdx - 1 + PROC_ITEMS.length) % PROC_ITEMS.length;
        setFocusIdx(prev);
        setActive(PROC_ITEMS[prev].id);
      } else if (e.key === 'Enter' || e.key === ' ') {
        if ((e.target as HTMLElement)?.tagName !== 'BUTTON') {
          e.preventDefault();
          setActive(PROC_ITEMS[focusIdx].id);
        }
      } else if (e.key === 'Escape') {
        setActive('perlin');
        setFocusIdx(0);
        setState('idle');
      }
    },
    [focusIdx]
  );

  const stateLabel = {
    idle: 'IDLE — procedural field live',
    loading: 'LOADING — sampling harmonics',
    empty: 'EMPTY — zero seed state',
    error: 'ERROR — gradient divergence',
  }[state];

  return (
    <nav
      aria-label="Generative procedural navigation"
      onKeyDown={handleKey}
      className="relative min-h-screen w-full bg-[#080916] text-[#f1f5f9] px-6 sm:px-10 py-8"
    >
      <a
        href="#gen-detail"
        className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-[#38bdf8] focus:text-[#080916] focus:rounded"
      >
        Skip to procedural readout
      </a>

      <div className="max-w-6xl mx-auto space-y-6">
        {/* Three.js Generative Shader Viewport */}
        <div className="relative w-full h-[290px] sm:h-[340px]">
          <GenerativeField modeIndex={activeIdx} reduced={reduced} />
          <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-5">
            <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.28em] uppercase">
              <span className="px-3 py-1 rounded-full bg-[#080916]/65 border border-white/15 backdrop-blur-sm text-[#f1f5f9]/85">
                GLSL PROCEDURAL SHADER
              </span>
              <span
                className="px-3 py-1 rounded-full bg-[#080916]/75 border border-white/15 font-bold"
                style={{ color: currentItem.accent }}
              >
                {currentItem.formula}
              </span>
            </div>
            <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.26em] uppercase text-[#f1f5f9]/75">
              <span>MOVE POINTER TO DISTORT FIELD</span>
              <span>MODE 0{activeIdx + 1} / 0{PROC_ITEMS.length}</span>
            </div>
          </div>
        </div>

        {/* 5-Card Responsive Generative Algorithm Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3" role="menu">
          {PROC_ITEMS.map((p, i) => {
            const isActive = p.id === active;
            return (
              <button
                key={p.id}
                type="button"
                role="menuitem"
                onClick={() => {
                  setActive(p.id);
                  setFocusIdx(i);
                }}
                onMouseEnter={() => {
                  setActive(p.id);
                  setFocusIdx(i);
                }}
                onFocus={() => setFocusIdx(i)}
                aria-pressed={isActive}
                style={{
                  borderColor: isActive ? p.accent : 'rgba(241,245,249,0.12)',
                  boxShadow: isActive ? `0 0 28px -8px ${p.accent}66` : 'none',
                }}
                className={`group cursor-pointer text-left px-4 py-4 rounded-xl border transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38bdf8] ${
                  isActive ? 'bg-[#12162e]/90 -translate-y-0.5' : 'bg-[#0d1024]/60 hover:bg-[#12162e]/70'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span
                    className="w-8 h-8 rounded-lg flex items-center justify-center font-mono text-xs font-bold border border-white/15"
                    style={{
                      backgroundColor: isActive ? p.accent : 'rgba(255,255,255,0.05)',
                      color: isActive ? '#080916' : p.accent,
                    }}
                  >
                    {p.label.charAt(0)}
                  </span>
                  <span className="font-mono text-[10px] text-[#94a3b8]">0{i + 1}</span>
                </div>
                <div className="font-bold tracking-tight text-sm text-[#f1f5f9] truncate">
                  {p.label}
                </div>
                <div className="text-[10px] text-[#94a3b8] font-mono mt-0.5 truncate">
                  {p.rule}
                </div>
              </button>
            );
          })}
        </div>

        {/* Active Algorithm Detail + State Controls */}
        <main
          id="gen-detail"
          className="rounded-2xl border border-[#f1f5f9]/12 bg-[#0d1024]/85 p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-6"
        >
          <div>
            <p className="font-mono text-[10px] tracking-[0.26em] uppercase mb-1" style={{ color: currentItem.accent }}>
              ACTIVE ALGORITHM · {currentItem.formula}
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#f1f5f9]">
              {currentItem.label}
            </h2>
            <p className="text-sm sm:text-base text-[#cbd5e1] mt-1.5">
              Generative procedural navigation — {currentItem.rule}.{' '}
              {reduced ? 'Reduced motion freezes shader evolution.' : 'Field evolves continuously in WebGL.'}
            </p>
          </div>

          <div className="flex flex-col items-start lg:items-end gap-2.5 shrink-0">
            <div className="flex flex-wrap gap-2 text-[10px] font-mono tracking-wider">
              {(['idle', 'loading', 'empty', 'error'] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setState(s)}
                  aria-pressed={state === s}
                  className={`px-3 py-1.5 rounded border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38bdf8] ${
                    state === s
                      ? 'bg-[#38bdf8] border-[#38bdf8] text-[#080916] font-bold'
                      : 'border-white/15 text-[#94a3b8] hover:border-white/40 hover:text-[#f1f5f9]'
                  }`}
                >
                  {s.toUpperCase()}
                </button>
              ))}
            </div>
            <span className="text-[10px] font-mono text-[#94a3b8] uppercase tracking-wider">
              {stateLabel} · ↑↓ Navigate · Esc Reset
            </span>
          </div>
        </main>
      </div>
    </nav>
  );
}
