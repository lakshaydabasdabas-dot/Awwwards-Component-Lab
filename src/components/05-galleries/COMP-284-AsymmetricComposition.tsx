import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import * as THREE from 'three';
import { Layout, Maximize } from 'lucide-react';
import { useInteractionMode } from '../../lib/interaction/modeContext';

/* ------------------------------------------------------------------ */
/* COMP-284 · 05-galleries · Asymmetric compositions                   */
/* Espresso Charcoal & Terracotta editorial gallery with WebGL        */
/* displaced plane textures, off-axis layout shifts, and clip-path.   */
/* ------------------------------------------------------------------ */

const makeAsymSvg = (
  bg: string,
  accent: string,
  title: string,
  pos: 'left' | 'right' | 'center',
  weight: 'heavy' | 'light'
) => {
  const xBlock = pos === 'left' ? 110 : pos === 'right' ? 540 : 320;
  const wBlock = weight === 'heavy' ? 390 : 230;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="750" viewBox="0 0 1000 750">
    <defs>
      <radialGradient id="glow" cx="${pos === 'left' ? '30%' : pos === 'right' ? '70%' : '50%'}" cy="48%" r="58%">
        <stop offset="0%" stop-color="${accent}" stop-opacity="0.34"/>
        <stop offset="100%" stop-color="${bg}" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="1000" height="750" fill="${bg}"/>
    <rect width="1000" height="750" fill="url(#glow)"/>
    <rect x="${xBlock}" y="125" width="${wBlock}" height="480" fill="none" stroke="#F5EFE6" stroke-opacity="0.16" stroke-width="2"/>
    <line x1="${xBlock}" y1="0" x2="${xBlock}" y2="750" stroke="${accent}" stroke-opacity="0.35" stroke-width="1.5"/>
    <circle cx="${xBlock + wBlock * 0.5}" cy="365" r="${weight === 'heavy' ? 120 : 72}" fill="${accent}" fill-opacity="0.14" stroke="${accent}" stroke-opacity="0.55" stroke-width="2"/>
    <text x="${xBlock + 24}" y="580" fill="#F5EFE6" fill-opacity="0.24" font-family="Georgia, serif" font-style="italic" font-size="60" letter-spacing="6">${title}</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
};

export type AsymItem = {
  id: string;
  title: string;
  copy: string;
  src: string;
  weight: 'heavy' | 'light';
  position: 'left' | 'right' | 'center';
};

export type AsymStatus = 'idle' | 'loading' | 'empty' | 'error';

type AsymmetricCompositionGalleryProps = {
  items?: AsymItem[];
  status?: AsymStatus;
  error?: string;
  onItemSelect?: (item: AsymItem) => void;
  reducedMotion?: boolean;
};

