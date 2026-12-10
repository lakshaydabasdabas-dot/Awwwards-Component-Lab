import React, { useRef, useEffect, useState } from 'react';
import * as THREE from 'three';

interface COMP_048_Props {
  heading?: string;
  subheading?: string;
  accentColor?: string;
  reducedMotion?: boolean;
}

// <----INSERT YOUR TYPOGRAPHY / COPY----->
const PHOSPHOR_PRESETS = [
  { id: 'p31', name: 'P31 GREEN', hex: '#00FF41', freq: '144.7 MHZ' },
  { id: 'p3', name: 'P3 AMBER', hex: '#FFB000', freq: '218.4 MHZ' },
  { id: 'p4', name: 'P4 CYAN', hex: '#22D3EE', freq: '312.0 MHZ' },
] as const;

// <----INSERT YOUR TYPOGRAPHY / COPY----->
export function COMP_048_RetroFuturist({
  heading = 'RETRO FUTURISM',
  subheading = 'Cyber phosphor dark with scanning line GLSL, CRT barrel curvature, chromatic aberration, and terminal telemetry',
  accentColor = '#00FF41',
  reducedMotion = false,
}: COMP_048_Props): React.ReactElement {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const timeRef = useRef(0);
  const [presetIndex, setPresetIndex] = useState(0);
  const [glitchBurst, setGlitchBurst] = useState(0);

  const activePreset = PHOSPHOR_PRESETS[presetIndex];
  const resolvedColor = presetIndex === 0 ? accentColor : activePreset.hex;
  const colorRef = useRef(resolvedColor);
  const glitchRef = useRef(0);

  useEffect(() => {
    colorRef.current = resolvedColor;
  }, [resolvedColor]);

  useEffect(() => {
    if (glitchBurst > 0) {
      glitchRef.current = 1.0;
    }
  }, [glitchBurst]);

  const prefersReducedMotion =
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMotionReduced = prefersReducedMotion || reducedMotion;

  // Retro-futurist GLSL CRT scanline, barrel warp & phosphor grid shader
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
      uniform vec3 uColor;
      uniform float uGlitch;

      float rand(vec2 co) {
        return fract(sin(dot(co, vec2(12.9898, 78.233))) * 43758.5453);
      }

      void main() {
        // Centered CRT barrel distortion
        vec2 centered = vUv - 0.5;
        float r2 = dot(centered, centered);
        vec2 uv = centered * (1.0 + 0.14 * r2) + 0.5;

        // Horizontal sync glitch pulse
        float rowBand = floor(uv.y * 42.0);
        float glitchGate = step(0.96 - uGlitch * 0.25, rand(vec2(rowBand, floor(uTime * 12.0))));
        uv.x += glitchGate * (rand(vec2(rowBand, uTime)) - 0.5) * (0.018 + uGlitch * 0.05);

        float aspect = uResolution.x / max(uResolution.y, 1.0);
        vec2 gridUv = (uv - 0.5) * vec2(aspect, 1.0) * 14.0;
        vec2 g = abs(fract(gridUv) - 0.5);
        float gridLine = 1.0 - smoothstep(0.0, 0.035, min(g.x, g.y));

        // Sweeping radar scan bar + pointer beam focus + fine CRT scanlines
        float scanSweep = exp(-abs(fract(uv.y + uTime * 0.16) - 0.5) * 16.0);
        float fineScan = 0.86 + 0.14 * sin(uv.y * uResolution.y * 1.15);
        float ptrDist = length((uv - uMouse) * vec2(aspect, 1.0));
        float beamGlow = exp(-ptrDist * 4.5) * 0.16;

        vec3 bgColor = vec3(0.018, 0.032, 0.022);
        vec3 col = bgColor;
        col += uColor * gridLine * 0.2;
        col += uColor * (scanSweep * 0.22 + beamGlow);
        col *= fineScan;

        // Subtle phosphor noise + CRT corner vignette
        float grain = (rand(uv * uResolution + fract(uTime) * 30.0) - 0.5) * 0.035;
        col += grain;
        float vig = 1.0 - smoothstep(0.35, 0.82, length(centered));
        col *= mix(0.45, 1.0, vig);

        gl_FragColor = vec4(max(col, 0.0), 1.0);
      }
    `;

    const material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        uTime: { value: 0 },
        uResolution: { value: new THREE.Vector2(canvas.clientWidth || 1, canvas.clientHeight || 1) },
        uMouse: { value: new THREE.Vector2(0.5, 0.5) },
        uColor: { value: new THREE.Color(colorRef.current) },
        uGlitch: { value: 0 },
      },
      depthWrite: false,
      depthTest: false,
    });

    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    resize();
    window.addEventListener('resize', resize);

    const mouse = new THREE.Vector2(0.5, 0.5);
    const targetMouse = new THREE.Vector2(0.5, 0.5);
    const onPointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      targetMouse.set(
        (e.clientX - rect.left) / (rect.width || 1),
        1.0 - (e.clientY - rect.top) / (rect.height || 1)
      );
    };
    const section = sectionRef.current;
    section?.addEventListener('pointermove', onPointerMove, { passive: true });

    const animate = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      if (!isMotionReduced) {
        timeRef.current += 0.016;
        mouse.lerp(targetMouse, 0.1);
        if (glitchRef.current > 0.01) {
          glitchRef.current *= 0.92;
        } else {
          glitchRef.current = 0;
        }
      }

      material.uniforms.uTime.value = timeRef.current;
      material.uniforms.uMouse.value.copy(mouse);
      material.uniforms.uColor.value.set(colorRef.current);
      material.uniforms.uGlitch.value = glitchRef.current;

      renderer.render(scene, camera);

      if (!isMotionReduced) {
        rafId = requestAnimationFrame(animate);
      }
    };

    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      section?.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', resize);
      scene.remove(mesh);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    };
  }, [isMotionReduced]);

  return (
    <section
      ref={sectionRef}
      className="relative w-full min-h-[700px] bg-[#050A05] text-white overflow-hidden"
      role="region"
      aria-label="Retro-futurism typography with GLSL scanlines, glitch, and terminal phosphor glow"
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full z-0 block"
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto max-w-5xl px-6 sm:px-10 py-14 sm:py-16 flex flex-col justify-between min-h-[700px] pointer-events-none">
        {/* Terminal header */}
        <div
          className="border bg-[#050A05]/70 backdrop-blur-sm rounded-xl p-5 sm:p-6 mb-6 pointer-events-auto"
          style={{
            borderColor: `${resolvedColor}4D`,
            boxShadow: `0 0 28px ${resolvedColor}1A`,
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-4 mb-3">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-red-500" />
              <div className="w-3 h-3 rounded-full bg-yellow-500" />
              <div className="w-3 h-3 rounded-full bg-green-500" />
              <span
                className="ml-3 text-xs font-mono uppercase tracking-widest"
                style={{ color: `${resolvedColor}CC` }}
              >
                terminal_048 // {activePreset.name}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {PHOSPHOR_PRESETS.map((preset, idx) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setPresetIndex(idx)}
                  aria-pressed={presetIndex === idx}
                  className="px-3 py-1 rounded text-[11px] font-mono uppercase tracking-wider border transition-colors cursor-pointer"
                  style={{
                    borderColor: presetIndex === idx ? preset.hex : `${preset.hex}44`,
                    backgroundColor: presetIndex === idx ? preset.hex : 'transparent',
                    color: presetIndex === idx ? '#050A05' : preset.hex,
                    fontWeight: presetIndex === idx ? 700 : 500,
                  }}
                >
                  {preset.id}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setGlitchBurst((g) => g + 1)}
                className="px-3 py-1 rounded text-[11px] font-mono uppercase tracking-wider border cursor-pointer hover:bg-white/10 transition-colors"
                style={{
                  borderColor: `${resolvedColor}88`,
                  color: resolvedColor,
                }}
              >
                SYNC PULSE
              </button>
            </div>
          </div>

          <div
            className="font-mono text-base sm:text-xl leading-relaxed"
            style={{ color: resolvedColor }}
          >
            <span className="animate-pulse">_</span> {heading} :: CRT_LOCK_OK
          </div>
        </div>

        {/* Display typography */}
        <div className="my-4">
          <h1
            className="text-[clamp(2.75rem,9vw,6.25rem)] font-bold leading-[0.94] text-white tracking-tighter mb-6 pointer-events-auto"
            tabIndex={0}
            style={{
              textShadow: `0 0 14px ${resolvedColor}88, 0 0 32px ${resolvedColor}44`,
            }}
          >
            {heading}
          </h1>

          <p
            className="text-base sm:text-xl leading-relaxed max-w-2xl font-light font-mono"
            style={{ color: `${resolvedColor}D9` }}
          >
            {subheading}
          </p>
        </div>

        {/* Telemetry strip */}
        <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            { label: 'SIGNAL', value: 'LOCKED · ACTIVE' },
            { label: 'FREQUENCY', value: activePreset.freq },
            { label: 'PHOSPHOR', value: activePreset.name },
          ].map((item) => (
            <div
              key={item.label}
              className="p-5 border bg-[#050A05]/65 backdrop-blur-sm rounded-lg font-mono"
              style={{ borderColor: `${resolvedColor}44` }}
            >
              <div
                className="text-xs uppercase tracking-widest mb-2"
                style={{ color: `${resolvedColor}BF` }}
              >
                {item.label}
              </div>
              <div className="text-lg font-bold" style={{ color: resolvedColor }}>
                {item.value}
              </div>
              <div
                className="mt-3 h-1 w-full"
                style={{ backgroundColor: `${resolvedColor}33` }}
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default COMP_048_RetroFuturist;
