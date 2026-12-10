import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useInteractionMode } from '../../lib/interaction/modeContext';

export interface COMP082Props {
  /** Accessible label for screen readers. */
  ariaLabel?: string;
  /** Number of gallery cards. */
  count?: number;
  /** 3D card tilt intensity. */
  tilt?: number;
  /** Shadow offset intensity. */
  shadow?: number;
  /** When true, respects prefers-reduced-motion (disables continuous tilt). */
  reducedMotion?: boolean;
}

const DEFAULT_COUNT = 5;

// <----INSERT YOUR GALLERY ITEMS----->
const ITEMS = [
  { title: 'BLOCK ONE', subtitle: 'Raw concrete structure', code: 'M-01' },
  { title: 'BLOCK TWO', subtitle: 'Exposed formwork detail', code: 'M-02' },
  { title: 'BLOCK THREE', subtitle: 'Brutalist massing study', code: 'M-03' },
  { title: 'BLOCK FOUR', subtitle: 'Monolithic facade', code: 'M-04' },
  { title: 'BLOCK FIVE', subtitle: 'Raw material honesty', code: 'M-05' },
];

/**
 * COMP-082 — Neo-brutalism Gallery
 * Palette: Mineral Stone (#EAE8E3 / #C85A32 / #141414)
 *
 * A hard-edged neo-brutalist gallery: thick borders, deep drop shadows, oversized
 * clamp() typography, 3D card tilt via Three.js GLSL, magnetic spring choreography,
 * full keyboard ARIA, and prefers-reduced-motion. Mounts at frame 0.
 */
