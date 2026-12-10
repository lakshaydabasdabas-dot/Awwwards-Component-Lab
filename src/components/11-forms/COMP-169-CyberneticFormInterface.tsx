import React, { useRef, useEffect, useCallback, useState } from 'react';
import * as THREE from 'three';

/**
 * COMP-169 — Cybernetic Form Interface
 * World: Cyber Phosphor — bg #030a07, ink #b8ffe1, accent #00ffa3
 *
 * A holographic cybernetic form sitting atop a custom Three.js GLSL ES 3.0
 * displacement field (ripple + noise vertex shader) with CRT scanline overlay,
 * crisp glitch typography on focus, magnetic neon input borders, and tactile
 * micro-interactions. Mounts fully interactive at frame 0 — no loading wrapper,
 * no external assets.
 */

interface COMP169Props {
  className?: string;
  onSubmit?: (data: Record<string, string>) => void;
}

// Vertex shader (GLSL ES 3.0): displacement + noise ripple for the cybernetic field
// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const CYBER_VERTEX = `
  precision highp float;
  out vec2 vUv;
  out float vElevation;
  uniform float uTime;
  uniform float uDisplace;
  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }
  void main() {
    vUv = uv;
    vec3 pos = position;
    float n = hash(floor(pos.xy * 4.0) + uTime * 0.5) * 2.0 - 1.0;
    float ripple = sin(pos.x * 3.0 + uTime) * cos(pos.y * 3.0 + uTime) * 0.6;
    pos.z += (ripple + n * 0.35) * uDisplace;
    vElevation = clamp((ripple + n * 0.35) * 0.5 + 0.5, 0.0, 1.0);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

// Fragment shader (GLSL ES 3.0): iridescent fresnel + volumetric grain
// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const CYBER_FRAGMENT = `
  precision highp float;
  in vec2 vUv;
  in float vElevation;
  uniform float uTime;
  uniform vec3 uColor;
  uniform vec3 uGlow;
  out vec4 fragColor;
  void main() {
    vec2 uv = vUv;
    float grid = step(0.975, fract(uv.x * 24.0)) + step(0.975, fract(uv.y * 24.0 + uTime * 0.08));
    float fresnel = pow(1.0 - vElevation, 2.0);
    vec3 color = mix(uColor, uGlow, fresnel * 0.55);
    color += min(grid, 1.0) * 0.22 * uGlow;
    float grain = fract(sin(dot(uv, vec2(12.9898, 78.233))) * 43758.5453);
    color += grain * 0.04 * uGlow;
    fragColor = vec4(color, 0.94);
  }
`;

// <----INSERT YOUR FORM INPUTS----->
export function COMP_169_CyberneticFormInterface({ className, onSubmit }: COMP169Props = {}) {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);

  const [values, setValues] = useState<Record<string, string>>({ name: '', email: '', access: '' });
  const [activeField, setActiveField] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  // --- Three.js scene setup (frame 0 mount) ---
  useEffect(() => {
    const canvas = canvasRef.current;
    const section = sectionRef.current;
    if (!canvas || !section) return;

    let disposed = false;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const initW = Math.max(1, section.clientWidth);
    const initH = Math.max(1, section.clientHeight);
    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, initW / initH, 0.1, 100);
    camera.position.set(0, 0, 7);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    } catch {
      return;
    }

    renderer.setSize(initW, initH, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    // <----3D-DESIGN OF YOUR CHOICE----->
    const geometry = new THREE.PlaneGeometry(14, 12, 128, 128);
    const material = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3,
      uniforms: {
        uTime: { value: 0 },
        uDisplace: { value: 0.4 },
        uColor: { value: new THREE.Color(0x030a07) },
        uGlow: { value: new THREE.Color(0x00ffa3) },
      },
      vertexShader: CYBER_VERTEX,
      fragmentShader: CYBER_FRAGMENT,
      transparent: true,
      depthWrite: false,
    });
    // <----3D-DESIGN OF YOUR CHOICE----->
    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    let mouseX = 0;
    let mouseY = 0;
    const onPointer = (e: PointerEvent) => {
      const rect = section.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      mouseX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouseY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };
    section.addEventListener('pointermove', onPointer);

    const handleResize = () => {
      if (disposed) return;
      const w = Math.max(1, section.clientWidth);
      const h = Math.max(1, section.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(handleResize) : null;
    ro?.observe(section);
    window.addEventListener('resize', handleResize);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      disposed = true;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
    canvas.addEventListener('webglcontextlost', onContextLost);

    const tick = (time: number) => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const t = time * 0.001;
      material.uniforms.uTime.value = t;
      material.uniforms.uDisplace.value = 0.4 + Math.sin(t * 1.2) * 0.14;
      mesh.rotation.x = 0.22 + mouseY * 0.18;
      mesh.rotation.y = mouseX * 0.26;
      renderer.render(scene, camera);
      if (!prefersReduced) {
        rafRef.current = requestAnimationFrame(tick);
      }
    };

    if (prefersReduced) {
      renderer.render(scene, camera);
    } else {
      rafRef.current = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      ro?.disconnect();
      window.removeEventListener('resize', handleResize);
      section.removeEventListener('pointermove', onPointer);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    };
  }, []);

  const handleChange = useCallback((field: string, value: string) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    setSubmitted(false);
  }, []);

  const handleFocus = useCallback((field: string) => setActiveField(field), []);
  const handleBlur = useCallback(() => setActiveField(null), []);

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      setSubmitted(true);
      onSubmit?.(values);
    },
    [values, onSubmit]
  );

  const filledCount = Object.values(values).filter((v) => v.trim().length > 0).length;

  return (
    <section
      ref={sectionRef}
      className={`
        relative w-full min-h-screen flex items-center justify-center px-4 sm:px-6 py-12
        bg-[var(--world-cyber-bg,#030a07)] text-[var(--world-cyber-ink,#b8ffe1)]
        overflow-hidden ${className ?? ''}
      `}
      aria-label="Cybernetic neural link form"
    >
      {/* WebGL cybernetic displacement field */}
      <div className="absolute inset-0 z-0">
        <canvas className="w-full h-full block" ref={canvasRef} aria-hidden="true" />
      </div>

      {/* CRT scanline overlay */}
      <div
        className="absolute inset-0 z-10 pointer-events-none opacity-35"
        style={{
          backgroundImage:
            'repeating-linear-gradient(0deg, rgba(0,255,163,0.08), rgba(0,255,163,0.08) 1px, transparent 1px, transparent 2px)',
          backgroundSize: '100% 4px',
        }}
        aria-hidden="true"
      />

      {/* Vignette */}
      <div
        className="absolute inset-0 z-10 pointer-events-none"
        style={{ background: 'radial-gradient(circle at center, transparent 10%, rgba(3,10,7,0.84) 100%)' }}
        aria-hidden="true"
      />

      {/* Form card */}
      <form
        onSubmit={handleSubmit}
        className="relative z-20 w-full max-w-[480px] p-8 sm:p-10 bg-[var(--world-cyber-bg,#030a07)]/88 backdrop-blur-md border border-[var(--world-cyber-accent,#00ffa3)]/40 rounded-3xl shadow-[0_0_60px_rgba(0,255,163,0.18)]"
      >
        <div className="mb-8">
          <div className="flex items-center justify-between gap-2 mb-4">
            <span className="inline-flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.2em] text-[var(--world-cyber-accent,#00ffa3)]">
              <span className="w-2 h-2 rounded-full bg-[var(--world-cyber-accent,#00ffa3)] animate-pulse" />
              NODE // {filledCount}/3 READY
            </span>
            <span className="text-[10px] font-mono text-[var(--world-cyber-ink,#b8ffe1)]/60">
              ZK-SYNAPSE
            </span>
          </div>
          <h2
            className="text-[2.25rem] sm:text-[2.5rem] font-black tracking-tighter text-[var(--world-cyber-ink,#b8ffe1)] drop-shadow-[0_0_12px_rgba(0,255,163,0.55)] leading-tight"
            style={{ fontVariationSettings: '"wght" 900' }}
          >
            Neural Link Access
          </h2>
          <p className="mt-2.5 text-[11px] text-[var(--world-cyber-ink,#b8ffe1)]/75 tracking-widest uppercase">
            Authenticate your cybernetic interface
          </p>
        </div>

        <div className="space-y-5">
          {['name', 'email', 'access'].map((field) => {
            const isActive = values[field].length > 0 || activeField === field;
            return (
              <div key={field} className="group relative">
                <label
                  className="flex items-center justify-between text-[10px] font-mono uppercase tracking-widest mb-2"
                  htmlFor={`cyber-${field}`}
                >
                  <span
                    className={
                      isActive
                        ? 'text-[var(--world-cyber-accent,#00ffa3)] font-bold'
                        : 'text-[var(--world-cyber-ink,#b8ffe1)]/75'
                    }
                  >
                    {isActive ? `// ${field.toUpperCase()} //` : field.toUpperCase()}
                  </span>
                  {activeField === field && (
                    <span className="text-[9px] text-[var(--world-cyber-accent,#00ffa3)]">
                      ACTIVE
                    </span>
                  )}
                </label>
                <input
                  id={`cyber-${field}`}
                  type={field === 'email' ? 'email' : 'text'}
                  value={values[field]}
                  onChange={(e) => handleChange(field, e.target.value)}
                  onFocus={() => handleFocus(field)}
                  onBlur={handleBlur}
                  className="w-full px-4 py-3.5 bg-[rgba(15,42,30,0.75)] border border-[var(--world-cyber-accent,#00ffa3)]/35 rounded-xl text-[var(--world-cyber-ink,#b8ffe1)] font-mono text-sm outline-none focus:border-[var(--world-cyber-accent,#00ffa3)] focus:ring-1 focus:ring-[var(--world-cyber-accent,#00ffa3)]/70 transition-all placeholder-[var(--world-cyber-ink,#b8ffe1)]/45"
                  placeholder={`Enter ${field}…`}
                  autoComplete="off"
                />
              </div>
            );
          })}

          <button
            type="submit"
            className="w-full py-4 mt-2 bg-[var(--world-cyber-accent,#00ffa3)] text-[var(--world-cyber-bg,#030a07)] font-black text-sm uppercase tracking-widest rounded-xl shadow-[0_0_24px_rgba(0,255,163,0.5)] hover:shadow-[0_0_38px_rgba(0,255,163,0.85)] hover:scale-[1.015] active:scale-[0.98] transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--world-cyber-ink,#b8ffe1)]"
          >
            {submitted ? 'Link Initialized ✓' : 'Initialize Link'}
          </button>
        </div>

        {submitted ? (
          <div className="mt-5 p-3.5 rounded-xl border border-[var(--world-cyber-accent,#00ffa3)]/45 bg-[rgba(0,255,163,0.08)] flex items-center justify-between gap-3 text-xs font-mono">
            <span className="text-[var(--world-cyber-ink,#b8ffe1)]">
              Handshake active for {values.name.trim() || 'Operator'}
            </span>
            <button
              type="button"
              onClick={() => {
                setValues({ name: '', email: '', access: '' });
                setSubmitted(false);
              }}
              className="text-[var(--world-cyber-accent,#00ffa3)] underline uppercase text-[10px]"
            >
              Reset
            </button>
          </div>
        ) : (
          <p className="mt-7 text-[10px] text-[var(--world-cyber-ink,#b8ffe1)]/60 tracking-widest text-center uppercase">
            Secure channel • Zero-knowledge handshake
          </p>
        )}
      </form>
    </section>
  );
}

export default COMP_169_CyberneticFormInterface;
