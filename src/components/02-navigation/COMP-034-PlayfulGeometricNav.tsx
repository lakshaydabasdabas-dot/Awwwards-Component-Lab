import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

/**
 * COMP-034 PlayfulGeometricNav
 *
 * Spatial navigation world in Bauhaus Cream / Cobalt (#fffdf7 / #2563eb).
 * Six perimeter-framed geometric primitives with transformed GLSL normals
 * and directional Bauhaus Fresnel shading orbit cleanly around the typography
 * and respond to pointer motion and keyboard section selection.
 *
 * Full keyboard ARIA navigation, prefers-reduced-motion support, clean 390px
 * mobile responsiveness. Mounts instantly at frame 0 — zero required props.
 */

interface COMP_034_Props {
  className?: string;
  sections?: Array<{ title: string; hint: string; href: string }>;
}

// <----INSERT YOUR NAV LINKS----->
const DEFAULT_SECTIONS: NonNullable<COMP_034_Props['sections']> = [
  { title: 'Form', hint: 'Pure geometry', href: '/form' },
  { title: 'Color', hint: 'Cobalt field', href: '/color' },
  { title: 'Space', hint: 'Orbiting volumes', href: '/space' },
  { title: 'Motion', hint: 'Kinetic play', href: '/motion' },
];

// <----INSERT YOUR NAV LINKS----->
const ANCHOR_COORDS: Array<[number, number, number]> = [
  [-5.6, 2.35, -0.4],
  [5.4, 2.35, 0.3],
  [-5.9, -0.35, 0.4],
  [5.8, -0.35, -0.2],
  [-4.9, -2.55, 0.2],
  [5.1, -2.45, 0.5],
];

