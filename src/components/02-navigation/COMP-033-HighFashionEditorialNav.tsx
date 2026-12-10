import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

/**
 * COMP-033 HighFashionEditorialNav
 *
 * Spatial navigation world in Editorial Bone / Burgundy (#f6f1e7 / #8b2635).
 * A displacement catwalk mesh with analytical GLSL fresnel silk shader ripples
 * beneath editorial look tabs that respond to pointer motion and keyboard selection.
 *
 * Full keyboard ARIA navigation, prefers-reduced-motion support, clean 390px
 * mobile responsiveness. Mounts instantly at frame 0 — no loading states,
 * no external images, zero required props.
 */

interface COMP_033_Props {
  className?: string;
  looks?: Array<{ name: string; designer: string; href: string }>;
}

// <----INSERT YOUR GALLERY ITEMS----->
const DEFAULT_LOOKS: NonNullable<COMP_033_Props['looks']> = [
  { name: 'Atelier Nocturne', designer: 'Maison Voss', href: '/look/nocturne' },
  { name: 'Silk & Iron', designer: 'House of Mire', href: '/look/silk-iron' },
  { name: 'Vermilion Line', designer: 'Atelier Rouge', href: '/look/vermilion' },
  { name: 'Bone Structure', designer: 'Studio Os', href: '/look/bone' },
];

// <----INSERT YOUR GALLERY ITEMS----->
const LOOK_NOTES = [
  'Bias-cut silk organza draped over structured architectural shoulders.',
  'Liquid metallic twill balanced with raw hand-hemmed ivory linen.',
  'Monolithic burgundy tailoring cut on an asymmetrical runway axis.',
  'Sculpted wool-crepe silhouette anchored by high-contrast lapel lines.',
];

