import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

/**
 * COMP-031 ArchitecturalInterfaceNav
 *
 * Spatial navigation world in Obsidian Indigo / Mercury (#06070a / #6366f1).
 * Floating brutalist slabs with custom GLSL vertex displacement, iridescent
 * Fresnel shading, and hairline wireframe blueprints. Full keyboard ARIA,
 * prefers-reduced-motion support, and 390px mobile responsiveness.
 */

interface COMP_031_Props {
  className?: string;
  items?: Array<{ label: string; href: string }>;
}

// <----INSERT YOUR NAV LINKS----->
const DEFAULT_ITEMS: NonNullable<COMP_031_Props['items']> = [
  { label: 'Studio', href: '/studio' },
  { label: 'Projects', href: '/projects' },
  { label: 'Library', href: '/library' },
  { label: 'Archive', href: '/archive' },
  { label: 'Contact', href: '/contact' },
];

// <----INSERT YOUR NAV LINKS----->
const ARCH_NOTES = [
  'SPATIAL PRACTICE & MONOLITH RESEARCH',
  'STRUCTURAL INTERACTIVE SYSTEMS INDEX',
  'SHADER ARCHIVES & WIREFRAME STUDIES',
  'CHRONOLOGICAL CATALOG 2018—2025',
  'ARCHITECTURAL COMMISSION BRIEFINGS',
];

