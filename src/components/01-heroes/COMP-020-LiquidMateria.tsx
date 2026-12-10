import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

/**
 * COMP-020 LiquidMateria — Material treatments hero.
 * Seamless 3D procedural TorusKnot shader with gradient-perturbed liquid normals,
 * Fresnel specular highlights, iridescent dispersion, and interactive material presets.
 */

export interface COMP020LiquidMateriaProps {
  className?: string;
  title?: string;
  intro?: string;
  tint?: string;
  surface?: string;
}

interface MaterialPreset {
  code: string;
  name: string;
  spec: string;
  tint: string;
  base: string;
  fresnel: number;
  liquid: number;
  iridescence: number;
}

// <----INSERT YOUR TYPOGRAPHY / COPY----->
const PRESETS: MaterialPreset[] = [
  {
    code: '01',
    name: 'Liquid Indigo',
    spec: 'REFRACTIVE GEL · IOR 1.48',
    tint: '#6366F1',
    base: '#171C3A',
    fresnel: 3.0,
    liquid: 1.0,
    iridescence: 0.45,
  },
  {
    code: '02',
    name: 'Mercury Alloy',
    spec: 'SPECULAR CHROME · VISCOSITY 0.6',
    tint: '#94A3B8',
    base: '#1E293B',
    fresnel: 1.8,
    liquid: 0.65,
    iridescence: 0.2,
  },
  {
    code: '03',
    name: 'Dichroic Quartz',
    spec: 'PRISMATIC FILM · DISPERSION HI',
    tint: '#38BDF8',
    base: '#0F2537',
    fresnel: 3.8,
    liquid: 1.25,
    iridescence: 0.95,
  },
  {
    code: '04',
    name: 'Obsidian Silk',
    spec: 'DAMPED CARBON · FRESNEL SOFT',
    tint: '#A78BFA',
    base: '#181426',
    fresnel: 2.5,
    liquid: 0.8,
    iridescence: 0.55,
  },
];

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const LIQUID_VS = `
  varying vec3 vNormalView;
  varying vec3 vObjPos;
  uniform float uTime;
  uniform float uLiquid;

  float evalDisp(vec3 p) {
    return (sin(p.x * 2.8 + uTime * 1.2) * cos(p.z * 2.8 - uTime * 0.9)
      + 0.45 * sin(p.y * 4.2 + uTime * 1.6)) * 0.085 * uLiquid;
  }

  void main() {
    vec3 p = position;
    float d = evalDisp(p);
    float eps = 0.025;
    vec3 grad = vec3(
      evalDisp(p + vec3(eps, 0.0, 0.0)) - d,
      evalDisp(p + vec3(0.0, eps, 0.0)) - d,
      evalDisp(p + vec3(0.0, 0.0, eps)) - d
    ) / eps;

    p += normal * d;
    vec3 perturbed = normalize(normal - grad * 0.55);
    vNormalView = normalize(normalMatrix * perturbed);
    vObjPos = p;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const LIQUID_FS = `
  varying vec3 vNormalView;
  varying vec3 vObjPos;
  uniform vec3 uTint;
  uniform vec3 uBase;
  uniform float uTime;
  uniform float uFresnel;
  uniform float uIridescence;

  void main() {
    vec3 n = length(vNormalView) > 0.0001 ? normalize(vNormalView) : vec3(0.0, 0.0, 1.0);
    vec3 viewDir = vec3(0.0, 0.0, 1.0);
    float ndv = max(0.0, dot(n, viewDir));
    float fresnel = pow(1.0 - ndv, uFresnel);

    vec3 keyLight = normalize(vec3(0.55, 0.72, 0.85));
    vec3 rimLight = normalize(vec3(-0.75, -0.35, 0.5));
    float diff = max(0.0, dot(n, keyLight));
    float spec = pow(max(0.0, dot(reflect(-keyLight, n), viewDir)), 28.0);
    float backRim = pow(max(0.0, dot(n, rimLight)), 2.0);

    vec3 iri = 0.5 + 0.5 * cos(fresnel * 4.5 + vObjPos.y * 1.4 + uTime * 0.8 + vec3(0.0, 2.09, 4.18));
    vec3 color = mix(uBase, uTint, 0.42 + diff * 0.52);
    color += iri * fresnel * uIridescence * 0.65;
    color += vec3(0.95, 0.97, 1.0) * (fresnel * 0.55 + spec * 0.75);
    color += uTint * backRim * 0.45;

    gl_FragColor = vec4(color, 1.0);
  }
