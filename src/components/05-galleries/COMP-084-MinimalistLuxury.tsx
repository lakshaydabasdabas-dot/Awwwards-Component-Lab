import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useInteractionMode } from '../../lib/interaction/modeContext';

export interface COMP084Props {
  /** Accessible label for screen readers. */
  ariaLabel?: string;
  /** Number of luxury pieces in the gallery. */
  count?: number;
  /** Iridescent fresnel strength (0-1). */
  fresnel?: number;
  /** Volumetric grain intensity. */
  grain?: number;
  /** When true, respects prefers-reduced-motion (freezes grain/wave). */
  reducedMotion?: boolean;
}

const DEFAULT_COUNT = 6;

// <----INSERT YOUR GALLERY ITEMS----->
const PIECES = [
  { name: 'PIECE 01', desc: 'Quiet presence', material: 'Porcelain & Cobalt Rim' },
  { name: 'PIECE 02', desc: 'Essential form', material: 'Brushed Alabaster' },
  { name: 'PIECE 03', desc: 'Restrained gesture', material: 'Refractive Silk' },
  { name: 'PIECE 04', desc: 'Unadorned line', material: 'Architectural Vellum' },
  { name: 'PIECE 05', desc: 'Negative space', material: 'Satin Mineral Glass' },
  { name: 'PIECE 06', desc: 'Stillness', material: 'Iridescent Chalk' },
];

/**
 * COMP-084 — Minimalist Luxury
 * Palette: Bauhaus Cream (#FFFDF7) / Cobalt (#2563EB) / Ink (#16161A)
 *
 * A minimalist luxury gallery featuring iridescent fresnel GLSL shaders,
 * volumetric grain, magnetic spring choreography, variable-width clamp()
 * typography, full keyboard ARIA, and prefers-reduced-motion. Mounts at frame 0.
 */