// <----INSERT YOUR NAV LINKS----->
export function COMP_031_ArchitecturalInterfaceNav({
  className = '',
  items = DEFAULT_ITEMS,
}: COMP_031_Props) {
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
  const hoverIdxRef = useRef(hoverIdx);
  hoverIdxRef.current = hoverIdx;

  useEffect(() => {
    isScrollModeRef.current = isScrollMode;
    if (!isScrollMode) return;
    const nextIdx = Math.min(items.length - 1, Math.floor(scrollProgress * items.length));
    setActiveIdx(nextIdx);
    const angle = scrollProgress * Math.PI * 2;
    scrollTargetRef.current = {
      x: 0.5 + Math.cos(angle) * 0.36,
      y: 0.5 + Math.sin(angle * 0.85) * 0.28,
    };
  }, [isScrollMode, scrollProgress, items.length]);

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
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 0, 11.5);

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);

    // <----INSERT YOUR CARD DESIGN----->
    const slabMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uMouse: { value: new THREE.Vector2(0.5, 0.5) },
        uColorA: { value: new THREE.Color('#0a0d1a') },
        uColorB: { value: new THREE.Color('#6366f1') },
        uDisplace: { value: 0.14 },
        uFresnel: { value: 2.2 },
      },
      vertexShader: `
        uniform float uTime;
        uniform vec2 uMouse;
        uniform float uDisplace;
        varying vec3 vNormal;
        varying vec2 vUv;
        varying float vDisp;
        void main() {
          vUv = uv;
          vNormal = normalize(normalMatrix * normal);
          vec3 pos = position;
          float wave = sin(pos.x * 2.0 + uTime * 1.3) * cos(pos.y * 2.0 + uTime * 1.1) * 0.32;
          float ripple = (uMouse.x - 0.5) * pos.y * 0.28 + (uMouse.y - 0.5) * pos.x * 0.28;
          pos.z += (wave + ripple) * uDisplace;
          vDisp = clamp(abs(wave + ripple), 0.0, 1.0);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uColorA;
        uniform vec3 uColorB;
        uniform float uFresnel;
        varying vec3 vNormal;
        varying vec2 vUv;
        varying float vDisp;
        void main() {
          vec3 n = length(vNormal) > 0.0 ? normalize(vNormal) : vec3(0.0, 0.0, 1.0);
          float fresnel = pow(max(0.0001, 1.0 - max(0.05, dot(n, vec3(0.0, 0.0, 1.0)))), uFresnel);
          vec3 base = mix(uColorA, uColorB, vUv.y * 0.45 + vDisp * 0.35);
          vec3 iridescent = mix(base, uColorB, fresnel * 0.65);
          float grain = fract(sin(dot(vUv, vec2(12.9898, 78.233))) * 43758.5453) * 2.0 - 1.0;
          iridescent += grain * 0.025;
          gl_FragColor = vec4(iridescent, 0.9);
        }
      `,
      transparent: true,
      side: THREE.DoubleSide,
    });

    // <----3D-DESIGN OF YOUR CHOICE----->
    const wireMaterial = new THREE.LineBasicMaterial({
      color: 0x818cf8,
      transparent: true,
      opacity: 0.38,
    });

    const slabCount = 9;
    const geometries: THREE.BufferGeometry[] = [];
    const slabs: Array<{
      mesh: THREE.Mesh;
      baseX: number;
      baseY: number;
      baseZ: number;
      index: number;
    }> = [];

    // <----INSERT YOUR CARD DESIGN----->
    const slabGeo = new THREE.BoxGeometry(2.35, 1.55, 0.06, 12, 8, 1);
    // <----3D-DESIGN OF YOUR CHOICE----->
    const edgeGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(2.35, 1.55, 0.06));
    geometries.push(slabGeo, edgeGeo);

    for (let i = 0; i < slabCount; i++) {
      // <----INSERT YOUR CARD DESIGN----->
      const slab = new THREE.Mesh(slabGeo, slabMaterial);
      // <----3D-DESIGN OF YOUR CHOICE----->
      const wire = new THREE.LineSegments(edgeGeo, wireMaterial);
      slab.add(wire);

      const row = Math.floor(i / 3);
      const col = i % 3;
      const bx = (col - 1) * 3.15;
      const by = (row - 1) * 2.45;
      const bz = (i % 3) * 0.25 - 0.5;
      slab.position.set(bx, by, bz);
      slab.rotation.set(Math.sin(i) * 0.1, Math.cos(i) * 0.08, 0);
      slabs.push({ mesh: slab, baseX: bx, baseY: by, baseZ: bz, index: i });
      scene.add(slab);
    }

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

    if (reducedMotion) {
      if (!renderer.getContext().isContextLost()) {
        renderer.render(scene, camera);
      }
      return () => {
        disposed = true;
        ro?.disconnect();
        window.removeEventListener('resize', onResize);
        container.removeEventListener('pointermove', onPointerMove);
        geometries.forEach((g) => g.dispose());
        slabMaterial.dispose();
        wireMaterial.dispose();
        renderer.dispose();
      };
    }

    const animate = (now: number) => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const t = now * 0.001;
      if (isScrollModeRef.current) {
        targetPointer.set(scrollTargetRef.current.x, scrollTargetRef.current.y);
      }
      pointer.lerp(targetPointer, 0.1);
      slabMaterial.uniforms.uTime.value = t;
      slabMaterial.uniforms.uMouse.value.copy(pointer);

      const dx = pointer.x - 0.5;
      const dy = pointer.y - 0.5;
      const focus = hoverIdxRef.current ?? activeIdxRef.current;

      for (let i = 0; i < slabs.length; i++) {
        const s = slabs[i];
        const isHighlighted = i % items.length === focus;
        s.mesh.position.x = s.baseX + dx * 0.35;
        s.mesh.position.y = s.baseY + Math.sin(t * 0.9 + s.index) * 0.14 + dy * 0.35;
        s.mesh.position.z = s.baseZ + (isHighlighted ? 0.65 : 0);
        s.mesh.rotation.y = Math.cos(s.index) * 0.08 + dx * 0.35;
        s.mesh.rotation.x = Math.sin(s.index) * 0.1 - dy * 0.25;
      }

      renderer.render(scene, camera);
      rafRef.current = requestAnimationFrame(animate);
    };
    rafRef.current = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafRef.current);
      ro?.disconnect();
      window.removeEventListener('resize', onResize);
      container.removeEventListener('pointermove', onPointerMove);
      geometries.forEach((g) => g.dispose());
      slabMaterial.dispose();
      wireMaterial.dispose();
      renderer.dispose();
    };
  }, [items.length, reducedMotion]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIdx((i) => (i + 1) % items.length);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIdx((i) => (i - 1 + items.length) % items.length);
      } else if (e.key === 'Escape') {
        const active = document.activeElement as HTMLElement | null;
        if (active && containerRef.current?.contains(active)) active.blur();
      }
    },
    [items.length],
  );

  const activeItem = items[activeIdx] ?? items[0];

  return (
    <div
      ref={scrollWrapRef}
      className={isScrollMode ? 'relative min-h-[250vh] w-full overflow-x-clip bg-[#06070a]' : 'relative w-full'}
    >
      <section
        ref={containerRef}
        onKeyDown={handleKeyDown}
        aria-label="Architectural interface navigation"
        className={`${
          isScrollMode ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px]' : 'relative min-h-screen'
        } w-full overflow-hidden bg-[#06070a] text-[#e8eaf2] flex flex-col justify-between ${className}`}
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
        <header className="pointer-events-auto flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-6">
          <div>
            <h1 className="text-[clamp(2rem,4.5vw,3.4rem)] font-bold tracking-tight text-[#818CF8] leading-none">
              Studio<span className="text-[#e8eaf2]"> Navigation</span>
            </h1>
            <p className="mt-2.5 text-xs sm:text-sm text-[#A5B4FC] tracking-[0.22em] uppercase font-medium">
              Spatial architectural interface
            </p>
          </div>
          <span className="font-mono text-xs tracking-[0.2em] uppercase text-[#818CF8]">
            SLAB 0{activeIdx + 1} // {activeItem.label.toUpperCase()}
          </span>
        </header>

        <nav aria-label="Main architectural menu" className="my-auto py-8 pointer-events-auto">
          <ul
            role="menubar"
            aria-orientation="horizontal"
            className="flex flex-wrap items-center justify-center gap-4 sm:gap-6"
          >
            {items.map((item, index) => {
              const isActive = activeIdx === index;
              const isHover = hoverIdx === index;
              return (
                <li key={item.href} role="none">
                  <a
                    href={item.href}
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
                    className="group relative inline-flex items-center gap-3 px-6 py-3.5 border backdrop-blur-md transition-all duration-300 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#818CF8]"
                    style={{
                      backgroundColor: isActive ? 'rgba(99, 102, 241, 0.24)' : 'rgba(6, 7, 10, 0.72)',
                      borderColor: isActive || isHover ? '#818CF8' : 'rgba(255, 255, 255, 0.14)',
                      color: isActive || isHover ? '#FFFFFF' : '#CBD5E1',
                    }}
                  >
                    <span className="font-mono text-[11px] text-[#818CF8]">{`0${index + 1}`}</span>
                    <span className="text-[clamp(0.95rem,1.6vw,1.2rem)] font-semibold tracking-tight">
                      {item.label}
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>

          <div className="mt-8 mx-auto max-w-xl text-center bg-[#06070a]/75 backdrop-blur-md border border-[#6366f1]/30 px-6 py-4">
            <p className="font-mono text-xs tracking-[0.18em] uppercase text-[#C7D2FE]">
              {ARCH_NOTES[activeIdx % ARCH_NOTES.length]}
            </p>
          </div>
        </nav>

        <footer className="pointer-events-auto flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5 font-mono text-xs text-[#94A3B8] tracking-wider uppercase">
          <span>Obsidian Indigo · Mercury</span>
          <span>
            {reducedMotion ? 'Motion reduced · Static slabs' : 'Keyboard navigable · ARIA'}
          </span>
        </footer>
      </div>
      </section>
    </div>
  );
}

export default COMP_031_ArchitecturalInterfaceNav;