// <----INSERT YOUR GALLERY ITEMS----->
export function COMP082_NeoBrutalismGallery({
  ariaLabel = 'Neo-brutalism gallery',
  count = DEFAULT_COUNT,
  tilt = 12,
  shadow = 10,
  reducedMotion = false,
}: COMP082Props): React.ReactElement {
  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';

  const outerRef = useRef<HTMLElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const railViewportRef = useRef<HTMLDivElement>(null);
  const railTrackRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number>(0);
  const timeRef = useRef(0);
  const currentAngleRef = useRef(0);
  const targetIndexRef = useRef(0);
  const activeIndexRef = useRef(0);
  const pointerTargetRef = useRef({ x: 0.5, y: 0.5, active: false });
  const smoothPointerRef = useRef({ x: 0.5, y: 0.5 });
  const scrollTargetRef = useRef(0);
  const scrollCurrentRef = useRef(0);
  const scrollVelocityRef = useRef(0);
  const scrollDrivenRef = useRef(false);
  const scrollModeRef = useRef(isScrollMode);

  const handlePointerMove = useCallback((e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    pointerTargetRef.current.x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    pointerTargetRef.current.y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    pointerTargetRef.current.active = true;
  }, []);

  const handlePointerLeave = useCallback(() => {
    pointerTargetRef.current.active = false;
  }, []);

  const visibleItems = useMemo(
    () => ITEMS.slice(0, Math.max(1, Math.min(count, ITEMS.length))),
    [count],
  );
  const safeCount = visibleItems.length;

  const [activeIndex, setActiveIndex] = useState(0);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [maxRailShift, setMaxRailShift] = useState(0);
  const [isReduced, setIsReduced] = useState(reducedMotion);
  const tiltRef = useRef(tilt);
  const reducedRef = useRef(isReduced);

  useEffect(() => {
    scrollModeRef.current = isScrollMode;
    if (!isScrollMode) {
      scrollTargetRef.current = 0;
      scrollCurrentRef.current = 0;
      scrollVelocityRef.current = 0;
      scrollDrivenRef.current = false;
      setScrollProgress(0);
    }
  }, [isScrollMode]);

  useEffect(() => {
    tiltRef.current = tilt;
  }, [tilt]);

  useEffect(() => {
    reducedRef.current = isReduced;
  }, [isReduced]);

  useEffect(() => {
    activeIndexRef.current = activeIndex;
  }, [activeIndex]);

  useEffect(() => {
    if (activeIndex >= safeCount) {
      targetIndexRef.current = 0;
      activeIndexRef.current = 0;
      setActiveIndex(0);
    }
  }, [activeIndex, safeCount]);

  const goToIndex = useCallback(
    (index: number) => {
      const next = ((index % safeCount) + safeCount) % safeCount;
      scrollDrivenRef.current = false;
      targetIndexRef.current = next;
      activeIndexRef.current = next;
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

  // Measure horizontal reel track width in scroll mode
  useEffect(() => {
    if (!isScrollMode) return undefined;
    const vp = railViewportRef.current;
    const track = railTrackRef.current;
    if (!vp || !track) return undefined;
    const measure = () => {
      setMaxRailShift(Math.max(0, track.scrollWidth - vp.clientWidth));
    };
    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    ro?.observe(vp);
    ro?.observe(track);
    window.addEventListener('resize', measure, { passive: true });
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [isScrollMode, safeCount]);

  // Native scroll / wheel listener for Scroll mode
  useEffect(() => {
    if (!isScrollMode) return undefined;
    const el = outerRef.current;
    if (!el) return undefined;

    const findScroller = (): HTMLElement | null => {
      const explicit = el.closest<HTMLElement>('[data-showcase-scroll-stage="true"]');
      if (explicit) return explicit;
      let cur = el.parentElement;
      while (cur && cur !== document.body && cur !== document.documentElement) {
        const oy = window.getComputedStyle(cur).overflowY;
        if ((oy === 'auto' || oy === 'scroll') && cur.scrollHeight > cur.clientHeight + 2) {
          return cur;
        }
        cur = cur.parentElement;
      }
      return null;
    };

    const scroller = findScroller();
    let wheelProgress = 0;

    const applyProgress = (next: number) => {
      const clamped = Math.max(0, Math.min(1, next));
      scrollTargetRef.current = clamped;
      scrollDrivenRef.current = true;
      setScrollProgress(clamped);

      const nextIdx = Math.min(safeCount - 1, Math.floor(clamped * safeCount));
      if (nextIdx !== activeIndexRef.current) {
        targetIndexRef.current = nextIdx;
        activeIndexRef.current = nextIdx;
        setActiveIndex(nextIdx);
      }
    };

    const readScroll = () => {
      const docEl = document.scrollingElement || document.documentElement;
      if (scroller) {
        const max = Math.max(0, scroller.scrollHeight - scroller.clientHeight);
        if (max > 2) {
          const p = scroller.scrollTop / max;
          wheelProgress = p;
          applyProgress(p);
          return;
        }
      }
      const wMax = Math.max(0, docEl.scrollHeight - window.innerHeight);
      if (wMax > 2) {
        const p = (window.scrollY || docEl.scrollTop || 0) / wMax;
        wheelProgress = p;
        applyProgress(p);
      }
    };

    const onWheel = (e: WheelEvent) => {
      const docEl = document.scrollingElement || document.documentElement;
      const sMax = scroller ? Math.max(0, scroller.scrollHeight - scroller.clientHeight) : 0;
      const wMax = Math.max(0, docEl.scrollHeight - window.innerHeight);
      if (sMax <= 2 && wMax <= 2) {
        wheelProgress = Math.max(0, Math.min(1, wheelProgress + e.deltaY / 900));
        applyProgress(wheelProgress);
      } else {
        readScroll();
      }
    };

    scroller?.addEventListener('scroll', readScroll, { passive: true });
    window.addEventListener('scroll', readScroll, { passive: true });
    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('resize', readScroll, { passive: true });
    readScroll();

    return () => {
      scroller?.removeEventListener('scroll', readScroll);
      window.removeEventListener('scroll', readScroll);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', readScroll);
    };
  }, [isScrollMode, safeCount]);

  // prefers-reduced-motion
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    setIsReduced(reducedMotion || mql.matches);
    const handler = () => setIsReduced(reducedMotion || mql.matches);
    mql.addEventListener('change', handler);
    return () => mql.removeEventListener('change', handler);
  }, [reducedMotion]);

  // Three.js GLSL card carousel — mounts once at frame 0
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;

    let disposed = false;
    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const w0 = Math.max(1, el.clientWidth);
    const h0 = Math.max(1, el.clientHeight);
    const camera = new THREE.PerspectiveCamera(46, w0 / h0, 0.1, 100);
    camera.position.set(0, 0.25, 6.2);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(w0, h0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0xeae8e3, 1);
    renderer.domElement.className = 'absolute inset-0 w-full h-full block z-0 pointer-events-none';
    renderer.domElement.setAttribute('aria-hidden', 'true');
    el.appendChild(renderer.domElement);

    const vertexShader = `
      uniform float uTime;
      uniform float uTilt;
      uniform float uScroll;
      uniform float uVelocity;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 pos = position;
        float wave = sin(pos.x * 2.2 + uTime + uScroll * 6.28318) * (0.012 * uTilt + abs(uVelocity) * 0.14);
        pos.z += wave + sin(pos.y * 1.8 - uTime * 0.6 + uScroll * 3.14159) * 0.05;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `;

    const fragmentShader = `
      uniform float uTime;
      uniform float uActive;
      uniform float uScroll;
      varying vec2 vUv;
      void main() {
        vec3 stone = vec3(0.895, 0.886, 0.862);
        vec3 copper = vec3(0.784, 0.353, 0.196);
        vec3 ink = vec3(0.08, 0.08, 0.08);
        float borderX = step(vUv.x, 0.03) + step(0.97, vUv.x);
        float borderY = step(vUv.y, 0.025) + step(0.975, vUv.y);
        float border = clamp(borderX + borderY, 0.0, 1.0);
        float grid = step(0.94, fract(vUv.x * 8.0)) * 0.12 + step(0.95, fract(vUv.y * 12.0)) * 0.12;
        float grad = smoothstep(0.0, 1.0, vUv.y + sin(uScroll * 6.28318) * 0.08) * (0.28 + uActive * 0.35);
        vec3 base = mix(stone, copper, grad + sin(vUv.x * 6.0 + uTime * 0.7) * 0.04);
        base = mix(base, ink, grid);
        vec3 color = mix(base, ink, border);
        gl_FragColor = vec4(color, 0.94);
      }
    `;

    // <----INSERT YOUR CARD DESIGN----->
    const cardGroup = new THREE.Group();
    scene.add(cardGroup);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const geometry = new THREE.PlaneGeometry(1.75, 2.35, 24, 32);
    // <----INSERT YOUR CARD DESIGN----->
    const cards: THREE.Mesh[] = [];
    const spacing = (Math.PI * 2) / safeCount;

    for (let i = 0; i < safeCount; i++) {
      // <----INSERT YOUR CARD DESIGN----->
      const material = new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uTilt: { value: tiltRef.current },
          uActive: { value: i === 0 ? 1 : 0 },
          uScroll: { value: 0 },
          uVelocity: { value: 0 },
        },
        vertexShader,
        fragmentShader,
        transparent: true,
        side: THREE.DoubleSide,
      });
      // <----3D-DESIGN OF YOUR CHOICE----->
      const mesh = new THREE.Mesh(geometry, material);
      const angle = i * spacing;
      mesh.position.set(Math.sin(angle) * 2.85, 0, Math.cos(angle) * 2.85);
      mesh.rotation.y = angle;
      mesh.userData = { index: i, angle };
      cardGroup.add(mesh);
      cards.push(mesh);
    }

    const animate = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      rafRef.current = requestAnimationFrame(animate);

      const reduced = reducedRef.current;
      if (!reduced) {
        timeRef.current += 0.016;
      }

      const sPrev = scrollCurrentRef.current;
      const sTarget = scrollModeRef.current ? scrollTargetRef.current : 0;
      scrollCurrentRef.current += (sTarget - sPrev) * (reduced ? 1 : 0.14);
      const sDelta = reduced ? 0 : scrollCurrentRef.current - sPrev;
      scrollVelocityRef.current = scrollVelocityRef.current * 0.84 + sDelta * 20;
      const sc = scrollModeRef.current ? scrollCurrentRef.current : 0;
      const sv = scrollModeRef.current ? scrollVelocityRef.current : 0;

      const ptr = pointerTargetRef.current;
      const sm = smoothPointerRef.current;
      const tx = ptr.active && !reduced ? ptr.x : 0.5;
      const ty = ptr.active && !reduced ? ptr.y : 0.5;
      const lerp = reduced ? 1 : 0.08;
      sm.x += (tx - sm.x) * lerp;
      sm.y += (ty - sm.y) * lerp;
      const ox = sm.x - 0.5;
      const oy = sm.y - 0.5;

      const targetAngle =
        scrollModeRef.current && scrollDrivenRef.current
          ? sc * Math.max(0, safeCount - 1) * spacing
          : targetIndexRef.current * spacing;
      let delta = targetAngle - currentAngleRef.current;
      while (delta > Math.PI) delta -= Math.PI * 2;
      while (delta < -Math.PI) delta += Math.PI * 2;
      currentAngleRef.current += reduced ? delta : delta * 0.16;

      cardGroup.rotation.y = -currentAngleRef.current + ox * 0.35;
      cardGroup.rotation.x = oy * 0.18 + (scrollModeRef.current && !reduced ? (sc - 0.5) * 0.16 : 0);
      camera.position.set(
        ox * 0.55 + (scrollModeRef.current && !reduced ? Math.sin(sc * Math.PI * 2) * 0.25 : 0),
        0.25 - oy * 0.4 + (scrollModeRef.current && !reduced ? (sc - 0.5) * 0.45 : 0),
        6.2 - (scrollModeRef.current && !reduced ? Math.sin(sc * Math.PI) * 0.55 - Math.min(0.4, Math.abs(sv) * 0.35) : 0),
      );
      camera.lookAt(0, 0.25, 0);

      cards.forEach((mesh, idx) => {
        const base = mesh.userData.angle as number;
        let rel = base - currentAngleRef.current;
        while (rel > Math.PI) rel -= Math.PI * 2;
        while (rel < -Math.PI) rel += Math.PI * 2;
        const facing = Math.max(0, 1.0 - Math.abs(rel) / Math.PI);
        mesh.scale.setScalar(0.76 + facing * 0.42);
        mesh.position.y = Math.abs(rel) > Math.PI / 2 ? -0.45 : 0.25;
        mesh.rotation.x = rel * 0.14;

        const mat = mesh.material as THREE.ShaderMaterial;
        mat.uniforms.uTime.value = timeRef.current;
        mat.uniforms.uTilt.value = reduced ? 0.5 : tiltRef.current;
        mat.uniforms.uActive.value = idx === targetIndexRef.current ? 1.0 : 0.0;
        mat.uniforms.uScroll.value = sc;
        mat.uniforms.uVelocity.value = sv;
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
  }, [safeCount]);

  const currentItem = visibleItems[activeIndex] ?? visibleItems[0];
  const rmClass = isReduced ? 'reduce-motion' : '';
  const activeShadow = `${shadow}px ${shadow}px 0px 0px #141414`;
  const scrollPct = Math.round(scrollProgress * 100);

  return (
    <section
      ref={outerRef}
      role="region"
      aria-label={ariaLabel}
      aria-roledescription="neo-brutalism gallery"
      tabIndex={-1}
      onPointerMove={handlePointerMove}
      onMouseMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onMouseLeave={handlePointerLeave}
      className={
        isScrollMode
          ? `relative min-h-[250vh] w-full overflow-x-clip bg-[#eae8e3] text-[#141414] ${rmClass}`
          : `relative min-h-[700px] w-full overflow-hidden bg-[#eae8e3] text-[#141414] flex flex-col ${rmClass}`
      }
      data-preview-ready="true"
    >
      <div
        ref={containerRef}
        className={
          isScrollMode
            ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-x-clip overflow-y-hidden flex flex-col justify-between p-5 md:p-10'
            : 'relative flex-1 w-full flex flex-col justify-between p-6 md:p-12'
        }
      >
        {/* Top bar: oversized clamp() brutalist masthead + active block spec */}
        <div className="relative z-10 pointer-events-none flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4 md:gap-6">
          <header className="max-w-xl bg-[#eae8e3]/90 border-4 border-[#141414] p-4 md:p-5 shadow-[8px_8px_0_0_#141414]">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <span className="inline-block px-2.5 py-0.5 bg-[#141414] text-[#eae8e3] font-mono text-xs font-bold tracking-widest uppercase">
                EXPOSED STRUCTURE // 082
              </span>
              {isScrollMode && (
                <div className="flex items-center gap-2 px-2.5 py-0.5 border-2 border-[#141414] bg-[#fffdf7] font-mono text-[11px] font-bold tracking-widest uppercase text-[#141414]">
                  <span>SCROLL · {String(scrollPct).padStart(2, '0')}%</span>
                  <span className="w-14 h-[3px] bg-[#141414]/20 overflow-hidden" aria-hidden="true">
                    <span
                      className="block h-full bg-[#c85a32] origin-left"
                      style={{ transform: `scaleX(${scrollProgress})` }}
                    />
                  </span>
                </div>
              )}
            </div>
            <h2 className="text-[clamp(1.85rem,5vw,4.25rem)] font-black tracking-tighter text-[#141414] leading-[0.95] uppercase italic">
              Neo-brutalism
            </h2>
            <p className="mt-2 md:mt-3 text-[#c85a32] font-mono text-xs md:text-sm font-bold tracking-[0.2em] uppercase">
              Raw materials &amp; Three.js GLSL monoliths
            </p>
          </header>

          {/* Active block brutalist card */}
          <div className="pointer-events-auto bg-[#eae8e3]/95 border-4 border-[#141414] p-4 md:p-5 shadow-[8px_8px_0_0_#c85a32] lg:text-right max-w-sm">
            <div className="font-mono text-xs font-bold tracking-widest text-[#c85a32] uppercase">
              {currentItem.code} · {activeIndex + 1} OF {safeCount}
            </div>
            <h3
              id="block-current-title"
              className="mt-1.5 md:mt-2 text-[clamp(1.35rem,3vw,2.6rem)] font-black tracking-tighter text-[#141414] leading-none italic"
            >
              {currentItem.title}
            </h3>
            <p
              id="block-current-subtitle"
              className="mt-1.5 md:mt-2 text-xs md:text-sm text-[#c85a32] font-bold tracking-[0.18em] uppercase"
            >
              {currentItem.subtitle}
            </p>
            <div className="mt-3 md:mt-4 flex lg:justify-end gap-2">
              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous block"
                className="px-3 py-1.5 border-2 border-[#141414] bg-[#eae8e3] text-xs font-mono font-bold uppercase tracking-wider hover:bg-[#141414] hover:text-[#eae8e3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c85a32] transition-colors cursor-pointer"
              >
                ← Prev
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label="Next block"
                className="px-3 py-1.5 border-2 border-[#141414] bg-[#c85a32] text-[#fffdf7] text-xs font-mono font-bold uppercase tracking-wider hover:bg-[#141414] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141414] transition-colors cursor-pointer"
              >
                Next →
              </button>
            </div>
          </div>
        </div>

        {/* Bottom card navigation — horizontal scrubbed reel in Scroll mode, responsive grid otherwise */}
        {isScrollMode ? (
          <div ref={railViewportRef} className="relative z-10 mt-6 w-full overflow-hidden">
            <nav
              ref={railTrackRef}
              className="flex items-stretch gap-4 w-max px-1 py-2 will-change-transform"
              style={{ transform: `translate3d(${-scrollProgress * maxRailShift}px, 0, 0)` }}
              role="tablist"
              aria-label="Neo-brutalism blocks"
            >
              {visibleItems.map((item, i) => {
                const active = i === activeIndex;
                return (
                  <button
                    key={item.code}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-controls={`block-${i}`}
                    data-index={String(i)}
                    onClick={() => goToIndex(i)}
                    style={{ boxShadow: active ? activeShadow : '4px 4px 0px 0px #141414' }}
                    className={`relative flex flex-col justify-between text-left p-4 w-[210px] sm:w-[240px] min-h-[120px] shrink-0 transition-all duration-200 ease-out focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#c85a32] focus-visible:ring-offset-2 focus-visible:ring-offset-[#eae8e3] cursor-pointer ${
                      active
                        ? 'bg-[#c85a32] text-[#fffdf7] border-4 border-[#141414] -translate-y-1.5'
                        : 'bg-[#eae8e3]/95 text-[#141414] border-2 border-[#141414] opacity-85 hover:opacity-100 hover:-translate-y-0.5'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full font-mono text-[0.7rem] font-bold tracking-widest">
                      <span>{item.code}</span>
                      {active && <span className="w-2 h-2 bg-[#fffdf7]" aria-hidden="true" />}
                    </div>
                    <div className="mt-3">
                      <span
                        id={`block-${i}`}
                        className="block text-[clamp(0.9rem,1.4vw,1.15rem)] font-black tracking-tighter uppercase leading-tight"
                      >
                        {item.title}
                      </span>
                      <span
                        className={`block text-[0.72rem] tracking-wider mt-1 font-medium ${
                          active ? 'text-[#fffdf7]/90' : 'text-[#141414]/65'
                        }`}
                      >
                        {item.subtitle}
                      </span>
                    </div>
                  </button>
                );
              })}
            </nav>
          </div>
        ) : (
          <nav
            className="relative z-10 mt-10 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4 w-full max-w-6xl mx-auto"
            role="tablist"
            aria-label="Neo-brutalism blocks"
          >
            {visibleItems.map((item, i) => {
              const active = i === activeIndex;
              return (
                <button
                  key={item.code}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-controls={`block-${i}`}
                  data-index={String(i)}
                  onClick={() => goToIndex(i)}
                  style={{ boxShadow: active ? activeShadow : '4px 4px 0px 0px #141414' }}
                  className={`relative flex flex-col justify-between text-left p-4 min-h-[140px] transition-all duration-200 ease-out focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#c85a32] focus-visible:ring-offset-2 focus-visible:ring-offset-[#eae8e3] cursor-pointer ${
                    active
                      ? 'bg-[#c85a32] text-[#fffdf7] border-4 border-[#141414] -translate-y-1.5'
                      : 'bg-[#eae8e3]/95 text-[#141414] border-2 border-[#141414] opacity-85 hover:opacity-100 hover:-translate-y-0.5'
                  }`}
                >
                  <div className="flex items-center justify-between w-full font-mono text-[0.7rem] font-bold tracking-widest">
                    <span>{item.code}</span>
                    {active && <span className="w-2 h-2 bg-[#fffdf7]" aria-hidden="true" />}
                  </div>
                  <div className="mt-4">
                    <span
                      id={`block-${i}`}
                      className="block text-[clamp(0.9rem,1.4vw,1.15rem)] font-black tracking-tighter uppercase leading-tight"
                    >
                      {item.title}
                    </span>
                    <span
                      className={`block text-[0.72rem] tracking-wider mt-1 font-medium ${
                        active ? 'text-[#fffdf7]/90' : 'text-[#141414]/65'
                      }`}
                    >
                      {item.subtitle}
                    </span>
                  </div>
                </button>
              );
            })}
          </nav>
        )}

        <p className="sr-only" aria-live="polite">
          Block {activeIndex + 1} of {safeCount}: {currentItem.title}. Use arrow keys to navigate.
        </p>
      </div>
    </section>
  );
}

export default COMP082_NeoBrutalismGallery;
