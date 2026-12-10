import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react';
import * as THREE from 'three';

/**
 * COMP-266 — GenerativeProceduralCard-God
 *
 * Full-stage procedural WebGL terrain shader with real-time vertex displacement,
 * pointer-steered crest ripples, optional wireframe topography toggle, kinetic
 * word-spaced display typography, and strict WebGL lifecycle cleanup.
 */

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const VERTEX_SHADER = `
  varying vec2 vUv;
  varying float vElev;
  uniform float uTime;
  uniform vec2 uMouse;
  uniform float uSpeed;

  float hash(vec2 st) {
    return fract(sin(dot(st, vec2(12.9898, 78.233))) * 43758.5453123);
  }

  float noise(vec2 st) {
    vec2 i = floor(st);
    vec2 f = fract(st);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(a, b, u.x) + (c - a) * u.y * (1.0 - u.x) + (d - b) * u.x * u.y;
  }

  void main() {
    vUv = uv;
    vec3 pos = position;
    float n = noise(pos.xy * 1.4 + uTime * 0.4 * uSpeed);
    float wave = sin(pos.x * 2.4 + uTime * 1.3 * uSpeed) * 0.24 + cos(pos.y * 2.2 - uTime * 0.9 * uSpeed) * 0.2;
    vec2 m = (uMouse - 0.5) * 3.4;
    float dMouse = length(pos.xy - m);
    float pull = exp(-dMouse * 1.1) * 0.45;
    float elev = wave + (n - 0.5) * 0.45 + pull;
    pos.z += elev;
    vElev = elev;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const FRAGMENT_SHADER = `
  varying vec2 vUv;
  varying float vElev;
  uniform float uTime;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uColorC;

  void main() {
    float contour = abs(fract(vElev * 5.0 - uTime * 0.25) - 0.5);
    float line = 1.0 - smoothstep(0.02, 0.08, contour);
    float band = smoothstep(-0.35, 0.55, vElev);
    vec3 base = mix(uColorA, uColorB, band * 0.65);
    vec3 col = mix(base, uColorC, line * 0.72);
    float edgeFade = smoothstep(0.0, 0.16, vUv.x) * smoothstep(1.0, 0.84, vUv.x)
                   * smoothstep(0.0, 0.16, vUv.y) * smoothstep(1.0, 0.84, vUv.y);
    gl_FragColor = vec4(col, 0.35 + edgeFade * 0.6);
  }
