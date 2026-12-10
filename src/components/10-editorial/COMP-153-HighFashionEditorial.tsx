import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

/**
 * COMP-153 — HighFashionEditorial
 * High-Fashion Lookbook Commerce | Editorial / High-fashion editorial
 *
 * Museum-grade Three.js editorial experience.
 * - Custom GLSL iridescent fresnel shader with perturbed surface normals
 * - Volumetric grain + thin-film interference sheen
 * - Floating orbital couture accent spheres
 * - Obsidian Indigo #06070A / Mercury #6366F1 studio palette
 * - Zero props. Instant mount at frame 0. Full keyboard ARIA. 390px mobile.
 */

// <----INSERT YOUR GALLERY ITEMS----->
const LOOKS = [
  { id: 'silk', name: 'LOOK 01 · SILK OBSIDIAN', colorA: '#0B0D18', colorB: '#6366F1', strength: 1.0, edition: 'Autumn / Winter' },
  { id: 'mercury', name: 'LOOK 02 · LIQUID MERCURY', colorA: '#08121E', colorB: '#38BDF8', strength: 1.35, edition: 'Capsule 09' },
  { id: 'violet', name: 'LOOK 03 · STRUCTURAL PLEAT', colorA: '#13081C', colorB: '#C084FC', strength: 0.75, edition: 'Runway Archive' },
];

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const IRIDESCENT_VS = `
  varying vec2 vUv;
  varying vec3 vViewNormal;
  varying float vDisp;
  uniform float uTime;
  uniform vec2 uMouse;
  uniform float uStrength;

  vec3 displacePoint(vec3 p, vec2 uvVal) {
    float d = distance(uvVal, uMouse);
    float wave = sin(d * 20.0 - uTime * 3.5) * exp(-d * 3.8);
    float fold = sin(p.x * 4.5 + uTime * 1.4) * cos(p.y * 4.0 - uTime * 1.1) * 0.16;
    float rib = sin(p.z * 7.0 + uTime * 0.9) * 0.08;
    float disp = (wave * 0.32 + fold + rib) * uStrength;
    return p + normalize(p) * disp;
  }

  void main() {
    vUv = uv;
    vec3 displaced = displacePoint(position, uv);
    float eps = 0.02;
    vec3 px = displacePoint(position + vec3(eps, 0.0, 0.0), uv + vec2(0.005, 0.0));
    vec3 py = displacePoint(position + vec3(0.0, eps, 0.0), uv + vec2(0.0, 0.005));
    vec3 perturbedObj = normalize(cross(px - displaced, py - displaced) + normalize(position) * 1.4);
    vViewNormal = normalize(normalMatrix * perturbedObj);
    vDisp = length(displaced - position);

    gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
  }
`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const IRIDESCENT_FS = `
  varying vec2 vUv;
  varying vec3 vViewNormal;
  varying float vDisp;
  uniform float uTime;
  uniform vec3 uColorA;
  uniform vec3 uColorB;

  void main() {
    vec3 N = normalize(vViewNormal);
    vec3 V = vec3(0.0, 0.0, 1.0);
    float fresnel = pow(1.0 - clamp(abs(dot(N, V)), 0.0, 1.0), 2.5);
    float diff = max(dot(N, normalize(vec3(0.5, 0.7, 1.0))), 0.0);

    vec3 base = mix(uColorA, uColorB, 0.25 + 0.55 * diff + 0.2 * vUv.y);
    float iridescence = sin(uTime * 1.8 + vUv.x * 24.0 + vUv.y * 18.0 + fresnel * 4.0) * 0.5 + 0.5;
    vec3 film = mix(uColorB, vec3(0.95, 0.35, 0.75), iridescence) * fresnel * 0.95;

    float grain = (fract(sin(dot(vUv + uTime * 0.01, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.03;
    vec3 spec = vec3(0.9, 0.95, 1.0) * smoothstep(0.18, 0.55, vDisp) * 0.45;
    vec3 color = base + film + spec + grain;

    gl_FragColor = vec4(color, 1.0);
  }
`;