`;

// <----INSERT YOUR TYPOGRAPHY / COPY----->
export function COMP020LiquidMateria({
  className = '',
  title = 'Liquid Materia',
  intro = 'Glass, metallic and liquid material treatments calibrated with Fresnel refraction, specular dispersion, and procedural surface ripples.',
  tint = '#6366F1',
  surface = '#06070A',
}: COMP020LiquidMateriaProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);

  const presets = useMemo(
    () =>
      PRESETS.map((p, idx) =>
        idx === 0 ? { ...p, tint } : p,
      ),
    [tint],
  );

  const [activeIdx, setActiveIdx] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  );

  const activePresetRef = useRef(presets[0]);
  activePresetRef.current = presets[activeIdx] ?? presets[0];

  useEffect(() => {
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    setReducedMotion(mql.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  const scrollWrapRef = useRef<HTMLDivElement>(null);
  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';
  const scrollProgress = useScrollProgress(scrollWrapRef, isScrollMode);
  const scrollProgressRef = useRef(0);
  const isScrollModeRef = useRef(isScrollMode);

  useEffect(() => {
    scrollProgressRef.current = scrollProgress;
    isScrollModeRef.current = isScrollMode;
    if (!isScrollMode) return;
    const nextIdx = Math.min(
      PRESETS.length - 1,
      Math.floor(scrollProgress * PRESETS.length)
    );
    setActiveIdx(nextIdx);
  }, [isScrollMode, scrollProgress]);

  // Seamless WebGL TorusKnot mounts cleanly at frame 0 with strict resource disposal.
  useEffect(() => {
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    if (!section || !canvas) return;

    let disposed = false;
    const width = Math.max(300, section.clientWidth || window.innerWidth);
    const height = Math.max(400, section.clientHeight || window.innerHeight);

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.setClearColor(0x000000, 0);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 50);
    camera.position.set(0, 0, 4.7);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const geometry = new THREE.TorusKnotGeometry(0.88, 0.3, 180, 36);
    const initial = activePresetRef.current;
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uLiquid: { value: initial.liquid },
        uFresnel: { value: initial.fresnel },
        uIridescence: { value: initial.iridescence },
        uTint: { value: new THREE.Color(initial.tint) },
        uBase: { value: new THREE.Color(initial.base) },
      },
      vertexShader: LIQUID_VS,
      fragmentShader: LIQUID_FS,
      side: THREE.FrontSide,
    });
    // <----3D-DESIGN OF YOUR CHOICE----->
    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    let targetMX = 0;
    let targetMY = 0;
    let curMX = 0;
    let curMY = 0;
    const targetTint = new THREE.Color(initial.tint);
    const targetBase = new THREE.Color(initial.base);

    const onMove = (e: MouseEvent) => {
      const r = section.getBoundingClientRect();
      targetMX = ((e.clientX - r.left) / Math.max(1, r.width) - 0.5) * 2;
      targetMY = ((e.clientY - r.top) / Math.max(1, r.height) - 0.5) * 2;
    };
    const onTouch = (e: TouchEvent) => {
      if (e.touches.length === 0) return;
      const r = section.getBoundingClientRect();
      targetMX = ((e.touches[0].clientX - r.left) / Math.max(1, r.width) - 0.5) * 2;
      targetMY = ((e.touches[0].clientY - r.top) / Math.max(1, r.height) - 0.5) * 2;
    };
    section.addEventListener('mousemove', onMove);
    section.addEventListener('touchmove', onTouch, { passive: true });

    const placeMesh = (w: number) => {
      const desktop = w >= 768;
      mesh.position.x = (desktop ? 1.18 : 0.25) + curMX * 0.31;
      mesh.position.y = (desktop ? 0.0 : -0.35) - curMY * 0.31;
      mesh.scale.setScalar(desktop ? 0.96 : 0.7);
    };

    const onResize = () => {
      if (disposed) return;
      const w = Math.max(300, section.clientWidth);
      const h = Math.max(400, section.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    ro?.observe(section);
    window.addEventListener('resize', onResize);

    if (reducedMotion) {
      placeMesh(width);
      if (!renderer.getContext().isContextLost()) {
        renderer.render(scene, camera);
      }
      return () => {
        disposed = true;
        ro?.disconnect();
        section.removeEventListener('mousemove', onMove);
        section.removeEventListener('touchmove', onTouch);
        window.removeEventListener('resize', onResize);
        geometry.dispose();
        material.dispose();
        renderer.dispose();
      };
    }

    let timeAcc = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const dt = Math.min((now - lastTime) * 0.001, 0.05);
      lastTime = now;
      timeAcc += dt;

      curMX += (targetMX - curMX) * 0.18;
      curMY += (targetMY - curMY) * 0.18;

      const p = activePresetRef.current;
      targetTint.set(p.tint);
      targetBase.set(p.base);
      (material.uniforms.uTint.value as THREE.Color).lerp(targetTint, 0.08);
      (material.uniforms.uBase.value as THREE.Color).lerp(targetBase, 0.08);
      material.uniforms.uLiquid.value += (p.liquid - material.uniforms.uLiquid.value) * 0.08;
      material.uniforms.uFresnel.value += (p.fresnel - material.uniforms.uFresnel.value) * 0.08;
      material.uniforms.uIridescence.value +=
        (p.iridescence - material.uniforms.uIridescence.value) * 0.08;
      material.uniforms.uTime.value = timeAcc;

      if (isScrollModeRef.current) {
        const sp = scrollProgressRef.current;
        mesh.rotation.y = sp * Math.PI * 3.0 + timeAcc * 0.15;
        mesh.rotation.x = Math.sin(sp * Math.PI) * 0.65 + timeAcc * 0.08;
        camera.position.z = 4.7 - Math.sin(sp * Math.PI) * 0.85;
      } else {
        mesh.rotation.y += 0.009;
        mesh.rotation.x += 0.005;
      }
      placeMesh(section.clientWidth || width);

      renderer.render(scene, camera);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafRef.current);
      ro?.disconnect();
      section.removeEventListener('mousemove', onMove);
      section.removeEventListener('touchmove', onTouch);
      window.removeEventListener('resize', onResize);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    };
  }, [reducedMotion]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIdx((i) => (i + 1) % presets.length);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIdx((i) => (i - 1 + presets.length) % presets.length);
      }
    },
    [presets.length],
  );

  const currentPreset = presets[activeIdx] ?? presets[0];

  return (
    <div
      ref={scrollWrapRef}
      className={isScrollMode ? 'relative min-h-[250vh] w-full overflow-x-clip' : 'relative w-full'}
      style={{ backgroundColor: surface }}
    >
      <section
        ref={sectionRef}
        onKeyDown={handleKeyDown}
        tabIndex={0}
        className={`${
          isScrollMode
            ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px]'
            : 'relative min-h-screen'
        } w-full overflow-hidden text-[#F5F3EE] flex flex-col justify-between focus:outline-none ${className}`}
        style={{ backgroundColor: surface }}
        aria-label={title}
      >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 z-0 w-full h-full block"
        aria-hidden="true"
      />

      <div
        className={`relative z-10 flex flex-col justify-between w-full px-6 md:px-14 pointer-events-none ${
          isScrollMode ? 'h-full py-6 md:py-8' : 'min-h-screen py-8 md:py-12'
        }`}
      >
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4 pointer-events-auto">
          <span
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-[11px] font-bold tracking-[0.2em] uppercase"
            style={{
              borderColor: `${currentPreset.tint}66`,
              backgroundColor: `${currentPreset.tint}1A`,
              color: '#E2E8F0',
            }}
          >
            <span
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: currentPreset.tint }}
              aria-hidden="true"
            />
            Material treatments
          </span>
          <span className="font-mono text-[11px] tracking-[0.2em] uppercase text-[#CBD5E1]">
            SPECIMEN {currentPreset.code} · {currentPreset.name.toUpperCase()}
          </span>
        </header>

        <div className="my-auto max-w-xl py-8">
          <h1 className="text-[clamp(2.35rem,5.8vw,4.5rem)] font-serif font-bold tracking-[-0.03em] leading-[0.95] text-[#F5F3EE] pointer-events-auto">
            {title}
          </h1>
          <p className="mt-5 text-base md:text-lg text-[#CBD5E1] leading-relaxed max-w-md pointer-events-auto">
            {intro}
          </p>

          <div
            role="radiogroup"
            aria-label="Material shader presets"
            className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-3.5 pointer-events-auto max-w-lg"
          >
            {presets.map((preset, i) => {
              const isSelected = activeIdx === i;
              return (
                <button
                  key={preset.code}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => setActiveIdx(i)}
                  className="relative text-left rounded-xl border p-4 transition-all duration-250 backdrop-blur-md cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A5B4FC]"
                  style={{
                    backgroundColor: isSelected
                      ? 'rgba(15, 23, 42, 0.88)'
                      : 'rgba(10, 12, 20, 0.72)',
                    borderColor: isSelected ? preset.tint : 'rgba(148, 163, 184, 0.25)',
                    boxShadow: isSelected ? `0 8px 24px -6px ${preset.tint}45` : 'none',
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] tracking-[0.2em] uppercase text-[#94A3B8]">
                      MAT // {preset.code}
                    </span>
                    <span
                      className="w-3 h-3 rounded-full border border-white/30"
                      style={{ backgroundColor: preset.tint }}
                      aria-hidden="true"
                    />
                  </div>
                  <div className="mt-1.5 text-sm font-semibold text-[#F8FAFC]">
                    {preset.name}
                  </div>
                  <div className="mt-1 font-mono text-[10px] tracking-wider uppercase text-[#CBD5E1]">
                    {preset.spec}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <footer className="border-t border-white/10 pt-4 flex flex-wrap items-center justify-between gap-4 font-mono text-[11px] tracking-[0.18em] uppercase text-[#94A3B8]">
          <span>CUSTOM GLSL FRESNEL &amp; DISPERSION · SELECT MATERIAL PRESET</span>
          <span>{reducedMotion ? 'REDUCED MOTION: STATIC KNOT' : '60FPS REALTIME SHADER'}</span>
        </footer>
      </div>
      </section>
    </div>
  );
}

export default COMP020LiquidMateria;