// <----INSERT YOUR GALLERY ITEMS----->
const DEMO: AsymItem[] = [
  {
    id: 'a-01',
    title: 'OFF CENTER',
    copy: 'Symmetry settles the eye too early. Off-axis gravity keeps attention moving across the frame.',
    src: makeAsymSvg('#120E0C', '#E85D3F', 'OFF CENTER', 'left', 'heavy'),
    weight: 'heavy',
    position: 'left',
  },
  {
    id: 'a-02',
    title: 'TENSION',
    copy: 'Unequal mass across opposing margins builds kinetic energy between type and negative space.',
    src: makeAsymSvg('#14100E', '#F07148', 'TENSION', 'right', 'light'),
    weight: 'light',
    position: 'right',
  },
  {
    id: 'a-03',
    title: 'DISPLACEMENT',
    copy: 'Shifting the optical datum rewrites how hierarchy reads from corner to corner.',
    src: makeAsymSvg('#110E0D', '#E85D3F', 'DISPLACEMENT', 'center', 'heavy'),
    weight: 'heavy',
    position: 'center',
  },
  {
    id: 'a-04',
    title: 'ASYMMETRY',
    copy: 'No mirror axis, no mechanical repetition — only deliberate imbalance held in poise.',
    src: makeAsymSvg('#15100D', '#DF6A47', 'ASYMMETRY', 'left', 'light'),
    weight: 'light',
    position: 'left',
  },
  {
    id: 'a-05',
    title: 'FALL',
    copy: 'Weight anchors the lower quadrant while light hairline coordinates float above.',
    src: makeAsymSvg('#120D0C', '#E85D3F', 'FALL', 'right', 'heavy'),
    weight: 'heavy',
    position: 'right',
  },
  {
    id: 'a-06',
    title: 'ECHO',
    copy: 'A single vertical rule steadies six distinct spatial compositions along one spine.',
    src: makeAsymSvg('#130F0D', '#EA6D4A', 'ECHO', 'center', 'light'),
    weight: 'light',
    position: 'center',
  },
];

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const ASYM_VS = `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uStrength;
  uniform float uAxisBias;
  uniform vec2 uMouse;
  uniform float uScroll;
  uniform float uVelocity;
  uniform float uIsScroll;

  void main() {
    vUv = uv;
    vec3 pos = position;
    float d = distance(uv, uMouse);
    float scrollAmp = 16.0 + abs(uVelocity) * 24.0 * uIsScroll;
    pos.z += sin(uv.y * 4.0 + uTime + uAxisBias + uScroll * 6.28318 * uIsScroll) * uStrength * scrollAmp;
    pos.z += exp(-d * 3.0) * 14.0;
    pos.xy += (uMouse - 0.5) * uStrength * 14.0;
    pos.x += (uScroll - 0.5) * uStrength * 22.0 * uIsScroll;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const ASYM_FS = `
  varying vec2 vUv;
  uniform sampler2D uTexture;
  uniform float uTime;
  uniform vec2 uMouse;
  uniform vec2 uResolution;
  uniform float uScroll;
  uniform float uIsScroll;

  void main() {
    vec2 uv = vUv;
    vec3 color = texture2D(uTexture, uv).rgb;

    float d = distance(uv, uMouse);
    color += vec3(0.91, 0.36, 0.25) * exp(-d * 3.4) * 0.18;

    vec2 scrollFocus = vec2(0.5 + sin(uScroll * 6.28318) * 0.34, 1.0 - uScroll);
    float sd = distance(uv, scrollFocus);
    color += vec3(0.91, 0.36, 0.25) * exp(-sd * 2.8) * 0.22 * uIsScroll;

    float aspect = uResolution.x / max(uResolution.y, 1.0);
    float vigDist = length((uv - 0.5) * vec2(aspect * 0.78, 1.0));
    color *= mix(1.0, 0.45, smoothstep(0.45, 1.15, vigDist));

    float grain = fract(sin(dot(uv * 220.0, vec2(12.9898, 78.233))) * 43758.5453 + uTime * 0.4) - 0.5;
    color += grain * 0.025;

    gl_FragColor = vec4(color, 1.0);
  }
