import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { useInteractionMode } from '../../lib/interaction/modeContext';

export interface COMP080Props {
 /** Accessible label for screen readers. */
 ariaLabel?: string;
 /** Number of material-treatment cards in the gallery. */
 count?: number;
 /** Base radius of the circular arrangement. */
 radius?: number;
 /** Iridescent fresnel strength (0-1). */
 fresnel?: number;
 /** When true, respects prefers-reduced-motion (disables continuous liquid sim). */
 reducedMotion?: boolean;
}

const DEFAULT_COUNT = 5;
const DEFAULT_RADIUS = 3.4;

/**
 * COMP-080 — Glass, Metallic and Liquid Material Treatments
 * Palette: Botanical Deep Green (#0B1712 / #8FD694)
 *
 * A materials showcase gallery featuring Three.js custom GLSL shaders:
 * iridescent fresnel glass, brushed metallic reflections, and raymarched-style
 * liquid surface. Reactive Canvas 2D fluid underlay responds to pointer. Mounts
 * at frame 0 with full keyboard ARIA and prefers-reduced-motion support.
 */
// <----INSERT YOUR GALLERY ITEMS----->
export function COMP080_GlassMetallicLiquidTreatments({
 ariaLabel = 'Material treatments gallery',
 count = DEFAULT_COUNT,
 radius = DEFAULT_RADIUS,
 fresnel = 0.85,
 reducedMotion = false,
}: COMP080Props): React.ReactElement {
 const interactionMode = useInteractionMode();
 const isScrollMode = interactionMode === 'scroll';

 const scrollOuterRef = useRef<HTMLElement>(null);
 const containerRef = useRef<HTMLDivElement>(null);
 const rafRef = useRef<number>(0);
 const mouseRef = useRef({ x: 0, y: 0 });
 const timeRef = useRef(0);
 const currentAngleRef = useRef(0);
 const targetIndexRef = useRef(0);
 const isScrollModeRef = useRef(isScrollMode);
 isScrollModeRef.current = isScrollMode;
 const scrollProgressRef = useRef(0);
 const scrollVelocityRef = useRef(0);

 const materials = [
  { name: 'IRIDESCENT GLASS', desc: 'Light fractures through dichroic layers', color: '#8FD694' },
  { name: 'BRUSHED STEEL', desc: 'Anisotropic metallic grain', color: '#A7C7B7' },
  { name: 'LIQUID MERCURY', desc: 'Raymarched fluid surface', color: '#45B884' },
  { name: 'SATIN CHROME', desc: 'Soft metallic sheen', color: '#6ED498' },
  { name: 'FROSTED QUARTZ', desc: 'Diffused optical glass', color: '#B9E4C9' },
 ];

 const safeCount = Math.max(2, Math.min(count, materials.length));
 const [activeIndex, setActiveIndex] = useState(0);
 const [isReduced, setIsReduced] = useState(reducedMotion);
 const [scrollProgress, setScrollProgress] = useState(0);
 const fresnelRef = useRef(fresnel);
 const reducedRef = useRef(isReduced);

 useEffect(() => { fresnelRef.current = fresnel; }, [fresnel]);
 useEffect(() => { reducedRef.current = isReduced; }, [isReduced]);

 useEffect(() => {
  if (activeIndex >= safeCount) {
   targetIndexRef.current = 0;
   setActiveIndex(0);
  }
 }, [activeIndex, safeCount]);

 const glassVertex = `
  uniform float uTime;
  uniform float uScroll;
  uniform float uVelocity;
  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vPosition;
  void main() {
   vUv = uv;
   vPosition = position;
   vec3 pos = position;
   float amp = 0.09 + min(0.14, abs(uVelocity) * 1.4);
   float phase = uTime * 1.4 + uScroll * 6.28318;
   float wave = sin(pos.x * 3.8 + phase) * cos(pos.y * 3.1 - uTime * 0.9 - uScroll * 3.14159) * amp;
   pos += normal * wave;
   vec3 perturbed = normalize(normal + vec3(cos(pos.x * 3.8 + phase) * 0.34, -sin(pos.y * 3.1 - uTime * 0.9 - uScroll * 3.14159) * 0.34, 0.0));
   vWorldNormal = normalize(normalMatrix * perturbed);
   gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
 `;

 const glassFragment = `
  uniform float uTime;
  uniform float uFresnel;
  uniform float uActive;
  uniform float uMode;
  uniform float uScroll;
  uniform vec2 uMouse;
  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vPosition;
  void main() {
   vec3 deep = vec3(0.055, 0.13, 0.098);
   vec3 emerald = vec3(0.22, 0.62, 0.44);
   vec3 mint = vec3(0.561, 0.839, 0.588);
   vec3 silver = vec3(0.76, 0.9, 0.84);

   vec3 N = normalize(vWorldNormal);
   vec3 V = normalize(vec3(uMouse.x * 0.45 + sin(uScroll * 6.28318) * 0.35, uMouse.y * 0.35 + sin(uScroll * 3.14159) * 0.22, 1.0));
   float fTerm = pow(1.0 - max(0.0, dot(N, V)), 2.0);
   float sheen = pow(max(0.0, dot(N, normalize(vec3(0.45 + uMouse.x * 0.5 + sin(uScroll * 6.28318) * 0.4, 0.65 + uMouse.y * 0.4, 0.9)))), 5.0);

   // Brushed anisotropic bands vs frosted/dichroic sheen
   float brush = sin(vUv.y * 85.0 + uTime * 0.6 + uScroll * 8.0) * 0.04;
   float band = sin(vUv.x * 6.0 + vUv.y * 3.0 + uTime * 1.1 + uMode + uScroll * 6.28318) * 0.5 + 0.5;
   vec3 base = mix(deep, emerald, 0.25 + band * 0.38 + uActive * 0.2);
   vec3 color = mix(base, mint, clamp(fTerm * uFresnel * (0.65 + uActive * 0.35), 0.0, 0.92));
   color += silver * sheen * (0.35 + uActive * 0.25) + brush;

   float edgeX = step(vUv.x, 0.02) + step(0.98, vUv.x);
   float edgeY = step(vUv.y, 0.016) + step(0.984, vUv.y);
   color = mix(color, mint, clamp(edgeX + edgeY, 0.0, 1.0) * (0.45 + uActive * 0.45));
   gl_FragColor = vec4(color, 0.94);
  }
 `;

 const liquidVertex = `
  uniform float uTime;
  uniform float uScroll;
  uniform float uVelocity;
  varying vec2 vUv;
  varying vec3 vWorldNormal;
  void main() {
   vUv = uv;
   vec3 pos = position;
   float sPhase = uScroll * 6.28318;
   float ampScale = 1.0 + min(1.3, abs(uVelocity) * 14.0);
   float m1 = sin(pos.x * 2.6 + uTime * 1.3 + sPhase) * cos(pos.y * 2.4 - uTime - sPhase * 0.5) * 0.11 * ampScale;
   float m2 = cos(pos.x * 1.9 - uTime * 0.8 + sPhase * 0.7) * sin(pos.y * 1.8 + uTime * 0.6) * 0.09 * ampScale;
   pos += normal * (m1 + m2);
   vec3 perturbed = normalize(normal + vec3((m1 - m2) * 1.8, (m1 + m2) * 1.4, 0.0));
   vWorldNormal = normalize(normalMatrix * perturbed);
   gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
 `;

 const liquidFragment = `
  uniform float uTime;
  uniform float uFresnel;
  uniform float uActive;
  uniform float uScroll;
  uniform vec2 uMouse;
  varying vec2 vUv;
  varying vec3 vWorldNormal;
  void main() {
   vec3 deep = vec3(0.055, 0.135, 0.1);
   vec3 liquid = vec3(0.18, 0.64, 0.46);
   vec3 mint = vec3(0.68, 0.93, 0.78);
   vec3 N = normalize(vWorldNormal);
   vec3 V = normalize(vec3(uMouse.x * 0.4 + sin(uScroll * 6.28318) * 0.35, uMouse.y * 0.3 + sin(uScroll * 3.14159) * 0.25, 1.0));
   float fTerm = pow(1.0 - max(0.0, dot(N, V)), 1.9);
   float h = sin(vUv.x * 4.0 + uTime * 1.2 + uScroll * 5.0) * cos(vUv.y * 3.0 - uTime * 0.7) * 0.5 + 0.5;
   vec3 color = mix(deep, liquid, 0.35 + h * 0.5 + uActive * 0.15);
   float spec = pow(sin(vUv.x * 16.0 + uTime * 2.4 + N.x * 3.0 + uScroll * 6.28318) * 0.5 + 0.5, 6.0);
   color += mint * (fTerm * uFresnel * 0.55 + spec * 0.38);

   float edgeX = step(vUv.x, 0.02) + step(0.98, vUv.x);
   float edgeY = step(vUv.y, 0.016) + step(0.984, vUv.y);
   color = mix(color, mint, clamp(edgeX + edgeY, 0.0, 1.0) * (0.4 + uActive * 0.5));
   gl_FragColor = vec4(color, 0.94);
  }
 `;

 const goToIndex = useCallback((index: number) => {
  const next = ((index % safeCount) + safeCount) % safeCount;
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

 // prefers-reduced-motion
 useEffect(() => {
  if (typeof window === 'undefined') return;
  const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
  const update = () => setIsReduced(reducedMotion || mql.matches);
  update();
  mql.addEventListener('change', update);
  return () => mql.removeEventListener('change', update);
 }, [reducedMotion]);

 // Pointer tracking for fluid specular response
 useEffect(() => {
  const el = containerRef.current;
  if (!el) return;
  const onMove = (e: PointerEvent) => {
   const rect = el.getBoundingClientRect();
   mouseRef.current.x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
   mouseRef.current.y = -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
  };
  const onLeave = () => {
   mouseRef.current = { x: 0, y: 0 };
  };
  el.addEventListener('pointermove', onMove);
  el.addEventListener('pointerleave', onLeave);
  return () => {
   el.removeEventListener('pointermove', onMove);
   el.removeEventListener('pointerleave', onLeave);
  };
 }, []);

 // Scroll choreography listener when Showcase Scroll mode is active
 useEffect(() => {
  if (!isScrollMode) {
   scrollProgressRef.current = 0;
   scrollVelocityRef.current = 0;
   setScrollProgress(0);
   return;
  }

  const outer = scrollOuterRef.current;
  if (!outer) return;

  const findScroller = (el: HTMLElement): HTMLElement | null => {
   const stage = el.closest<HTMLElement>('[data-showcase-scroll-stage="true"]');
   if (stage) return stage;
   let cur = el.parentElement;
   while (cur && cur !== document.body && cur !== document.documentElement) {
    const oy = window.getComputedStyle(cur).overflowY;
    if ((oy === 'auto' || oy === 'scroll') && cur.scrollHeight > cur.clientHeight + 1) {
     return cur;
    }
    cur = cur.parentElement;
   }
   return null;
  };

  const scroller = findScroller(outer);
  let disposed = false;
  let rafPending = 0;
  let idleTimer = 0;
  let lastRaw = -1;
  let lastTime = performance.now();

  const readProgress = () => {
   if (scroller) {
    const max = scroller.scrollHeight - scroller.clientHeight;
    if (max > 1) {
     return { progress: Math.min(1, Math.max(0, scroller.scrollTop / max)), hasRange: true };
    }
    return { progress: scrollProgressRef.current, hasRange: false };
   }
   const rect = outer.getBoundingClientRect();
   const travel = outer.offsetHeight - window.innerHeight;
   if (travel > 1) {
    return { progress: Math.min(1, Math.max(0, -rect.top / travel)), hasRange: true };
   }
   const docMax = document.documentElement.scrollHeight - window.innerHeight;
   if (docMax > 1) {
    return { progress: Math.min(1, Math.max(0, window.scrollY / docMax)), hasRange: true };
   }
   return { progress: scrollProgressRef.current, hasRange: false };
  };

  const applyProgress = (next: number, now: number, force = false) => {
   const clamped = Math.min(1, Math.max(0, next));
   if (!force && Math.abs(clamped - lastRaw) < 1e-5) return;
   const dt = Math.max(8, now - lastTime);
   const vel = lastRaw < 0 ? 0 : (clamped - lastRaw) / (dt / 16);
   lastRaw = clamped;
   lastTime = now;

   scrollProgressRef.current = clamped;
   scrollVelocityRef.current = Math.max(-0.25, Math.min(0.25, vel));

   window.clearTimeout(idleTimer);
   idleTimer = window.setTimeout(() => {
    scrollVelocityRef.current = 0;
   }, 140);

   if (!rafPending) {
    rafPending = requestAnimationFrame(() => {
     rafPending = 0;
     if (disposed) return;
     const p = scrollProgressRef.current;
     setScrollProgress((prev) => (Math.abs(prev - p) > 0.001 ? p : prev));
     const nextIdx = Math.min(safeCount - 1, Math.round(p * (safeCount - 1)));
     targetIndexRef.current = nextIdx;
     setActiveIndex((prev) => (prev === nextIdx ? prev : nextIdx));
    });
   }
  };

  const onScroll = () => {
   const { progress, hasRange } = readProgress();
   if (hasRange) applyProgress(progress, performance.now());
  };

  const onWheel = (e: WheelEvent) => {
   const { hasRange } = readProgress();
   if (!hasRange && Math.abs(e.deltaY) > 0.1) {
    applyProgress(scrollProgressRef.current + e.deltaY * 0.00075, performance.now());
   }
  };

  const initial = readProgress();
  applyProgress(initial.hasRange ? initial.progress : 0, performance.now(), true);

  scroller?.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  outer.addEventListener('wheel', onWheel, { passive: true });

  return () => {
   disposed = true;
   cancelAnimationFrame(rafPending);
   window.clearTimeout(idleTimer);
   scroller?.removeEventListener('scroll', onScroll);
   window.removeEventListener('scroll', onScroll);
   window.removeEventListener('resize', onScroll);
   outer.removeEventListener('wheel', onWheel);
  };
 }, [isScrollMode, safeCount]);

 // Three.js scene — mounts once at frame 0
 useEffect(() => {
  const el = containerRef.current;
  if (!el) return undefined;

  let disposed = false;
  const w0 = Math.max(1, el.clientWidth);
  const h0 = Math.max(1, el.clientHeight);
  // <----3D-DESIGN OF YOUR CHOICE----->
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(46, w0 / h0, 0.1, 100);
  camera.position.set(0, 0.15, Math.max(7.6, radius * 2.3));

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setSize(w0, h0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x0b1712, 1);
  renderer.domElement.className = 'absolute inset-0 w-full h-full block z-0 pointer-events-none';
  renderer.domElement.setAttribute('aria-hidden', 'true');
  el.appendChild(renderer.domElement);

  // <----INSERT YOUR CARD DESIGN----->
  const cardGroup = new THREE.Group();
  scene.add(cardGroup);

  // <----3D-DESIGN OF YOUR CHOICE----->
  const geometry = new THREE.PlaneGeometry(1.55, 2.15, 40, 56);
  const cardMeshes: THREE.Mesh[] = [];
  const cardShaderMats: THREE.ShaderMaterial[] = [];
  const spacing = (Math.PI * 2) / safeCount;

  for (let i = 0; i < safeCount; i++) {
   const isLiquid = i % 2 === 1;
   // <----INSERT YOUR CARD DESIGN----->
   const mat = new THREE.ShaderMaterial({
    uniforms: {
     uTime: { value: 0 },
     uFresnel: { value: fresnelRef.current },
     uActive: { value: i === 0 ? 1 : 0 },
     uMode: { value: i },
     uScroll: { value: 0 },
     uVelocity: { value: 0 },
     uMouse: { value: new THREE.Vector2(0, 0) },
    },
    vertexShader: isLiquid ? liquidVertex : glassVertex,
    fragmentShader: isLiquid ? liquidFragment : glassFragment,
    transparent: true,
    side: THREE.DoubleSide,
   });
   cardShaderMats.push(mat);

   // <----3D-DESIGN OF YOUR CHOICE----->
   const mesh = new THREE.Mesh(geometry, mat);
   const angle = i * spacing;
   mesh.position.set(Math.sin(angle) * radius, 0, Math.cos(angle) * radius);
   mesh.rotation.y = angle;
   mesh.userData = { index: i, angle };
   cardGroup.add(mesh);
   cardMeshes.push(mesh);
  }

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const onClick = (e: MouseEvent) => {
   if ((e.target as HTMLElement)?.closest('button')) return;
   const rect = el.getBoundingClientRect();
   pointer.set(((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1, -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1);
   raycaster.setFromCamera(pointer, camera);
   const intersects = raycaster.intersectObjects(cardMeshes);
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
   if (!reduced) {
    timeRef.current += 0.016;
   }

   const sp = scrollProgressRef.current;
   const sv = scrollVelocityRef.current;
   scrollVelocityRef.current *= 0.88;

   const baseZ = Math.max(7.6, radius * 2.3);
   if (isScrollModeRef.current && !reduced) {
    camera.position.z = baseZ - Math.sin(sp * Math.PI) * 1.05 + Math.min(0.65, Math.abs(sv) * 6.0);
    camera.position.y = 0.15 + Math.sin(sp * Math.PI * 2) * 0.2;
   } else {
    camera.position.set(0, 0.15, baseZ);
   }

   const targetAngle = isScrollModeRef.current
    ? sp * (safeCount - 1) * spacing
    : targetIndexRef.current * spacing;
   let delta = targetAngle - currentAngleRef.current;
   while (delta > Math.PI) delta -= Math.PI * 2;
   while (delta < -Math.PI) delta += Math.PI * 2;
   currentAngleRef.current += reduced ? delta : delta * (isScrollModeRef.current ? 0.2 : 0.14);

   cardGroup.rotation.y = -currentAngleRef.current + (reduced || isScrollModeRef.current ? 0 : mouseRef.current.x * 0.31);
   cardGroup.rotation.x = reduced
    ? 0
    : isScrollModeRef.current
      ? (sp - 0.5) * 0.22 - sv * 0.6
      : -mouseRef.current.y * 0.18;

   cardMeshes.forEach((mesh, idx) => {
    const base = mesh.userData.angle as number;
    let rel = base - currentAngleRef.current;
    while (rel > Math.PI) rel -= Math.PI * 2;
    while (rel < -Math.PI) rel += Math.PI * 2;
    const facing = Math.max(0, 1.0 - Math.abs(rel) / Math.PI);
    mesh.scale.setScalar(0.72 + facing * 0.34);
    mesh.position.y = Math.abs(rel) > Math.PI / 2 ? -0.35 : 0.06;
    mesh.rotation.x = rel * 0.12;

    const mat = cardShaderMats[idx];
    mat.uniforms.uTime.value = timeRef.current;
    mat.uniforms.uFresnel.value = reduced ? 0.45 : fresnelRef.current;
    mat.uniforms.uScroll.value = isScrollModeRef.current ? sp : 0;
    mat.uniforms.uVelocity.value = isScrollModeRef.current && !reduced ? sv : 0;
    mat.uniforms.uActive.value += ((idx === targetIndexRef.current ? 1.0 : 0.0) - mat.uniforms.uActive.value) * 0.14;
    (mat.uniforms.uMouse.value as THREE.Vector2).set(mouseRef.current.x, mouseRef.current.y);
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
   cardShaderMats.forEach((m) => m.dispose());
   geometry.dispose();
   renderer.dispose();
  };
 }, [safeCount, radius, goToIndex]);

 const currentMat = materials[activeIndex] ?? materials[0];
 const rmClass = isReduced ? 'reduce-motion' : '';
 const scrollPct = Math.round(scrollProgress * 100);

 return (
  <section
   ref={scrollOuterRef}
   role="region"
   aria-label={ariaLabel}
   aria-roledescription="material treatments gallery"
   tabIndex={-1}
   className={
    isScrollMode
     ? `relative min-h-[250vh] w-full overflow-x-clip bg-[#0b1712] text-[#e6efe8] ${rmClass}`
     : `relative min-h-[680px] w-full overflow-hidden bg-[#0b1712] text-[#e6efe8] ${rmClass}`
   }
   data-preview-ready="true"
  >
   <div
    ref={containerRef}
    className={
     isScrollMode
      ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-x-clip flex flex-col justify-between p-6 md:p-10'
      : 'relative min-h-[680px] w-full overflow-hidden flex flex-col justify-between p-6 md:p-10'
    }
   >
    {/* Top header & active material treatment readout */}
    <div className="relative z-20 flex flex-col gap-3">
     {isScrollMode && (
      <div className="flex flex-col gap-1.5">
       <div className="flex items-center justify-between font-mono text-[0.68rem] uppercase tracking-[0.24em] text-[#8fd694]">
        <span>SCROLL · {String(scrollPct).padStart(2, '0')}%</span>
        <span>SPECIMEN 0{activeIndex + 1} / 0{safeCount}</span>
       </div>
       <div className="h-[2px] w-full bg-[#8fd694]/20 overflow-hidden" aria-hidden="true">
        <div className="h-full bg-[#8fd694]" style={{ width: `${scrollPct}%` }} />
       </div>
      </div>
     )}
     <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
      <header className="pointer-events-none">
       <div className="font-mono text-[0.7rem] font-bold uppercase tracking-[0.26em] text-[#8fd694]">
        MATERIAL TREATMENTS · 080
       </div>
       <h2 className="mt-1.5 text-[clamp(1.9rem,4vw,3.4rem)] font-black tracking-tighter text-[#e6efe8] leading-[0.95] italic">
        Glass &amp; <span className="text-[#8fd694]">Liquid</span>
       </h2>
       <p className="mt-2 text-xs md:text-sm text-[#e6efe8]/75 tracking-[0.2em] uppercase">
        {isScrollMode ? 'Scroll to rotate orbital specimens & fresnel sheen' : 'Dichroic Fresnel · Anisotropic Steel · Mercury'}
       </p>
      </header>

      <div className="pointer-events-auto bg-[#0b1712]/88 backdrop-blur-xs border border-[#8fd694]/30 px-4 py-3 lg:text-right max-w-sm">
       <div className="font-mono text-[0.68rem] uppercase tracking-[0.22em] text-[#8fd694]">
        SPECIMEN 0{activeIndex + 1} / 0{safeCount}
       </div>
       <h3
        id="treatment-current-name"
        className="mt-1 text-[clamp(1.2rem,2.2vw,1.75rem)] font-black tracking-tight text-[#e6efe8] leading-none"
       >
        {currentMat.name}
       </h3>
       <p
        id="treatment-current-desc"
        className="mt-1.5 text-xs text-[#b9e4c9] tracking-wide"
       >
        {currentMat.desc}
       </p>
       <div className="mt-3 flex lg:justify-end gap-2">
        <button
         type="button"
         onClick={goPrev}
         aria-label="Previous material treatment"
         className="px-2.5 py-1 border border-[#8fd694]/35 bg-[#0b1712] text-xs font-mono uppercase tracking-wider text-[#e6efe8] hover:border-[#8fd694] hover:text-[#8fd694] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8fd694] transition-colors cursor-pointer"
        >
         ← Prev
        </button>
        <button
         type="button"
         onClick={goNext}
         aria-label="Next material treatment"
         className="px-2.5 py-1 border border-[#8fd694] bg-[#8fd694] text-xs font-mono font-bold uppercase tracking-wider text-[#0b1712] hover:bg-[#b9e4c9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8fd694] transition-colors cursor-pointer"
        >
         Next →
        </button>
       </div>
      </div>
     </div>
    </div>

    {/* Bottom material tabs */}
    <nav
     className="relative z-20 flex flex-wrap justify-center gap-2.5 md:gap-3 pt-4 border-t border-[#8fd694]/20"
     role="tablist"
     aria-label="Material treatments"
    >
     {materials.slice(0, safeCount).map((mat, i) => {
      const active = i === activeIndex;
      return (
       <button
        key={mat.name}
        type="button"
        role="tab"
        aria-selected={active}
        aria-controls={`material-${i}`}
        data-index={String(i)}
        onClick={() => goToIndex(i)}
        className={`px-3.5 py-2 border text-left transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8fd694] ${
         active
          ? 'bg-[#8fd694]/18 border-[#8fd694] text-[#8fd694] shadow-[0_0_20px_rgba(143,214,148,0.22)] -translate-y-0.5'
          : 'bg-[#0b1712]/88 border-[#8fd694]/25 text-[#e6efe8]/85 hover:border-[#8fd694]/65'
        }`}
       >
        <span className="block font-mono text-[0.62rem] tracking-widest opacity-80">
         0{i + 1}
        </span>
        <span id={`material-${i}`} className="block text-xs font-bold tracking-tight uppercase">
         {mat.name}
        </span>
       </button>
      );
     })}
    </nav>

    <p className="sr-only" aria-live="polite">
     Material {activeIndex + 1} of {safeCount}: {currentMat.name}. Use arrow keys to navigate.
    </p>
   </div>
  </section>
 );
}

export default COMP080_GlassMetallicLiquidTreatments;