// <----INSERT YOUR NAV LINKS----->
export function COMP_034_PlayfulGeometricNav({
  className = '',
  sections = DEFAULT_SECTIONS,
}: COMP_034_Props) {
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
    const nextIdx = Math.min(sections.length - 1, Math.floor(scrollProgress * sections.length));
    setActiveIdx(nextIdx);
    const angle = scrollProgress * Math.PI * 2;
    scrollTargetRef.current = {
      x: 0.5 + Math.cos(angle) * 0.38,
      y: 0.5 + Math.sin(angle * 0.9) * 0.3,
    };
  }, [isScrollMode, scrollProgress, sections.length]);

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
    camera.position.set(0, 0, 15.2);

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
    const primMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uMouse: { value: new THREE.Vector2(0.5, 0.5) },
        uColorLight: { value: new THREE.Color('#dbeafe') },
        uColorCobalt: { value: new THREE.Color('#2563eb') },
        uColorDeep: { value: new THREE.Color('#1e3a8a') },
        uPulse: { value: 1.0 },
      },
      vertexShader: `
        uniform float uTime;
        uniform float uPulse;
        varying vec3 vNormal;
        varying vec2 vUv;
        varying float vPulse;

        void main() {
          vUv = uv;
          vec3 pos = position;
          float pulse = 1.0 + sin(uTime * 2.4 + pos.x * 1.4 + pos.y * 1.2) * 0.06 * uPulse;
          pos *= pulse;
          vPulse = pulse;
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uColorLight;
        uniform vec3 uColorCobalt;
        uniform vec3 uColorDeep;
        varying vec3 vNormal;
        varying vec2 vUv;
        varying float vPulse;

        void main() {
          vec3 n = length(vNormal) > 0.0 ? normalize(vNormal) : vec3(0.0, 0.0, 1.0);
          vec3 keyDir = normalize(vec3(0.45, 0.65, 0.85));
          float diff = max(0.0, dot(n, keyDir));
          float fresnel = pow(max(0.0001, 1.0 - max(0.05, dot(n, vec3(0.0, 0.0, 1.0)))), 2.6);

          vec3 col = mix(uColorDeep, uColorCobalt, diff * 0.85 + 0.15);
          col = mix(col, uColorLight, fresnel * 0.65 + pow(max(0.0001, diff), 4.0) * 0.25);
          col += (vPulse - 1.0) * 0.45 * uColorLight;

          gl_FragColor = vec4(col, 0.94);
        }
      `,
      transparent: true,
      side: THREE.DoubleSide,
    });

    const geometries: THREE.BufferGeometry[] = [
      // <----3D-DESIGN OF YOUR CHOICE----->
      new THREE.BoxGeometry(1.35, 1.35, 1.35),
      new THREE.SphereGeometry(0.95, 32, 32),
      new THREE.IcosahedronGeometry(1.05, 0),
      new THREE.OctahedronGeometry(1.0, 0),
      new THREE.TorusKnotGeometry(0.68, 0.24, 64, 16),
      new THREE.ConeGeometry(0.95, 1.65, 16),
    ];

    const primitives: Array<{
      mesh: THREE.Mesh;
      basePos: THREE.Vector3;
      baseRot: THREE.Euler;
      index: number;
    }> = [];

    // <----3D-DESIGN OF YOUR CHOICE----->
    const group = new THREE.Group();
    geometries.forEach((geo, i) => {
      const prim = new THREE.Mesh(geo, primMaterial);
      const [bx, by, bz] = ANCHOR_COORDS[i];
      prim.position.set(bx, by, bz);
      prim.rotation.set(0.35 + i * 0.4, 0.25 + i * 0.55, 0.15 * i);
      primitives.push({
        mesh: prim,
        basePos: prim.position.clone(),
        baseRot: prim.rotation.clone(),
        index: i,
      });
      group.add(prim);
    });
    scene.add(group);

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

    const updatePrimitives = (t: number) => {
      const dx = pointer.x - 0.5;
      const dy = pointer.y - 0.5;
      const focus = activeIdxRef.current;

      for (let i = 0; i < primitives.length; i++) {
        const p = primitives[i];
        const phase = t * 0.65 + (i / primitives.length) * Math.PI * 2;
        const isFocused = i % sections.length === focus;
        const scale = isFocused ? 1.16 : 0.96;

        p.mesh.position.x = p.basePos.x + Math.cos(phase) * 0.35 + dx * 0.9;
        p.mesh.position.y = p.basePos.y + Math.sin(phase) * 0.32 + dy * 0.9;
        p.mesh.position.z = p.basePos.z + (isFocused ? 0.85 : 0) + Math.sin(t + i) * 0.25;
        p.mesh.rotation.x = p.baseRot.x + t * 0.35 + dy * 0.6;
        p.mesh.rotation.y = p.baseRot.y + t * 0.45 + dx * 0.6;
        p.mesh.scale.setScalar(scale);
      }
    };

    renderOnceRef.current = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      updatePrimitives(0.8);
      renderer.render(scene, camera);
    };

    if (reducedMotionRef.current) {
      updatePrimitives(0.8);
      if (!renderer.getContext().isContextLost()) {
        renderer.render(scene, camera);
      }
    } else {
      const animate = (now: number) => {
        if (disposed || renderer.getContext().isContextLost()) return;
        const t = now * 0.001;
        if (isScrollModeRef.current) {
          targetPointer.set(scrollTargetRef.current.x, scrollTargetRef.current.y);
        }
        pointer.lerp(targetPointer, 0.09);
        primMaterial.uniforms.uTime.value = t;
        primMaterial.uniforms.uMouse.value.copy(pointer);
        updatePrimitives(t);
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
      geometries.forEach((g) => g.dispose());
      primMaterial.dispose();
      renderer.dispose();
    };
  }, [sections.length, reducedMotion]);

  useEffect(() => {
    if (reducedMotion) {
      renderOnceRef.current?.();
    }
  }, [activeIdx, reducedMotion]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIdx((i) => (i + 1) % sections.length);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIdx((i) => (i - 1 + sections.length) % sections.length);
      } else if (e.key === 'Escape') {
        const active = document.activeElement as HTMLElement | null;
        if (active && containerRef.current?.contains(active)) active.blur();
      }
    },
    [sections.length],
  );

  const activeSection = sections[activeIdx] ?? sections[0];

  return (
    <div
      ref={scrollWrapRef}
      className={isScrollMode ? 'relative min-h-[250vh] w-full overflow-x-clip bg-[#fffdf7]' : 'relative w-full'}
    >
      <section
        ref={containerRef}
        onKeyDown={handleKeyDown}
        aria-label="Playful geometric navigation"
        className={`${
          isScrollMode ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px]' : 'relative min-h-screen'
        } w-full overflow-hidden bg-[#fffdf7] text-[#1a1a2e] flex flex-col justify-between ${className}`}
      >
      {/* Direct canvas at z-0 without pointer-events-none so pointermove & elementsFromPoint work */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 z-0 w-full h-full block"
        aria-hidden="true"
      />

      <div
        className={`relative z-10 mx-auto max-w-4xl w-full flex-1 flex flex-col justify-between px-6 md:px-10 pointer-events-none ${
          isScrollMode ? 'py-6 md:py-8' : 'py-10 md:py-14'
        }`}
      >
        <header className="pointer-events-auto flex flex-wrap items-end justify-between gap-4 border-b-2 border-[#1a1a2e] pb-5 bg-[#fffdf7]/82 backdrop-blur-sm px-5 py-4">
          <div>
            <span className="inline-block px-2.5 py-0.5 bg-[#2563eb] text-[#fffdf7] font-mono text-[11px] font-bold tracking-[0.2em] uppercase">
              Bauhaus Kinetic System
            </span>
            <h1
              className="mt-2 text-[clamp(2rem,4.6vw,3.35rem)] font-bold tracking-tight text-[#2563eb] leading-none"
              style={{ letterSpacing: '-0.025em' }}
            >
              Geometric<span className="text-[#1a1a2e]"> Playground</span>
            </h1>
          </div>
          <span className="font-mono text-xs font-bold tracking-[0.18em] uppercase text-[#1a1a2e]">
            0{activeIdx + 1} // {activeSection.title.toUpperCase()}
          </span>
        </header>

        <nav aria-label="Geometric sections" className="my-auto py-8 pointer-events-auto">
          <ul
            role="menubar"
            aria-orientation="horizontal"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
          >
            {sections.map((section, index) => {
              const isActive = activeIdx === index;
              return (
                <li key={section.href} role="none">
                  <a
                    href={section.href}
                    role="menuitem"
                    aria-current={isActive ? 'page' : undefined}
                    tabIndex={0}
                    onFocus={() => setActiveIdx(index)}
                    onClick={(e) => {
                      e.preventDefault();
                      setActiveIdx(index);
                    }}
                    className="block px-5 py-4 border-2 transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb]"
                    style={{
                      backgroundColor: isActive ? '#2563eb' : 'rgba(255, 253, 247, 0.9)',
                      borderColor: '#1a1a2e',
                      color: isActive ? '#fffdf7' : '#1a1a2e',
                      boxShadow: isActive ? '4px 4px 0px #1a1a2e' : '3px 3px 0px rgba(37, 99, 235, 0.35)',
                    }}
                  >
                    <span
                      className="block font-mono text-[11px] font-bold tracking-widest uppercase"
                      style={{ color: isActive ? '#dbeafe' : '#2563eb' }}
                    >
                      0{index + 1} · MODULE
                    </span>
                    <span className="mt-1.5 block text-xl font-bold tracking-tight">
                      {section.title}
                    </span>
                    <span
                      className="mt-1 block text-xs font-medium tracking-wide"
                      style={{ color: isActive ? 'rgba(255,253,247,0.88)' : '#5a5a7a' }}
                    >
                      {section.hint}
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>

        <footer className="pointer-events-auto flex flex-wrap items-center justify-between gap-4 border-t-2 border-[#1a1a2e] bg-[#fffdf7]/86 backdrop-blur-sm px-5 py-4 font-mono text-xs text-[#4a4a68] tracking-widest uppercase font-semibold">
          <span>Bauhaus Cream · Cobalt</span>
          <span>
            {reducedMotion ? 'Motion reduced · Static primitives' : 'GLSL Kinetic Primitives · ARIA Navigable'}
          </span>
        </footer>
      </div>
      </section>
    </div>
  );
}

export default COMP_034_PlayfulGeometricNav;
