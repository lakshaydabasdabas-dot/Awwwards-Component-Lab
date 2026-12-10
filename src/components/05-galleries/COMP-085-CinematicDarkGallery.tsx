import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useInteractionMode } from '../../lib/interaction/modeContext';

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const VERTEX_SHADER = `
varying vec3 vNormal;
varying vec3 vPosition;
varying vec2 vUv;
varying float vElevation;
uniform float uTime;
uniform float uDisplacement;
uniform float uScroll;
void main() {
  vNormal = normalMatrix * normal;
  vPosition = position;
  vUv = uv;
  float disp = sin(position.x * 2.0 + uTime + uScroll * 6.28318) * cos(position.y * 2.2 + uTime * 0.8 - uScroll * 3.14159) * 0.14;
  disp += sin(position.y * 3.0 - uTime * 0.55 + uScroll * 4.0) * 0.06;
  vElevation = disp * uDisplacement;
  vec3 newPosition = position + normal * disp * uDisplacement;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(newPosition, 1.0);
}
`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const FRAGMENT_SHADER = `
varying vec3 vNormal;
varying vec3 vPosition;
varying vec2 vUv;
varying float vElevation;
uniform float uTime;
uniform float uFocus;
uniform float uScroll;
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform vec3 uRimColor;
uniform sampler2D uGrain;
void main() {
  vec3 N = normalize(vNormal);
  vec3 V = normalize(vec3(sin(uScroll * 6.28318) * 0.45, sin(uScroll * 3.14159) * 0.25, 1.8));
  float fresnel = pow(1.0 - max(abs(dot(N, V)), 0.0), 2.1);
  float iridescent = sin(uTime * 1.8 + vPosition.x * 1.5 + vPosition.y * 1.1 + uScroll * 6.28318) * 0.5 + 0.5;
  vec3 base = mix(uColorA, uColorB, 0.25 + iridescent * 0.45 + fresnel * 0.45 + uFocus * 0.35);
  base += uRimColor * pow(fresnel, 1.4) * (0.65 + uFocus * 0.65);

  float borderX = step(vUv.x, 0.025) + step(0.975, vUv.x);
  float borderY = step(vUv.y, 0.02) + step(0.98, vUv.y);
  float border = clamp(borderX + borderY, 0.0, 1.0);
  base = mix(base, uRimColor, border * (0.45 + uFocus * 0.5));

  vec4 grain = texture2D(uGrain, vUv * 2.2 + uTime * 0.04 + vec2(uScroll * 0.3, 0.0));
  float noise = (grain.r * 2.0 - 1.0) * 0.045;
  vec3 color = base + vec3(noise);
  float alpha = 0.84 + fresnel * 0.14 + uFocus * 0.08;
  gl_FragColor = vec4(color, clamp(alpha, 0.0, 1.0));
}
`;

// <----INSERT YOUR GALLERY ITEMS----->
const PLATE_TITLES = [
  'OBSIDIAN STUDY',
  'FRESNEL NOCTURNE',
  'SILVER HALIDE',
  'MERCURY VEIL',
  'ANAMORPHIC IV',
  'DEEP APERTURE',
  'SOLARIZED SILK',
  'CHROMATIC VOID',
  'CHAMBER 09',
  'MONOLITH X',
  'NOIR EXPOSURE',
  'ECLIPSE XII',
];

