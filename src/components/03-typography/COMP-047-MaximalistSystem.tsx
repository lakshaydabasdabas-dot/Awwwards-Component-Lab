import React, { useRef, useEffect, useState } from 'react';
import * as THREE from 'three';

interface COMP_047_Props {
  heading?: string;
  subheading?: string;
  accentColor?: string;
  reducedMotion?: boolean;
}

// <----INSERT YOUR TYPOGRAPHY / COPY----->
const MATRIX_MODES = [
  { key: 'A', label: 'Harmonic Planes', freq: 1.0 },
  { key: 'B', label: 'Bauhaus Striation', freq: 1.8 },
  { key: 'C', label: 'Cobalt Lattice', freq: 2.6 },
  { key: 'D', label: 'Maximal Pulse', freq: 3.4 },
] as const;

// <----INSERT YOUR TYPOGRAPHY / COPY----->
const MODULE_ITEMS = [
  { code: 'MOD-01', title: 'Modular Baseline', spec: '8pt / 64pt scale' },
  { code: 'MOD-02', title: 'Cobalt Striation', spec: 'GLSL interference' },
  { code: 'MOD-03', title: 'Kinetic Axis', spec: 'Pointer parallax' },
  { code: 'MOD-04', title: 'Dense Hierarchy', spec: '12-col structure' },
  { code: 'MOD-05', title: 'Bauhaus Frame', spec: 'High-contrast ink' },
  { code: 'MOD-06', title: 'Optical Tracking', spec: '-0.04em display' },
] as const;

