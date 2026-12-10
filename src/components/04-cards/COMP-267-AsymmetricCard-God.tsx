import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react';
import * as THREE from 'three';

/**
 * COMP-267 — AsymmetricCard-God
 *
 * Swiss editorial asymmetric composition backed by a full-bleed Three.js
 * architectural fracture shader, crisp word-level optical typography (zero
 * mid-word splitting), real-time pointerRef tracking, and interactive shear toggle.
 */

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const ASYMMETRIC_VERTEX = `
  varying vec2 vUv;
  varying float vShear;
  uniform float uTime;
  uniform vec2 uMouse;
  uniform float uFracture;

  void main() {
    vUv = uv;
    vec3 pos = position;
    vec2 m = (uMouse - 0.5) * 0.45;
    float diag = sin((pos.x * 1.4 - pos.y * 0.9) * 2.5 + uTime * 0.9) * 0.14 * uFracture;
    pos.z += diag;
    pos.x += m.x * 0.25 * (pos.y * 0.35 + 1.0);
    pos.y += m.y * 0.2;
    vShear = abs(diag);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const ASYMMETRIC_FRAGMENT = `
  varying vec2 vUv;
  varying float vShear;
  uniform float uTime;
  uniform vec3 uColorBg;
  uniform vec3 uColorAccent;
  uniform vec2 uMouse;

  void main() {
    float diagLine = abs(fract((vUv.x * 2.4 - vUv.y * 1.7) + uTime * 0.04) - 0.5);
    float hairline = 1.0 - smoothstep(0.008, 0.025, diagLine);
    float spot = exp(-length(vUv - vec2(uMouse.x, 1.0 - uMouse.y)) * 2.8);
    vec3 col = uColorBg + uColorAccent * (spot * 0.24 + vShear * 0.55);
    col = mix(col, uColorAccent, hairline * 0.42);
    float vig = 1.0 - dot(vUv - 0.5, vUv - 0.5) * 0.7;
    gl_FragColor = vec4(col * clamp(vig, 0.4, 1.0), 1.0);
  }