// <----INSERT YOUR NAV LINKS----->
export function COMP_033_HighFashionEditorialNav({
  className = '',
  looks = DEFAULT_LOOKS,
}: COMP_033_Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLElement>(null);
  const scrollWrapRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number>(0);

  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';
  const scrollProgress = useScrollProgress(scrollWrapRef, isScrollMode);
  const isScrollModeRef = useRef(isScrollMode);
  const scrollTargetRef = useRef({ x: 0.5, y: 0.5 });

  const [activeIdx, setActiveIdx] = useState(0);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  );

  const activeIdxRef = useRef(activeIdx);
  activeIdxRef.current = activeIdx;
  const reducedMotionRef = useRef(reducedMotion);
  reducedMotionRef.current = reducedMotion;
  const renderOnceRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    isScrollModeRef.current = isScrollMode;
    if (!isScrollMode) return;
    const nextIdx = Math.min(looks.length - 1, Math.floor(scrollProgress * looks.length));
    setActiveIdx(nextIdx);
    const angle = scrollProgress * Math.PI * 2;
    scrollTargetRef.current = {
      x: 0.5 + Math.cos(angle) * 0.38,
      y: 0.5 + Math.sin(angle * 0.85) * 0.28,
    };
  }, [isScrollMode, scrollProgress, looks.length]);

  useEffect(() => {
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    setReducedMotion(mql.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return undefined;

    let disposed = false;
    const width = Math.max(300, container.clientWidth || window.innerWidth);
    const height = Math.max(400, container.clientHeight || window.innerHeight);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 100);
    camera.position.set(0, 2.3, 8.6);
    camera.lookAt(0, -0.55, 0);

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const runwayMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 1.2 },
        uMouse: { value: new THREE.Vector2(0.5, 0.5) },
        uLook: { value: 0 },
        uColorBone: { value: new THREE.Color('#f6f1e7') },
        uColorBurgundy: { value: new THREE.Color('#8b2635') },
        uColorChampagne: { value: new THREE.Color('#c9a27e') },
      },
      vertexShader: `
        uniform float uTime;
        uniform vec2 uMouse;
        uniform float uLook;
        varying vec3 vNormal;
        varying vec2 vUv;
        varying float vHeight;

        void main() {
          vUv = uv;
          vec3 pos = position;
          float px = pos.x * 0.85 + uLook * 0.65;
          float pz = pos.z * 1.15;
          float wave = sin(px + uTime * 1.15) * cos(pz + uTime * 0.9) * 0.34;
          float ripple = sin((uv.x - uMouse.x) * 9.0 + uTime * 1.6) * 0.12;
          float lift = wave + ripple;
          pos.y += lift;
          vHeight = lift;

          float dx = 0.85 * 0.34 * cos(px + uTime * 1.15) * cos(pz + uTime * 0.9)
                   + 9.0 * 0.08 * cos((uv.x - uMouse.x) * 9.0 + uTime * 1.6);
          float dz = -1.15 * 0.34 * sin(px + uTime * 1.15) * sin(pz + uTime * 0.9);
          vec3 displacedNormal = normalize(vec3(-dx, 1.0, -dz));
          vNormal = normalize(normalMatrix * displacedNormal);

          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uColorBone;
        uniform vec3 uColorBurgundy;
        uniform vec3 uColorChampagne;
        varying vec3 vNormal;
        varying vec2 vUv;
        varying float vHeight;

        void main() {
          vec3 n = length(vNormal) > 0.0 ? normalize(vNormal) : vec3(0.0, 1.0, 0.0);
          float fresnel = pow(max(0.0001, 1.0 - clamp(dot(n, vec3(0.0, 0.62, 0.78)), 0.0, 1.0)), 2.1);

          vec3 base = mix(uColorChampagne, uColorBurgundy, smoothstep(-0.35, 0.42, vHeight) * 0.72);
          vec3 silk = mix(base, uColorBurgundy, fresnel * 0.75);
          silk = mix(silk, uColorBone, pow(max(0.0001, clamp(vHeight + 0.3, 0.0, 1.0)), 2.0) * 0.25);

          float seam = 1.0 - smoothstep(0.0, 0.025, abs(fract(vUv.x * 5.0) - 0.5));
          silk = mix(silk, uColorBurgundy * 0.85, seam * 0.28);

          float edgeFadeX = smoothstep(0.0, 0.12, vUv.x) * smoothstep(1.0, 0.88, vUv.x);
          float edgeFadeY = smoothstep(0.0, 0.16, vUv.y) * smoothstep(1.0, 0.84, vUv.y);
          float alpha = edgeFadeX * edgeFadeY * (0.48 + fresnel * 0.4);

          gl_FragColor = vec4(silk, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    // <----3D-DESIGN OF YOUR CHOICE----->
    const runwayGeo = new THREE.PlaneGeometry(14.5, 5.6, 84, 36);
    runwayGeo.rotateX(-Math.PI / 2);
    const runway = new THREE.Mesh(runwayGeo, runwayMaterial);
    runway.position.set(0, -1.25, 0);
    scene.add(runway);

    const pointer = new THREE.Vector2(0.5, 0.5);
    const targetPointer = new THREE.Vector2(0.5, 0.5);

    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      targetPointer.set(
        (e.clientX - rect.left) / Math.max(1, rect.width),
        1 - (e.clientY - rect.top) / Math.max(1, rect.height),
      );
    };
    container.addEventListener('pointermove', onPointerMove);

    const onResize = () => {
      if (disposed) return;
      const w = Math.max(300, container.clientWidth);
      const h = Math.max(400, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    ro?.observe(container);
    window.addEventListener('resize', onResize);

    let lookSmooth = activeIdxRef.current;

    const renderFrame = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      runwayMaterial.uniforms.uLook.value = lookSmooth;
      renderer.render(scene, camera);
    };
    renderOnceRef.current = () => {
      lookSmooth = activeIdxRef.current;
      renderFrame();
    };

    if (reducedMotionRef.current) {
      renderFrame();
    } else {
      const animate = (now: number) => {
        if (disposed || renderer.getContext().isContextLost()) return;
        const t = now * 0.001;
        if (isScrollModeRef.current) {
          targetPointer.set(scrollTargetRef.current.x, scrollTargetRef.current.y);
        }
        pointer.lerp(targetPointer, 0.08);
        lookSmooth += (activeIdxRef.current - lookSmooth) * 0.08;

        runwayMaterial.uniforms.uTime.value = t;
        runwayMaterial.uniforms.uMouse.value.copy(pointer);
        runwayMaterial.uniforms.uLook.value = lookSmooth;

        renderer.render(scene, camera);
        rafRef.current = requestAnimationFrame(animate);
      };
      rafRef.current = requestAnimationFrame(animate);
    }

    return () => {
      disposed = true;
      renderOnceRef.current = null;
      cancelAnimationFrame(rafRef.current);
      ro?.disconnect();
      window.removeEventListener('resize', onResize);
      container.removeEventListener('pointermove', onPointerMove);
      scene.remove(runway);
      runwayGeo.dispose();
      runwayMaterial.dispose();
      renderer.dispose();
    };
  }, [reducedMotion]);

  useEffect(() => {
    if (reducedMotion) {
      renderOnceRef.current?.();
    }
  }, [activeIdx, reducedMotion]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIdx((i) => (i + 1) % looks.length);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIdx((i) => (i - 1 + looks.length) % looks.length);
      } else if (e.key === 'Escape') {
        const active = document.activeElement as HTMLElement | null;
        if (active && containerRef.current?.contains(active)) active.blur();
      }
    },
    [looks.length],
  );

  const activeLook = looks[activeIdx] ?? looks[0];

  return (
    <div
      ref={scrollWrapRef}
      className={isScrollMode ? 'relative min-h-[250vh] w-full overflow-x-clip bg-[#f6f1e7]' : 'relative w-full'}
    >
      <section
        ref={containerRef}
        onKeyDown={handleKeyDown}
        aria-label="High fashion editorial navigation"
        className={`${
          isScrollMode ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px]' : 'relative min-h-screen'
        } w-full overflow-hidden bg-[#f6f1e7] text-[#1a1414] flex flex-col justify-between ${className}`}
      >
        {/* Direct canvas at z-0 without pointer-events-none so pointermove & elementsFromPoint work */}
        <canvas
          ref={canvasRef}
          className="absolute inset-0 z-0 w-full h-full block"
          aria-hidden="true"
        />

        <div
          className={`relative z-10 mx-auto max-w-6xl w-full flex-1 flex flex-col justify-between px-6 md:px-10 pointer-events-none ${
            isScrollMode ? 'py-6 md:py-8' : 'py-10 md:py-14'
          }`}
        >
        <header className="pointer-events-auto flex flex-wrap items-end justify-between gap-4 border-b border-[#d8c9b3] pb-6">
          <div>
            <span className="inline-block mb-2 text-[11px] font-sans font-semibold tracking-[0.26em] uppercase text-[#8b2635]">
              Spring Summer · Couture Edition
            </span>
            <h1
              className="text-[clamp(2.2rem,5vw,3.75rem)] font-serif font-bold tracking-tight text-[#8b2635] leading-none"
              style={{ letterSpacing: '-0.03em' }}
            >
              Collection<span className="text-[#1a1414]"> Runway</span>
            </h1>
          </div>
          <span className="font-mono text-xs tracking-[0.2em] uppercase text-[#8b2635]">
            LOOK {String(activeIdx + 1).padStart(2, '0')} // {activeLook.name.toUpperCase()}
          </span>
        </header>

        <nav aria-label="Collection looks" className="my-auto py-8 pointer-events-auto">
          <ul
            role="menubar"
            aria-orientation="horizontal"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
          >
            {looks.map((look, index) => {
              const isActive = activeIdx === index;
              const isHover = hoverIdx === index;
              return (
                <li key={look.href} role="none">
                  <a
                    href={look.href}
                    role="menuitem"
                    aria-current={isActive ? 'page' : undefined}
                    tabIndex={0}
                    onMouseEnter={() => setHoverIdx(index)}
                    onMouseLeave={() => setHoverIdx(null)}
                    onFocus={() => setActiveIdx(index)}
                    onClick={(e) => {
                      e.preventDefault();
                      setActiveIdx(index);
                    }}
                    className="group relative block px-5 py-5 border backdrop-blur-md transition-all duration-300 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8b2635]"
                    style={{
                      backgroundColor: isActive
                        ? 'rgba(139, 38, 53, 0.92)'
                        : 'rgba(246, 241, 231, 0.86)',
                      borderColor: isActive || isHover ? '#8b2635' : 'rgba(216, 201, 179, 0.95)',
                      color: isActive ? '#f6f1e7' : '#1a1414',
                    }}
                  >
                    <div className="flex items-center justify-between text-[11px] font-mono tracking-[0.2em] uppercase">
                      <span className={isActive ? 'text-[#f6f1e7]/80' : 'text-[#8b2635]'}>
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <span className={isActive ? 'text-[#f6f1e7]/75' : 'text-[#6b5454]'}>
                        {look.designer}
                      </span>
                    </div>
                    <span className="mt-3 block text-xl font-serif font-semibold tracking-tight leading-snug">
                      {look.name}
                    </span>
                    <span
                      className="mt-3 block h-[1px] w-full transition-transform duration-300 origin-left"
                      style={{
                        backgroundColor: isActive ? '#f6f1e7' : '#8b2635',
                        transform: isActive || isHover ? 'scaleX(1)' : 'scaleX(0.25)',
                      }}
                      aria-hidden="true"
                    />
                  </a>
                </li>
              );
            })}
          </ul>

          <div className="mt-7 mx-auto max-w-2xl bg-[#f6f1e7]/88 backdrop-blur-md border border-[#8b2635]/30 px-6 py-4 text-center">
            <span className="font-mono text-[11px] tracking-[0.22em] uppercase text-[#8b2635]">
              {activeLook.designer} · Silhouette Study
            </span>
            <p className="mt-1.5 font-serif text-sm sm:text-base text-[#2b2020]">
              {LOOK_NOTES[activeIdx % LOOK_NOTES.length]}
            </p>
          </div>
        </nav>

        <footer className="pointer-events-auto flex flex-wrap items-center justify-between gap-4 border-t border-[#d8c9b3] pt-5 font-mono text-xs text-[#6b5454] tracking-widest uppercase">
          <span>Editorial Bone · Burgundy</span>
          <span>
            {reducedMotion ? 'Motion reduced · Static runway' : 'GLSL Fresnel Runway · ARIA Navigable'}
          </span>
        </footer>
      </div>
      </section>
    </div>
  );
}

export default COMP_033_HighFashionEditorialNav;
