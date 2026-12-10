import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

/**
 * COMP-035 GenerativeProceduralNav
 *
 * Spatial navigation world in Botanical Deep Green (#0b1712 / #8fd694).
 * High-subdivision procedural cellular growth GLSL shader with true transformed
 * surface normals, cursor-reactive organic folds, and bioluminescent mint Fresnel.
 *
 * Full keyboard ARIA navigation, prefers-reduced-motion support, clean 390px
 * mobile responsiveness. Mounts instantly at frame 0 — zero required props.
 */

interface COMP_035_Props {
  className?: string;
  species?: Array<{ name: string; genus: string; href: string }>;
}

// <----INSERT YOUR NAV LINKS----->
const DEFAULT_SPECIES: NonNullable<COMP_035_Props['species']> = [
  { name: 'Silva Aurea', genus: 'Verdantia', href: '/species/silva-aurea' },
  { name: 'Folium Viride', genus: 'Botanicus', href: '/species/folium-viride' },
  { name: 'Ramosa Lux', genus: 'Lumenflora', href: '/species/ramosa-lux' },
  { name: 'Sylva Profunda', genus: 'Abyssiflora', href: '/species/sylva-profunda' },
];

// <----INSERT YOUR TYPOGRAPHY / COPY----->
const SPECIMEN_NOTES = [
  'Golden-veined canopy spore exhibiting slow radial membrane oscillation.',
  'High-chlorophyll cellular cluster modulated by ambient pointer currents.',
  'Bioluminescent node structure radiating mint Fresnel highlights along ridges.',
  'Deep-forest bryophyte colony maintaining calm harmonic organic geometry.',
];

