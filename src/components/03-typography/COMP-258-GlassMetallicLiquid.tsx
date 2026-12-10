import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

/**
 * COMP-258 — Glass, Metallic and Liquid Material Treatments
 *
 * Interactive optical typography showcase driven by a custom Three.js WebGL
 * material shader morphing live between frosted dielectric glass, anisotropic
 * brushed titanium, and iridescent liquid mercury, paired with pointer-driven
 * 3D parallax and accessible keyboard/click state controls.
 */

type MaterialMode = 'glass' | 'metal' | 'liquid';
type ViewState = 'idle' | 'loading' | 'empty' | 'error';

interface GlassMetallicLiquidProps {
  className?: string;
}

const MATERIALS: ReadonlyArray<{
  id: MaterialMode;
  label: string;
  spec: string;
  desc: string;
  accent: string;
  cardBg: string;
  cardBorder: string;
  glow: string;
}> = [
  {
    id: 'glass',
    label: 'Glass',
    spec: 'IOR 1.52 · FROSTED CAUSTICS',
    desc: 'Frosted dielectric transparency refracting live chromatic highlights.',
    accent: '#7dd3fc',
    cardBg: 'rgba(224, 242, 254, 0.08)',
    cardBorder: 'rgba(125, 211, 252, 0.35)',
    glow: '0 24px 80px rgba(56, 189, 248, 0.22)',
  },
  {
    id: 'metal',
    label: 'Metal',
    spec: 'ANISOTROPIC TITANIUM · 4200K',
    desc: 'Brushed alloy surface with razor-sharp pointer-reactive specular bands.',
    accent: '#e2e8f0',
    cardBg: 'rgba(203, 213, 225, 0.11)',
    cardBorder: 'rgba(226, 232, 240, 0.42)',
    glow: '0 24px 80px rgba(148, 163, 184, 0.25)',
  },
  {
    id: 'liquid',
    label: 'Liquid',
    spec: 'MERCURY PHASE · VISCOSITY 0.4',
    desc: 'Iridescent fluid interference rippling across a continuous reflective field.',
    accent: '#c084fc',
    cardBg: 'rgba(192, 132, 252, 0.11)',
    cardBorder: 'rgba(192, 132, 252, 0.45)',
    glow: '0 24px 80px rgba(168, 85, 247, 0.28)',
  },
];

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const MATERIAL_VERTEX = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const MATERIAL_FRAGMENT = `
  precision highp float;
  varying vec2 vUv;
  uniform float uTime;
  uniform vec2 uMouse;
  uniform float uMode;
  uniform vec2 uResolution;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  void main() {
    vec2 uv = vUv;
    vec2 aspect = vec2(uResolution.x / max(uResolution.y, 1.0), 1.0);
    vec2 p = (uv - 0.5) * aspect;
    vec2 m = (uMouse - 0.5) * aspect;
    float dMouse = length(p - m);

    vec3 bg = vec3(0.032, 0.044, 0.082);
    vec3 col = bg;

    if (uMode < 0.5) {
      // Frosted glass caustics + prism dispersion
      float n1 = noise(p * 3.2 + vec2(uTime * 0.22, -uTime * 0.15));
      float n2 = noise(p * 6.0 - vec2(uTime * 0.18, uTime * 0.24));
      float caustic = smoothstep(0.45, 0.85, n1 * 0.65 + n2 * 0.35);
      float lens = exp(-dMouse * 2.4);
      col += vec3(0.18, 0.55, 0.88) * caustic * 0.45;
      col += vec3(0.45, 0.85, 1.0) * lens * 0.42;
      col += vec3(0.55, 0.35, 0.95) * smoothstep(0.65, 1.0, n2) * 0.22;
    } else if (uMode < 1.5) {
      // Anisotropic brushed metal sheen
      float grain = noise(vec2(p.x * 2.5, p.y * 85.0)) * 0.18;
      float angle = (p.x - m.x) * 2.2 + (p.y - m.y) * 0.9;
      float spec = pow(max(0.0, 1.0 - abs(sin(angle * 2.4 + uTime * 0.35))), 5.0);
      float rim = exp(-dMouse * 2.1);
      vec3 alloy = vec3(0.12, 0.15, 0.22) + vec3(grain);
      col = alloy + vec3(0.75, 0.82, 0.92) * spec * 0.55 + vec3(0.55, 0.72, 0.95) * rim * 0.3;
    } else {
      // Liquid iridescent mercury ripples
      float ripple = sin(dMouse * 18.0 - uTime * 2.8) * exp(-dMouse * 2.1);
      float flow = noise(p * 3.8 + vec2(uTime * 0.3, ripple * 0.6));
      float flow2 = noise(p * 5.2 - vec2(uTime * 0.25, flow * 1.4));
      float crest = smoothstep(0.35, 0.88, flow * 0.6 + flow2 * 0.4 + ripple * 0.35);
      vec3 indigo = vec3(0.24, 0.16, 0.58);
      vec3 cyan = vec3(0.12, 0.78, 0.88);
      vec3 violet = vec3(0.86, 0.45, 0.96);
      col = mix(bg, indigo, crest * 0.85);
      col += cyan * smoothstep(0.5, 0.92, flow2) * 0.55;
      col += violet * max(0.0, ripple) * 0.7;
    }

    float vig = 1.0 - dot(uv - 0.5, uv - 0.5) * 0.75;
    col *= clamp(vig, 0.35, 1.0);
    gl_FragColor = vec4(col, 1.0);
  }
`;

