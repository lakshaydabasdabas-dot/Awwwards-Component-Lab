import React, { useRef, useEffect, useState } from 'react';
import * as THREE from 'three';

interface COMP_045_Props {
  heading?: string;
  subheading?: string;
  accentColor?: string;
  reducedMotion?: boolean;
}

// <----INSERT YOUR TYPOGRAPHY / COPY----->
const CHANNELS = [
  {
    id: 0,
    code: 'CH-01',
    title: 'Volumetric Grain',
    desc: 'Temporal multi-octave noise subtly modulates dark obsidian depth without clipping shadows.',
  },
  {
    id: 1,
    code: 'CH-02',
    title: 'Mercury Field',
    desc: 'Smooth-min metaball potential orbits the cursor with luminous indigo specular edges.',
  },
  {
    id: 2,
    code: 'CH-03',
    title: 'Deep Indigo',
    desc: 'Calibrated contrast layers keep display typography crisp across atmospheric gradient shifts.',
  },
] as const;

// <----INSERT YOUR TYPOGRAPHY / COPY----->
export function COMP_045_CinematicDark({
  heading = 'CINEMATIC DARK',
  subheading = 'Obsidian indigo with mercury blue GLSL volumetric grain, raymarched metaballs, and dark interface depth',
  accentColor = '#6366F1',
  reducedMotion = false,
}: COMP_045_Props): React.ReactElement {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const timeRef = useRef(0);
  const mouseRef = useRef({ x: 0, y: 0 });
  const targetMouseRef = useRef({ x: 0, y: 0 });
  const [activeChannel, setActiveChannel] = useState(1);
  const channelRef = useRef(1);
  const renderOnceRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    channelRef.current = activeChannel;
  }, [activeChannel]);

  const prefersReducedMotion =
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMotionReduced = prefersReducedMotion || reducedMotion;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let disposed = false;
    let rafId = 0;

    const renderer = new THREE.WebGLRenderer({ canvas, alpha: false, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const resize = () => {
      if (disposed) return;
      const w = canvas.clientWidth || 1;
      const h = canvas.clientHeight || 1;
      renderer.setSize(w, h, false);
      material.uniforms.uResolution.value.set(w, h);
    };

    // Full-screen clip-space quad so shader seamlessly covers 100% of stage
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
      uniform vec3 uColor;
      uniform float uGrain;
      uniform float uChannel;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; ++i) {
          v += a * noise(p);
          p = p * 2.04 + vec2(37.2, 19.4);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        float aspect = uResolution.x / max(uResolution.y, 1.0);
        vec2 uv = (vUv - 0.5) * vec2(aspect, 1.0);
        vec2 m = uMouse * vec2(aspect, 1.0) * 0.45;
        float t = uTime * 0.45;

        vec2 c1 = vec2(sin(t * 0.9) * 0.42 + 0.12, cos(t * 0.7) * 0.28);
        vec2 c2 = vec2(-sin(t * 0.65) * 0.35 + 0.22, -cos(t * 0.8) * 0.25);
        vec2 c3 = mix(vec2(0.18, sin(t * 1.1) * 0.3), m, 0.65);

        float r1 = 0.085 / (dot(uv - c1, uv - c1) + 0.045);
        float r2 = 0.075 / (dot(uv - c2, uv - c2) + 0.045);
        float r3 = 0.065 / (dot(uv - c3, uv - c3) + 0.040);
        float field = r1 + r2 + r3;

        float core = smoothstep(1.35, 2.55, field);
        float halo = smoothstep(0.55, 1.75, field);
        float rim = smoothstep(1.25, 1.65, field) * (1.0 - smoothstep(1.65, 2.2, field));

        float energyScale = uChannel < 0.5 ? 0.68 : (uChannel < 1.5 ? 1.0 : 0.85);
        vec3 bgColor = vec3(0.024, 0.027, 0.039); // #06070A
        vec3 deepIndigo = uColor * 0.35;
        vec3 brightMercury = mix(uColor, vec3(0.75, 0.82, 1.0), 0.45);

        vec3 color = mix(bgColor, deepIndigo, halo * 0.75 * energyScale);
        color = mix(color, uColor * 0.88, core * 0.85 * energyScale);
        color += brightMercury * rim * 0.45 * energyScale;

        float grain = (fbm(vUv * 5.0 + t * 0.4) - 0.5) * uGrain + (hash(vUv * uResolution + fract(t) * 60.0) - 0.5) * 0.02;
        color += grain;

        float vig = 1.0 - smoothstep(0.45, 1.35, length(uv));
        color *= mix(0.68, 1.0, vig);

        gl_FragColor = vec4(max(color, 0.0), 1.0);
      }
    `;

    // <----3D-DESIGN OF YOUR CHOICE----->
    const material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        uTime: { value: 0 },
        uResolution: { value: new THREE.Vector2(canvas.clientWidth || 1, canvas.clientHeight || 1) },
        uMouse: { value: new THREE.Vector2(0, 0) },
        uColor: { value: new THREE.Color(accentColor) },
        uGrain: { value: 0.05 },
        uChannel: { value: channelRef.current },
      },
      depthWrite: false,
      depthTest: false,
    });

    // <----3D-DESIGN OF YOUR CHOICE----->
    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    resize();
    const section = sectionRef.current;
    const ro = typeof ResizeObserver !== 'undefined' && section ? new ResizeObserver(resize) : null;
    if (section) ro?.observe(section);
    window.addEventListener('resize', resize);

    const handlePointerMove = (e: PointerEvent) => {
      if (!section) return;
      const rect = section.getBoundingClientRect();
      targetMouseRef.current.x = ((e.clientX - rect.left) / (rect.width || 1) - 0.5) * 2;
      targetMouseRef.current.y = -((e.clientY - rect.top) / (rect.height || 1) - 0.5) * 2;
    };

    section?.addEventListener('pointermove', handlePointerMove);

    const animate = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      if (!isMotionReduced) {
        timeRef.current += 0.016;
        mouseRef.current.x += (targetMouseRef.current.x - mouseRef.current.x) * 0.17;
        mouseRef.current.y += (targetMouseRef.current.y - mouseRef.current.y) * 0.17;
      }

      material.uniforms.uTime.value = timeRef.current;
      material.uniforms.uMouse.value.set(mouseRef.current.x, mouseRef.current.y);
      material.uniforms.uChannel.value = channelRef.current;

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
      section?.removeEventListener('pointermove', handlePointerMove);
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
  }, [activeChannel, isMotionReduced]);

  return (
    <section
      ref={sectionRef}
      className="relative w-full min-h-screen bg-[#06070A] text-white overflow-hidden"
      role="region"
      aria-label="Cinematic dark interface with GLSL volumetric grain and raymarched metaballs"
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full block z-0"
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto max-w-6xl px-6 sm:px-10 py-16 sm:py-24 flex flex-col justify-between min-h-screen pointer-events-none">
        <div>
          <div className="pointer-events-auto flex flex-wrap items-center justify-between gap-4 mb-8">
            <span className="inline-block px-5 py-2 rounded-full border border-[#6366F1]/40 text-[#A5B4FC] text-xs font-semibold tracking-widest uppercase backdrop-blur-sm bg-white/5">
              Cinematic Interface · 045
            </span>
            <span className="text-xs font-mono uppercase tracking-[0.22em] text-[#A5B4FC]/80">
              Active Layer: {CHANNELS[activeChannel].code}
            </span>
          </div>

          <h1
            className="text-[clamp(2.75rem,9vw,6.75rem)] font-black leading-[0.92] text-white tracking-tighter mb-6"
            tabIndex={0}
          >
            {heading}
          </h1>

          <p className="text-base sm:text-xl text-[#D1D5DB] leading-relaxed max-w-2xl font-light">
            {subheading}
          </p>
        </div>

        <div className="pointer-events-auto mt-12 grid grid-cols-1 md:grid-cols-3 gap-5">
          {CHANNELS.map((ch) => {
            const isActive = activeChannel === ch.id;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => setActiveChannel(ch.id)}
                className={`text-left p-6 sm:p-7 rounded-xl border backdrop-blur-md transition-all duration-300 cursor-pointer ${
                  isActive
                    ? 'border-[#818CF8] bg-[#6366F1]/20 shadow-[0_0_32px_rgba(99,102,241,0.22)]'
                    : 'border-white/15 bg-black/40 hover:border-white/30'
                }`}
              >
                <div className="flex items-center justify-between mb-4">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-mono font-bold transition-colors ${
                      isActive
                        ? 'bg-[#6366F1] text-white'
                        : 'bg-[#6366F1]/20 text-[#A5B4FC]'
                    }`}
                  >
                    0{ch.id + 1}
                  </div>
                  <span className="text-[11px] font-mono tracking-widest text-[#A5B4FC]">
                    {ch.code}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-white mb-2">{ch.title}</h3>
                <p className="text-sm text-[#D1D5DB]/85 leading-relaxed">{ch.desc}</p>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default COMP_045_CinematicDark;
