import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import * as THREE from 'three';
import { Palette, Minimize2 } from 'lucide-react';
import { useInteractionMode } from '../../lib/interaction/modeContext';

/* ------------------------------------------------------------------ */
/* COMP-285 · 05-galleries · Monochromatic visual systems               */
/* Single-hue architectural silver-to-obsidian WebGL shader system     */
/* with optical contour bands, tonal swatches, and full keyboard nav. */
/* ------------------------------------------------------------------ */

const makeMonoSvg = (bg: string, ring: string, tone: string) => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600">
    <defs>
      <radialGradient id="g" cx="56%" cy="46%" r="58%">
        <stop offset="0%" stop-color="${ring}" stop-opacity="0.55"/>
        <stop offset="65%" stop-color="${ring}" stop-opacity="0.16"/>
        <stop offset="100%" stop-color="${bg}" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="800" height="600" fill="${bg}"/>
    <rect width="800" height="600" fill="url(#g)"/>
    <circle cx="448" cy="280" r="175" fill="none" stroke="#FAFAFA" stroke-opacity="0.22" stroke-width="1.5"/>
    <circle cx="448" cy="280" r="115" fill="none" stroke="#FAFAFA" stroke-opacity="0.32" stroke-width="1.5"/>
    <line x1="80" y1="280" x2="720" y2="280" stroke="#FAFAFA" stroke-opacity="0.12" stroke-width="1"/>
    <text x="56%" y="48%" dominant-baseline="middle" text-anchor="middle" fill="#FAFAFA" fill-opacity="0.18" font-family="Georgia, serif" font-style="italic" font-size="74" letter-spacing="10">${tone}</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
};

export type MonoItem = {
  id: string;
  tone: string;
  value: number;
  label: string;
  src: string;
};

export type MonoStatus = 'idle' | 'loading' | 'empty' | 'error';

type MonochromaticVisualSystemGalleryProps = {
  items?: MonoItem[];
  status?: MonoStatus;
  error?: string;
  onItemSelect?: (item: MonoItem) => void;
  reducedMotion?: boolean;
};

// <----INSERT YOUR GALLERY ITEMS----->
const TONE_HEX: Record<string, string> = {
  ABYSS: '#1C1D24',
  ONYX: '#282A33',
  CHARCOAL: '#363945',
  SLATE: '#4D5160',
  FOG: '#6D7282',
  ASH: '#8D92A3',
};