// <----INSERT YOUR GALLERY ITEMS----->
export function COMP_085_CinematicDarkGallery({
  className = '',
  count = 12,
}: {
  className?: string;
  count?: number;
} = {}): React.ReactElement {
  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const scrollOuterRef = useRef<HTMLElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number>(0);
  const pointerRef = useRef({ x: 0, y: 0 });
  const activeIndexRef = useRef(0);
  const reducedRef = useRef(false);
  const isScrollModeRef = useRef(isScrollMode);
  isScrollModeRef.current = isScrollMode;
  const scrollProgressRef = useRef(0);
  const scrollVelocityRef = useRef(0);

  const frameCount = Math.max(6, Math.min(count, 20));
  const plates = useMemo(
    () =>
      Array.from({ length: frameCount }, (_, i) => ({
        index: i,
        label: PLATE_TITLES[i % PLATE_TITLES.length],
        code: `PLT-${String(i + 1).padStart(2, '0')}`,
      })),
    [frameCount],
  );

  const [activeIndex, setActiveIndex] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mql.matches);
    reducedRef.current = mql.matches;
    const onChange = () => {
      setReducedMotion(mql.matches);
      reducedRef.current = mql.matches;
    };
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  const selectPlate = useCallback(
    (idx: number) => {
      const next = ((idx % frameCount) + frameCount) % frameCount;
      activeIndexRef.current = next;
      setActiveIndex(next);
    },
    [frameCount],
  );

  const goNext = useCallback(() => selectPlate(activeIndexRef.current + 1), [selectPlate]);
  const goPrev = useCallback(() => selectPlate(activeIndexRef.current - 1), [selectPlate]);

  const handlePointerMove = useCallback((event: PointerEvent) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const nx = (event.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const ny = (event.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    pointerRef.current = { x: nx * 1.4, y: ny * 1.4 };
  }, []);

  const handlePointerLeave = useCallback(() => {
    pointerRef.current = { x: 0, y: 0 };
  }, []);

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
          const nextIdx = Math.min(frameCount - 1, Math.round(p * (frameCount - 1)));
          activeIndexRef.current = nextIdx;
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
  }, [isScrollMode, frameCount]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return undefined;

    let disposed = false;
    container.addEventListener('pointermove', handlePointerMove);
    container.addEventListener('pointerleave', handlePointerLeave);

    const w0 = Math.max(1, container.clientWidth);
    const h0 = Math.max(1, container.clientHeight);
    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x06070a);
    scene.fog = new THREE.FogExp2(0x06070a, 0.032);

    const camera = new THREE.PerspectiveCamera(42, w0 / h0, 0.1, 120);
    camera.position.set(0, 0, 8.6);

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(w0, h0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;

    // Grain noise texture
    const grainSize = 256;
    const grainCanvas = document.createElement('canvas');
    grainCanvas.width = grainSize;
    grainCanvas.height = grainSize;
    // <----INSERT YOUR GALLERY ITEMS----->
    const grainCtx = grainCanvas.getContext('2d');
    if (grainCtx) {
      const imgData = grainCtx.createImageData(grainSize, grainSize);
      for (let i = 0; i < imgData.data.length; i += 4) {
        const v = Math.random() * 255;
        imgData.data[i] = v;
        imgData.data[i + 1] = v;
        imgData.data[i + 2] = v;
        imgData.data[i + 3] = 255;
      }
      grainCtx.putImageData(imgData, 0, 0);
    }
    const grainTexture = new THREE.CanvasTexture(grainCanvas);
    grainTexture.wrapS = THREE.RepeatWrapping;
    grainTexture.wrapT = THREE.RepeatWrapping;

    // <----3D-DESIGN OF YOUR CHOICE----->
    const geometry = new THREE.PlaneGeometry(1.65, 2.2, 24, 32);
    const materials: THREE.ShaderMaterial[] = [];
    const plateMeshes: THREE.Mesh[] = [];
    const group = new THREE.Group();
    const radius = 5.1;

    for (let i = 0; i < frameCount; i++) {
      // <----INSERT YOUR CARD DESIGN----->
      const mat = new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uDisplacement: { value: 0.55 },
          uFocus: { value: i === 0 ? 1 : 0 },
          uScroll: { value: 0 },
          uColorA: { value: new THREE.Color(0x101122) },
          uColorB: { value: new THREE.Color(0x4c1d95) },
          uRimColor: { value: new THREE.Color(0x818cf8) },
          uGrain: { value: grainTexture },
        },
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        transparent: true,
        side: THREE.DoubleSide,
      });
      materials.push(mat);

      const theta = (i / frameCount) * Math.PI * 2;
      const elevation = Math.sin(theta * 2.0) * 0.85;
      const x = Math.cos(theta) * radius;
      const z = Math.sin(theta) * radius;

      // <----3D-DESIGN OF YOUR CHOICE----->
      const mesh = new THREE.Mesh(geometry, mat);
      mesh.position.set(x, elevation, z);
      mesh.lookAt(0, 0, 0);
      mesh.userData = {
        index: i,
        theta,
        baseY: elevation,
        baseRotZ: Math.sin(i * 1.4) * 0.12,
      };
      group.add(mesh);
      plateMeshes.push(mesh);
    }
    group.position.y = 0.1;
    scene.add(group);

    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    const onPlateClick = (e: MouseEvent) => {
      if ((e.target as HTMLElement)?.closest('button')) return;
      const rect = container.getBoundingClientRect();
      pointerNdc.set(
        ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1,
        -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1,
      );
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(plateMeshes);
      if (hits.length > 0) {
        const idx = (hits[0].object as THREE.Mesh).userData.index as number;
        selectPlate(idx);
      }
    };
    container.addEventListener('click', onPlateClick);

    let orbitAngle = 0;
    let elapsed = 0;

    const animate = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      rafRef.current = requestAnimationFrame(animate);

      const isReduced = reducedRef.current;
      if (!isReduced) {
        elapsed += 0.016;
      }

      const sp = scrollProgressRef.current;
      const sv = scrollVelocityRef.current;
      scrollVelocityRef.current *= 0.88;

      if (isScrollModeRef.current && !isReduced) {
        camera.position.z = 8.6 - Math.sin(sp * Math.PI) * 1.15 + Math.min(0.9, Math.abs(sv) * 9.0);
        camera.position.y = Math.sin(sp * Math.PI * 2) * 0.25;
      } else {
        camera.position.set(0, 0, 8.6);
      }

      const targetOrbit = isScrollModeRef.current
        ? -((sp * (frameCount - 1)) / frameCount) * Math.PI * 2 + Math.PI * 0.5
        : -(activeIndexRef.current / frameCount) * Math.PI * 2 + Math.PI * 0.5;
      let diff = targetOrbit - orbitAngle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      orbitAngle += isReduced ? diff : diff * (isScrollModeRef.current ? 0.18 : 0.08);

      const mx = pointerRef.current.x;
      const my = pointerRef.current.y;
      group.rotation.y = orbitAngle + (isScrollModeRef.current ? 0 : mx * 0.25);
      group.rotation.x = isScrollModeRef.current && !isReduced ? (sp - 0.5) * 0.26 - sv * 0.8 : -my * 0.16;

      const breathe = isReduced ? 0.5 : Math.sin(elapsed * 1.1) * 0.5 + 0.5;
      const velDisp = isScrollModeRef.current && !isReduced ? Math.min(0.9, Math.abs(sv) * 14) : 0;

      group.children.forEach((child, idx) => {
        const mesh = child as THREE.Mesh;
        const data = mesh.userData as { baseY: number; baseRotZ: number };
        const isCurrent = idx === activeIndexRef.current;
        const wave = isReduced ? 0 : Math.sin(elapsed * 1.2 + idx * 0.7) * 0.14;
        mesh.position.y = data.baseY + wave;
        mesh.rotation.z = data.baseRotZ + (isReduced ? 0 : Math.cos(elapsed * 0.8 + idx) * 0.04);
        const targetScale = isCurrent ? 1.22 : 0.94;
        mesh.scale.setScalar(mesh.scale.x + (targetScale - mesh.scale.x) * 0.12);

        const mat = materials[idx];
        mat.uniforms.uTime.value = elapsed;
        mat.uniforms.uScroll.value = isScrollModeRef.current ? sp : 0;
        mat.uniforms.uDisplacement.value = isReduced ? 0.15 : 0.5 + breathe * 0.28 + velDisp;
        mat.uniforms.uFocus.value += ((isCurrent ? 1.0 : 0.0) - mat.uniforms.uFocus.value) * 0.12;
      });

      renderer.render(scene, camera);
    };
    animate();

    const onResize = () => {
      if (disposed) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    ro?.observe(container);
    window.addEventListener('resize', onResize);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafRef.current);
      ro?.disconnect();
      window.removeEventListener('resize', onResize);
      container.removeEventListener('click', onPlateClick);
      container.removeEventListener('pointermove', handlePointerMove);
      container.removeEventListener('pointerleave', handlePointerLeave);
      geometry.dispose();
      materials.forEach((m) => m.dispose());
      grainTexture.dispose();
      renderer.dispose();
    };
  }, [frameCount, handlePointerMove, handlePointerLeave, selectPlate]);

  const activePlate = plates[activeIndex] ?? plates[0];
  const scrollPct = Math.round(scrollProgress * 100);

  return (
    <section
      ref={scrollOuterRef}
      className={
        isScrollMode
          ? `relative min-h-[250vh] w-full overflow-x-clip bg-[#06070a] text-[#f4f4f0] ${className}`
          : `relative min-h-[700px] w-full overflow-hidden bg-[#06070a] text-[#f4f4f0] ${className}`
      }
      role="region"
      aria-label="Cinematic dark gallery"
      data-preview-ready="true"
      tabIndex={-1}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          goNext();
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          goPrev();
        }
      }}
    >
      <div
        ref={containerRef}
        className={
          isScrollMode
            ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-x-clip flex flex-col justify-between p-6 md:p-10'
            : 'relative min-h-[700px] w-full overflow-hidden flex flex-col justify-between p-6 md:p-10'
        }
      >
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block z-0 pointer-events-none" aria-hidden="true" />

        {/* Top HUD */}
        <div className="relative z-10 pointer-events-none flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono uppercase tracking-[0.25em] text-[#a5b4fc]/90">
            <span>[ GALLERY · 085 ]</span>
            <div className="flex items-center gap-4">
              {isScrollMode && (
                <span className="text-[#e0e7ff]">
                  SCROLL · {String(scrollPct).padStart(2, '0')}% · {String(activeIndex + 1).padStart(2, '0')}/{String(frameCount).padStart(2, '0')}
                </span>
              )}
              <span>{activePlate.code} // {activePlate.label}</span>
            </div>
          </div>
          {isScrollMode && (
            <div className="h-[2px] w-full bg-white/10 overflow-hidden" aria-hidden="true">
              <div className="h-full bg-[#818cf8]" style={{ width: `${scrollPct}%` }} />
            </div>
          )}
        </div>

        {/* Center Display Masthead */}
        <div className="relative z-10 pointer-events-none flex flex-col items-center justify-center text-center my-auto px-4">
          <div className="rounded-3xl bg-[#06070a]/68 backdrop-blur-xs border border-[#818cf8]/20 px-7 py-5 md:px-10 md:py-7 shadow-[0_18px_50px_rgba(6,7,10,0.75)]">
            <h2
              className="text-[clamp(2.4rem,6.2vw,5rem)] font-black tracking-tight text-[#f4f4f0] drop-shadow-[0_0_28px_rgba(99,102,241,0.45)] italic leading-none"
              style={{ fontVariationSettings: `'wght' 950` }}
            >
              CINEMATIC <span className="text-[#a5b4fc] font-light not-italic tracking-[0.18em]">DARK</span>
            </h2>
            <p className="mt-4 text-[#cbd5e1] text-[clamp(0.82rem,1.3vw,1rem)] tracking-[0.22em] max-w-xl uppercase">
              Iridescent fresnel shader &bull; volumetric grain &bull; orbital displacement ring
            </p>
          </div>
        </div>

        {/* Bottom Interactive Controls */}
        <div className="relative z-10 flex flex-col gap-3 border-t border-white/10 pt-4">
          {isScrollMode && (
            <div className="w-full overflow-hidden" aria-hidden="true">
              <div
                className="flex items-center gap-3 w-max"
                style={{
                  transform: reducedMotion
                    ? undefined
                    : `translate3d(${-scrollProgress * 45}%, 0, 0)`,
                }}
              >
                {plates.map((p) => {
                  const isSel = p.index === activeIndex;
                  return (
                    <span
                      key={p.code}
                      className={`px-2.5 py-0.5 rounded border font-mono text-[0.65rem] tracking-widest uppercase transition-colors ${
                        isSel
                          ? 'border-[#818cf8] bg-[#4f46e5]/40 text-white'
                          : 'border-white/10 bg-[#0c0e18]/60 text-[#a5b4fc]/60'
                      }`}
                    >
                      {p.code} · {p.label}
                    </span>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous cinematic plate"
                className="px-3 py-1.5 rounded border border-[#818cf8]/40 bg-[#0c0e18]/80 text-xs font-mono uppercase tracking-widest text-[#e0e7ff] hover:border-[#818cf8] hover:bg-[#4f46e5]/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#818cf8] transition-colors cursor-pointer"
              >
                ← Prev
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label="Next cinematic plate"
                className="px-3 py-1.5 rounded border border-[#818cf8] bg-[#4f46e5]/40 text-xs font-mono uppercase tracking-widest text-white hover:bg-[#6366f1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#818cf8] transition-colors cursor-pointer"
              >
                Next →
              </button>
            </div>

            <div className="flex items-center gap-1.5" role="tablist" aria-label="Cinematic plates">
              {plates.map((p) => {
                const isSel = p.index === activeIndex;
                return (
                  <button
                    key={p.code}
                    type="button"
                    role="tab"
                    aria-selected={isSel}
                    aria-label={`${p.code} ${p.label}`}
                    onClick={() => selectPlate(p.index)}
                    className={`h-2 rounded-full transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#818cf8] cursor-pointer ${
                      isSel ? 'w-7 bg-[#818cf8]' : 'w-2 bg-white/25 hover:bg-white/55'
                    }`}
                  />
                );
              })}
            </div>

            <span className="font-mono text-[0.72rem] text-[#a5b4fc]/80 tracking-widest uppercase">
              {reducedMotion
                ? 'REDUCED MOTION'
                : isScrollMode
                  ? 'SCROLL TO ORBIT PLATES'
                  : 'MOVE POINTER TO ORBIT'}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

export default COMP_085_CinematicDarkGallery;

export function geometryDispose(scene: THREE.Scene) {
  scene.traverse((object) => {
    const mesh = object as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    if (mesh.material) {
      if (Array.isArray(mesh.material)) mesh.material.forEach((m) => m.dispose());
      else mesh.material.dispose();
    }
  });
}