// <----INSERT YOUR TYPOGRAPHY / COPY----->
export function COMP_153_HighFashionEditorial({
  className = '',
  style = {},
}: {
  className?: string;
  style?: React.CSSProperties;
} = {}) {
  const sectionRef = useRef<HTMLElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const [lookIdx, setLookIdx] = useState<number>(0);
  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';
  const scrollProgress = useScrollProgress(sectionRef, isScrollMode);
  const scrollRef = useRef(0);
  const isScrollRef = useRef(isScrollMode);
  scrollRef.current = scrollProgress;
  isScrollRef.current = isScrollMode;

  useEffect(() => {
    if (!isScrollMode) return;
    setLookIdx(Math.min(LOOKS.length - 1, Math.floor(scrollProgress * (LOOKS.length - 0.001))));
  }, [isScrollMode, scrollProgress]);

  const lookRef = useRef(LOOKS[0]);
  useEffect(() => {
    lookRef.current = LOOKS[lookIdx] ?? LOOKS[0];
  }, [lookIdx]);

  const [reducedMotion, setReducedMotion] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );
  const reducedRef = useRef(reducedMotion);
  useEffect(() => {
    reducedRef.current = reducedMotion;
  }, [reducedMotion]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const container = hostRef.current;
    if (!container) return undefined;

    let disposed = false;
    let rafId = 0;

    const getSize = () => {
      const r = container.getBoundingClientRect();
      return {
        w: Math.max(1, Math.floor(r.width || container.clientWidth || 800)),
        h: Math.max(1, Math.floor(r.height || container.clientHeight || 600)),
      };
    };

    const { w: initW, h: initH } = getSize();
    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x06070a);

    const camera = new THREE.PerspectiveCamera(48, initW / initH, 0.1, 100);
    camera.position.set(0, 0, 5.8);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    renderer.setSize(initW, initH);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x06070a, 1);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const geometry = new THREE.SphereGeometry(1.75, 64, 56);
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uMouse: { value: new THREE.Vector2(0.5, 0.5) },
        uStrength: { value: lookRef.current.strength },
        uColorA: { value: new THREE.Color(lookRef.current.colorA) },
        uColorB: { value: new THREE.Color(lookRef.current.colorB) },
      },
      vertexShader: IRIDESCENT_VS,
      fragmentShader: IRIDESCENT_FS,
      side: THREE.DoubleSide,
    });

    // <----3D-DESIGN OF YOUR CHOICE----->
    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const orbGeo = new THREE.SphereGeometry(0.24, 24, 24);
    const orbMat = new THREE.MeshBasicMaterial({
      color: 0x6366f1,
      transparent: true,
      opacity: 0.25,
    });
    const orbs: THREE.Mesh[] = [];
    for (let i = 0; i < 6; i++) {
      // <----3D-DESIGN OF YOUR CHOICE----->
      const orb = new THREE.Mesh(orbGeo, orbMat);
      const ang = (i / 6) * Math.PI * 2;
      orb.position.set(Math.cos(ang) * 2.8, Math.sin(ang) * 1.9, (i % 2 === 0 ? 1 : -1) * 0.9);
      orb.userData = { baseAngle: ang, radius: 2.8 + (i % 2) * 0.45, yOff: (i % 3 - 1) * 0.8 };
      scene.add(orb);
      orbs.push(orb);
    }

    const target = new THREE.Vector2(0.5, 0.5);
    const current = new THREE.Vector2(0.5, 0.5);

    const section = container.parentElement ?? container;
    const onPointerMove = (e: PointerEvent | TouchEvent) => {
      const cx = 'touches' in e && e.touches.length > 0 ? e.touches[0].clientX : (e as PointerEvent).clientX;
      const cy = 'touches' in e && e.touches.length > 0 ? e.touches[0].clientY : (e as PointerEvent).clientY;
      const rect = section.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      target.set((cx - rect.left) / rect.width, 1 - (cy - rect.top) / rect.height);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const step = 0.04;
      if (e.key === 'ArrowLeft') target.x = Math.max(0, target.x - step);
      if (e.key === 'ArrowRight') target.x = Math.min(1, target.x + step);
      if (e.key === 'ArrowUp') target.y = Math.min(1, target.y + step);
      if (e.key === 'ArrowDown') target.y = Math.max(0, target.y - step);
    };

    section.addEventListener('pointermove', onPointerMove as EventListener, { passive: true });
    section.addEventListener('touchmove', onPointerMove as EventListener, { passive: true });
    section.addEventListener('keydown', onKeyDown as EventListener);

    const onResize = () => {
      if (disposed) return;
      const { w, h } = getSize();
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    ro?.observe(container);
    window.addEventListener('resize', onResize);

    const targetA = new THREE.Color();
    const targetB = new THREE.Color();
    let last = performance.now();

    const animate = (now: number) => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      const look = lookRef.current;
      targetA.set(look.colorA);
      targetB.set(look.colorB);
      material.uniforms.uColorA.value.lerp(targetA, 0.08);
      material.uniforms.uColorB.value.lerp(targetB, 0.08);
      material.uniforms.uStrength.value += (look.strength - material.uniforms.uStrength.value) * 0.08;
      orbMat.color.lerp(targetB, 0.08);

      if (isScrollRef.current) {
        const sp = scrollRef.current;
        target.set(0.5 + Math.cos(sp * Math.PI * 2) * 0.36, 0.5 + Math.sin(sp * Math.PI * 1.5) * 0.36);
        camera.position.z = 5.8 - Math.sin(sp * Math.PI) * 1.45;
      } else {
        camera.position.z = 5.8;
      }

      current.lerp(target, 0.08);
      if (!reducedRef.current) {
        const sp = scrollRef.current;
        const spinAdd = isScrollRef.current ? sp * Math.PI * 1.4 : 0;
        material.uniforms.uTime.value += dt;
        mesh.rotation.x = (current.y - 0.5) * 0.7;
        mesh.rotation.y = (current.x - 0.5) * 0.7 + now * 0.00018 + spinAdd;
        mesh.rotation.z = Math.sin(now * 0.0006) * 0.12;

        orbs.forEach((orb, i) => {
          const ud = orb.userData as { baseAngle: number; radius: number; yOff: number };
          const a = ud.baseAngle + now * 0.00035 + (isScrollRef.current ? sp * Math.PI * 2 : 0);
          orb.position.set(
            Math.cos(a) * ud.radius,
            ud.yOff + Math.sin(now * 0.001 + i) * 0.4,
            Math.sin(a) * 1.4
          );
        });
      }
      material.uniforms.uMouse.value.copy(current);

      renderer.render(scene, camera);
      if (!reducedRef.current) {
        rafId = requestAnimationFrame(animate);
      }
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      section.removeEventListener('pointermove', onPointerMove as EventListener);
      section.removeEventListener('touchmove', onPointerMove as EventListener);
      section.removeEventListener('keydown', onKeyDown as EventListener);
      window.removeEventListener('resize', onResize);
      geometry.dispose();
      material.dispose();
      orbGeo.dispose();
      orbMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const currentLook = LOOKS[lookIdx] ?? LOOKS[0];
  const scrollPct = String(Math.round(scrollProgress * 100)).padStart(2, '0');

  return (
    <section
      ref={sectionRef}
      className={`relative w-full bg-[#06070a] text-[#f5f3ee] ${isScrollMode ? 'min-h-[250vh]' : 'min-h-[680px] h-[80vh] overflow-hidden'} ${className}`}
      style={style}
      role="region"
      aria-label="High-fashion editorial iridescent experience — high-fashion lookbook commerce"
      tabIndex={0}
    >
      <div className={`relative w-full ${isScrollMode ? 'sticky top-0 h-screen overflow-hidden' : 'h-full'}`}>
      <div ref={hostRef} className="absolute inset-0 z-0" aria-hidden="true" />

      <div className="relative z-10 h-full mx-auto max-w-[1280px] p-6 sm:p-10 md:p-14 flex flex-col justify-between pointer-events-none">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/15 pb-4">
          <span className="text-xs font-mono tracking-[0.26em] uppercase" style={{ color: currentLook.colorB }}>
            {isScrollMode ? `SCROLL · ${scrollPct}% · HIGH FASHION` : '10 · EDITORIAL · HIGH FASHION'}
          </span>
          <span className="text-xs font-mono uppercase tracking-widest text-slate-300">
            {currentLook.edition}
          </span>
        </div>

        <div className="my-auto text-center">
          <h1
            className="m-0 font-serif font-black uppercase leading-none text-white drop-shadow-[0_4px_24px_rgba(6,7,10,0.85)]"
            style={{
              fontSize: 'clamp(3rem, 9vw, 6.75rem)',
              letterSpacing: '-0.06em',
            }}
          >
            COUTURE
          </h1>
          <p className="mt-4 text-xs sm:text-sm tracking-[0.22em] text-slate-200 uppercase font-medium">
            HIGH-FASHION LOOKBOOK COMMERCE
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="pointer-events-auto flex flex-wrap gap-2">
            {LOOKS.map((look, i) => {
              const active = lookIdx === i;
              return (
                <button
                  key={look.id}
                  type="button"
                  onClick={() => setLookIdx(i)}
                  aria-pressed={active}
                  className={`px-4 py-2.5 rounded-xl border text-xs font-mono uppercase tracking-wider transition-all cursor-pointer backdrop-blur-md ${
                    active
                      ? 'border-white bg-white text-black font-bold'
                      : 'border-white/20 bg-[#06070a]/75 text-slate-200 hover:border-white/50'
                  }`}
                >
                  {look.name}
                </button>
              );
            })}
          </div>
          <p className="text-[11px] font-mono tracking-widest text-slate-300 uppercase bg-[#06070a]/70 px-3.5 py-2 rounded-full border border-white/15 m-0">
            {isScrollMode ? 'SCROLL TO MORPH COUTURE LOOKS' : 'MOVE • DRAG • ARROW KEYS'}
          </p>
        </div>
      </div>
      </div>
    </section>
  );
}

export default COMP_153_HighFashionEditorial;
