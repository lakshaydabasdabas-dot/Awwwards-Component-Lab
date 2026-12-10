import React, { useRef, useEffect, useState } from 'react';
import * as THREE from 'three';

interface COMP_044_Props {
  heading?: string;
  subheading?: string;
  accentColor?: string;
  reducedMotion?: boolean;
}

// <----INSERT YOUR TYPOGRAPHY / COPY----->
const ATELIER_SPECIMENS = [
  {
    key: 'serif',
    label: 'Serif',
    value: 'Optical sizing',
    note: 'High-contrast Didone proportions tuned for monumental editorial scale.',
  },
  {
    key: 'weight',
    label: 'Weight',
    value: 'Variable axis',
    note: 'Subtle weight interpolation from hairline caption to bold display.',
  },
  {
    key: 'spacing',
    label: 'Spacing',
    value: 'Letter-spaced',
    note: 'Calibrated uppercase tracking with warm champagne rule dividers.',
  },
] as const;

// <----INSERT YOUR TYPOGRAPHY / COPY----->
export function COMP_044_MinimalistLuxury({
  heading = 'MINIMALIST LUXURY',
  subheading = 'Editorial bone with burgundy serif, undulating GLSL silk fresnel sculpture, and pointer-reactive sheen',
  accentColor = '#8B2635',
  reducedMotion = false,
}: COMP_044_Props): React.ReactElement {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mouseRef = useRef({ x: 0, y: 0 });
  const targetMouseRef = useRef({ x: 0, y: 0 });
  const timeRef = useRef(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const activeIndexRef = useRef(0);
  const renderOnceRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    activeIndexRef.current = activeIndex;
  }, [activeIndex]);

  const prefersReducedMotion =
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMotionReduced = prefersReducedMotion || reducedMotion;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let disposed = false;
    let rafId = 0;

    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.1, 100);
    camera.position.set(0, 0, 5.2);

    const resize = () => {
      if (disposed) return;
      const w = canvas.clientWidth || 1;
      const h = canvas.clientHeight || 1;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };

    // Sculptural curved silk ribbon geometry so real surface normals drive Fresnel iridescence
    // <----3D-DESIGN OF YOUR CHOICE----->
    const geometry = new THREE.PlaneGeometry(8.8, 5.4, 128, 84);

    const vertexShader = `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewPosition;
      varying float vFold;
      uniform float uTime;
      uniform vec2 uMouse;
      uniform float uSpecimen;

      void main() {
        vUv = uv;
        vec3 pos = position;

        float phase = uTime * 0.55 + uSpecimen * 0.85;
        float wave1 = sin(pos.x * 1.15 + phase + uMouse.x * 0.9) * 0.58;
        float wave2 = cos(pos.y * 1.35 - uTime * 0.42 + uMouse.y * 0.9) * 0.36;
        float diag = sin((pos.x * 0.85 + pos.y * 0.7) * 1.5 + phase * 0.7) * 0.26;
        pos.z += wave1 + wave2 + diag;
        vFold = wave1 + wave2 + diag;

        // Analytical surface gradient for accurate normal & specular Fresnel
        float dx = 1.15 * 0.58 * cos(pos.x * 1.15 + phase + uMouse.x * 0.9)
                 + 0.85 * 1.5 * 0.26 * cos((pos.x * 0.85 + pos.y * 0.7) * 1.5 + phase * 0.7);
        float dy = -1.35 * 0.36 * sin(pos.y * 1.35 - uTime * 0.42 + uMouse.y * 0.9)
                 + 0.7 * 1.5 * 0.26 * cos((pos.x * 0.85 + pos.y * 0.7) * 1.5 + phase * 0.7);
        vec3 displacedNormal = normalize(vec3(-dx, -dy, 1.0));

        vNormal = normalize(normalMatrix * displacedNormal);
        vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
        vViewPosition = -mvPosition.xyz;
        gl_Position = projectionMatrix * mvPosition;
      }
    `;

    const fragmentShader = `
      precision highp float;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewPosition;
      varying float vFold;
      uniform float uTime;
      uniform vec3 uColor;

      void main() {
        vec3 normal = normalize(vNormal);
        vec3 viewDir = normalize(vViewPosition);
        float ndotv = clamp(dot(viewDir, normal), 0.0, 1.0);
        float fresnel = pow(max(0.0001, 1.0 - ndotv), 1.85);
        vec3 lightDir = normalize(vec3(0.45, 0.65, 0.75));
        vec3 halfVec = normalize(lightDir + viewDir);
        float spec = pow(max(0.0001, dot(normal, halfVec)), 14.0);

        // Champagne gold highlight and deep burgundy silk fold gradient
        vec3 bone = vec3(0.955, 0.925, 0.875);
        vec3 champagne = vec3(0.788, 0.635, 0.494);
        vec3 silkBase = mix(bone, champagne, smoothstep(-0.6, 0.75, vFold) * 0.82);
        vec3 color = mix(silkBase, uColor, fresnel * 0.86);
        color = mix(color, vec3(0.98, 0.95, 0.91), spec * 0.55);

        // Soft edge vignette fade into background #F6F1E7
        float edgeX = smoothstep(0.0, 0.16, vUv.x) * smoothstep(1.0, 0.84, vUv.x);
        float edgeY = smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.82, vUv.y);
        float alpha = edgeX * edgeY * clamp(0.36 + fresnel * 0.58 + spec * 0.25, 0.0, 0.94);

        gl_FragColor = vec4(color, alpha);
      }
    `;

    // <----3D-DESIGN OF YOUR CHOICE----->
    const material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        uTime: { value: 0 },
        uMouse: { value: new THREE.Vector2(0, 0) },
        uColor: { value: new THREE.Color(accentColor) },
        uSpecimen: { value: activeIndexRef.current },
      },
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    // <----3D-DESIGN OF YOUR CHOICE----->
    const mesh = new THREE.Mesh(geometry, material);
    mesh.rotation.x = -0.22;
    scene.add(mesh);

    resize();
    const section = sectionRef.current;
    const ro = typeof ResizeObserver !== 'undefined' && section ? new ResizeObserver(resize) : null;
    if (section) ro?.observe(section);
    window.addEventListener('resize', resize);

    const handlePointerMove = (event: PointerEvent) => {
      if (!section) return;
      const rect = section.getBoundingClientRect();
      targetMouseRef.current.x = ((event.clientX - rect.left) / (rect.width || 1) - 0.5) * 2;
      targetMouseRef.current.y = -((event.clientY - rect.top) / (rect.height || 1) - 0.5) * 2;
    };

    section?.addEventListener('pointermove', handlePointerMove);

    let specimenSmooth = activeIndexRef.current;

    const animate = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      if (!isMotionReduced) {
        timeRef.current += 0.014;
        mouseRef.current.x += (targetMouseRef.current.x - mouseRef.current.x) * 0.16;
        mouseRef.current.y += (targetMouseRef.current.y - mouseRef.current.y) * 0.16;
        specimenSmooth += (activeIndexRef.current - specimenSmooth) * 0.07;
      } else {
        specimenSmooth = activeIndexRef.current;
      }

      material.uniforms.uTime.value = timeRef.current;
      material.uniforms.uMouse.value.set(mouseRef.current.x, mouseRef.current.y);
      material.uniforms.uSpecimen.value = specimenSmooth;
      mesh.rotation.y = mouseRef.current.x * 0.18;
      mesh.rotation.x = -0.22 + mouseRef.current.y * 0.33;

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
  }, [activeIndex, isMotionReduced]);

  return (
    <section
      ref={sectionRef}
      className="relative w-full min-h-screen bg-[#F6F1E7] text-[#1A1A1A] overflow-hidden"
      style={{ backgroundImage: 'linear-gradient(135deg, #F6F1E7 0%, #F2EADF 52%, #EAE0D0 100%)' }}
      role="region"
      aria-label="Minimalist luxury typography with GLSL iridescent fresnel"
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full block z-0"
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto max-w-5xl px-6 sm:px-10 py-16 sm:py-24 flex flex-col justify-between min-h-screen text-center pointer-events-none">
        <div>
          <span className="inline-block px-6 py-2 rounded-full border border-[#8B2635]/40 bg-[#F6F1E7]/85 text-[#8B2635] text-xs font-semibold tracking-[0.26em] uppercase mb-8">
            Atelier · Luxury Editorial
          </span>

          <h1
            className="text-[clamp(2.5rem,7.5vw,5.75rem)] font-serif font-bold leading-[1.02] text-[#1A1A1A] tracking-tight mb-6 pointer-events-auto"
            tabIndex={0}
          >
            {heading}
          </h1>

          <p className="text-base sm:text-lg text-[#3D352E] leading-relaxed max-w-2xl mx-auto font-light italic px-4 py-2 rounded-xl bg-[#F6F1E7]/78 backdrop-blur-[2px]">
            {subheading}
          </p>
        </div>

        {/* Interactive specimen selector */}
        <div className="pointer-events-auto mt-12 grid grid-cols-1 md:grid-cols-3 gap-5 text-left">
          {ATELIER_SPECIMENS.map((item, idx) => {
            const isActive = activeIndex === idx;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={`p-6 rounded-xl border transition-all duration-300 cursor-pointer text-left ${
                  isActive
                    ? 'bg-[#8B2635] text-[#F6F1E7] border-[#8B2635] shadow-lg'
                    : 'bg-[#F6F1E7]/85 text-[#1A1A1A] border-[#C9A27E]/50 hover:border-[#8B2635]/60'
                }`}
              >
                <div
                  className={`text-xs uppercase tracking-[0.24em] font-semibold ${
                    isActive ? 'text-[#E7C9A9]' : 'text-[#8B2635]'
                  }`}
                >
                  0{idx + 1} · {item.label}
                </div>
                <div className="mt-2 text-2xl font-serif font-bold">{item.value}</div>
                <p
                  className={`mt-2 text-xs leading-relaxed ${
                    isActive ? 'text-[#F6F1E7]/90' : 'text-[#4A423A]'
                  }`}
                >
                  {item.note}
                </p>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default COMP_044_MinimalistLuxury;