`;

interface AsymmetricCardGodProps {
  heading?: string;
  body?: string;
  label?: string;
  accent?: string;
  className?: string;
}

const DEFAULT_HEADING = 'EDITORIAL FRACTURE';
const DEFAULT_BODY =
  'Asymmetric magazine composition pairing diagonal WebGL shear planes with crisp Swiss editorial hierarchy.';

// <----INSERT YOUR CARD DESIGN----->
export const AsymmetricCardGod = ({
  heading = DEFAULT_HEADING,
  body = DEFAULT_BODY,
  label = '01',
  accent = '#ff432e',
  className = '',
}: AsymmetricCardGodProps) => {
  const containerRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pointerRef = useRef({ x: 0.5, y: 0.5 });
  const fractureRef = useRef(1.0);
  const timerRef = useRef<number | null>(null);

  const [fractureBoost, setFractureBoost] = useState(false);
  const [state, setState] = useState<'idle' | 'loading' | 'empty' | 'error'>('idle');
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    fractureRef.current = fractureBoost ? 2.2 : 1.0;
  }, [fractureBoost]);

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

  // Three.js full-stage diagonal shear shader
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
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, w0 / h0, 0.1, 100);
    camera.position.z = 3.2;

    renderer.setSize(w0, h0, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const geometry = new THREE.PlaneGeometry(6.4, 4.4, 48, 48);
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uMouse: { value: new THREE.Vector2(0.5, 0.5) },
        uFracture: { value: 1.0 },
        uColorBg: { value: new THREE.Color(0x101218) },
        uColorAccent: { value: new THREE.Color(accent) },
      },
      vertexShader: ASYMMETRIC_VERTEX,
      fragmentShader: ASYMMETRIC_FRAGMENT,
      transparent: false,
      side: THREE.DoubleSide,
    });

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
      const elapsed = reducedMotion ? 0.5 : (now - start) / 1000;
      material.uniforms.uTime.value = elapsed;
      material.uniforms.uMouse.value.set(pointerRef.current.x, pointerRef.current.y);
      material.uniforms.uFracture.value = fractureRef.current;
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

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLElement>) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect || !rect.width || !rect.height) return;
    pointerRef.current = {
      x: (e.clientX - rect.left) / rect.width,
      y: (e.clientY - rect.top) / rect.height,
    };
  }, []);

  const triggerReload = useCallback(() => {
    setState('loading');
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setState('idle'), 450);
  }, []);

  const handleKeyDown = useCallback(
    (e: ReactKeyboardEvent<HTMLElement>) => {
      if ((e.key === 'Enter' || e.key === ' ') && document.activeElement?.tagName !== 'BUTTON') {
        e.preventDefault();
        triggerReload();
      }
    },
    [triggerReload],
  );

  const words = heading.split(/\s+/).filter(Boolean);

  return (
    <section
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onKeyDown={handleKeyDown}
      role="region"
      aria-label="Asymmetric editorial card"
      tabIndex={0}
      className={`relative w-full min-h-[680px] flex flex-col justify-between bg-[#101218] text-[#f5f2eb] overflow-hidden p-6 md:p-14 ${className}`}
    >
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full z-0" aria-hidden="true" />

      {/* Top Editorial Folio Bar */}
      <header className="relative z-10 flex flex-wrap items-center justify-between gap-4 border-b border-white/15 pb-4 pointer-events-none">
        <div className="flex items-center gap-3">
          <span
            className="px-2.5 py-1 text-xs font-mono font-black tracking-[0.24em] text-[#101218]"
            style={{ backgroundColor: accent }}
          >
            {label}
          </span>
          <span className="text-[11px] font-mono tracking-[0.26em] uppercase text-[#cbd5e1]">
            SWISS ASYMMETRIC MONOGRAPH
          </span>
        </div>

        <div className="flex flex-wrap gap-2 pointer-events-auto">
          <button
            type="button"
            onClick={() => setFractureBoost((f) => !f)}
            aria-pressed={fractureBoost}
            className="px-3.5 py-1 text-[10px] font-mono font-bold uppercase tracking-[0.2em] border border-white/25 bg-[#101218]/80 text-[#f5f2eb] hover:border-white cursor-pointer"
          >
            Shear: {fractureBoost ? 'High' : 'Normal'}
          </button>
          {(['idle', 'loading', 'empty', 'error'] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setState(s)}
              aria-pressed={state === s}
              className="px-3 py-1 text-[10px] font-mono font-bold uppercase tracking-[0.2em] border cursor-pointer"
              style={{
                backgroundColor: state === s ? accent : 'rgba(16,18,24,0.75)',
                color: state === s ? '#101218' : '#cbd5e1',
                borderColor: state === s ? accent : 'rgba(255,255,255,0.2)',
              }}
            >
              {s}
            </button>
          ))}
        </div>
      </header>

      {/* Center Asymmetric Magazine Composition */}
      <div className="relative z-10 my-auto py-8 max-w-6xl mx-auto w-full pointer-events-none">
        {state === 'loading' && (
          <div className="pointer-events-auto mx-auto max-w-md p-10 bg-[#101218]/90 border border-white/15 flex flex-col items-center gap-4">
            <div
              className="w-10 h-10 rounded-full border-4 border-white/15 animate-spin"
              style={{ borderTopColor: accent }}
            />
            <p className="text-xs font-mono tracking-[0.26em] uppercase text-[#cbd5e1]">
              Refracting editorial layout…
            </p>
          </div>
        )}

        {state === 'empty' && (
          <div className="pointer-events-auto mx-auto max-w-md p-10 bg-[#101218]/90 border border-white/15 text-center">
            <p className="text-sm font-mono text-[#cbd5e1] mb-4">Composition empty.</p>
            <button
              type="button"
              onClick={() => setState('idle')}
              className="px-5 py-2 text-xs font-mono font-bold uppercase text-[#101218] cursor-pointer"
              style={{ backgroundColor: accent }}
            >
              Restore Grid
            </button>
          </div>
        )}

        {state === 'error' && (
          <div className="pointer-events-auto mx-auto max-w-md p-10 bg-[#101218]/95 border-2 text-center" style={{ borderColor: accent }}>
            <p className="text-sm font-mono mb-4" style={{ color: accent }}>
              Composition load error
            </p>
            <button
              type="button"
              onClick={triggerReload}
              className="px-5 py-2 text-xs font-mono font-bold uppercase text-[#101218] cursor-pointer"
              style={{ backgroundColor: accent }}
            >
              Retry
            </button>
          </div>
        )}

        {state === 'idle' && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-stretch">
            {/* Left Vertical Structural Rail */}
            <div className="md:col-span-3 flex flex-col justify-between bg-[#101218]/65 border border-white/15 p-6 backdrop-blur-sm">
              <div>
                <span className="text-xs font-mono uppercase tracking-[0.26em] text-[#94a3b8]">
                  FOLIO INDEX
                </span>
                <p className="mt-2 text-5xl font-black tracking-tighter" style={{ color: accent }}>
                  {label}
                </p>
              </div>
              <div
                className="mt-8 w-full h-24 border border-white/15"
                style={{
                  clipPath: 'polygon(0 0, 100% 18%, 85% 100%, 0 100%)',
                  background: `linear-gradient(135deg, ${accent}55, transparent)`,
                }}
                aria-hidden="true"
              />
            </div>

            {/* Right Asymmetric Content Column */}
            <div className="md:col-span-9 bg-[#101218]/65 border border-white/15 p-7 md:p-10 backdrop-blur-sm flex flex-col justify-between">
              <div>
                <h2 className="flex flex-wrap gap-x-5 gap-y-2 text-[clamp(2.4rem,5.5vw,4.75rem)] font-black leading-[0.95] tracking-tighter italic text-[#f5f2eb] mb-6">
                  {words.map((word, wi) => (
                    <span key={`${word}-${wi}`} className="inline-flex">
                      {word.split('').map((ch, ci) => (
                        <span
                          key={ci}
                          className="inline-block"
                          style={{
                            transform: reducedMotion
                              ? 'none'
                              : `translateY(${Math.cos((wi * 6 + ci) * 0.75) * 4}px)`,
                          }}
                        >
                          {ch}
                        </span>
                      ))}
                    </span>
                  ))}
                </h2>

                <p className="text-[#e2e8f0] text-sm md:text-base leading-relaxed font-mono max-w-2xl">
                  {body}
                </p>
              </div>

              {/* Visible Matrix Dot Accent */}
              <div className="mt-8 flex items-center justify-between gap-4 pt-5 border-t border-white/15 pointer-events-auto">
                <div className="grid grid-cols-6 gap-2" aria-hidden="true">
                  {Array.from({ length: 12 }, (_, idx) => (
                    <span
                      key={idx}
                      className="w-1.5 h-1.5 rounded-full"
                      style={{
                        backgroundColor: idx % 4 === 0 ? accent : '#f5f2eb',
                        opacity: idx % 4 === 0 ? 0.95 : 0.35,
                      }}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setFractureBoost((f) => !f)}
                  className="text-xs font-mono font-bold uppercase tracking-[0.22em] hover:underline cursor-pointer"
                  style={{ color: accent }}
                >
                  {fractureBoost ? 'Stabilize Plane' : 'Fracture Plane →'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Footer Hint */}
      <footer className="relative z-10 pt-4 border-t border-white/15 flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono tracking-[0.24em] uppercase text-[#94a3b8] pointer-events-none">
        <span>POINTER: SHEAR PARALLAX · ENTER/SPACE: RELOAD</span>
        <span>SWISS EDITORIAL GRID</span>
      </footer>
    </section>
  );
};

export default AsymmetricCardGod;
