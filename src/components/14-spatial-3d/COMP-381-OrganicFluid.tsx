import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

/**
 * COMP-381 (COMP-206) — Organic Fluid WebGL Simulation
 *
 * A WebGL organic fluid sculpture featuring:
 *  • Three.js icosphere mesh with valid GLSL harmonic noise displacement
 *  • Pointer-attracting surface deformation with spring-damped motion
 *  • Iridescent copper-obsidian & champagne Fresnel specular fragment shader
 *  • Single-init WebGLRenderer with ResizeObserver & full GPU disposal
 *  • prefers-reduced-motion support · Zero-prop standalone mounting
 */

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
const MORPH_STATES = [
  { name: 'LIQUID GOLD', amp: 0.36, freq: 1.8, tint: [0.88, 0.68, 0.34] },
  { name: 'RIPPLE TIDE', amp: 0.48, freq: 2.9, tint: [0.46, 0.78, 0.88] },
  { name: 'CRESTED WAVE', amp: 0.56, freq: 3.6, tint: [0.92, 0.48, 0.42] },
  { name: 'MERCURY CORE', amp: 0.28, freq: 1.2, tint: [0.84, 0.85, 0.92] },
] as const;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const VERTEX_SHADER = `
  uniform float uTime;
  uniform float uAmp;
  uniform float uFreq;
  uniform vec2 uPointer;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying float vDisp;

  void main() {
    vec3 pos = position;
    float waveA = sin(pos.x * uFreq + uTime * 1.4) * cos(pos.y * uFreq + uTime * 1.1) * sin(pos.z * uFreq + uTime * 0.9);
    float waveB = sin(pos.x * (uFreq * 2.1) - uTime * 1.8 + pos.y * 1.5) * 0.35;
    float disp = (waveA + waveB) * 0.5 + 0.5;

    vec2 screenApprox = pos.xy * 0.32 + vec2(0.5);
    float ptrDist = distance(screenApprox, uPointer);
    float attract = (1.0 - smoothstep(0.0, 0.65, ptrDist)) * 0.42;

    float totalDisp = disp * uAmp + attract;
    pos += normal * totalDisp;

    vDisp = clamp(totalDisp * 1.6, 0.0, 1.0);
    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    vViewPos = -mvPos.xyz;
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mvPos;
  }
`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const FRAGMENT_SHADER = `
  uniform float uTime;
  uniform vec3 uTint;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying float vDisp;

  void main() {
    vec3 n = normalize(vNormal);
    vec3 v = normalize(vViewPos);
    vec3 lightDir = normalize(vec3(0.55, 0.85, 0.65));
    vec3 halfVec = normalize(lightDir + v);

    float diff = max(dot(n, lightDir), 0.0);
    float spec = pow(max(dot(n, halfVec), 0.0), 36.0);
    float fresnel = pow(1.0 - max(dot(n, v), 0.0), 2.6);

    vec3 deepBase = vec3(0.06, 0.05, 0.08);
    vec3 midTone = mix(vec3(0.18, 0.14, 0.16), uTint * 0.65, 0.55 + 0.45 * vDisp);
    vec3 col = mix(deepBase, midTone, 0.35 + diff * 0.65);
    col += uTint * fresnel * 0.95;
    col += vec3(1.0, 0.96, 0.9) * spec * 0.85;
    col += uTint * (0.08 * sin(uTime + n.x * 3.0) + 0.08);

    gl_FragColor = vec4(col, 0.98);
  }
`;

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
export function Comp206OrganicFluid({ className = '' }: { className?: string } = {}) {
  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';
  const scrollWrapRef = useRef<HTMLDivElement>(null);
  const scrollProgress = useScrollProgress(scrollWrapRef, isScrollMode);

  const containerRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [morph, setMorph] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  const morphRef = useRef(0);
  const isScrollRef = useRef(isScrollMode);
  const scrollProgressRef = useRef(0);
  const targetPointerRef = useRef({ x: 0.5, y: 0.5 });
  const pointerRef = useRef({ x: 0.5, y: 0.5 });
  const reducedMotionRef = useRef(false);

  isScrollRef.current = isScrollMode;
  scrollProgressRef.current = scrollProgress;

  useEffect(() => {
    if (!isScrollMode) return;
    const idx = Math.min(MORPH_STATES.length - 1, Math.floor(scrollProgress * MORPH_STATES.length));
    setMorph((prev) => (prev === idx ? prev : idx));
  }, [isScrollMode, scrollProgress]);

  useEffect(() => {
    morphRef.current = morph;
  }, [morph]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      setReducedMotion(mq.matches);
      reducedMotionRef.current = mq.matches;
    };
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLElement>) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect || !rect.width || !rect.height) return;
    targetPointerRef.current.x = (e.clientX - rect.left) / rect.width;
    targetPointerRef.current.y = 1.0 - (e.clientY - rect.top) / rect.height;
  }, []);

  const handleKey = useCallback((e: KeyboardEvent) => {
    if (e.key === ' ') {
      e.preventDefault();
      setMorph((m) => (m + 1) % MORPH_STATES.length);
    } else if (e.key === 'Escape') {
      setMorph(0);
      targetPointerRef.current = { x: 0.5, y: 0.5 };
    }
  }, []);

  useEffect(() => {
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [handleKey]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    let disposed = false;
    let raf = 0;

    const width = container.clientWidth || 960;
    const height = container.clientHeight || 680;

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x07060a);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 0, 5.4);

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;

    // <----3D-DESIGN OF YOUR CHOICE----->
    const geo = new THREE.IcosahedronGeometry(1.55, 5);
    const initialPreset = MORPH_STATES[0];
    const uniforms = {
      uTime: { value: 0 },
      uAmp: { value: initialPreset.amp },
      uFreq: { value: initialPreset.freq },
      uPointer: { value: new THREE.Vector2(0.5, 0.5) },
      uTint: { value: new THREE.Vector3(...initialPreset.tint) },
    };

    // <----3D-DESIGN OF YOUR CHOICE----->
    const material = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      transparent: true,
    });

    // <----3D-DESIGN OF YOUR CHOICE----->
    const mesh = new THREE.Mesh(geo, material);
    mesh.position.set(0.35, -0.05, 0);
    scene.add(mesh);

    // Delicate orbital ring framing the fluid core
    // <----3D-DESIGN OF YOUR CHOICE----->
    const haloGeo = new THREE.TorusGeometry(2.35, 0.012, 16, 120);
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0xe2b46d,
      transparent: true,
      opacity: 0.28,
    });
    const halo = new THREE.Mesh(haloGeo, haloMat);
    halo.position.copy(mesh.position);
    halo.rotation.x = Math.PI / 2.7;
    halo.rotation.y = Math.PI / 6;
    scene.add(halo);

    const onResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w <= 0 || h <= 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    const targetTint = new THREE.Vector3();
    let last = performance.now();
    const animate = (now: number) => {
      if (disposed || renderer.getContext().isContextLost()) return;
      raf = requestAnimationFrame(animate);

      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;

      const preset = MORPH_STATES[morphRef.current % MORPH_STATES.length];
      const speed = reducedMotionRef.current ? 0 : 1;

      pointerRef.current.x += (targetPointerRef.current.x - pointerRef.current.x) * 0.1;
      pointerRef.current.y += (targetPointerRef.current.y - pointerRef.current.y) * 0.1;

      const sp = isScrollRef.current ? scrollProgressRef.current : 0;
      uniforms.uTime.value += dt * 1.15 * speed;
      uniforms.uAmp.value += ((preset.amp + sp * 0.14) - uniforms.uAmp.value) * 0.06;
      uniforms.uFreq.value += (preset.freq - uniforms.uFreq.value) * 0.06;
      if (isScrollRef.current) {
        uniforms.uPointer.value.set(0.2 + sp * 0.6, 0.5 + Math.sin(sp * Math.PI * 2) * 0.25);
        mesh.rotation.y += sp * 0.02 + dt * 0.18 * speed;
        camera.position.z = 4.6 - sp * 1.15;
      } else {
        uniforms.uPointer.value.set(pointerRef.current.x, pointerRef.current.y);
        mesh.rotation.y += dt * 0.24 * speed;
        camera.position.z = 4.5;
      }

      targetTint.set(preset.tint[0], preset.tint[1], preset.tint[2]);
      uniforms.uTint.value.lerp(targetTint, 0.06);

      mesh.rotation.x += dt * 0.16 * speed;
      mesh.position.y = Math.sin(now * 0.0012) * 0.12 * speed;
      halo.rotation.z += dt * 0.12 * speed;
      halo.position.y = mesh.position.y;

      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      geo.dispose();
      material.dispose();
      haloGeo.dispose();
      haloMat.dispose();
      renderer.dispose();
    };
  }, []);

  const currentPreset = MORPH_STATES[morph % MORPH_STATES.length];
  const scrollPct = Math.round(scrollProgress * 100);

  return (
    <div
      ref={scrollWrapRef}
      className={isScrollMode ? 'relative w-full min-h-[250vh] overflow-x-clip bg-[#07060a]' : 'relative w-full'}
    >
    <section
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => {
        targetPointerRef.current = { x: 0.5, y: 0.5 };
      }}
      role="region"
      aria-label="Organic fluid WebGL simulation"
      className={`${
        isScrollMode
          ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full flex flex-col justify-between overflow-hidden bg-[#07060a] text-white'
          : 'relative w-full min-h-[680px] flex flex-col justify-between overflow-hidden bg-[#07060a] text-white'
      } ${className}`}
    >
      <div className="absolute inset-0 z-0 pointer-events-none">
        <canvas ref={canvasRef} className="w-full h-full block" />
      </div>

      <div className={`relative z-10 mx-auto flex w-full max-w-6xl flex-col justify-between pointer-events-none ${isScrollMode ? 'h-full p-6 md:p-10' : 'min-h-[680px] p-6 md:p-12'}`}>
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-[0.45em] text-[#e2b46d] block mb-2">
              {isScrollMode
                ? `SCROLL · ${String(scrollPct).padStart(2, '0')}% · PHASE 0${(morph % MORPH_STATES.length) + 1}/04`
                : 'WEBGL · COMP-381'}
            </span>
            <h2 className="text-4xl md:text-6xl font-black leading-none tracking-tighter text-white">
              ORGANIC FLUID
            </h2>
            <p className="mt-4 text-sm text-white/65 leading-relaxed max-w-[40ch]">
              Harmonic shader displacement with pointer surface tension and iridescent Fresnel shading.
            </p>
          </div>

          <div className="text-right font-mono">
            <span className="text-[10px] tracking-[0.28em] text-white/45 block uppercase">
              SHADER DISPLACEMENT
            </span>
            <span className="mt-1 inline-block text-sm font-bold text-[#e2b46d]">
              {currentPreset.name} · 0{(morph % MORPH_STATES.length) + 1}/04
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="pointer-events-auto flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setMorph((m) => (m + 1) % MORPH_STATES.length)}
              className="px-7 py-3.5 text-xs font-bold uppercase tracking-[0.25em] bg-[#e2b46d] text-[#07060a] transition-colors duration-200 hover:bg-[#f1cd92] focus:outline-none focus:ring-2 focus:ring-[#e2b46d]"
            >
              Morph State
            </button>
            <button
              type="button"
              onClick={() => setMorph(0)}
              className="px-4 py-3.5 text-xs font-mono uppercase tracking-[0.2em] border border-white/20 bg-[#0d0b12]/70 text-white/80 hover:border-white/45 hover:text-white transition"
            >
              [Esc] Reset
            </button>
          </div>

          <p className="text-[10px] font-mono uppercase tracking-[0.25em] text-white/45">
            [Space] Morph · Move pointer to sculpt · {reducedMotion ? 'Reduced motion' : '60fps WebGL'}
          </p>
        </div>
      </div>
    </section>
    </div>
  );
}

export default Comp206OrganicFluid;