// <----INSERT YOUR NAV LINKS----->
export function COMP_035_GenerativeProceduralNav({
  className = '',
  species = DEFAULT_SPECIES,
}: COMP_035_Props) {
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
    const nextIdx = Math.min(species.length - 1, Math.floor(scrollProgress * species.length));
    setActiveIdx(nextIdx);
    const angle = scrollProgress * Math.PI * 2;
    scrollTargetRef.current = {
      x: 0.5 + Math.cos(angle) * 0.36,
      y: 0.5 + Math.sin(angle * 0.85) * 0.28,
    };
  }, [isScrollMode, scrollProgress, species.length]);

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
    const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 100);
    camera.position.set(0, 0, 7.2);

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
    const cellMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 1.0 },
        uMouse: { value: new THREE.Vector2(0.5, 0.5) },
        uSpecies: { value: 0 },
        uColorDeep: { value: new THREE.Color('#0d2418') },
        uColorLeaf: { value: new THREE.Color('#1f5133') },
        uColorMint: { value: new THREE.Color('#8fd694') },
      },
      vertexShader: `
        uniform float uTime;
        uniform vec2 uMouse;
        uniform float uSpecies;
        varying vec3 vNormal;
        varying vec2 vUv;
        varying float vRidge;

        float cellularField(vec3 p, float t, vec2 m, float sp) {
          float freq = 2.6 + sp * 0.45;
          float f1 = sin(p.x * freq + t * 0.9 + m.x * 2.0) * cos(p.y * freq - t * 0.7 + m.y * 2.0);
          float f2 = sin(p.z * (freq + 1.2) + t * 1.1) * cos((p.x + p.y) * 1.8 - t * 0.6);
          return f1 * 0.22 + f2 * 0.14;
        }

        void main() {
          vUv = uv;
          vec3 n = normalize(normal);
          float d0 = cellularField(position, uTime, uMouse, uSpecies);
          float eps = 0.06;
          float dx = cellularField(position + vec3(eps, 0.0, 0.0), uTime, uMouse, uSpecies) - d0;
          float dy = cellularField(position + vec3(0.0, eps, 0.0), uTime, uMouse, uSpecies) - d0;
          float dz = cellularField(position + vec3(0.0, 0.0, eps), uTime, uMouse, uSpecies) - d0;

          vec3 pos = position + n * d0;
          vec3 perturbed = normalize(n - vec3(dx, dy, dz) * 1.8);
          vNormal = normalize(normalMatrix * perturbed);
          vRidge = clamp(d0 * 2.2 + 0.5, 0.0, 1.0);

          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uColorDeep;
        uniform vec3 uColorLeaf;
        uniform vec3 uColorMint;
        varying vec3 vNormal;
        varying vec2 vUv;
        varying float vRidge;

        void main() {
          vec3 n = length(vNormal) > 0.0 ? normalize(vNormal) : vec3(0.0, 0.0, 1.0);
          float fresnel = pow(max(0.0001, 1.0 - max(0.04, dot(n, vec3(0.0, 0.0, 1.0)))), 2.3);
          float key = max(0.0, dot(n, normalize(vec3(0.4, 0.6, 0.8))));

          vec3 col = mix(uColorDeep, uColorLeaf, vRidge * 0.75 + key * 0.35);
          col = mix(col, uColorMint, fresnel * 0.78 + pow(max(0.0001, vRidge), 2.2) * 0.28);

          float vein = smoothstep(0.58, 0.78, vRidge) * 0.2;
          col += uColorMint * vein;

          float grain = fract(sin(dot(vUv * 40.0, vec2(12.9898, 78.233))) * 43758.5453) * 2.0 - 1.0;
          col += grain * 0.02;

          gl_FragColor = vec4(col, 0.86);
        }
      `,
      transparent: true,
      side: THREE.FrontSide,
    });

    // <----3D-DESIGN OF YOUR CHOICE----->
    const cellGeo = new THREE.IcosahedronGeometry(2.15, 5);
    const cells = new THREE.Mesh(cellGeo, cellMaterial);
    scene.add(cells);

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

    let speciesSmooth = activeIdxRef.current;

    renderOnceRef.current = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      speciesSmooth = activeIdxRef.current;
      cellMaterial.uniforms.uSpecies.value = speciesSmooth;
      renderer.render(scene, camera);
    };

    if (reducedMotionRef.current) {
      renderOnceRef.current();
    } else {
      const animate = (now: number) => {
        if (disposed || renderer.getContext().isContextLost()) return;
        const t = now * 0.001;
        if (isScrollModeRef.current) {
          targetPointer.set(scrollTargetRef.current.x, scrollTargetRef.current.y);
        }
        pointer.lerp(targetPointer, 0.08);
        speciesSmooth += (activeIdxRef.current - speciesSmooth) * 0.07;

        cellMaterial.uniforms.uTime.value = t;
        cellMaterial.uniforms.uMouse.value.copy(pointer);
        cellMaterial.uniforms.uSpecies.value = speciesSmooth;

        const dx = pointer.x - 0.5;
        const dy = pointer.y - 0.5;
        cells.rotation.x = 0.25 + dy * 0.65 + Math.sin(t * 0.25) * 0.15;
        cells.rotation.y = t * 0.18 + dx * 0.85;
        cells.position.set(dx * 0.45, dy * 0.35, 0);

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
      scene.remove(cells);
      cellGeo.dispose();
      cellMaterial.dispose();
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
        setActiveIdx((i) => (i + 1) % species.length);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIdx((i) => (i - 1 + species.length) % species.length);
      } else if (e.key === 'Escape') {
        const active = document.activeElement as HTMLElement | null;
        if (active && containerRef.current?.contains(active)) active.blur();
      }
    },
    [species.length],
  );

  const activeSpecies = species[activeIdx] ?? species[0];

  return (
    <div
      ref={scrollWrapRef}
      className={isScrollMode ? 'relative min-h-[250vh] w-full overflow-x-clip bg-[#0b1712]' : 'relative w-full'}
    >
      <section
        ref={containerRef}
        onKeyDown={handleKeyDown}
        aria-label="Generative procedural navigation"
        className={`${
          isScrollMode ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px]' : 'relative min-h-screen'
        } w-full overflow-hidden bg-[#0b1712] text-[#e6f3ea] flex flex-col justify-between ${className}`}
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
        <header className="pointer-events-auto flex flex-wrap items-end justify-between gap-4 border-b border-[#8fd694]/20 pb-6">
          <div>
            <span className="inline-block mb-2 px-3 py-1 rounded-full border border-[#8fd694]/35 bg-[#0b1712]/75 font-mono text-[11px] tracking-[0.22em] uppercase text-[#8fd694]">
              Botanical Specimen Index
            </span>
            <h1
              className="text-[clamp(2.1rem,5vw,3.5rem)] font-serif font-bold tracking-tight text-[#8fd694] leading-none"
              style={{ letterSpacing: '-0.025em' }}
            >
              Generative<span className="text-[#e6f3ea]"> Flora</span>
            </h1>
          </div>
          <span className="font-mono text-xs tracking-[0.18em] uppercase text-[#8fd694]">
            GENUS // {activeSpecies.genus.toUpperCase()}
          </span>
        </header>

        <nav aria-label="Botanical species" className="my-auto py-8 pointer-events-auto">
          <ul
            role="menubar"
            aria-orientation="horizontal"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
          >
            {species.map((spec, index) => {
              const isActive = activeIdx === index;
              return (
                <li key={spec.href} role="none">
                  <a
                    href={spec.href}
                    role="menuitem"
                    aria-current={isActive ? 'page' : undefined}
                    tabIndex={0}
                    onFocus={() => setActiveIdx(index)}
                    onClick={(e) => {
                      e.preventDefault();
                      setActiveIdx(index);
                    }}
                    className="block px-5 py-5 rounded-xl border backdrop-blur-md transition-all duration-300 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8fd694]"
                    style={{
                      backgroundColor: isActive
                        ? 'rgba(143, 214, 148, 0.18)'
                        : 'rgba(11, 23, 18, 0.78)',
                      borderColor: isActive ? '#8fd694' : 'rgba(143, 214, 148, 0.24)',
                      color: '#e6f3ea',
                    }}
                  >
                    <div className="flex items-center justify-between text-[11px] font-mono tracking-[0.2em] uppercase text-[#8fd694]">
                      <span>{String(index + 1).padStart(2, '0')}</span>
                      <span>{spec.genus}</span>
                    </div>
                    <span className="mt-2.5 block text-xl font-serif font-semibold tracking-tight">
                      {spec.name}
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>

          <div className="mt-7 mx-auto max-w-2xl rounded-xl bg-[#0b1712]/82 backdrop-blur-md border border-[#8fd694]/30 px-6 py-4 text-center">
            <p className="text-sm sm:text-base text-[#d5ebd9]">
              {SPECIMEN_NOTES[activeIdx % SPECIMEN_NOTES.length]}
            </p>
          </div>
        </nav>

        <footer className="pointer-events-auto flex flex-wrap items-center justify-between gap-4 border-t border-[#8fd694]/20 pt-5 font-mono text-xs text-[#8fd694]/85 tracking-widest uppercase">
          <span>Botanical Deep Green · Verdant Mint</span>
          <span>
            {reducedMotion ? 'Motion reduced · Static specimen' : 'GLSL Cellular Growth · ARIA Navigable'}
          </span>
        </footer>
      </div>
      </section>
    </div>
  );
}

export default COMP_035_GenerativeProceduralNav;