// <----INSERT YOUR TYPOGRAPHY / COPY----->
export function GlassMetallicLiquid({ className = '' }: GlassMetallicLiquidProps) {
  const [material, setMaterial] = useState<MaterialMode>('glass');
  const [state, setState] = useState<ViewState>('idle');
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [reducedMotion, setReducedMotion] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const pointerRef = useRef({ x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 });
  const modeRef = useRef<MaterialMode>('glass');

  useEffect(() => {
    modeRef.current = material;
  }, [material]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        setMaterial((cur) => {
          const idx = MATERIALS.findIndex((m) => m.id === cur);
          return MATERIALS[(idx + 1) % MATERIALS.length].id;
        });
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        setMaterial((cur) => {
          const idx = MATERIALS.findIndex((m) => m.id === cur);
          return MATERIALS[(idx - 1 + MATERIALS.length) % MATERIALS.length].id;
        });
      } else if (e.key === 'Escape') {
        setState('idle');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Three.js WebGL material shader background
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
    } catch {
      return;
    }

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const w0 = canvas.clientWidth || 960;
    const h0 = canvas.clientHeight || 680;
    renderer.setSize(w0, h0, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    const shaderMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uMouse: { value: new THREE.Vector2(0.5, 0.5) },
        uMode: { value: 0 },
        uResolution: { value: new THREE.Vector2(w0, h0) },
      },
      vertexShader: MATERIAL_VERTEX,
      fragmentShader: MATERIAL_FRAGMENT,
      depthTest: false,
      depthWrite: false,
    });

    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const geometry = new THREE.PlaneGeometry(2, 2);
    const mesh = new THREE.Mesh(geometry, shaderMaterial);
    scene.add(mesh);

    const resize = () => {
      const w = canvas.clientWidth || 960;
      const h = canvas.clientHeight || 680;
      renderer.setSize(w, h, false);
      shaderMaterial.uniforms.uResolution.value.set(w, h);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    let disposed = false;
    let rafId = 0;
    const start = performance.now();

    const animate = (now: number) => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const m = pointerRef.current;
      m.x += (m.tx - m.x) * 0.1;
      m.y += (m.ty - m.y) * 0.1;
      const modeIndex = modeRef.current === 'glass' ? 0 : modeRef.current === 'metal' ? 1 : 2;
      shaderMaterial.uniforms.uTime.value = reducedMotion ? 1.0 : (now - start) / 1000;
      shaderMaterial.uniforms.uMouse.value.set(m.x, 1 - m.y);
      shaderMaterial.uniforms.uMode.value = modeIndex;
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
      shaderMaterial.dispose();
      renderer.dispose();
    };
  }, [reducedMotion]);

  const cur = MATERIALS.find((m) => m.id === material) ?? MATERIALS[0];

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const rect = sectionRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return;
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    pointerRef.current.tx = nx;
    pointerRef.current.ty = ny;
    if (!reducedMotion) {
      setTilt({ x: (nx - 0.5) * 16, y: (ny - 0.5) * 12 });
    }
  };

  return (
    <section
      ref={sectionRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={() => {
        pointerRef.current.tx = 0.5;
        pointerRef.current.ty = 0.5;
        setTilt({ x: 0, y: 0 });
      }}
      className={`relative w-full min-h-[680px] flex flex-col items-center justify-between px-6 md:px-12 py-10 bg-[#080b14] text-[#f1f5f9] overflow-hidden ${className}`}
      role="region"
      aria-label="Glass, metallic and liquid material treatments"
    >
      {/* Live WebGL material field */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full z-0" aria-hidden="true" />

      {/* Material mode switcher */}
      <header className="relative z-10 w-full max-w-5xl flex flex-wrap items-center justify-between gap-4 pointer-events-none">
        <span className="text-[11px] font-mono tracking-[0.28em] uppercase text-[#94a3b8]">
          OPTICAL SURFACE LAB · {cur.spec}
        </span>
        <div className="flex items-center gap-2 pointer-events-auto" role="group" aria-label="Material finish">
          {MATERIALS.map((m) => {
            const active = material === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setMaterial(m.id);
                  setState('idle');
                }}
                aria-pressed={active}
                className="px-4 py-1.5 rounded-full text-[11px] font-mono font-bold tracking-[0.22em] uppercase border transition-all cursor-pointer"
                style={{
                  backgroundColor: active ? m.accent : 'rgba(8, 11, 20, 0.65)',
                  color: active ? '#080b14' : '#e2e8f0',
                  borderColor: active ? m.accent : 'rgba(226, 232, 240, 0.25)',
                }}
              >
                {m.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Center Material Specimen */}
      <div className="relative z-10 w-full max-w-4xl my-auto py-8 flex items-center justify-center pointer-events-none">
        {state === 'loading' && (
          <div className="pointer-events-auto w-full max-w-md p-10 rounded-3xl border border-white/20 bg-[#080b14]/80 backdrop-blur-xl text-center flex flex-col items-center gap-4">
            <div
              className="w-10 h-10 rounded-full border-2 border-white/20 animate-spin"
              style={{ borderTopColor: cur.accent }}
            />
            <p className="text-xs font-mono tracking-[0.28em] uppercase text-[#cbd5e1]">
              Calibrating {cur.label} shader…
            </p>
          </div>
        )}

        {state === 'empty' && (
          <div className="pointer-events-auto w-full max-w-md p-10 rounded-3xl border border-white/15 bg-[#080b14]/80 backdrop-blur-xl text-center">
            <p className="text-xs font-mono tracking-[0.28em] uppercase text-[#94a3b8] mb-2">
              SPECIMEN REMOVED
            </p>
            <p className="text-sm text-[#cbd5e1] mb-5">No material preset mounted on the stage.</p>
            <button
              type="button"
              onClick={() => setState('idle')}
              className="px-5 py-2 rounded-full text-xs font-mono uppercase tracking-[0.2em] bg-white text-[#080b14] font-bold cursor-pointer"
            >
              Mount Specimen
            </button>
          </div>
        )}

        {state === 'error' && (
          <div className="pointer-events-auto w-full max-w-md p-10 rounded-3xl border border-[#fb7185]/60 bg-[#080b14]/85 backdrop-blur-xl text-center">
            <p className="text-xs font-mono tracking-[0.28em] uppercase text-[#fb7185] font-bold mb-2">
              SHADER PIPELINE FAULT
            </p>
            <p className="text-sm text-[#e2e8f0] mb-5">
              Specular buffer failed to compile. Reinitialize surface.
            </p>
            <button
              type="button"
              onClick={() => setState('idle')}
              className="px-5 py-2 rounded-full text-xs font-mono uppercase tracking-[0.2em] border border-[#fb7185] text-[#fb7185] hover:bg-[#fb7185] hover:text-[#080b14] transition-colors cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {state === 'idle' && (
          <div
            className="pointer-events-auto relative w-full max-w-2xl p-10 md:p-16 rounded-3xl border backdrop-blur-2xl text-center transition-all duration-300"
            style={{
              backgroundColor: cur.cardBg,
              borderColor: cur.cardBorder,
              boxShadow: cur.glow,
              transform: reducedMotion
                ? 'none'
                : `perspective(1000px) rotateY(${tilt.x * 0.5}deg) rotateX(${-tilt.y * 0.5}deg)`,
            }}
          >
            <span
              className="inline-block text-[11px] font-mono font-bold tracking-[0.38em] uppercase mb-3"
              style={{ color: cur.accent }}
            >
              {cur.label.toUpperCase()} MATERIAL
            </span>

            <h1
              className="text-5xl md:text-8xl font-black leading-none tracking-tighter italic mb-5"
              style={{
                color: material === 'glass' ? '#f8fafc' : material === 'metal' ? '#e2e8f0' : '#f5d0fe',
                textShadow: `0 4px 32px ${cur.accent}44`,
              }}
            >
              Surface.
            </h1>

            <p className="text-sm md:text-base leading-relaxed text-[#e2e8f0]/90 max-w-md mx-auto">
              {cur.desc}
            </p>
          </div>
        )}
      </div>

      {/* State Bar + Hints */}
      <footer className="relative z-10 w-full max-w-5xl flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-white/10 pointer-events-none">
        <div className="flex flex-wrap items-center gap-2 pointer-events-auto">
          {(['idle', 'loading', 'empty', 'error'] as ViewState[]).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setState(s)}
              aria-pressed={state === s}
              className={`px-3 py-1 rounded text-[10px] font-mono font-bold tracking-[0.25em] uppercase border transition-colors cursor-pointer ${
                state === s
                  ? 'bg-[#f8fafc] text-[#080b14] border-[#f8fafc]'
                  : 'bg-[#080b14]/60 text-[#94a3b8] border-white/20 hover:border-white/50 hover:text-white'
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        <span className="text-[10px] font-mono tracking-[0.22em] uppercase text-[#94a3b8]">
          ARROWS: SWITCH FINISH · ESC: RESET
        </span>
      </footer>
    </section>
  );
}

export default GlassMetallicLiquid;