`;

// <----INSERT YOUR GALLERY ITEMS----->
const AsymmetricCompositionGallery: React.FC<AsymmetricCompositionGalleryProps> = ({
  items: itemsProp = DEMO,
  status: statusProp = 'idle',
  error: errorProp,
  onItemSelect,
  reducedMotion: reducedMotionProp = false,
}) => {
  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';

  const scrollRootRef = useRef<HTMLElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cursorDotRef = useRef<HTMLDivElement>(null);
  const railViewportRef = useRef<HTMLDivElement>(null);
  const railTrackRef = useRef<HTMLDivElement>(null);
  const meshRef = useRef<THREE.Mesh | null>(null);
  const textureCacheRef = useRef<Map<string, THREE.Texture>>(new Map());
  const renderOnceRef = useRef<(() => void) | null>(null);
  const rafRef = useRef<number>(0);
  const mouseRef = useRef({ x: 0.5, y: 0.5 });
  const targetMouseRef = useRef({ x: 0.5, y: 0.5 });
  const scrollTargetRef = useRef(0);
  const scrollCurrentRef = useRef(0);
  const scrollVelocityRef = useRef(0);
  const scrollModeRef = useRef(isScrollMode);

  const [activeIndex, setActiveIndex] = useState<number>(0);
  const activeIndexRef = useRef(0);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [maxRailShift, setMaxRailShift] = useState(0);
  const [isLoading, setIsLoading] = useState(statusProp === 'loading');
  const [isError, setIsError] = useState(Boolean(errorProp));
  const [systemReducedMotion, setSystemReducedMotion] = useState(false);

  useEffect(() => {
    scrollModeRef.current = isScrollMode;
    if (!isScrollMode) {
      scrollTargetRef.current = 0;
      scrollCurrentRef.current = 0;
      scrollVelocityRef.current = 0;
      setScrollProgress(0);
    }
  }, [isScrollMode]);

  useEffect(() => {
    activeIndexRef.current = activeIndex;
  }, [activeIndex]);

  useEffect(() => {
    setIsLoading(statusProp === 'loading');
  }, [statusProp]);

  useEffect(() => {
    setIsError(Boolean(errorProp));
  }, [errorProp]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setSystemReducedMotion(mq.matches);
    const onChange = () => setSystemReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const prefersReducedMotion = reducedMotionProp || systemReducedMotion;
  const items = useMemo(() => itemsProp, [itemsProp]);
  const safeIndex = items.length > 0 ? Math.min(activeIndex, items.length - 1) : 0;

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
  }, [isScrollMode, items.length]);

  useEffect(() => {
    if (!isScrollMode || isLoading || isError || items.length === 0) return undefined;
    const el = scrollRootRef.current;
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
      setScrollProgress(clamped);

      const nextIdx = Math.min(items.length - 1, Math.floor(clamped * items.length));
      if (nextIdx !== activeIndexRef.current) {
        activeIndexRef.current = nextIdx;
        setActiveIndex(nextIdx);
      }
      if (prefersReducedMotion) {
        scrollCurrentRef.current = clamped;
        scrollVelocityRef.current = 0;
        renderOnceRef.current?.();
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
  }, [isScrollMode, isLoading, isError, items.length, prefersReducedMotion]);

  // Initialize Three.js asymmetric canvas
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    let disposed = false;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: false,
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    const initW = container.clientWidth || 1280;
    const initH = container.clientHeight || 720;

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(
      -initW / 2,
      initW / 2,
      initH / 2,
      -initH / 2,
      -1000,
      1000
    );
    camera.position.z = 100;

    renderer.setSize(initW, initH, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x120e0c, 1);

    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const geometry = new THREE.PlaneGeometry(initW, initH, 56, 56);
    const loader = new THREE.TextureLoader();
    const cache = new Map<string, THREE.Texture>();
    textureCacheRef.current = cache;

    const firstItem = items[safeIndex];
    const initialSrc = firstItem?.src || makeAsymSvg('#120E0C', '#E85D3F', 'ASYMMETRY', 'left', 'heavy');
    const initialTex = loader.load(initialSrc, () => {
      if (!disposed && prefersReducedMotion) renderer.render(scene, camera);
    });
    initialTex.colorSpace = THREE.SRGBColorSpace;
    cache.set(initialSrc, initialTex);

    const material = new THREE.ShaderMaterial({
      vertexShader: ASYM_VS,
      fragmentShader: ASYM_FS,
      uniforms: {
        uTime: { value: 0 },
        uStrength: { value: firstItem?.weight === 'heavy' ? 0.85 : 0.45 },
        uAxisBias: { value: safeIndex * 0.9 },
        uMouse: { value: new THREE.Vector2(0.5, 0.5) },
        uTexture: { value: initialTex },
        uResolution: { value: new THREE.Vector2(initW, initH) },
        uScroll: { value: 0 },
        uVelocity: { value: 0 },
        uIsScroll: { value: isScrollMode ? 1 : 0 },
      },
    });

    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);
    meshRef.current = mesh;

    const syncSize = () => {
      if (disposed || !container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w <= 0 || h <= 0) return;
      camera.left = -w / 2;
      camera.right = w / 2;
      camera.top = h / 2;
      camera.bottom = -h / 2;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      mesh.scale.set(w / initW, h / initH, 1);
      (material.uniforms.uResolution.value as THREE.Vector2).set(w, h);
      if (prefersReducedMotion) renderer.render(scene, camera);
    };

    const ro = new ResizeObserver(syncSize);
    ro.observe(container);

    const clock = new THREE.Clock();
    const renderFrame = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const elapsed = prefersReducedMotion ? 0.4 : clock.getElapsedTime();
      const sPrev = scrollCurrentRef.current;
      const sTarget = scrollModeRef.current ? scrollTargetRef.current : 0;
      scrollCurrentRef.current += (sTarget - sPrev) * (prefersReducedMotion ? 1 : 0.14);
      const sDelta = prefersReducedMotion ? 0 : scrollCurrentRef.current - sPrev;
      scrollVelocityRef.current = scrollVelocityRef.current * 0.84 + sDelta * 22;

      material.uniforms.uTime.value = elapsed;
      material.uniforms.uScroll.value = scrollModeRef.current ? scrollCurrentRef.current : 0;
      material.uniforms.uVelocity.value = scrollModeRef.current ? scrollVelocityRef.current : 0;
      material.uniforms.uIsScroll.value = scrollModeRef.current ? 1 : 0;

      mouseRef.current.x += (targetMouseRef.current.x - mouseRef.current.x) * (prefersReducedMotion ? 1 : 0.1);
      mouseRef.current.y += (targetMouseRef.current.y - mouseRef.current.y) * (prefersReducedMotion ? 1 : 0.1);
      (material.uniforms.uMouse.value as THREE.Vector2).set(
        mouseRef.current.x,
        1.0 - mouseRef.current.y
      );
      renderer.render(scene, camera);
    };
    renderOnceRef.current = renderFrame;

    const animate = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      renderFrame();
      if (!prefersReducedMotion) {
        rafRef.current = requestAnimationFrame(animate);
      }
    };
    animate();

    return () => {
      disposed = true;
      renderOnceRef.current = null;
      ro.disconnect();
      cancelAnimationFrame(rafRef.current);
      scene.remove(mesh);
      meshRef.current = null;
      geometry.dispose();
      material.dispose();
      cache.forEach((tex) => tex.dispose());
      cache.clear();
      renderer.dispose();
    };
  }, [prefersReducedMotion, items.length, isScrollMode]);

  // Update texture + weight uniforms when switching composition
  useEffect(() => {
    const mesh = meshRef.current;
    const item = items[safeIndex];
    if (!mesh || !item) return;

    const material = mesh.material as THREE.ShaderMaterial;
    const cache = textureCacheRef.current;
    let nextTex = cache.get(item.src);
    if (!nextTex) {
      const loader = new THREE.TextureLoader();
      nextTex = loader.load(item.src, () => {
        renderOnceRef.current?.();
      });
      nextTex.colorSpace = THREE.SRGBColorSpace;
      cache.set(item.src, nextTex);
    }
    material.uniforms.uTexture.value = nextTex;
    material.uniforms.uStrength.value = item.weight === 'heavy' ? 0.85 : 0.45;
    material.uniforms.uAxisBias.value = safeIndex * 0.9;
    renderOnceRef.current?.();
  }, [safeIndex, items]);

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLElement>) => {
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect || !rect.width || !rect.height) return;
      targetMouseRef.current = {
        x: (e.clientX - rect.left) / rect.width,
        y: (e.clientY - rect.top) / rect.height,
      };
      if (cursorDotRef.current && !prefersReducedMotion) {
        cursorDotRef.current.style.opacity = '1';
        cursorDotRef.current.style.transform = `translate3d(${e.clientX - rect.left - 8}px, ${e.clientY - rect.top - 8}px, 0)`;
      }
    },
    [prefersReducedMotion]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLElement>) => {
      if (items.length === 0) return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((i) => (i + 1) % items.length);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((i) => (i - 1 + items.length) % items.length);
      } else if ((e.key === 'Enter' || e.key === ' ') && e.target === e.currentTarget) {
        e.preventDefault();
        onItemSelect?.(items[safeIndex]);
      }
    },
    [items, safeIndex, onItemSelect]
  );

  const effectiveStatus = isError ? 'error' : isLoading ? 'loading' : items.length === 0 ? 'empty' : statusProp;
  const activeItem = items[safeIndex];

  if (effectiveStatus === 'loading') {
    return (
      <section className="w-full min-h-[680px] md:min-h-screen bg-[#120E0C] text-[#F5EFE6] flex flex-col items-center justify-center p-8" role="status" aria-label="Loading gallery">
        <Layout className="w-10 h-10 animate-spin text-[#E85D3F]" />
        <p className="mt-6 tracking-[0.2em] text-sm text-[#D6CEC2]">Composing asymmetric frame…</p>
      </section>
    );
  }
  if (effectiveStatus === 'empty') {
    return (
      <section className="w-full min-h-[680px] md:min-h-screen bg-[#120E0C] text-[#F5EFE6] flex flex-col items-center justify-center p-8" aria-label="Gallery empty">
        <Maximize className="w-14 h-14 text-[#E85D3F]/35" />
        <p className="mt-6 tracking-[0.2em] text-sm text-[#B8ACA0]">No compositions available.</p>
      </section>
    );
  }
  if (effectiveStatus === 'error') {
    return (
      <section className="w-full min-h-[680px] md:min-h-screen bg-[#120E0C] text-[#F5EFE6] flex flex-col items-center justify-center p-8" aria-label="Gallery error">
        <p className="text-[#F87171] tracking-[0.2em] text-sm">{errorProp || 'Composition engine failed.'}</p>
        <button
          type="button"
          onClick={() => { setIsError(false); setIsLoading(false); }}
          className="mt-6 px-6 py-2 border border-[#E85D3F] text-[#E85D3F] tracking-[0.2em] text-xs uppercase hover:bg-[#E85D3F] hover:text-[#120E0C] transition-colors"
        >
          Retry
        </button>
      </section>
    );
  }

  const alignClass =
    activeItem.position === 'right'
      ? 'items-end text-right ml-auto'
      : activeItem.position === 'center'
        ? 'items-center text-center mx-auto'
        : 'items-start text-left mr-auto';

  const copyAlignClass =
    activeItem.position === 'left'
      ? 'ml-auto text-right border-r-2 pr-5 border-[#E85D3F]/60'
      : activeItem.position === 'right'
        ? 'mr-auto text-left border-l-2 pl-5 border-[#E85D3F]/60'
        : 'mx-auto text-center border-t border-[#E85D3F]/50 pt-4';

  const scrollPct = Math.round(scrollProgress * 100);
  const chapterProgress = items.length > 0 ? scrollProgress * items.length - safeIndex - 0.5 : 0;

  return (
    <section
      ref={scrollRootRef}
      className={
        isScrollMode
          ? 'relative isolate w-full min-h-[250vh] overflow-x-clip bg-[#120E0C] text-[#F5EFE6] selection:bg-[#E85D3F] selection:text-[#120E0C]'
          : 'relative isolate w-full min-h-[680px] md:min-h-screen bg-transparent text-[#F5EFE6] overflow-hidden selection:bg-[#E85D3F] selection:text-[#120E0C]'
      }
      onMouseMove={handleMouseMove}
      onMouseLeave={() => {
        targetMouseRef.current = { x: 0.5, y: 0.5 };
        if (cursorDotRef.current) cursorDotRef.current.style.opacity = '0';
      }}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      role="region"
      aria-label="Asymmetric composition gallery"
      aria-roledescription="gallery"
    >
      <div
        ref={containerRef}
        className={
          isScrollMode
            ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-x-clip overflow-y-hidden'
            : 'relative w-full min-h-[680px] md:min-h-screen overflow-hidden'
        }
      >
        <canvas ref={canvasRef} className="absolute inset-0 z-0 block w-full h-full" aria-hidden="true" />

        {!prefersReducedMotion && !isScrollMode && (
          <div
            ref={cursorDotRef}
            className="absolute top-0 left-0 pointer-events-none z-30 w-4 h-4 rounded-full bg-[#E85D3F]/85 blur-[1px] opacity-0 transition-opacity duration-200"
            aria-hidden="true"
          />
        )}

        {/* Magazine-style asymmetric layout */}
        <div
          className={
            isScrollMode
              ? 'relative z-10 h-full flex flex-col justify-between p-5 sm:p-10 md:p-12 pointer-events-none'
              : 'relative z-10 min-h-[680px] md:min-h-screen flex flex-col justify-between p-6 sm:p-10 md:p-14 pointer-events-none'
          }
        >
          {/* Top bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 md:gap-4">
            <span className="text-[#E85D3F] text-[11px] font-mono tracking-[0.38em] uppercase font-bold">
              EDITORIAL LAYOUT · ASYMMETRY
            </span>
            <div className="flex flex-wrap items-center gap-2.5">
              {isScrollMode && (
                <div className="flex items-center gap-2.5 px-3 py-1.5 border border-[#E85D3F]/45 bg-[#120E0C]/85 text-[#F5EFE6] text-[11px] font-mono tracking-[0.2em] uppercase">
                  <span>SCROLL · {String(scrollPct).padStart(2, '0')}%</span>
                  <span className="w-16 h-[2px] bg-[#E85D3F]/25 overflow-hidden" aria-hidden="true">
                    <span
                      className="block h-full bg-[#E85D3F] origin-left"
                      style={{ transform: `scaleX(${scrollProgress})` }}
                    />
                  </span>
                </div>
              )}
              <div className="flex items-center gap-2.5 px-3 py-1.5 border border-[#E85D3F]/40 bg-[#120E0C]/80">
                <div className="w-2 h-2 rounded-full bg-[#E85D3F] animate-pulse" aria-hidden="true" />
                <span className="text-[#F5EFE6] text-[11px] font-mono tracking-[0.2em] uppercase">
                  AXIS · {safeIndex + 1}/{items.length}
                </span>
              </div>
            </div>
          </div>

          {/* Dynamic asymmetric title + displaced editorial block */}
          <div className="my-4 md:my-8 flex flex-col gap-6 md:gap-10">
            <div
              className={`flex flex-col max-w-2xl transition-all duration-300 ${alignClass}`}
              style={{
                transform: prefersReducedMotion
                  ? 'none'
                  : isScrollMode
                    ? `translate3d(${chapterProgress * -24}px, ${chapterProgress * -18}px, 0) rotate(${
                        activeItem.position === 'left' ? -1.5 + chapterProgress * 1.2 : activeItem.position === 'right' ? 1.2 - chapterProgress * 1.2 : chapterProgress * 0.8
                      }deg)`
                    : activeItem.position === 'left'
                      ? 'rotate(-1.5deg)'
                      : activeItem.position === 'right'
                        ? 'rotate(1.2deg)'
                        : 'none',
              }}
            >
              <span className="text-[#D6CEC2] text-[10px] font-mono tracking-[0.3em] uppercase mb-2">
                {activeItem.position.toUpperCase()} AXIS · {activeItem.weight.toUpperCase()} MASS
              </span>
              <h1 className="text-[#F5EFE6] text-[clamp(2.25rem,7vw,5.5rem)] tracking-tighter leading-[0.92] font-serif italic">
                {activeItem.title}
              </h1>
            </div>

            <div
              className={`max-w-md transition-all duration-300 ${copyAlignClass}`}
              style={
                isScrollMode && !prefersReducedMotion
                  ? { transform: `translate3d(${chapterProgress * 20}px, ${chapterProgress * 16}px, 0)` }
                  : undefined
              }
            >
              <p className="text-[#E7DFD4] text-sm sm:text-base leading-relaxed">
                {activeItem.copy}
              </p>
              <p className="mt-3 text-[#E85D3F] text-[11px] font-mono tracking-[0.26em] uppercase font-semibold">
                Weight: {activeItem.weight} · Axis: {activeItem.position}
              </p>
            </div>
          </div>

          {/* Interactive composition switcher */}
          <div className="pt-4 md:pt-5 border-t border-white/15 flex flex-wrap items-center justify-between gap-3 md:gap-4 pointer-events-auto">
            {isScrollMode ? (
              <div ref={railViewportRef} className="w-full lg:w-auto lg:flex-1 overflow-hidden">
                <div
                  ref={railTrackRef}
                  className="flex items-center gap-2 w-max will-change-transform"
                  style={{ transform: `translate3d(${-scrollProgress * maxRailShift}px, 0, 0)` }}
                  role="tablist"
                  aria-label="Asymmetric compositions"
                >
                  {items.map((item, idx) => {
                    const selected = idx === safeIndex;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        onClick={() => {
                          setActiveIndex(idx);
                          onItemSelect?.(item);
                        }}
                        className={`px-3 py-1.5 text-[10px] font-mono tracking-[0.16em] uppercase font-bold border shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E85D3F] ${
                          selected
                            ? 'bg-[#E85D3F] text-[#120E0C] border-[#E85D3F]'
                            : 'bg-[#120E0C]/80 text-[#E7DFD4] border-white/20 hover:border-[#E85D3F] hover:text-[#E85D3F]'
                        }`}
                      >
                        {String(idx + 1).padStart(2, '0')} · {item.title}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Asymmetric compositions">
                {items.map((item, idx) => {
                  const selected = idx === safeIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => {
                        setActiveIndex(idx);
                        onItemSelect?.(item);
                      }}
                      className={`px-3 py-1.5 text-[10px] font-mono tracking-[0.16em] uppercase font-bold border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E85D3F] ${
                        selected
                          ? 'bg-[#E85D3F] text-[#120E0C] border-[#E85D3F]'
                          : 'bg-[#120E0C]/80 text-[#E7DFD4] border-white/20 hover:border-[#E85D3F] hover:text-[#E85D3F]'
                      }`}
                    >
                      {String(idx + 1).padStart(2, '0')} · {item.title}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="hidden sm:flex items-center gap-2 text-[#D6CEC2] text-[10px] font-mono tracking-[0.18em] uppercase shrink-0">
              <kbd className="px-2 py-0.5 border border-white/25 bg-[#120E0C]/70">← →</kbd>
              <span>Shift composition</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default AsymmetricCompositionGallery;