// <----INSERT YOUR GALLERY ITEMS----->
export function COMP084_MinimalistLuxury({
  ariaLabel = 'Minimalist luxury gallery',
  count = DEFAULT_COUNT,
  fresnel = 0.9,
  grain = 0.02,
  reducedMotion = false,
}: COMP084Props): React.ReactElement {
  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';

  const scrollOuterRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number>(0);
  const timeRef = useRef(0);
  const mouseRef = useRef({ x: 0, y: 0 });
  const currentAngleRef = useRef(0);
  const targetIndexRef = useRef(0);
  const isScrollModeRef = useRef(isScrollMode);
  const scrollProgressRef = useRef(0);
  const scrollVelRef = useRef(0);
  const scrollTargetFloatRef = useRef(0);
  const useScrollTargetRef = useRef(false);
  const lastScrollIdxRef = useRef(-1);

  isScrollModeRef.current = isScrollMode;

  const visiblePieces = useMemo(
    () => PIECES.slice(0, Math.max(1, Math.min(count, PIECES.length))),
    [count],
  );
  const safeCount = visiblePieces.length;

  const [activeIndex, setActiveIndex] = useState(0);
  const [isReduced, setIsReduced] = useState(reducedMotion);
  const [scrollProgress, setScrollProgress] = useState(0);
  const fresnelRef = useRef(fresnel);
  const grainRef = useRef(grain);
  const reducedRef = useRef(isReduced);

  useEffect(() => {
    fresnelRef.current = fresnel;
  }, [fresnel]);

  useEffect(() => {
    grainRef.current = grain;
  }, [grain]);

  useEffect(() => {
    reducedRef.current = isReduced;
  }, [isReduced]);

  useEffect(() => {
    if (activeIndex >= safeCount) {
      targetIndexRef.current = 0;
      setActiveIndex(0);
    }
  }, [activeIndex, safeCount]);

  const goToIndex = useCallback(
    (index: number) => {
      const next = ((index % safeCount) + safeCount) % safeCount;
      useScrollTargetRef.current = false;
      targetIndexRef.current = next;
      setActiveIndex(next);
    },
    [safeCount],
  );

  const goNext = useCallback(() => goToIndex(targetIndexRef.current + 1), [goToIndex]);
  const goPrev = useCallback(() => goToIndex(targetIndexRef.current - 1), [goToIndex]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        goNext();
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        goPrev();
      } else if (e.key === 'Home') {
        e.preventDefault();
        goToIndex(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        goToIndex(safeCount - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [safeCount, goNext, goPrev, goToIndex]);

  // prefers-reduced-motion
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    setIsReduced(reducedMotion || mql.matches);
    const handler = () => setIsReduced(reducedMotion || mql.matches);
    mql.addEventListener('change', handler);
    return () => mql.removeEventListener('change', handler);
  }, [reducedMotion]);

  // Scroll choreography when Showcase Scroll mode is active
  useEffect(() => {
    if (!isScrollMode) {
      useScrollTargetRef.current = false;
      scrollProgressRef.current = 0;
      scrollVelRef.current = 0;
      scrollTargetFloatRef.current = 0;
      lastScrollIdxRef.current = -1;
      setScrollProgress(0);
      return undefined;
    }

    const outer = scrollOuterRef.current;
    if (!outer) return undefined;

    const findScrollAncestor = (el: HTMLElement): HTMLElement | null => {
      const marked = el.closest('[data-showcase-scroll-stage="true"]');
      if (marked instanceof HTMLElement) return marked;
      let p = el.parentElement;
      while (p && p !== document.body && p !== document.documentElement) {
        const oy = window.getComputedStyle(p).overflowY;
        if (oy === 'auto' || oy === 'scroll') return p;
        p = p.parentElement;
      }
      return null;
    };

    const scrollAncestor = findScrollAncestor(outer);
    let disposed = false;
    let rafSync = 0;
    let lastProgress = 0;
    let lastTime = performance.now();

    const adjustVel = (vel: number) => {
      if (reducedRef.current) {
        scrollVelRef.current = 0;
        return;
      }
      scrollVelRef.current = Math.max(-0.25, Math.min(0.25, scrollVelRef.current * 0.45 + vel * 0.55));
    };

    const applyProgress = (next: number, impulseVel?: number) => {
      if (disposed) return;
      const clamped = Math.min(1, Math.max(0, next));
      const now = performance.now();
      if (Math.abs(clamped - lastProgress) > 1e-5) {
        const dt = Math.max(8, now - lastTime);
        adjustVel(((clamped - lastProgress) / dt) * 16);
        lastProgress = clamped;
        lastTime = now;
        useScrollTargetRef.current = true;
      } else if (impulseVel) {
        adjustVel(impulseVel);
      }

      if (Math.abs(clamped - scrollProgressRef.current) >= 0.001 || clamped === 0 || clamped === 1) {
        scrollProgressRef.current = clamped;
        setScrollProgress(clamped);
      } else {
        scrollProgressRef.current = clamped;
      }

      const floatIdx = clamped * (safeCount - 1);
      scrollTargetFloatRef.current = floatIdx;
      const discreteIdx = Math.min(safeCount - 1, Math.max(0, Math.round(floatIdx)));
      if (discreteIdx !== lastScrollIdxRef.current) {
        lastScrollIdxRef.current = discreteIdx;
        targetIndexRef.current = discreteIdx;
        useScrollTargetRef.current = true;
        setActiveIndex(discreteIdx);
      }
    };

    const measure = () => {
      if (disposed) return;
      let next = 0;
      if (scrollAncestor) {
        const max = scrollAncestor.scrollHeight - scrollAncestor.clientHeight;
        if (max > 1) next = scrollAncestor.scrollTop / max;
      } else {
        const rect = outer.getBoundingClientRect();
        const span = rect.height - window.innerHeight;
        if (span > 1) {
          next = -rect.top / span;
        } else {
          const doc = document.documentElement;
          const docMax = doc.scrollHeight - window.innerHeight;
          next = docMax > 1 ? (window.scrollY || doc.scrollTop) / docMax : 0;
        }
      }
      applyProgress(next);
    };

    const scheduleMeasure = () => {
      if (disposed || rafSync) return;
      rafSync = requestAnimationFrame(() => {
        rafSync = 0;
        measure();
      });
    };

    const onWheel = (e: WheelEvent) => {
      const maxAncestor = scrollAncestor ? scrollAncestor.scrollHeight - scrollAncestor.clientHeight : 0;
      const docMax = document.documentElement.scrollHeight - window.innerHeight;
      if (maxAncestor <= 1 && docMax <= 1) {
        applyProgress(scrollProgressRef.current + e.deltaY * 0.0008, e.deltaY * 0.0008);
      } else {
        adjustVel(e.deltaY * 0.0003);
        scheduleMeasure();
      }
    };

    measure();
    scrollAncestor?.addEventListener('scroll', measure, { passive: true });
    window.addEventListener('scroll', measure, { passive: true });
    window.addEventListener('resize', scheduleMeasure, { passive: true });
    outer.addEventListener('wheel', onWheel, { passive: true });

    return () => {
      disposed = true;
      cancelAnimationFrame(rafSync);
      scrollAncestor?.removeEventListener('scroll', measure);
      window.removeEventListener('scroll', measure);
      window.removeEventListener('resize', scheduleMeasure);
      outer.removeEventListener('wheel', onWheel);
    };
  }, [isScrollMode, safeCount]);

  // Pointer tracking for fresnel specular response
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onMove = (e: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      mouseRef.current = {
        x: ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1,
        y: -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1,
      };
    };
    el.addEventListener('pointermove', onMove);
    return () => el.removeEventListener('pointermove', onMove);
  }, []);

  // Three.js iridescent fresnel + volumetric grain scene — mounts once at frame 0
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;

    let disposed = false;
    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const w0 = Math.max(1, el.clientWidth);
    const h0 = Math.max(1, el.clientHeight);
    const camera = new THREE.PerspectiveCamera(44, w0 / h0, 0.1, 100);
    camera.position.set(0, 0.08, 8.6);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(w0, h0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0xfffdf7, 1);
    renderer.domElement.className = 'absolute inset-0 w-full h-full block z-0 pointer-events-none';
    renderer.domElement.setAttribute('aria-hidden', 'true');
    el.appendChild(renderer.domElement);

    const vertexShader = `
      uniform float uTime;
      uniform vec2 uMouse;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vWorldNormal;
      void main() {
        vUv = uv;
        vNormal = normal;
        vec3 pos = position;
        float wave = sin(pos.x * 2.4 + uTime) * cos(pos.y * 2.1 - uTime * 0.7) * 0.08;
        pos += normal * wave;
        vec3 displacedN = normalize(normal + vec3(cos(pos.x * 2.4 + uTime) * 0.22, -sin(pos.y * 2.1 - uTime * 0.7) * 0.22, 0.0));
        vWorldNormal = normalize(normalMatrix * displacedN);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `;

    const fragmentShader = `
      uniform float uTime;
      uniform float uFresnel;
      uniform float uGrain;
      uniform float uActive;
      uniform vec2 uMouse;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vWorldNormal;
      void main() {
        vec3 cream = vec3(0.975, 0.965, 0.935);
        vec3 slate = vec3(0.84, 0.87, 0.94);
        vec3 cobalt = vec3(0.145, 0.388, 0.922);
        vec3 N = normalize(vWorldNormal);
        vec3 V = normalize(vec3(uMouse.x * 0.45, uMouse.y * 0.35, 1.0));
        float fresnelVal = pow(1.0 - max(0.0, dot(N, V)), 2.2);
        float sheen = pow(max(0.0, dot(N, normalize(vec3(0.5 + uMouse.x * 0.5, 0.7 + uMouse.y * 0.4, 0.8)))), 6.0);
        vec3 base = mix(cream, slate, 0.35 + vUv.y * 0.35);
        vec3 color = mix(base, cobalt, clamp(fresnelVal * uFresnel * (0.45 + uActive * 0.35), 0.0, 0.85));
        color += vec3(0.95, 0.97, 1.0) * sheen * 0.25;
        float noise = fract(sin(dot(vUv * 120.0 + uTime * 0.4, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
        color += noise * uGrain;
        float edge = step(vUv.x, 0.015) + step(0.985, vUv.x) + step(vUv.y, 0.012) + step(0.988, vUv.y);
        color = mix(color, cobalt, clamp(edge, 0.0, 1.0) * (0.35 + uActive * 0.45));
        gl_FragColor = vec4(color, 0.96);
      }
    `;

    // <----INSERT YOUR CARD DESIGN----->
    const cardGroup = new THREE.Group();
    scene.add(cardGroup);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const geometry = new THREE.PlaneGeometry(1.42, 1.9, 36, 48);
    // <----INSERT YOUR CARD DESIGN----->
    const cards: THREE.Mesh[] = [];
    const spacing = (Math.PI * 2) / safeCount;

    for (let i = 0; i < safeCount; i++) {
      // <----INSERT YOUR CARD DESIGN----->
      const material = new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uFresnel: { value: fresnelRef.current },
          uGrain: { value: grainRef.current },
          uActive: { value: i === 0 ? 1 : 0 },
          uMouse: { value: new THREE.Vector2(0, 0) },
        },
        vertexShader,
        fragmentShader,
        transparent: true,
        side: THREE.DoubleSide,
      });

      // <----3D-DESIGN OF YOUR CHOICE----->
      const mesh = new THREE.Mesh(geometry, material);
      const angle = i * spacing;
      mesh.position.set(Math.sin(angle) * 2.65, 0, Math.cos(angle) * 2.65);
      mesh.rotation.y = angle;
      mesh.userData = { index: i, angle };
      cardGroup.add(mesh);
      cards.push(mesh);
    }

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const onClick = (e: MouseEvent) => {
      if ((e.target as HTMLElement)?.closest('button')) return;
      const rect = el.getBoundingClientRect();
      pointer.set(((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1, -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(cards);
      if (hits.length > 0) {
        const idx = (hits[0].object as THREE.Mesh).userData.index as number;
        goToIndex(idx);
      }
    };
    el.addEventListener('click', onClick);

    const animate = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      rafRef.current = requestAnimationFrame(animate);

      const reduced = reducedRef.current;
      const scrollActive = isScrollModeRef.current;
      const sp = scrollProgressRef.current;
      const sv = reduced ? 0 : scrollVelRef.current;
      if (!reduced) {
        timeRef.current += 0.016;
        scrollVelRef.current *= 0.9;
      }

      const activeFloat = scrollActive && useScrollTargetRef.current ? scrollTargetFloatRef.current : targetIndexRef.current;
      const targetAngle = activeFloat * spacing;
      let delta = targetAngle - currentAngleRef.current;
      while (delta > Math.PI) delta -= Math.PI * 2;
      while (delta < -Math.PI) delta += Math.PI * 2;
      currentAngleRef.current += reduced ? delta : delta * 0.14;

      if (scrollActive) {
        camera.position.z = 8.6 - (reduced ? 0 : Math.sin(sp * Math.PI) * 1.1);
        camera.position.y = reduced ? 0.08 : 0.08 + (0.5 - sp) * 0.42;
        camera.lookAt(0, 0, 0);
        cardGroup.rotation.y = -currentAngleRef.current;
        cardGroup.rotation.x = reduced ? 0 : (sp - 0.5) * 0.14;
      } else {
        camera.position.set(0, 0.08, 8.6);
        camera.lookAt(0, 0, 0);
        cardGroup.rotation.y = -currentAngleRef.current;
        cardGroup.rotation.x = 0;
      }

      const specX = scrollActive ? Math.cos(sp * Math.PI * 1.5) * 0.78 : mouseRef.current.x;
      const specY = scrollActive ? Math.sin(sp * Math.PI) * 0.55 : mouseRef.current.y;

      cards.forEach((mesh, idx) => {
        const base = mesh.userData.angle as number;
        let rel = base - currentAngleRef.current;
        while (rel > Math.PI) rel -= Math.PI * 2;
        while (rel < -Math.PI) rel += Math.PI * 2;
        const facing = Math.max(0, 1.0 - Math.abs(rel) / Math.PI);
        mesh.scale.setScalar(0.72 + facing * 0.28 + (scrollActive && !reduced ? facing * 0.06 : 0));
        mesh.position.y = Math.abs(rel) > Math.PI / 2 ? -0.22 : 0.08 + (scrollActive && !reduced ? Math.sin(rel) * 0.16 : 0);
        mesh.rotation.x = rel * 0.12;

        const mat = mesh.material as THREE.ShaderMaterial;
        mat.uniforms.uTime.value = timeRef.current;
        mat.uniforms.uFresnel.value = reduced ? 0.45 : fresnelRef.current + (scrollActive ? Math.min(0.45, Math.abs(sv) * 0.7) : 0);
        mat.uniforms.uGrain.value = reduced ? 0.005 : grainRef.current;
        mat.uniforms.uActive.value = scrollActive && useScrollTargetRef.current
          ? Math.max(0, 1.0 - Math.abs(idx - activeFloat) * 0.85)
          : idx === targetIndexRef.current
            ? 1.0
            : 0.0;
        mat.uniforms.uMouse.value.set(specX, specY);
      });

      renderer.render(scene, camera);
    };

    animate();

    const onResize = () => {
      if (disposed) return;
      const w = Math.max(1, el.clientWidth);
      const h = Math.max(1, el.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    ro?.observe(el);
    window.addEventListener('resize', onResize);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafRef.current);
      ro?.disconnect();
      window.removeEventListener('resize', onResize);
      el.removeEventListener('click', onClick);
      if (el.contains(renderer.domElement)) {
        el.removeChild(renderer.domElement);
      }
      cards.forEach((c) => {
        if (Array.isArray(c.material)) c.material.forEach((mm) => mm.dispose());
        else c.material.dispose();
      });
      geometry.dispose();
      renderer.dispose();
    };
  }, [safeCount, goToIndex]);

  const currentPiece = visiblePieces[activeIndex] ?? visiblePieces[0];
  const rmClass = isReduced ? 'reduce-motion' : '';
  const scrollPct = Math.round(scrollProgress * 100);
  const continuousPieceIdx = useScrollTargetRef.current ? scrollProgress * (safeCount - 1) : activeIndex;

  return (
    <div
      ref={scrollOuterRef}
      className={isScrollMode ? 'relative w-full min-h-[250vh] overflow-x-clip bg-[#fffdf7]' : 'relative w-full'}
    >
    <section
      ref={containerRef}
      role="region"
      aria-label={ariaLabel}
      aria-roledescription="minimalist luxury gallery"
      tabIndex={-1}
      className={
        isScrollMode
          ? `sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-x-clip bg-[#fffdf7] text-[#16161a] flex flex-col justify-between p-5 md:p-10 ${rmClass}`
          : `relative min-h-[680px] w-full overflow-hidden bg-[#fffdf7] text-[#16161a] flex flex-col justify-between p-6 md:p-10 ${rmClass}`
      }
      data-preview-ready="true"
    >
      {/* Top editorial stage: typography & active piece detail */}
      <div className={`relative z-20 pointer-events-none flex flex-col lg:flex-row lg:items-start lg:justify-between ${isScrollMode ? 'gap-4 lg:gap-8' : 'gap-8'}`}>
        <header className="max-w-lg bg-[#fffdf7]/88 backdrop-blur-xs px-4 py-2">
          <div className="font-mono text-[0.72rem] uppercase tracking-[0.28em] text-[#2563eb] font-semibold mb-2">
            ATELIER COLLECTION · 084
          </div>
          <h2 className="text-[clamp(2.2rem,5vw,4.5rem)] font-black tracking-tighter text-[#16161a] leading-[0.94] italic">
            Minimalist<br />
            <span className="text-[#2563eb]">Luxury</span>
          </h2>
          <p className="mt-3 text-[0.9rem] text-[#16161a]/65 tracking-wider font-medium leading-relaxed">
            Restrained gesture. Iridescent fresnel. Volumetric grain.
          </p>
        </header>

        <div className="pointer-events-auto lg:text-right flex flex-col lg:items-end bg-[#fffdf7]/85 backdrop-blur-sm border border-[#16161a]/12 p-4 sm:p-5 max-w-sm">
          {isScrollMode && (
            <div className="w-full flex items-center justify-between lg:justify-end gap-2.5 pb-2.5 mb-2.5 border-b border-[#16161a]/10">
              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-[#16161a]">
                SCROLL · {String(scrollPct).padStart(2, '0')}%
              </span>
              <span className="w-20 h-[2px] bg-[#16161a]/12 overflow-hidden" aria-hidden="true">
                <span className="block h-full bg-[#2563eb]" style={{ width: `${scrollPct}%` }} />
              </span>
              <span className="font-mono text-[10px] font-bold text-[#2563eb]">
                0{activeIndex + 1}/0{safeCount}
              </span>
            </div>
          )}
          <span className="font-mono text-[0.7rem] uppercase tracking-[0.26em] text-[#16161a]/55">
            EDITION {String(activeIndex + 1).padStart(2, '0')} / {String(safeCount).padStart(2, '0')}
          </span>
          <h3
            id="piece-current-name"
            className="mt-1.5 text-[clamp(1.5rem,3.2vw,2.75rem)] font-black tracking-tighter text-[#16161a] leading-none italic"
          >
            {currentPiece.name}
          </h3>
          <p
            id="piece-current-desc"
            className="mt-1.5 text-xs font-bold tracking-[0.24em] uppercase text-[#2563eb]"
          >
            {currentPiece.desc}
          </p>
          <span className="mt-1 text-xs text-[#16161a]/60 tracking-wide">
            {currentPiece.material}
          </span>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous piece"
              className="px-3 py-1.5 border border-[#16161a]/20 bg-[#fffdf7] text-xs font-mono uppercase tracking-widest hover:border-[#2563eb] hover:text-[#2563eb] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] transition-colors cursor-pointer"
            >
              ← Prev
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Next piece"
              className="px-3 py-1.5 border border-[#2563eb] bg-[#2563eb] text-[#fffdf7] text-xs font-mono uppercase tracking-widest hover:bg-[#16161a] hover:border-[#16161a] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] transition-colors cursor-pointer"
            >
              Next →
            </button>
          </div>
        </div>
      </div>

      {/* Bottom piece navigation — scrubbed gallery strip in Scroll mode or 6-column rail */}
      {isScrollMode ? (
        <nav
          className="relative z-20 mt-4 w-full overflow-hidden pt-3 border-t border-[#16161a]/10"
          role="tablist"
          aria-label="Luxury pieces"
        >
          <div
            className="relative left-1/2 w-max flex items-stretch gap-3.5 py-2"
            style={{
              transform: `translate3d(${-90 - (isReduced ? activeIndex : continuousPieceIdx) * 194}px, 0, 0)`,
              transition: isReduced ? 'none' : 'transform 80ms linear',
            }}
          >
            {visiblePieces.map((piece, i) => {
              const active = i === activeIndex;
              return (
                <button
                  key={piece.name}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-controls={`piece-${i}`}
                  data-index={String(i)}
                  onClick={() => goToIndex(i)}
                  className={`group relative w-[180px] shrink-0 flex flex-col justify-between text-left p-3.5 min-h-[104px] bg-[#fffdf7]/95 border transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] cursor-pointer ${
                    active
                      ? 'border-[#2563eb] shadow-[0_14px_30px_rgba(37,99,235,0.16)]'
                      : 'border-[#16161a]/20 hover:border-[#2563eb]/55'
                  }`}
                >
                  <span className="font-mono text-[0.64rem] tracking-[0.22em] text-[#16161a]/65">
                    0{i + 1}
                  </span>
                  <div className="mt-2">
                    <span
                      id={`piece-${i}`}
                      className={`block text-sm tracking-tight uppercase leading-none ${
                        active ? 'font-black text-[#2563eb]' : 'font-semibold text-[#16161a]/85'
                      }`}
                    >
                      {piece.name}
                    </span>
                    <span className="block text-[0.7rem] tracking-wider mt-1 text-[#16161a]/70 truncate">
                      {piece.desc}
                    </span>
                  </div>
                  <span
                    className={`block h-[1px] mt-2.5 ${active ? 'w-full bg-[#2563eb]' : 'w-6 bg-[#16161a]/20'}`}
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </div>
        </nav>
      ) : (
        <nav
          className="relative z-20 mt-8 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 w-full max-w-6xl mx-auto"
          role="tablist"
          aria-label="Luxury pieces"
        >
          {visiblePieces.map((piece, i) => {
            const active = i === activeIndex;
            return (
              <button
                key={piece.name}
                type="button"
                role="tab"
                aria-selected={active}
                aria-controls={`piece-${i}`}
                data-index={String(i)}
                onClick={() => goToIndex(i)}
                className={`group relative flex flex-col justify-between text-left p-4 min-h-[132px] bg-[#fffdf7] border transition-all duration-300 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] focus-visible:ring-offset-2 focus-visible:ring-offset-[#fffdf7] cursor-pointer ${
                  active
                    ? 'border-[#2563eb] shadow-[0_14px_30px_rgba(37,99,235,0.16)] -translate-y-1.5'
                    : 'border-[#16161a]/20 hover:border-[#2563eb]/55 hover:-translate-y-0.5'
                }`}
              >
                <span className="font-mono text-[0.66rem] tracking-[0.22em] text-[#16161a]/65">
                  0{i + 1}
                </span>
                <div className="mt-4">
                  <span
                    id={`piece-${i}`}
                    className={`block text-[clamp(0.85rem,1.25vw,1.05rem)] tracking-tight uppercase leading-none ${
                      active ? 'font-black text-[#2563eb]' : 'font-semibold text-[#16161a]/85'
                    }`}
                  >
                    {piece.name}
                  </span>
                  <span
                    className={`block text-[0.72rem] tracking-wider mt-1.5 transition-opacity duration-300 ${
                      active ? 'text-[#16161a]/85' : 'text-[#16161a]/65 group-hover:text-[#16161a]'
                    }`}
                  >
                    {piece.desc}
                  </span>
                </div>
                <span
                  className={`block h-[1px] mt-3 transition-all duration-300 ${
                    active ? 'w-full bg-[#2563eb]' : 'w-6 bg-[#16161a]/20 group-hover:w-12'
                  }`}
                  aria-hidden="true"
                />
              </button>
            );
          })}
        </nav>
      )}

      <p className="sr-only" aria-live="polite">
        Piece {activeIndex + 1} of {safeCount}: {currentPiece.name}. Use arrow keys to navigate.
      </p>
    </section>
    </div>
  );
}

export default COMP084_MinimalistLuxury;