`;

interface GenerativeProceduralCardGodProps {
  heading?: string;
  body?: string;
  accent?: string;
  className?: string;
}

const DEFAULT_HEADING = 'PROCEDURAL FIELD';
const DEFAULT_BODY =
  'Three.js displacement shader reacts live to pointer motion. Regenerative noise topography flows in real time.';

// <----INSERT YOUR CARD DESIGN----->
export const GenerativeProceduralCardGod = ({
  heading = DEFAULT_HEADING,
  body = DEFAULT_BODY,
  accent = '#22d3ee',
  className = '',
}: GenerativeProceduralCardGodProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLElement>(null);
  const pointerRef = useRef({ x: 0.5, y: 0.5 });
  const wireframeRef = useRef(false);
  const timerRef = useRef<number | null>(null);

  const [state, setState] = useState<'idle' | 'loading' | 'empty' | 'error'>('idle');
  const [wireframe, setWireframe] = useState(false);
  const [pointer, setPointer] = useState({ x: 0.5, y: 0.5 });
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    wireframeRef.current = wireframe;
  }, [wireframe]);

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

  // Three.js procedural displacement terrain
  useEffect(() => {
    if (state !== 'idle') return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    const w0 = canvas.clientWidth || 960;
    const h0 = canvas.clientHeight || 680;
    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(48, w0 / h0, 0.1, 100);
    camera.position.set(0, -1.6, 3.6);
    camera.lookAt(0, 0, 0);

    renderer.setSize(w0, h0, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    // <----3D-DESIGN OF YOUR CHOICE----->
    const geometry = new THREE.PlaneGeometry(5.8, 4.4, 72, 56);
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uMouse: { value: new THREE.Vector2(0.5, 0.5) },
        uSpeed: { value: 1.0 },
        uColorA: { value: new THREE.Color(0x070c14) },
        uColorB: { value: new THREE.Color(accent) },
        uColorC: { value: new THREE.Color(0xff6b4a) },
      },
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      transparent: true,
      side: THREE.DoubleSide,
      wireframe: wireframeRef.current,
    });

    // <----3D-DESIGN OF YOUR CHOICE----->
    const mesh = new THREE.Mesh(geometry, material);
    mesh.rotation.x = -0.35;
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
      const elapsed = reducedMotion ? 1.2 : (now - start) / 1000;
      material.wireframe = wireframeRef.current;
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

  const handleRegenerate = useCallback(() => {
    setState('loading');
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setState('idle'), 450);
  }, []);

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLElement>) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect || !rect.width || !rect.height) return;
    const next = {
      x: (e.clientX - rect.left) / rect.width,
      y: (e.clientY - rect.top) / rect.height,
    };
    pointerRef.current = next;
    setPointer(next);
  }, []);

  const handleKeyDown = useCallback(
    (e: ReactKeyboardEvent<HTMLElement>) => {
      if ((e.key === 'Enter' || e.key === ' ') && document.activeElement?.tagName !== 'BUTTON') {
        e.preventDefault();
        handleRegenerate();
      }
    },
    [handleRegenerate],
  );

  const words = heading.split(/\s+/).filter(Boolean);

  return (
    <section
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onKeyDown={handleKeyDown}
      role="region"
      aria-label="Generative procedural visual card"
      tabIndex={0}
      className={`relative w-full min-h-[680px] flex flex-col justify-between bg-[#070c14] text-[#f1f5f9] overflow-hidden p-6 md:p-12 ${className}`}
    >
      {/* Full-bleed WebGL Canvas (non-zero, non-occluded z-0) */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full z-0" aria-hidden="true" />

      {/* Top Controls */}
      <header className="relative z-10 flex flex-wrap items-center justify-between gap-4 pointer-events-none">
        <span className="text-[11px] font-mono tracking-[0.26em] uppercase" style={{ color: accent }}>
          TOPOGRAPHIC SHADER // {wireframe ? 'WIREFRAME' : 'CONTOUR'}
        </span>
        <div className="flex flex-wrap gap-2 pointer-events-auto">
          <button
            type="button"
            onClick={() => setWireframe((w) => !w)}
            aria-pressed={wireframe}
            className="px-3.5 py-1 rounded-full text-[10px] font-mono font-bold uppercase tracking-[0.2em] border border-white/25 bg-[#070c14]/75 text-[#e2e8f0] hover:border-white cursor-pointer"
          >
            {wireframe ? 'Solid Mesh' : 'Wireframe'}
          </button>
          {(['idle', 'loading', 'empty', 'error'] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setState(s)}
              aria-pressed={state === s}
              className={`px-3 py-1 rounded-full text-[10px] font-mono font-bold uppercase tracking-[0.2em] border cursor-pointer ${
                state === s
                  ? 'text-[#070c14] border-transparent'
                  : 'bg-[#070c14]/75 text-[#cbd5e1] border-white/20 hover:text-white'
              }`}
              style={state === s ? { backgroundColor: accent } : undefined}
            >
              {s}
            </button>
          ))}
        </div>
      </header>

      {/* Pointer Locator Dot */}
      <div
        className="pointer-events-none absolute z-[5] w-3 h-3 rounded-full bg-white shadow-[0_0_20px_rgba(34,211,238,0.8)]"
        style={{
          left: `${pointer.x * 100}%`,
          top: `${pointer.y * 100}%`,
          transform: 'translate(-50%, -50%)',
          opacity: reducedMotion ? 0 : 0.65,
        }}
        aria-hidden="true"
      />

      {/* Center Content */}
      <div className="relative z-10 my-auto py-8 max-w-4xl pointer-events-none">
        {state === 'loading' && (
          <div className="pointer-events-auto p-10 rounded-2xl bg-[#070c14]/85 border border-white/15 backdrop-blur-md max-w-md flex flex-col items-center gap-4">
            <div
              className="w-12 h-12 rounded-full border-4 border-white/15 animate-spin"
              style={{ borderTopColor: accent }}
            />
            <p className="text-xs font-mono tracking-[0.25em] uppercase text-[#cbd5e1]">
              Regenerating noise field…
            </p>
          </div>
        )}

        {state === 'empty' && (
          <div className="pointer-events-auto p-10 rounded-2xl bg-[#070c14]/85 border border-white/15 backdrop-blur-md max-w-md">
            <p className="text-sm font-mono text-[#cbd5e1] mb-4">
              Field empty — press Regenerate to initialize mesh.
            </p>
            <button
              type="button"
              onClick={() => setState('idle')}
              className="px-5 py-2 rounded-full text-xs font-mono font-bold uppercase text-[#070c14] cursor-pointer"
              style={{ backgroundColor: accent }}
            >
              Initialize Field
            </button>
          </div>
        )}

        {state === 'error' && (
          <div className="pointer-events-auto p-10 rounded-2xl bg-[#070c14]/90 border border-[#ff6b4a] backdrop-blur-md max-w-md">
            <p className="text-sm font-mono text-[#ff6b4a] mb-4">Shader load error</p>
            <button
              type="button"
              onClick={handleRegenerate}
              className="px-5 py-2 rounded-full text-xs font-mono font-bold uppercase bg-[#ff6b4a] text-[#070c14] cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {state === 'idle' && (
          <div className="p-7 md:p-10 rounded-3xl bg-[#070c14]/60 border border-white/15 backdrop-blur-sm">
            <h2 className="flex flex-wrap gap-x-5 gap-y-2 text-4xl md:text-6xl font-black tracking-tighter leading-none italic text-white">
              {words.map((word, wi) => (
                <span key={`${word}-${wi}`} className="inline-flex">
                  {word.split('').map((ch, ci) => (
                    <span
                      key={ci}
                      className="inline-block"
                      style={{
                        transform: reducedMotion
                          ? 'none'
                          : `translateY(${Math.sin((wi * 5 + ci) * 0.65) * 4}px)`,
                      }}
                    >
                      {ch}
                    </span>
                  ))}
                </span>
              ))}
            </h2>

            <p className="mt-5 text-sm md:text-base leading-relaxed font-mono text-[#cbd5e1] max-w-xl">
              {body}
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-4 pointer-events-auto">
              <button
                type="button"
                onClick={handleRegenerate}
                className="px-6 py-2.5 rounded-full text-xs font-mono font-bold uppercase tracking-[0.22em] text-[#070c14] transition-opacity hover:opacity-90 cursor-pointer"
                style={{ backgroundColor: accent }}
              >
                Regenerate Field [Space]
              </button>
              <div className="flex items-center gap-2" aria-hidden="true">
                {[32, 54, 78].map((w, idx) => (
                  <span
                    key={w}
                    className="h-1.5 rounded-full"
                    style={{
                      width: `${w}px`,
                      backgroundColor: idx === 1 ? '#ff6b4a' : accent,
                      opacity: 0.45 + idx * 0.2,
                    }}
                  />
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <footer className="relative z-10 pt-4 border-t border-white/15 flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono tracking-[0.22em] uppercase text-[#94a3b8] pointer-events-none">
        <span>SIMPLEX DISPLACEMENT SHADER · POINTER STEERED</span>
        <span>SPACE TO REGENERATE</span>
      </footer>
    </section>
  );
};

export default GenerativeProceduralCardGod;