// <----INSERT YOUR GALLERY ITEMS----->
const DEMO: MonoItem[] = [
  { id: 'm-01', tone: 'ABYSS', value: 0.05, label: 'Deepest obsidian shadow', src: makeMonoSvg('#090A0D', '#2D303D', 'ABYSS') },
  { id: 'm-02', tone: 'ONYX', value: 0.12, label: 'Near-black mineral void', src: makeMonoSvg('#0D0E12', '#3D4150', 'ONYX') },
  { id: 'm-03', tone: 'CHARCOAL', value: 0.22, label: 'Pressed carbon grain', src: makeMonoSvg('#13141A', '#525768', 'CHARCOAL') },
  { id: 'm-04', tone: 'SLATE', value: 0.35, label: 'Brushed graphite stone', src: makeMonoSvg('#1B1D24', '#6E7487', 'SLATE') },
  { id: 'm-05', tone: 'FOG', value: 0.55, label: 'Atmospheric silver haze', src: makeMonoSvg('#252730', '#8F96AB', 'FOG') },
  { id: 'm-06', tone: 'ASH', value: 0.75, label: 'Luminous pale residue', src: makeMonoSvg('#31343F', '#B6BCCF', 'ASH') },
];

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const MONO_VS = `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uValue;
  uniform vec2 uMouse;
  uniform float uScroll;
  uniform float uScrollVel;

  void main() {
    vUv = uv;
    vec3 pos = position;
    float d = distance(uv, uMouse);
    vec2 dir = d > 0.0001 ? (uv - uMouse) / d : vec2(0.0);
    pos.xy += dir * exp(-d * 2.2) * 34.0;
    pos.z += sin(uv.y * 4.0 + uTime + uScroll * 6.28318) * (0.35 + uValue + abs(uScrollVel) * 0.45) * 14.0;
    pos.z += exp(-d * 2.2) * 22.0;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const MONO_FS = `
  varying vec2 vUv;
  uniform sampler2D uTexture;
  uniform float uTime;
  uniform float uValue;
  uniform vec3 uTone;
  uniform vec2 uMouse;
  uniform vec2 uResolution;
  uniform float uScroll;
  uniform float uScrollVel;

  void main() {
    float aspect = uResolution.x / max(uResolution.y, 1.0);
    float dRaw = length((vUv - uMouse) * vec2(aspect, 1.0));
    vec2 lensDir = dRaw > 0.0001 ? (vUv - uMouse) / dRaw : vec2(0.0);
    vec2 uv = vUv - lensDir * exp(-dRaw * 2.4) * 0.045;
    float lum = texture2D(uTexture, uv).r;

    // Sculpted silver-scale tonal waves + architectural rings
    vec2 st = (uv - 0.5) * vec2(aspect, 1.0);
    float d = length((uv - uMouse) * vec2(aspect, 1.0));

    vec2 scrollOffset = vec2(0.08 - (uScroll - 0.5) * 0.28, (uScroll - 0.5) * 0.14);
    float contour = sin(length(st - scrollOffset) * (22.0 + uScroll * 10.0) - uTime * 0.75 - uScroll * 4.8) * 0.5 + 0.5;
    float band = smoothstep(0.75, 0.96, contour) * (0.14 + abs(uScrollVel) * 0.12);
    float spot = exp(-d * 2.0) * (0.55 + uValue * 0.35 + abs(uScrollVel) * 0.18);

    vec3 shadow = vec3(0.035, 0.038, 0.048);
    vec3 silver = vec3(0.86, 0.88, 0.92);
    vec3 color = mix(shadow, uTone, 0.45 + lum * 0.75);
    color += silver * (band + spot);

    float vig = smoothstep(0.4, 1.15, length(st));
    color *= mix(1.0, 0.32, vig);

    float grain = fract(sin(dot(uv * 240.0, vec2(12.9898, 78.233))) * 43758.5453 + uTime * 0.5) - 0.5;
    color += grain * 0.025;

    gl_FragColor = vec4(color, 1.0);
  }
