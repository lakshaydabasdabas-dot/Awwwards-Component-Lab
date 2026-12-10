import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { useInteractionMode } from '../../lib/interaction/modeContext';

export interface COMP079Props {
 /** Optional label announced to screen readers. */
 ariaLabel?: string;
 /** Base reel radius in world units. */
 radius?: number;
 /** Number of navigation frames on the reel. */
 count?: number;
 /** Displacement amplitude for the GLSL wave. */
 displacement?: number;
 /** Spring stiffness for magnetic centering. */
 stiffness?: number;
 /** Spring damping. */
 damping?: number;
 /** When true, respects prefers-reduced-motion and disables continuous wave. */
 reducedMotion?: boolean;
}

const DEFAULT_COUNT = 7;
const DEFAULT_RADIUS = 2.6;

/**
 * COMP-079 — Experimental Navigation Reel
 * Palette: Swiss Ivory (#F5F3EE) / Vermilion (#FF3B00)
 *
 * A cinema-reel navigation gallery built with a custom Three.js GLSL displacement
 * shader, magnetic spring centering, variable-width optical typography, and full
 * keyboard ARIA navigation. Mounts interactively at frame 0 — no loading states,
 * no external images, no placeholder URLs.
 */
// <----INSERT YOUR GALLERY ITEMS----->
export function COMP079_ExperimentalNavigationReel({
 ariaLabel = 'Cinema reel navigation gallery',
 radius = DEFAULT_RADIUS,
 count = DEFAULT_COUNT,
 displacement = 0.06,
 stiffness = 0.18,
 damping = 0.82,
 reducedMotion = false,
}: COMP079Props): React.ReactElement {
 const interactionMode = useInteractionMode();
 const isScrollMode = interactionMode === 'scroll';

 const scrollOuterRef = useRef<HTMLDivElement>(null);
 const containerRef = useRef<HTMLDivElement>(null);
 const rafRef = useRef<number>(0);
 const mouseRef = useRef({ x: 0, y: 0 });
 const targetIndexRef = useRef(0);
 const currentAngleRef = useRef(0);
 const timeRef = useRef(0);
 const isScrollModeRef = useRef(isScrollMode);
 const scrollProgressRef = useRef(0);
 const scrollVelRef = useRef(0);
 const scrollTargetFloatRef = useRef(0);
 const useScrollTargetRef = useRef(false);
 const lastScrollIdxRef = useRef(-1);

 isScrollModeRef.current = isScrollMode;

 const titles = [
  'PROLOGUE',
  'THE FRAME',
  'CUT TO',
  'MONTAGE',
  'CLIMAX',
  'EPILOGUE',
  'CREDITS',
 ];
 const subtitles = [
  'Where the story begins.',
  'Composition and light.',
  'The decisive cut.',
  'Rhythm in motion.',
  'Peak tension.',
  'Resolution.',
  'Roll the credits.',
 ];

 const safeCount = Math.max(3, Math.min(count, titles.length));
 const [activeIndex, setActiveIndex] = useState(0);
 const [isReduced, setIsReduced] = useState(reducedMotion);
 const [scrollProgress, setScrollProgress] = useState(0);
 const displacementRef = useRef(displacement);
 const stiffnessRef = useRef(stiffness);
 const dampingRef = useRef(damping);
 const reducedRef = useRef(isReduced);

 useEffect(() => { displacementRef.current = displacement; }, [displacement]);
 useEffect(() => { stiffnessRef.current = stiffness; }, [stiffness]);
 useEffect(() => { dampingRef.current = damping; }, [damping]);
 useEffect(() => { reducedRef.current = isReduced; }, [isReduced]);

 useEffect(() => {
  if (activeIndex >= safeCount) {
   targetIndexRef.current = 0;
   setActiveIndex(0);
  }
 }, [activeIndex, safeCount]);

 const vertexShader = `
  uniform float uTime;
  uniform float uDisplacement;
  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying float vWave;
  void main() {
   vUv = uv;
   vec3 pos = position;
   float wave = sin(pos.x * 3.0 + uTime * 1.8) * cos(pos.y * 2.2 - uTime * 1.1) * 0.5 + 0.5;
   vWave = wave;
   pos += normal * wave * uDisplacement * 0.45;
   vec3 perturbed = normalize(normal + vec3(cos(pos.x * 3.0 + uTime * 1.8) * 0.14, -sin(pos.y * 2.2 - uTime * 1.1) * 0.14, 0.0));
   vWorldNormal = normalize(normalMatrix * perturbed);
   gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
 `;

 const fragmentShader = `
  uniform float uTime;
  uniform float uActive;
  uniform float uIndex;
  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying float vWave;
  void main() {
   vec3 ivory = vec3(0.961, 0.953, 0.933);
   vec3 warmStone = vec3(0.89, 0.865, 0.82);
   vec3 charcoal = vec3(0.1, 0.1, 0.1);
   vec3 vermilion = vec3(1.0, 0.231, 0.0);

   vec3 N = normalize(vWorldNormal);
   float rim = pow(1.0 - max(0.0, dot(N, vec3(0.0, 0.0, 1.0))), 2.2);

   // Subtle cinema frame lattice & sprocket ticks
   float borderX = step(vUv.x, 0.025) + step(0.975, vUv.x);
   float borderY = step(vUv.y, 0.02) + step(0.98, vUv.y);
   float border = clamp(borderX + borderY, 0.0, 1.0);
   float sprocket = step(0.88, fract(vUv.y * 8.0)) * (step(vUv.x, 0.08) + step(0.92, vUv.x));
   float band = smoothstep(0.15, 0.85, sin(vUv.y * 5.0 + uIndex * 1.3 + uTime * 0.4) * 0.5 + 0.5);

   vec3 base = mix(ivory, warmStone, 0.35 + band * 0.35 + vWave * 0.18);
   base = mix(base, vermilion, clamp(rim * (0.45 + uActive * 0.45), 0.0, 0.85));
   base = mix(base, charcoal, clamp(sprocket * 0.22, 0.0, 1.0));
   vec3 edgeCol = mix(charcoal, vermilion, uActive);
   vec3 color = mix(base, edgeCol, border * 0.9);
   gl_FragColor = vec4(color, 0.96);
  }
 `;

 const goToIndex = useCallback((index: number) => {
  const next = ((index % safeCount) + safeCount) % safeCount;
  useScrollTargetRef.current = false;
  targetIndexRef.current = next;
  setActiveIndex(next);
 }, [safeCount]);

 const goNext = useCallback(() => goToIndex(targetIndexRef.current + 1), [goToIndex]);
 const goPrev = useCallback(() => goToIndex(targetIndexRef.current - 1), [goToIndex]);

 useEffect(() => {
  const onKeyDown = (e: KeyboardEvent) => {
   if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); goNext(); }
   else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); goPrev(); }
   else if (e.key === 'Home') { e.preventDefault(); goToIndex(0); }
   else if (e.key === 'End') { e.preventDefault(); goToIndex(safeCount - 1); }
  };
  window.addEventListener('keydown', onKeyDown);
  return () => window.removeEventListener('keydown', onKeyDown);
 }, [safeCount, goNext, goPrev, goToIndex]);

 // Respect prefers-reduced-motion without mutating props
 useEffect(() => {
  if (typeof window === 'undefined') return;
  const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
  const update = () => setIsReduced(reducedMotion || mql.matches);
  update();
  mql.addEventListener('change', update);
  return () => mql.removeEventListener('change', update);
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

 // Pointer hover tracking for subtle parallax
 useEffect(() => {
  const el = containerRef.current;
  if (!el) return;
  const onMove = (e: PointerEvent) => {
   const rect = el.getBoundingClientRect();
   mouseRef.current.x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
   mouseRef.current.y = -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
  };
  const onLeave = () => {
   mouseRef.current.x = 0;
   mouseRef.current.y = 0;
  };
  el.addEventListener('pointermove', onMove);
  el.addEventListener('pointerleave', onLeave);
  return () => {
   el.removeEventListener('pointermove', onMove);
   el.removeEventListener('pointerleave', onLeave);
  };
 }, []);

 // Three.js scene — mounts once at frame 0
 useEffect(() => {
  const el = containerRef.current;
  if (!el) return undefined;

  let disposed = false;
  const w0 = Math.max(1, el.clientWidth);
  const h0 = Math.max(1, el.clientHeight);

  // <----3D-DESIGN OF YOUR CHOICE----->
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(44, w0 / h0, 0.1, 100);
  camera.position.set(0, 0.15, Math.max(7.4, radius * 2.75));
  camera.lookAt(0, 0, 0);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setSize(w0, h0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0xf5f3ee, 1);
  renderer.domElement.className = 'absolute inset-0 w-full h-full block z-0 pointer-events-none';
  renderer.domElement.setAttribute('aria-hidden', 'true');
  el.appendChild(renderer.domElement);

  // <----3D-DESIGN OF YOUR CHOICE----->
  const geometry = new THREE.PlaneGeometry(1.55, 2.15, 36, 48);
  const reelGroup = new THREE.Group();
  const frames: THREE.Mesh[] = [];
  const materials: THREE.ShaderMaterial[] = [];
  const spacing = (Math.PI * 2) / safeCount;

  for (let i = 0; i < safeCount; i++) {
   // <----3D-DESIGN OF YOUR CHOICE----->
   const material = new THREE.ShaderMaterial({
    uniforms: {
     uTime: { value: 0 },
     uDisplacement: { value: displacementRef.current },
     uActive: { value: i === 0 ? 1 : 0 },
     uIndex: { value: i },
    },
    vertexShader,
    fragmentShader,
    transparent: true,
    side: THREE.DoubleSide,
   });
   materials.push(material);

   // <----3D-DESIGN OF YOUR CHOICE----->
   const mesh = new THREE.Mesh(geometry, material);
   const angle = i * spacing;
   mesh.position.set(Math.sin(angle) * radius, 0, Math.cos(angle) * radius);
   mesh.rotation.y = angle;
   mesh.userData = { index: i, angle };
   reelGroup.add(mesh);
   frames.push(mesh);
  }
  scene.add(reelGroup);

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();

  const onClick = (e: MouseEvent) => {
   if ((e.target as HTMLElement)?.closest('button')) return;
   const rect = el.getBoundingClientRect();
   pointer.set(((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1, -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1);
   raycaster.setFromCamera(pointer, camera);
   const intersects = raycaster.intersectObjects(frames);
   if (intersects.length > 0) {
    const idx = (intersects[0].object as THREE.Mesh).userData.index as number;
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
   const dampFactor = Math.min(0.28, Math.max(0.06, stiffnessRef.current * (1 - dampingRef.current * 0.25)));
   currentAngleRef.current += reduced ? delta : delta * dampFactor;

   if (scrollActive) {
    camera.position.z = Math.max(7.4, radius * 2.75) - (reduced ? 0 : Math.sin(sp * Math.PI) * 0.9);
    camera.position.y = reduced ? 0.15 : 0.15 + (0.5 - sp) * 0.36;
    camera.lookAt(0, 0, 0);
    reelGroup.rotation.y = -currentAngleRef.current;
    reelGroup.rotation.x = reduced ? 0 : (sp - 0.5) * 0.16;
   } else {
    camera.position.set(0, 0.15, Math.max(7.4, radius * 2.75));
    camera.lookAt(0, 0, 0);
    reelGroup.rotation.y = -currentAngleRef.current + (reduced ? 0 : mouseRef.current.x * 0.14);
    reelGroup.rotation.x = reduced ? 0 : -mouseRef.current.y * 0.08;
   }

   frames.forEach((mesh, i) => {
    const baseAngle = i * spacing;
    let rel = baseAngle - currentAngleRef.current;
    while (rel > Math.PI) rel -= Math.PI * 2;
    while (rel < -Math.PI) rel += Math.PI * 2;
    const facing = Math.max(0, 1.0 - Math.abs(rel) / Math.PI);
    mesh.scale.setScalar(0.74 + facing * 0.34);
    mesh.rotation.x = rel * 0.14;
    mesh.position.y = Math.abs(rel) > Math.PI / 2 ? -0.35 : 0.08;

    const mat = materials[i];
    mat.uniforms.uTime.value = timeRef.current;
    mat.uniforms.uDisplacement.value = reduced
     ? 0.01
     : displacementRef.current + (scrollActive ? Math.min(0.16, Math.abs(sv) * 0.45) : 0);
    const activeGlow = scrollActive && useScrollTargetRef.current
     ? Math.max(0, 1.0 - Math.abs(i - activeFloat) * 0.85)
     : i === targetIndexRef.current
      ? 1.0
      : 0.0;
    mat.uniforms.uActive.value += (activeGlow - mat.uniforms.uActive.value) * 0.14;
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
   materials.forEach((m) => m.dispose());
   geometry.dispose();
   renderer.dispose();
  };
 }, [safeCount, radius, goToIndex]);

 const rmStyle = isReduced ? 'reduce-motion' : '';
 const scrollPct = Math.round(scrollProgress * 100);
 const continuousReelIdx = useScrollTargetRef.current ? scrollProgress * (safeCount - 1) : activeIndex;

 return (
  <div
   ref={scrollOuterRef}
   className={isScrollMode ? 'relative w-full min-h-[250vh] overflow-x-clip bg-[#f5f3ee]' : 'relative w-full'}
  >
  <section
   ref={containerRef}
   role="region"
   aria-label={ariaLabel}
   aria-roledescription="navigation reel"
   tabIndex={-1}
   className={
    isScrollMode
     ? `sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-x-clip bg-[#f5f3ee] text-[#1a1a1a] flex flex-col justify-between p-6 md:p-10 ${rmStyle}`
     : `relative min-h-[680px] w-full overflow-hidden bg-[#f5f3ee] text-[#1a1a1a] flex flex-col justify-between p-6 md:p-10 ${rmStyle}`
   }
   data-preview-ready="true"
  >
   {/* Top header: Cinema Reel caption + scroll progress + prev/next controls */}
   <div className="relative z-20 flex flex-wrap items-start justify-between gap-4">
    <header className="pointer-events-none bg-[#f5f3ee]/90 backdrop-blur-xs border border-[#1a1a1a]/15 px-4 py-3">
     <div className="font-mono text-[0.7rem] font-bold uppercase tracking-[0.26em] text-[#ff3b00]">
      CINEMA REEL · 079 · FRAME {String(activeIndex + 1).padStart(2, '0')} / {String(safeCount).padStart(2, '0')}
     </div>
     <h2
      id="reel-current-title"
      className="mt-1 text-[clamp(1.75rem,3.6vw,3rem)] font-black tracking-tighter italic text-[#1a1a1a] leading-none"
     >
      {titles[activeIndex]}
     </h2>
     <p
      id="reel-current-subtitle"
      className="mt-1.5 text-xs md:text-sm text-[#1a1a1a]/75 tracking-wider font-medium"
     >
      {subtitles[activeIndex]}
     </p>
    </header>

    <div className="flex flex-col items-end gap-2 pointer-events-auto">
     {isScrollMode && (
      <div className="flex items-center gap-2.5 px-3 py-1.5 border border-[#1a1a1a]/20 bg-[#f5f3ee]/92">
       <span className="font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-[#1a1a1a]">
        SCROLL · {String(scrollPct).padStart(2, '0')}%
       </span>
       <span className="w-20 h-[2px] bg-[#1a1a1a]/15 overflow-hidden" aria-hidden="true">
        <span className="block h-full bg-[#ff3b00]" style={{ width: `${scrollPct}%` }} />
       </span>
       <span className="font-mono text-[10px] font-bold text-[#ff3b00]">
        0{activeIndex + 1}/0{safeCount}
       </span>
      </div>
     )}
     <div className="flex items-center gap-2">
     <button
      type="button"
      onClick={goPrev}
      aria-label="Previous reel frame"
      className="px-3 py-1.5 border border-[#1a1a1a]/35 bg-[#f5f3ee]/92 text-xs font-mono font-bold uppercase tracking-widest hover:border-[#ff3b00] hover:text-[#ff3b00] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff3b00] transition-colors cursor-pointer"
     >
      ← Prev
     </button>
     <button
      type="button"
      onClick={goNext}
      aria-label="Next reel frame"
      className="px-3 py-1.5 border border-[#1a1a1a] bg-[#1a1a1a] text-[#f5f3ee] text-xs font-mono font-bold uppercase tracking-widest hover:bg-[#ff3b00] hover:border-[#ff3b00] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff3b00] transition-colors cursor-pointer"
     >
      Next →
     </button>
     </div>
    </div>
   </div>

   {/* Bottom reel chapter rail */}
   {isScrollMode ? (
    <nav
     className="relative z-20 w-full overflow-hidden pt-4 border-t border-[#1a1a1a]/15"
     role="tablist"
     aria-label="Reel navigation controls"
    >
     <div
      className="relative left-1/2 w-max flex items-center gap-3 py-1"
      style={{
       transform: `translate3d(${-72 - (isReduced ? activeIndex : continuousReelIdx) * 156}px, 0, 0)`,
       transition: isReduced ? 'none' : 'transform 80ms linear',
      }}
     >
      {titles.slice(0, safeCount).map((title, i) => {
       const active = i === activeIndex;
       return (
        <button
         key={title}
         type="button"
         role="tab"
         aria-selected={active}
         aria-controls={`reel-frame-${i}`}
         data-index={String(i)}
         onClick={() => goToIndex(i)}
         className={`relative w-[144px] shrink-0 px-3.5 py-2 border text-left transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff3b00] ${
          active
           ? 'bg-[#ff3b00] text-[#fffdf9] border-[#1a1a1a] shadow-[3px_3px_0_0_#1a1a1a]'
           : 'bg-[#f5f3ee]/92 text-[#1a1a1a] border-[#1a1a1a]/25 hover:border-[#ff3b00]'
         }`}
        >
         <span className="block font-mono text-[0.62rem] tracking-widest opacity-80">
          0{i + 1}
         </span>
         <span id={`reel-frame-${i}`} className="block text-xs md:text-sm font-black tracking-tight uppercase leading-tight truncate">
          {title}
         </span>
        </button>
       );
      })}
     </div>
    </nav>
   ) : (
    <nav
     className="relative z-20 flex flex-wrap items-center justify-center gap-2 md:gap-3 pt-4 border-t border-[#1a1a1a]/15"
     role="tablist"
     aria-label="Reel navigation controls"
    >
     {titles.slice(0, safeCount).map((title, i) => {
      const active = i === activeIndex;
      return (
       <button
        key={title}
        type="button"
        role="tab"
        aria-selected={active}
        aria-controls={`reel-frame-${i}`}
        data-index={String(i)}
        onClick={() => goToIndex(i)}
        className={`relative px-3.5 py-2 border text-left transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff3b00] ${
         active
          ? 'bg-[#ff3b00] text-[#fffdf9] border-[#1a1a1a] shadow-[3px_3px_0_0_#1a1a1a] -translate-y-0.5'
          : 'bg-[#f5f3ee]/92 text-[#1a1a1a] border-[#1a1a1a]/25 hover:border-[#ff3b00]'
        }`}
       >
        <span className="block font-mono text-[0.62rem] tracking-widest opacity-80">
         0{i + 1}
        </span>
        <span id={`reel-frame-${i}`} className="block text-xs md:text-sm font-black tracking-tight uppercase leading-tight">
         {title}
        </span>
       </button>
      );
     })}
    </nav>
   )}

   <p className="sr-only" aria-live="polite">
    Frame {activeIndex + 1} of {safeCount}: {titles[activeIndex]}. Use arrow keys to navigate the reel.
   </p>
  </section>
  </div>
 );
}

export default COMP079_ExperimentalNavigationReel;
