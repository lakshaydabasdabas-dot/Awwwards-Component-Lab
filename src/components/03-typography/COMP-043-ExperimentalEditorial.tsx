import React, { useRef, useEffect, useState } from 'react';
import * as THREE from 'three';

interface COMP_043_Props {
  /** Optional heading override */
  heading?: string;
  /** Optional subheading override */
  subheading?: string;
  /** Optional accent color (default Vermilion) */
  accentColor?: string;
  /** Optional reduced motion preference */
  reducedMotion?: boolean;
}

type ShaderMode = 'contour' | 'waveform' | 'kinetic';

// <----INSERT YOUR TYPOGRAPHY / COPY----->
export function COMP_043_ExperimentalEditorial({
  heading = 'EXPERIMENTAL EDITORIAL',
  subheading = 'Variable-width optical type over a full-bleed GLSL topological displacement surface with scoped magnetic choreography',
  accentColor = '#FF3B00',
  reducedMotion = false,
}: COMP_043_Props): React.ReactElement {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mouseRef = useRef({ x: 0, y: 0 });
  const targetMouseRef = useRef({ x: 0, y: 0 });
  const timeRef = useRef(0);

  const [shaderMode, setShaderMode] = useState<ShaderMode>('contour');
  const [displacement, setDisplacement] = useState<number>(0.75);
  const shaderModeRef = useRef<ShaderMode>('contour');
  const displacementRef = useRef<number>(0.75);
  const renderOnceRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    shaderModeRef.current = shaderMode;
  }, [shaderMode]);

  useEffect(() => {
    displacementRef.current = displacement;
  }, [displacement]);

  const prefersReducedMotion =
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMotionReduced = prefersReducedMotion || reducedMotion;

  // Full-bleed WebGL procedural topological paper & vermilion contour shader
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let disposed = false;
    let rafId = 0;

    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const resize = () => {
      if (disposed) return;
      const w = canvas.clientWidth || 1;
      const h = canvas.clientHeight || 1;
      renderer.setSize(w, h, false);
      material.uniforms.uResolution.value.set(w, h);
    };

    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const geometry = new THREE.PlaneGeometry(2, 2);

    const vertexShader = `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `;

    const fragmentShader = `
      precision highp float;
      varying vec2 vUv;
      uniform float uTime;
      uniform vec2 uMouse;
      uniform vec2 uResolution;
      uniform vec3 uAccent;
      uniform float uIntensity;
      uniform float uMode;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      float fbm(vec2 p) {
        float val = 0.0;
        float amp = 0.5;
        for (int i = 0; i < 4; i++) {
          val += amp * noise(p);
          p *= 2.02;
          amp *= 0.5;
        }
        return val;
      }

      void main() {
        float aspect = uResolution.x / max(uResolution.y, 1.0);
        vec2 p = (vUv - 0.5) * vec2(aspect, 1.0);
        vec2 m = uMouse * vec2(aspect, 1.0) * 0.35;

        float dist = length(p - m);
        float field = fbm(p * 2.2 + vec2(uTime * 0.14, -uTime * 0.1) + m * 0.4);
        field += sin(p.x * 5.0 + uTime * 0.4) * cos(p.y * 4.0 - uTime * 0.3) * 0.14 * uIntensity;
        field += exp(-dist * 3.0) * 0.25 * uIntensity;

        vec3 paper = vec3(0.961, 0.953, 0.933); // #F5F3EE
        vec3 warmShade = vec3(0.915, 0.895, 0.855);
        vec3 col = mix(paper, warmShade, smoothstep(0.25, 0.78, field));

        if (uMode < 0.5) {
          // Contour isolines
          float lines = abs(fract(field * 12.0) - 0.5);
          float stroke = 1.0 - smoothstep(0.015, 0.055, lines);
          float ribbon = smoothstep(0.56, 0.72, field) * (1.0 - smoothstep(0.72, 0.9, field));
          col = mix(col, uAccent, stroke * 0.26 + ribbon * 0.32);
        } else if (uMode < 1.5) {
          // Waveform interference bands
          float wave = sin((p.y + field * 0.55) * 28.0 - uTime * 1.2);
          float band = smoothstep(0.84, 0.96, wave);
          col = mix(col, uAccent, band * 0.24);
        } else {
          // Kinetic sculptural gradient ribbon on right quadrant
          float arc = smoothstep(0.28, 0.0, abs(length(p - vec2(0.32, -0.05)) - 0.42 - field * 0.18));
          col = mix(col, uAccent, arc * 0.52);
        }

        // Subtle paper grain
        float grain = (hash(vUv * uResolution + fract(uTime) * 100.0) - 0.5) * 0.025;
        col += grain;

        gl_FragColor = vec4(col, 1.0);
      }
    `;

    const material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        uTime: { value: 0 },
        uMouse: { value: new THREE.Vector2(0, 0) },
        uResolution: { value: new THREE.Vector2(canvas.clientWidth || 1, canvas.clientHeight || 1) },
        uAccent: { value: new THREE.Color(accentColor) },
        uIntensity: { value: displacementRef.current },
        uMode: { value: 0 },
      },
      depthWrite: false,
      depthTest: false,
    });

    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    resize();
    const el = sectionRef.current;
    const ro = typeof ResizeObserver !== 'undefined' && el ? new ResizeObserver(resize) : null;
    if (el) ro?.observe(el);
    window.addEventListener('resize', resize);

    const handlePointerMove = (event: PointerEvent) => {
      if (!el) return;
      const rect = el.getBoundingClientRect();
      targetMouseRef.current.x = ((event.clientX - rect.left) / (rect.width || 1) - 0.5) * 2;
      targetMouseRef.current.y = -((event.clientY - rect.top) / (rect.height || 1) - 0.5) * 2;
    };

    el?.addEventListener('pointermove', handlePointerMove);

    const animate = () => {
      if (disposed || renderer.getContext().isContextLost()) return;

      if (!isMotionReduced) {
        timeRef.current += 0.016;
        mouseRef.current.x += (targetMouseRef.current.x - mouseRef.current.x) * 0.18;
        mouseRef.current.y += (targetMouseRef.current.y - mouseRef.current.y) * 0.18;
      }

      material.uniforms.uTime.value = timeRef.current;
      material.uniforms.uMouse.value.set(mouseRef.current.x, mouseRef.current.y);
      material.uniforms.uIntensity.value = displacementRef.current;
      material.uniforms.uMode.value =
        shaderModeRef.current === 'contour' ? 0 : shaderModeRef.current === 'waveform' ? 1 : 2;

      renderer.render(scene, camera);

      if (!isMotionReduced) {
        rafId = requestAnimationFrame(animate);
      }
    };

    renderOnceRef.current = animate;
    animate();

    return () => {
      disposed = true;
      renderOnceRef.current = null;
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener('resize', resize);
      el?.removeEventListener('pointermove', handlePointerMove);
      scene.remove(mesh);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    };
  }, [isMotionReduced, accentColor]);

  useEffect(() => {
    if (isMotionReduced) {
      renderOnceRef.current?.();
    }
  }, [shaderMode, displacement, isMotionReduced]);

  // Scoped magnetic spring choreography within sectionRef
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const elements = Array.from(section.querySelectorAll('[data-magnetic]')) as HTMLElement[];

    const handleMouseMove = (event: PointerEvent) => {
      if (isMotionReduced) return;
      elements.forEach((el) => {
        const rect = el.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;
        const deltaX = event.clientX - centerX;
        const deltaY = event.clientY - centerY;
        const distance = Math.hypot(deltaX, deltaY);
        const force = Math.max(0, 1 - distance / 180);
        el.style.transform = `translate3d(${(deltaX * force * 0.12).toFixed(1)}px, ${(deltaY * force * 0.12).toFixed(1)}px, 0)`;
      });
    };

    const resetTransform = () => {
      elements.forEach((el) => {
        el.style.transform = '';
      });
    };

    section.addEventListener('pointermove', handleMouseMove);
    section.addEventListener('pointerleave', resetTransform);
    return () => {
      section.removeEventListener('pointermove', handleMouseMove);
      section.removeEventListener('pointerleave', resetTransform);
      resetTransform();
    };
  }, [isMotionReduced]);

  return (
    <section
      ref={sectionRef}
      className="relative w-full min-h-screen bg-[#F5F3EE] text-[#1A1A1A] overflow-hidden"
      role="region"
      aria-label="Experimental editorial typography with WebGL displacement"
    >
      {/* Full-bleed WebGL shader field without pointer-events-none so elementsFromPoint works */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full block z-0"
        aria-hidden="true"
      />

      {/* Editorial foreground */}
      <div className="relative z-10 mx-auto max-w-6xl px-6 sm:px-10 py-14 sm:py-20 flex flex-col justify-between min-h-screen pointer-events-none">
        <div>
          <div className="pointer-events-auto flex flex-wrap items-center justify-between gap-4 mb-8">
            <span
              data-magnetic
              className="inline-block px-4 py-1.5 rounded-full bg-[#FF3B00] text-[#F5F3EE] text-xs font-bold tracking-widest uppercase transition-transform duration-200 ease-out"
            >
              Typographic Experiment No. 043
            </span>

            <div className="flex flex-wrap items-center gap-2">
              {(['contour', 'waveform', 'kinetic'] as ShaderMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setShaderMode(mode)}
                  className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider border transition-colors cursor-pointer ${
                    shaderMode === mode
                      ? 'bg-[#1A1A1A] text-[#F5F3EE] border-[#1A1A1A]'
                      : 'bg-[#F5F3EE]/80 text-[#1A1A1A] border-[#1A1A1A]/20 hover:border-[#FF3B00]'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          <h1
            data-magnetic
            className="text-[clamp(2.75rem,8vw,6.25rem)] font-black leading-[0.94] text-[#1A1A1A] tracking-tighter mb-6 select-none transition-transform duration-200 ease-out"
            tabIndex={0}
            aria-describedby="comp-043-desc"
          >
            {heading}
          </h1>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <p className="text-base sm:text-lg text-[#2D2D2D] leading-relaxed max-w-2xl font-normal">
              {subheading}
            </p>

            <label className="pointer-events-auto flex items-center gap-3 text-xs font-bold uppercase tracking-widest text-[#1A1A1A] bg-[#F5F3EE]/85 px-4 py-2.5 rounded-full border border-[#1A1A1A]/15 shrink-0">
              <span>Warp</span>
              <input
                type="range"
                min={0.1}
                max={1.4}
                step={0.05}
                value={displacement}
                onChange={(e) => setDisplacement(parseFloat(e.target.value))}
                aria-label="Shader displacement intensity"
                className="accent-[#FF3B00] w-24 cursor-pointer"
              />
              <span className="font-mono text-[#FF3B00] w-8 text-right">
                {displacement.toFixed(1)}
              </span>
            </label>
          </div>
        </div>

        {/* Editorial feature cards */}
        <div className="pointer-events-auto grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              index: '01',
              title: 'Topological Shader',
              body: 'Full-viewport FBM noise isolines and interactive interference bands respond in real time to pointer depth.',
            },
            {
              index: '02',
              title: 'Magnetic Choreography',
              body: 'Scoped pointer-field physics nudge display headlines and typographic badges with calibrated spring falloff.',
            },
            {
              index: '03',
              title: 'Optical Grain',
              body: 'GPU-evaluated paper grain blends directly into the warm ivory canvas without main-thread pixel buffers.',
            },
          ].map((item) => (
            <div
              key={item.index}
              className="group p-6 sm:p-7 rounded-2xl bg-[#F5F3EE]/90 border border-[#1A1A1A]/15 backdrop-blur-sm shadow-sm hover:border-[#FF3B00]/60 transition-colors duration-300"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-mono font-bold text-[#FF3B00]">{item.index}</span>
                <span className="w-2 h-2 rounded-full bg-[#1A1A1A]/20 group-hover:bg-[#FF3B00] transition-colors" />
              </div>
              <h3 className="text-lg font-bold text-[#1A1A1A] mb-2">{item.title}</h3>
              <p className="text-sm text-[#4A4A4A] leading-relaxed">{item.body}</p>
            </div>
          ))}
        </div>
      </div>

      <span id="comp-043-desc" className="sr-only">
        Experimental editorial typography component with Three.js WebGL shader, magnetic pointer interactions, and optical paper grain.
      </span>
    </section>
  );
}

export default COMP_043_ExperimentalEditorial;