`;

// <----INSERT YOUR GALLERY ITEMS----->
const MonochromaticVisualSystemGallery: React.FC<MonochromaticVisualSystemGalleryProps> = ({
  items: itemsProp = DEMO,
  status: statusProp = 'idle',
  error: errorProp,
  onItemSelect,
  reducedMotion: reducedMotionProp = false,
}) => {
  const outerRef = useRef<HTMLElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cursorDotRef = useRef<HTMLDivElement>(null);
  const meshRef = useRef<THREE.Mesh | null>(null);
  const textureRef = useRef<THREE.Texture | null>(null);
  const renderOnceRef = useRef<(() => void) | null>(null);
  const rafRef = useRef<number>(0);
  const mouseRef = useRef({ x: 0.56, y: 0.48 });
  const targetMouseRef = useRef({ x: 0.56, y: 0.48 });
  const scrollTargetRef = useRef(0);
  const scrollCurrentRef = useRef(0);
  const scrollVelRef = useRef(0);

  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';
  const isScrollModeRef = useRef(isScrollMode);

  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(statusProp === 'loading');
  const [isError, setIsError] = useState(Boolean(errorProp));
  const [systemReducedMotion, setSystemReducedMotion] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);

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
    isScrollModeRef.current = isScrollMode;
    if (!isScrollMode) {
      scrollTargetRef.current = 0;
      scrollCurrentRef.current = 0;
      scrollVelRef.current = 0;
      setScrollProgress(0);
      renderOnceRef.current?.();
      return;
    }

    const outerEl = outerRef.current;
    if (!outerEl || typeof window === 'undefined') return;

    const stage = outerEl.closest('[data-showcase-scroll-stage="true"]') as HTMLElement | null;
    let scrollEl: HTMLElement | null = stage;
    if (!scrollEl) {
      let cur = outerEl.parentElement;
      while (cur && cur !== document.body && cur !== document.documentElement) {
        const oy = window.getComputedStyle(cur).overflowY;
        if (oy === 'auto' || oy === 'scroll') {
          scrollEl = cur;
          break;
        }
        cur = cur.parentElement;
      }
    }

    let wheelFallback = 0;
    let lastP = -1;

    const applyProgress = (rawP: number) => {
      const p = Math.min(1, Math.max(0, rawP));
      if (Math.abs(p - lastP) < 0.0005) return;
      const delta = lastP >= 0 ? p - lastP : 0;
      lastP = p;
      scrollTargetRef.current = p;
      scrollVelRef.current = Math.max(-1, Math.min(1, scrollVelRef.current + delta * 14));
      if (prefersReducedMotion) {
        scrollCurrentRef.current = p;
        renderOnceRef.current?.();
      }
      setScrollProgress(p);
      if (items.length > 0) {
        const nextIdx = Math.min(items.length - 1, Math.floor(p * items.length));
        setActiveIndex((prev) => (prev === nextIdx ? prev : nextIdx));
      }
    };

    const readNativeProgress = (): number | null => {
      if (scrollEl && scrollEl.scrollHeight > scrollEl.clientHeight + 2) {
        return scrollEl.scrollTop / (scrollEl.scrollHeight - scrollEl.clientHeight);
      }
      const winMax = document.documentElement.scrollHeight - window.innerHeight;
      if (winMax > 2) {
        const rect = outerEl.getBoundingClientRect();
        const elScrollable = outerEl.offsetHeight - window.innerHeight;
        if (elScrollable > 2) {
          return -rect.top / elScrollable;
        }
        return window.scrollY / winMax;
      }
      return null;
    };

    const onScroll = () => {
      const nativeP = readNativeProgress();
      if (nativeP !== null) {
        wheelFallback = Math.min(1, Math.max(0, nativeP));
        applyProgress(nativeP);
      }
    };

    const onWheel = (e: WheelEvent) => {
      const nativeP = readNativeProgress();
      if (nativeP !== null) {
        applyProgress(nativeP);
      } else {
        wheelFallback = Math.min(1, Math.max(0, wheelFallback + e.deltaY / 1400));
        applyProgress(wheelFallback);
      }
    };

    onScroll();
    if (lastP < 0) applyProgress(0);

    scrollEl?.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    outerEl.addEventListener('wheel', onWheel, { passive: true });

    return () => {
      scrollEl?.removeEventListener('scroll', onScroll);
      window.removeEventListener('scroll', onScroll);
      outerEl.removeEventListener('wheel', onWheel);
    };
  }, [isScrollMode, items.length, prefersReducedMotion]);

  // Initialize Three.js monochromatic tonal field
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
    renderer.setClearColor(0x090a0d, 1);

    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const geometry = new THREE.PlaneGeometry(initW, initH, 56, 56);
    const loader = new THREE.TextureLoader();
    const firstItem = items[safeIndex];
    const initialTex = loader.load(
      firstItem?.src || makeMonoSvg('#090A0D', '#3D4150', 'ABYSS'),
      () => {
        if (!disposed && prefersReducedMotion) renderer.render(scene, camera);
      }
    );
    initialTex.colorSpace = THREE.SRGBColorSpace;
    textureRef.current = initialTex;

    const initialToneHex = TONE_HEX[firstItem?.tone || 'ABYSS'] || '#3D4150';

    const material = new THREE.ShaderMaterial({
      vertexShader: MONO_VS,
      fragmentShader: MONO_FS,
      uniforms: {
        uTime: { value: 0 },
        uValue: { value: firstItem?.value ?? 0.2 },
        uMouse: { value: new THREE.Vector2(0.56, 0.48) },
        uTexture: { value: initialTex },
        uTone: { value: new THREE.Color(initialToneHex) },
        uResolution: { value: new THREE.Vector2(initW, initH) },
        uScroll: { value: 0 },
        uScrollVel: { value: 0 },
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
      const elapsed = prefersReducedMotion ? 0.5 : clock.getElapsedTime();
      if (!prefersReducedMotion) {
        scrollCurrentRef.current += (scrollTargetRef.current - scrollCurrentRef.current) * 0.14;
        scrollVelRef.current *= 0.9;
      } else {
        scrollCurrentRef.current = scrollTargetRef.current;
        scrollVelRef.current = 0;
      }
      const scrollProg = isScrollModeRef.current ? scrollCurrentRef.current : 0;
      const scrollVel = isScrollModeRef.current ? scrollVelRef.current : 0;

      material.uniforms.uTime.value = elapsed;
      material.uniforms.uScroll.value = scrollProg;
      material.uniforms.uScrollVel.value = scrollVel;
      if (!prefersReducedMotion && isScrollModeRef.current) {
        mesh.rotation.x = (scrollProg - 0.5) * 0.08;
        mesh.rotation.y = (0.5 - scrollProg) * 0.06;
      } else {
        mesh.rotation.x = 0;
        mesh.rotation.y = 0;
      }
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
      textureRef.current?.dispose();
      textureRef.current = null;
      renderer.dispose();
    };
  }, [prefersReducedMotion, items.length]);

  // Update texture + tonal scale uniforms cleanly
  useEffect(() => {
    const mesh = meshRef.current;
    const item = items[safeIndex];
    if (!mesh || !item) return;

    const loader = new THREE.TextureLoader();
    const nextTex = loader.load(item.src, () => {
      renderOnceRef.current?.();
    });
    nextTex.colorSpace = THREE.SRGBColorSpace;
    const material = mesh.material as THREE.ShaderMaterial;
    const prevTex = textureRef.current;
    material.uniforms.uTexture.value = nextTex;
    material.uniforms.uValue.value = item.value;
    (material.uniforms.uTone.value as THREE.Color).set(TONE_HEX[item.tone] || '#4D5160');
    textureRef.current = nextTex;
    if (prevTex && prevTex !== nextTex) {
      prevTex.dispose();
    }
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
      <section className="w-full min-h-[680px] md:min-h-screen bg-[#090A0D] text-[#FAFAFA] flex flex-col items-center justify-center p-8" role="status" aria-label="Loading gallery">
        <Palette className="w-10 h-10 animate-spin text-[#E4E4E7]" />
        <p className="mt-6 tracking-[0.2em] text-sm text-[#A1A1AA]">Toning monochrome system…</p>
      </section>
    );
  }
  if (effectiveStatus === 'empty') {
    return (
      <section className="w-full min-h-[680px] md:min-h-screen bg-[#090A0D] text-[#FAFAFA] flex flex-col items-center justify-center p-8" aria-label="Gallery empty">
        <Minimize2 className="w-14 h-14 text-white/25" />
        <p className="mt-6 tracking-[0.2em] text-sm text-[#A1A1AA]">No tonal values loaded.</p>
      </section>
    );
  }
  if (effectiveStatus === 'error') {
    return (
      <section className="w-full min-h-[680px] md:min-h-screen bg-[#090A0D] text-[#FAFAFA] flex flex-col items-center justify-center p-8" aria-label="Gallery error">
        <p className="text-[#E4E4E7] tracking-[0.2em] text-sm">{errorProp || 'Monochrome system failed.'}</p>
        <button
          type="button"
          onClick={() => { setIsError(false); setIsLoading(false); }}
          className="mt-6 px-6 py-2 border border-white/40 text-[#FAFAFA] tracking-[0.2em] text-xs uppercase hover:bg-[#FAFAFA] hover:text-[#090A0D] transition-colors"
        >
          Retry
        </button>
      </section>
    );
  }

  return (
    <section
      ref={outerRef}
      className={
        isScrollMode
          ? 'relative isolate w-full min-h-[250vh] bg-[#090A0D] text-[#FAFAFA] overflow-x-clip selection:bg-[#FAFAFA] selection:text-[#090A0D]'
          : 'relative isolate w-full min-h-[680px] md:min-h-screen bg-transparent text-[#FAFAFA] overflow-hidden selection:bg-[#FAFAFA] selection:text-[#090A0D]'
      }
      onMouseMove={handleMouseMove}
      onMouseLeave={() => {
        targetMouseRef.current = { x: 0.56, y: 0.48 };
        if (cursorDotRef.current) cursorDotRef.current.style.opacity = '0';
      }}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      role="region"
      aria-label="Monochromatic visual system gallery"
      aria-roledescription="gallery"
    >
      <div
        ref={containerRef}
        className={
          isScrollMode
            ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-x-clip overflow-y-hidden'
            : 'relative w-full min-h-[680px] md:min-h-screen'
        }
      >
        <canvas ref={canvasRef} className="absolute inset-0 z-0 block w-full h-full" aria-hidden="true" />

        {!prefersReducedMotion && (
          <div
            ref={cursorDotRef}
            className="absolute top-0 left-0 pointer-events-none z-30 w-4 h-4 rounded-full bg-white/75 blur-[1px] opacity-0 transition-opacity duration-200"
            aria-hidden="true"
          />
        )}

        <div
          className={
            isScrollMode
              ? 'relative z-10 h-full flex flex-col justify-between p-6 sm:p-10 md:p-12 pointer-events-none'
              : 'relative z-10 min-h-[680px] md:min-h-screen flex flex-col justify-between p-6 sm:p-10 md:p-14 pointer-events-none'
          }
        >
          {/* Top tone masthead */}
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex flex-col gap-2">
              <span className="text-[#A1A1AA] text-[11px] font-mono tracking-[0.4em] uppercase font-medium">
                MONOCHROME SYSTEM · SILVER SCALE
              </span>
              <h2 className="text-[#FAFAFA] text-[clamp(2.8rem,7.5vw,6.2rem)] tracking-tighter leading-[0.88] font-serif italic">
                {activeItem.tone}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {isScrollMode && (
                <div className="flex items-center gap-2.5 px-3 py-1.5 border border-white/20 bg-[#090A0D]/80 text-[11px] font-mono tracking-[0.2em] uppercase text-[#E4E4E7]">
                  <span>SCROLL · {String(Math.round(scrollProgress * 100)).padStart(2, '0')}%</span>
                  <span className="w-14 h-[2px] bg-white/20 overflow-hidden block" aria-hidden="true">
                    <span
                      className="block h-full bg-[#FAFAFA]"
                      style={{ width: `${Math.round(scrollProgress * 100)}%` }}
                    />
                  </span>
                </div>
              )}
              <div className="flex items-center gap-2.5 px-3 py-1.5 border border-white/20 bg-[#090A0D]/80">
                <div className="w-2 h-2 rounded-full bg-[#E4E4E7] animate-pulse" aria-hidden="true" />
                <span className="text-[#E4E4E7] text-[11px] font-mono tracking-[0.22em] uppercase">
                  TONE · {safeIndex + 1}/{items.length}
                </span>
              </div>
            </div>
          </div>

          {/* Lower-right tonal readout */}
          <div className="my-6 flex flex-col md:flex-row md:items-end justify-between gap-8">
            <div className="max-w-xs border-l border-white/25 pl-4">
              <span className="text-[#A1A1AA] text-[10px] font-mono tracking-[0.3em] uppercase block mb-1">
                Luminance Calibration
              </span>
              <p className="text-[#D4D4D8] text-sm">
                Single-hue grayscale study with concentric harmonic optics and silver-halide grain.
              </p>
            </div>

            <div
              className="text-left md:text-right max-w-md ml-auto"
              style={{
                transform:
                  isScrollMode && !prefersReducedMotion
                    ? `translate3d(0, ${(0.5 - scrollProgress) * -18}px, 0)`
                    : undefined,
              }}
            >
              <span className="text-[#A1A1AA] text-[10px] font-mono tracking-[0.42em] uppercase font-medium block mb-2">
                TONAL VALUE
              </span>
              <h1 className="text-[#FAFAFA] text-[clamp(2.5rem,6vw,4.75rem)] tracking-tight leading-[0.9] font-serif italic">
                {activeItem.value.toFixed(2)}
              </h1>
              <p className="mt-3 text-[#D4D4D8] text-sm sm:text-base tracking-wide">
                {activeItem.label}
              </p>
            </div>
          </div>

          {/* Interactive 6-step tonal swatch bar: scrubbed reel in Scroll mode, flex-wrap otherwise */}
          {isScrollMode ? (
            <div className="pt-4 border-t border-white/15 flex flex-col sm:flex-row sm:items-center justify-between gap-4 pointer-events-auto">
              <div className="flex-1 overflow-hidden py-1" role="tablist" aria-label="Tonal values">
                <div
                  className={`flex items-center gap-2 w-max ${
                    prefersReducedMotion ? '' : 'transition-transform duration-150 ease-out'
                  }`}
                  style={{
                    transform: `translateX(calc(50% - 66px - ${
                      (prefersReducedMotion
                        ? safeIndex / Math.max(1, items.length - 1)
                        : scrollProgress) *
                      Math.max(0, items.length - 1) *
                      140
                    }px))`,
                  }}
                >
                  {items.map((item, idx) => {
                    const selected = idx === safeIndex;
                    const swatch = TONE_HEX[item.tone] || '#4D5160';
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
                        className={`w-[132px] shrink-0 inline-flex items-center justify-center gap-2 px-3 py-1.5 text-[10px] font-mono tracking-[0.16em] uppercase font-bold border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer ${
                          selected
                            ? 'bg-[#FAFAFA] text-[#090A0D] border-[#FAFAFA]'
                            : 'bg-[#090A0D]/80 text-[#E4E4E7] border-white/20 opacity-75 hover:opacity-100 hover:border-white/60'
                        }`}
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-full border border-white/30"
                          style={{ backgroundColor: swatch }}
                          aria-hidden="true"
                        />
                        <span className="truncate">{item.tone}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center gap-2 text-[#D4D4D8] text-[10px] font-mono tracking-[0.18em] uppercase shrink-0">
                <kbd className="px-2 py-0.5 border border-white/25 bg-[#090A0D]/70">SCROLL</kbd>
                <span>Scrub tones</span>
              </div>
            </div>
          ) : (
            <div className="pt-5 border-t border-white/15 flex flex-wrap items-center justify-between gap-4 pointer-events-auto">
              <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Tonal values">
                {items.map((item, idx) => {
                  const selected = idx === safeIndex;
                  const swatch = TONE_HEX[item.tone] || '#4D5160';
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
                      className={`inline-flex items-center gap-2 px-3 py-1.5 text-[10px] font-mono tracking-[0.16em] uppercase font-bold border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                        selected
                          ? 'bg-[#FAFAFA] text-[#090A0D] border-[#FAFAFA]'
                          : 'bg-[#090A0D]/80 text-[#E4E4E7] border-white/20 hover:border-white/60'
                      }`}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full border border-white/30"
                        style={{ backgroundColor: swatch }}
                        aria-hidden="true"
                      />
                      <span>{item.tone}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2 text-[#D4D4D8] text-[10px] font-mono tracking-[0.18em] uppercase">
                <kbd className="px-2 py-0.5 border border-white/25 bg-[#090A0D]/70">← →</kbd>
                <span>Step tones</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default MonochromaticVisualSystemGallery;