// <----INSERT YOUR TYPOGRAPHY / COPY----->
export function COMP_047_MaximalistSystem({
  heading = 'MAXIMALIST SYSTEM',
  subheading = 'Bauhaus cream with cobalt blue, layered GLSL spatial interference, matrix choreography, and dense typographic architecture',
  accentColor = '#2563EB',
  reducedMotion = false,
}: COMP_047_Props): React.ReactElement {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mouseRef = useRef({ x: 0, y: 0 });
  const targetMouseRef = useRef({ x: 0, y: 0 });
  const timeRef = useRef(0);

  const [activeMatrix, setActiveMatrix] = useState(0);
  const matrixRef = useRef(0);

  useEffect(() => {
    matrixRef.current = activeMatrix;
  }, [activeMatrix]);

  const prefersReducedMotion =
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMotionReduced = prefersReducedMotion || reducedMotion;

  // Full-bleed layered Bauhaus interference shader
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let disposed = false;
    let rafId = 0;

    const renderer = new THREE.WebGLRenderer({ canvas, alpha: false, antialias: true });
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
      uniform vec2 uResolution;
      uniform vec2 uMouse;
      uniform vec3 uAccent;
      uniform float uMode;

      void main() {
        float aspect = uResolution.x / max(uResolution.y, 1.0);
        vec2 uv = (vUv - 0.5) * vec2(aspect, 1.0);
        vec2 m = uMouse * 0.25;
        float t = uTime * 0.55;

        vec3 cream = vec3(1.0, 0.992, 0.969); // #FFFDF7
        vec3 warmCream = vec3(0.976, 0.949, 0.898);
        vec3 col = mix(cream, warmCream, vUv.y);

        // Layered geometric wave planes across the right & lower canvas
        float freq = 3.0 + uMode * 1.4;
        for (int i = 0; i < 4; i++) {
          float fi = float(i);
          float offset = fi * 0.14 - 0.18;
          float wave = sin((uv.x + m.x * (fi + 1.0) * 0.35) * freq + t + fi * 1.1) * 0.09;
          float edge = uv.y - (offset + wave);
          float band = smoothstep(0.012, 0.0, abs(edge));
          float fill = smoothstep(0.0, -0.22, edge) * smoothstep(-0.48, -0.05, edge);
          col = mix(col, uAccent, band * 0.38 + fill * (0.06 + fi * 0.025));
        }

        // Crisp architectural Bauhaus grid coordinates
        vec2 grid = abs(fract((uv + m * 0.15) * (6.0 + uMode * 2.0)) - 0.5);
        float lines = 1.0 - smoothstep(0.0, 0.025, min(grid.x, grid.y));
        col = mix(col, uAccent, lines * 0.11);

        // Cobalt kinetic circle focal zone on right
        float dCircle = length(uv - vec2(0.45, 0.08) - m * 0.2);
        float ring = 1.0 - smoothstep(0.0, 0.012, abs(dCircle - 0.28));
        col = mix(col, uAccent, ring * 0.32);

        gl_FragColor = vec4(col, 1.0);
      }
    `;

    const material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        uTime: { value: 0 },
        uResolution: { value: new THREE.Vector2(canvas.clientWidth || 1, canvas.clientHeight || 1) },
        uMouse: { value: new THREE.Vector2(0, 0) },
        uAccent: { value: new THREE.Color(accentColor) },
        uMode: { value: 0 },
      },
      depthWrite: false,
      depthTest: false,
    });

    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    resize();
    window.addEventListener('resize', resize);

    const handlePointerMove = (e: PointerEvent) => {
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      targetMouseRef.current.x = ((e.clientX - rect.left) / (rect.width || 1) - 0.5) * 2;
      targetMouseRef.current.y = -((e.clientY - rect.top) / (rect.height || 1) - 0.5) * 2;
    };

    const section = sectionRef.current;
    section?.addEventListener('pointermove', handlePointerMove);

    const animate = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      if (!isMotionReduced) {
        timeRef.current += 0.016;
        mouseRef.current.x += (targetMouseRef.current.x - mouseRef.current.x) * 0.18;
        mouseRef.current.y += (targetMouseRef.current.y - mouseRef.current.y) * 0.18;
      }

      material.uniforms.uTime.value = timeRef.current;
      material.uniforms.uMouse.value.set(mouseRef.current.x, mouseRef.current.y);
      material.uniforms.uMode.value = matrixRef.current;

      renderer.render(scene, camera);

      if (!isMotionReduced) {
        rafId = requestAnimationFrame(animate);
      }
    };

    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      section?.removeEventListener('pointermove', handlePointerMove);
      scene.remove(mesh);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    };
  }, [isMotionReduced, accentColor]);

  return (
    <section
      ref={sectionRef}
      className="relative w-full min-h-[720px] bg-[#FFFDF7] text-[#1A1A1A] overflow-hidden"
      role="region"
      aria-label="Maximalist visual system with layered GLSL displacement and dense typographic composition"
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full z-0 block"
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-6 sm:px-10 py-14 sm:py-16 flex flex-col justify-between min-h-[720px] pointer-events-none">
        {/* Maximalist dense header + interactive A/B/C/D matrix */}
        <div className="flex flex-col lg:flex-row justify-between items-start gap-8">
          <div className="max-w-3xl">
            <span className="inline-block px-4 py-1.5 rounded-full border border-[#2563EB]/40 bg-[#FFFDF7]/90 text-[#2563EB] text-xs font-bold tracking-widest uppercase mb-5">
              Maximalist Visual System · {MATRIX_MODES[activeMatrix].label}
            </span>

            <h1
              className="text-[clamp(2.85rem,9vw,6.25rem)] font-black leading-[0.9] text-[#1A1A1A] tracking-tighter mb-6 pointer-events-auto"
              tabIndex={0}
            >
              {heading}
            </h1>

            <p className="text-base sm:text-lg text-[#1A1A1A] leading-relaxed max-w-2xl font-medium border-l-4 border-[#2563EB] pl-4 bg-[#FFFDF7]/55 backdrop-blur-[2px] py-1">
              {subheading}
            </p>
          </div>

          <div className="shrink-0 bg-[#FFFDF7]/95 p-3 border-2 border-[#1A1A1A] shadow-[5px_5px_0px_#2563EB] pointer-events-auto">
            <div className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#2563EB] mb-2">
              Matrix Mode
            </div>
            <div className="grid grid-cols-2 gap-2">
              {MATRIX_MODES.map((m, idx) => {
                const isActive = activeMatrix === idx;
                return (
                  <button
                    key={m.key}
                    type="button"
                    onClick={() => setActiveMatrix(idx)}
                    aria-pressed={isActive}
                    aria-label={`Select matrix mode ${m.label}`}
                    className={`w-12 h-12 flex items-center justify-center text-sm font-black tracking-tighter border-2 border-[#1A1A1A] transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#2563EB] text-[#FFFDF7]'
                        : 'bg-[#1A1A1A] text-[#FFFDF7] hover:bg-[#2563EB]/85'
                    }`}
                  >
                    {m.key}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Dense maximalist grid */}
        <div className="mt-auto pt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 pointer-events-auto">
          {MODULE_ITEMS.map((item, idx) => (
            <div
              key={item.code}
              className={`relative p-6 rounded-2xl border-2 border-[#1A1A1A]/15 bg-[#FFFDF7]/75 backdrop-blur-xs shadow-sm transition-all duration-300 group hover:shadow-lg hover:border-[#2563EB] ${
                idx % 2 === 1 ? 'lg:translate-y-2' : ''
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-mono font-bold text-[#2563EB] tracking-widest">
                  {item.code}
                </span>
                <div className="w-3 h-3 rounded-full bg-[#2563EB]/25 group-hover:bg-[#2563EB] transition-colors" />
              </div>
              <h3 className="text-xl font-black text-[#1A1A1A] mb-1.5 tracking-tight">
                {item.title}
              </h3>
              <p className="text-sm text-[#4A4A4A] leading-relaxed">{item.spec}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default COMP_047_MaximalistSystem;
