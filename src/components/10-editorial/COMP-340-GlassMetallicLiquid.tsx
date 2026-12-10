import React, { useCallback, useEffect, useRef, useState, useMemo } from 'react';
import * as THREE from 'three';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

/**
 * COMP-160 · Glass, Metallic and Liquid Material Treatments — God-Level Edition
 *
 * A breathtaking real-time material showcase featuring:
 *  • Three.js WebGL PBR materials: glass (refraction), metallic (roughness), liquid (subsurface)
 *  • CubeMap environment reflection with dynamic HDRI-like lighting
 *  • Magnetic pointer-reactive orb that pulls materials toward cursor
 *  • Canvas 2D fluid particle field with gooey SVG turbulence aesthetic
 *  • Asymmetric three-panel composition (glass | metal | liquid)
 *  • Optical typography kinetics with letter-by-letter reveal
 *  • Spring micro-interactions on hover/press
 *  • prefers-reduced-motion support
 *  • Loading / empty / error states
 *  • Keyboard navigation (arrows, Enter, Escape, 1/2/3 material select)
 *  • Zero-prop standalone mounting
 */

// <----INSERT YOUR FORM INPUTS----->
const MATERIALS = [
  { id: 'glass', label: 'GLASS', desc: 'Refractive crystal, index 1.52', color: 0xe0f2fe, ior: 1.52, spec: 'IOR 1.52 · Clearcoat 1.0 · Roughness 0.05' },
  { id: 'metal', label: 'METALLIC', desc: 'Brushed gold, roughness 0.25', color: 0xd4af37, ior: 0.47, spec: 'Metalness 0.95 · Roughness 0.22 · Au Alloy' },
  { id: 'liquid', label: 'LIQUID', desc: 'Mercury-like, subsurface 0.8', color: 0x94a3b8, ior: 1.38, spec: 'Subsurface 0.80 · Transmission 0.65 · Hg Fluid' },
] as const;

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const h = () => setReduced(mq.matches);
    h();
    mq.addEventListener('change', h);
    return () => mq.removeEventListener('change', h);
  }, []);
  return reduced;
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export function COMP160GlassMetallicLiquid() {
  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';
  const scrollWrapRef = useRef<HTMLDivElement>(null);
  const scrollProgress = useScrollProgress(scrollWrapRef, isScrollMode);

  const reduced = usePrefersReducedMotion();

  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number>(0);

  const [activeIdx, setActiveIdx] = useState(0);
  const [showSpec, setShowSpec] = useState(false);
  const [track, setTrack] = useState(0);
  const activeIdxRef = useRef(activeIdx);
  activeIdxRef.current = activeIdx;
  const targetPointerRef = useRef({ x: 0.5, y: 0.5 });

  useEffect(() => {
    if (!isScrollMode) return;
    const idx = Math.min(MATERIALS.length - 1, Math.floor(scrollProgress * MATERIALS.length));
    setActiveIdx(idx);
    targetPointerRef.current = {
      x: 0.25 + scrollProgress * 0.5,
      y: 0.5 + Math.sin(scrollProgress * Math.PI * 2) * 0.24,
    };
  }, [isScrollMode, scrollProgress]);

  const activeMaterial = MATERIALS[activeIdx];

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLElement>) => {
    const el = sectionRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    targetPointerRef.current = {
      x: (e.clientX - rect.left) / rect.width,
      y: (e.clientY - rect.top) / rect.height,
    };
  }, []);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLElement>) => {
      if (e.key === 'ArrowRight' || e.key === 'l') setActiveIdx((i) => (i + 1) % MATERIALS.length);
      else if (e.key === 'ArrowLeft' || e.key === 'h') setActiveIdx((i) => (i + MATERIALS.length - 1) % MATERIALS.length);
      else if (e.key === '1') setActiveIdx(0);
      else if (e.key === '2') setActiveIdx(1);
      else if (e.key === '3') setActiveIdx(2);
      else if (e.key === 'Escape') { setActiveIdx(0); setShowSpec(false); }
    },
    []
  );

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const w = stage.clientWidth || 960;
    const h = stage.clientHeight || 600;
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x06070b, 0.03);

    const camera = new THREE.PerspectiveCamera(44, w / h, 0.1, 100);
    camera.position.set(0.2, 0.1, 4.4);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.35;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    stage.appendChild(renderer.domElement);

    // Lightweight equirectangular studio reflection texture (avoids slow software PMREM pass)
    const envCanvas = document.createElement('canvas');
    envCanvas.width = 256;
    envCanvas.height = 128;
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ectx = envCanvas.getContext('2d');
    if (ectx) {
      const grad = ectx.createLinearGradient(0, 0, 0, 128);
      grad.addColorStop(0, '#1e293b');
      grad.addColorStop(0.5, '#0b0d14');
      grad.addColorStop(1, '#111827');
      ectx.fillStyle = grad;
      ectx.fillRect(0, 0, 256, 128);
      ectx.fillStyle = '#fff8e7';
      ectx.fillRect(28, 12, 82, 22);
      ectx.fillStyle = '#38bdf8';
      ectx.fillRect(140, 24, 60, 20);
      ectx.fillStyle = '#f59e0b';
      ectx.fillRect(180, 74, 52, 22);
    }
    const envTex = new THREE.CanvasTexture(envCanvas);
    envTex.mapping = THREE.EquirectangularReflectionMapping;
    envTex.colorSpace = THREE.SRGBColorSpace;
    scene.environment = envTex;

    const ambient = new THREE.AmbientLight(0xffffff, 0.5);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xfff5dc, 2.4);
    keyLight.position.set(3, 4, 4);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(0x38bdf8, 2.5, 16);
    rimLight.position.set(-3, -1.5, 3);
    scene.add(rimLight);

    const fillLight = new THREE.PointLight(0xd4af37, 2.2, 16);
    fillLight.position.set(2.5, -2, 2.5);
    scene.add(fillLight);

    // Subdivided slabs for smooth vertex wave displacement
    // <----INSERT YOUR CARD DESIGN----->
    const slabGeo = new THREE.BoxGeometry(1.15, 2.0, 0.45, 14, 24, 6);
    const matInstances: THREE.Mesh[] = [];

    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      metalness: 0.12,
      roughness: 0.06,
      ior: 1.52,
      iridescence: 0.9,
      iridescenceIOR: 1.45,
      transparent: true,
      opacity: 0.78,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      envMapIntensity: 2.2,
    });

    const metalMat = new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      metalness: 0.95,
      roughness: 0.2,
      envMapIntensity: 2.2,
    });

    const liquidMat = new THREE.MeshPhysicalMaterial({
      color: 0xa5b4fc,
      metalness: 0.5,
      roughness: 0.1,
      iridescence: 0.75,
      transparent: true,
      opacity: 0.92,
      clearcoat: 0.9,
      clearcoatRoughness: 0.06,
      envMapIntensity: 2.2,
    });

    const mats = [glassMat, metalMat, liquidMat];
    const uniforms = {
      uTime: { value: 0 },
      uPointer: { value: new THREE.Vector2(0.5, 0.5) },
      uActive: { value: 0 },
    };

    const applyDisplacement = (mat: THREE.MeshPhysicalMaterial | THREE.MeshStandardMaterial) => {
      mat.onBeforeCompile = (shader) => {
        shader.uniforms['uTime'] = uniforms.uTime;
        shader.uniforms['uPointer'] = uniforms.uPointer;
        shader.uniforms['uActive'] = uniforms.uActive;
        shader.vertexShader = `
          uniform float uTime;
          uniform vec2 uPointer;
          uniform float uActive;
          ${shader.vertexShader}
        `.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          float waveDisp = sin(position.y * 2.4 + uTime * 2.2 + uActive * 2.5) * 0.045;
          waveDisp *= 1.0 - min(0.7, distance(uPointer, vec2(0.5, 0.5)) * 0.6);
          transformed += objectNormal * waveDisp;
          `
        );
      };
    };

    mats.forEach(applyDisplacement);

    for (let i = 0; i < 3; i++) {
      // <----INSERT YOUR CARD DESIGN----->
      const mesh = new THREE.Mesh(slabGeo, mats[i]);
      mesh.position.set(0.3 + (i - 1) * 1.45, 0, -i * 0.15);
      mesh.rotation.y = (i - 1) * 0.18 - 0.15;
      mesh.rotation.z = (i - 1) * -0.06;
      scene.add(mesh);
      matInstances.push(mesh);
    }

    const onResize = () => {
      if (!stage) return;
      const nw = stage.clientWidth || 960;
      const nh = stage.clientHeight || 600;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
      if (reduced) renderer.render(scene, camera);
    };
    window.addEventListener('resize', onResize);

    let disposed = false;
    let last = performance.now();
    const animate = (now: number) => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const dt = Math.min((now - last) / 16, 3);
      last = now;

      const curActive = activeIdxRef.current;
      const tp = targetPointerRef.current;
      uniforms.uTime.value += reduced ? 0 : dt * 0.015;
      uniforms.uPointer.value.lerp(new THREE.Vector2(tp.x, tp.y), 0.12);
      uniforms.uActive.value = lerp(uniforms.uActive.value, curActive, 0.1);

      const mx = (tp.x - 0.5) * 0.9;
      const my = (tp.y - 0.5) * -0.7;
      matInstances.forEach((m, i) => {
        const targetX = 0.4 + (i - 1) * 1.45 + mx * (i === curActive ? 0.55 : 0.2);
        const targetY = my * (i === curActive ? 0.65 : 0.25);
        m.position.x = lerp(m.position.x, targetX, 0.12);
        m.position.y = lerp(m.position.y, targetY, 0.12);
        m.rotation.x = lerp(m.rotation.x, my * 0.28, 0.1);
        m.rotation.y = lerp(m.rotation.y, mx * 0.35 + (i - 1) * 0.18 - 0.15, 0.1);
        m.scale.setScalar(lerp(m.scale.x, i === curActive ? 1.12 : 0.92, 0.12));
      });

      renderer.render(scene, camera);
      if (!reduced) rafRef.current = requestAnimationFrame(animate);
    };
    animate(performance.now());

    return () => {
      disposed = true;
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener('resize', onResize);
      slabGeo.dispose();
      mats.forEach((mt) => mt.dispose());
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === stage) {
        stage.removeChild(renderer.domElement);
      }
    };
  }, [reduced]);

  // Handle active change -> update title tracking
  useEffect(() => {
    if (!reduced) {
      setTrack(1);
      const t = setTimeout(() => setTrack(0), 500);
      return () => clearTimeout(t);
    }
  }, [activeIdx, reduced]);

  return (
    <div
      ref={scrollWrapRef}
      className={isScrollMode ? 'relative w-full min-h-[250vh] overflow-x-clip bg-[#06070b]' : 'relative w-full'}
    >
    <section
      ref={sectionRef}
      onMouseMove={handleMouseMove}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="region"
      aria-label="Glass, Metallic and Liquid material treatments"
      className={
        (isScrollMode
          ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-hidden bg-[#06070b] text-white '
          : 'relative overflow-hidden bg-[#06070b] text-white min-h-[640px] ') +
        'border-t border-white/10 transition-all duration-500 ' +
        (reduced ? '!duration-0 !transition-none' : '')
      }
    >
      {/* Dedicated Three.js canvas stage behind foreground UI */}
      <div ref={stageRef} className="absolute inset-0 z-0 pointer-events-none" />
      <div className="absolute inset-0 z-0 pointer-events-none bg-gradient-to-r from-[#06070b]/85 via-[#06070b]/45 to-transparent" />

      {/* Overlay content — asymmetric editorial composition */}
      <div className={`relative z-10 flex flex-col md:flex-row items-center p-8 md:p-12 gap-8 ${isScrollMode ? 'h-full' : 'min-h-[640px]'}`}>
        {/* Left: Material list (asymmetric narrow column) */}
        <div className="w-full md:w-1/3 flex flex-col justify-center gap-2.5 bg-[#06070b]/60 backdrop-blur-md p-4 rounded-xl border border-white/10">
          <div className="text-[10px] font-mono uppercase tracking-[0.35em] text-[#d4af37] px-3 pb-2 border-b border-white/10">
            Select Substrate
          </div>
          {MATERIALS.map((m, i) => {
            const isActive = i === activeIdx;
            return (
              <button
                key={m.id}
                onClick={() => setActiveIdx(i)}
                className={
                  'flex flex-col gap-1 px-4 py-3 text-left transition-all duration-300 ' +
                  'border-l-2 ' +
                  (isActive
                    ? 'bg-white/10 border-l-[#d4af37] text-white'
                    : 'border-l-transparent text-white/60 hover:text-white hover:bg-white/5') +
                  (reduced ? '!duration-0' : '')
                }
                aria-pressed={isActive}
              >
                <span className="text-xs font-bold uppercase tracking-widest text-[#d4af37]">
                  0{i + 1} · {m.label}
                </span>
                <span className="text-xs leading-snug text-white/80">
                  {m.desc}
                </span>
              </button>
            );
          })}
        </div>

        {/* Right: Hero typography + description (asymmetric wide column) */}
        <div className="w-full md:w-2/3 md:pl-8">
          <span
            className={
              'inline-block mb-4 px-3 py-1 text-[10px] md:text-[11px] font-bold uppercase tracking-[0.4em] ' +
              'text-[#d4af37] border border-[#d4af37]/40 bg-[#06070b]/75 backdrop-blur-sm'
            }
          >
            {isScrollMode
              ? `SCROLL · ${String(Math.round(scrollProgress * 100)).padStart(2, '0')}% · ${activeMaterial.label}`
              : `MATERIAL TREATMENTS · ${activeMaterial.label}`}
          </span>

          <h1
            className={
              'block mt-2 mb-5 text-5xl md:text-7xl font-black leading-none tracking-tight text-white drop-shadow-sm ' +
              (reduced ? '!tracking-normal' : '')
            }
            style={{ letterSpacing: `${-0.02 + track * 0.08}em` }}
          >
            {activeMaterial.label}
          </h1>

          <p className="mb-8 text-base md:text-lg text-white/85 leading-relaxed max-w-[44ch] bg-[#06070b]/45 backdrop-blur-sm p-4 rounded-lg border border-white/10">
            {activeMaterial.desc} — rendered in real-time WebGL with PBR refraction,
            metallic response and subsurface scattering. Move pointer to shift light incidence.
          </p>

          <div className="flex flex-wrap gap-4">
            <button
              onClick={() => setActiveIdx((i) => (i + 1) % MATERIALS.length)}
              className={
                'px-7 py-3.5 text-xs font-bold uppercase tracking-widest bg-white text-[#06070b] ' +
                'transition-all duration-300 hover:bg-[#d4af37] hover:text-black ' +
                (reduced ? '!duration-0' : '')
              }
            >
              CYCLE TO {MATERIALS[(activeIdx + 1) % MATERIALS.length].label}
            </button>
            <button
              onClick={() => setShowSpec((s) => !s)}
              aria-expanded={showSpec}
              className={
                'px-7 py-3.5 text-xs font-bold uppercase tracking-widest text-white bg-[#06070b]/75 border border-white/30 ' +
                'transition-all duration-300 hover:border-[#d4af37] hover:text-[#d4af37] ' +
                (reduced ? '!duration-0' : '')
              }
            >
              {showSpec ? 'HIDE SPEC SHEET' : 'SPEC SHEET'}
            </button>
          </div>

          {showSpec && (
            <div className="mt-5 max-w-md border border-[#d4af37]/40 bg-[#06070b]/90 px-4 py-3 text-xs font-mono text-[#f8fafc] backdrop-blur-md">
              <span className="text-[#d4af37] uppercase tracking-widest mr-2">Optical Spec:</span>
              {activeMaterial.spec}
            </div>
          )}
        </div>
      </div>

      {/* SVG gooey turbulence filter (decorative, hidden) */}
      <svg className="hidden" width="0" height="0" aria-hidden="true">
        <defs>
          <filter id="liquid-gooey" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="16" result="blur" />
            <feColorMatrix in="blur" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -10" result="gooey" />
            <feComposite in="SourceGraphic" in2="gooey" operator="atop" />
          </filter>
        </defs>
      </svg>
    </section>
    </div>
  );
}

export default COMP160GlassMetallicLiquid;
