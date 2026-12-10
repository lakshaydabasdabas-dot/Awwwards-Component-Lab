import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { Type, Maximize, ChevronLeft, ChevronRight } from 'lucide-react';
import * as THREE from 'three';
import { useInteractionMode } from '../../lib/interaction/modeContext';

/* ------------------------------------------------------------------ */
/* COMP-286 · 05-galleries · High-contrast typography                   */
/* Optical typography kinetics, high-contrast WebGL displacement mesh,  */
/* extreme scale contrast, variable-axis showcase, keyboard & pointer.  */
/* ------------------------------------------------------------------ */

const placeholder = (w: number, h: number, c: string, t: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}'><rect width='100%' height='100%' fill='${c}'/><text x='50%' y='50%' dominant-baseline='middle' text-anchor='middle' fill='rgba(255,255,255,0.65)' font-family='Georgia,serif' font-size='28' font-weight='700'>${t}</text></svg>`
  )}`;

export type TypeItem = {
  id: string;
  word: string;
  scale: number;
  contrast: 'extreme' | 'high' | 'medium';
  axis: 'wght' | 'wdth' | 'opsz';
  src: string;
};

export type TypeStatus = 'idle' | 'loading' | 'empty' | 'error';

type HighContrastTypographyGalleryProps = {
  items?: TypeItem[];
  status?: TypeStatus;
  error?: string;
  onItemSelect?: (item: TypeItem) => void;
  reducedMotion?: boolean;
};

// <----INSERT YOUR GALLERY ITEMS----->
const DEMO: TypeItem[] = [
  { id: 't-01', word: 'BOLD', scale: 1.0, contrast: 'extreme', axis: 'wght', src: placeholder(600, 400, '#000000', 'BOLD') },
  { id: 't-02', word: 'STARK', scale: 0.6, contrast: 'high', axis: 'wdth', src: placeholder(600, 400, '#0a0a0a', 'STARK') },
  { id: 't-03', word: 'VOID', scale: 1.4, contrast: 'extreme', axis: 'opsz', src: placeholder(600, 400, '#050505', 'VOID') },
  { id: 't-04', word: 'FLASH', scale: 0.45, contrast: 'high', axis: 'wght', src: placeholder(600, 400, '#0f0f0f', 'FLASH') },
  { id: 't-05', word: 'SNAP', scale: 1.2, contrast: 'extreme', axis: 'wdth', src: placeholder(600, 400, '#000000', 'SNAP') },
  { id: 't-06', word: 'CRISP', scale: 0.55, contrast: 'medium', axis: 'opsz', src: placeholder(600, 400, '#0a0a0a', 'CRISP') },
];

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const TYPE_VS = `
varying vec2 vUv;
uniform float uTime;
uniform float uStrength;
uniform float uZDepth;
uniform vec2 uMouse;
uniform sampler2D uTexture;

void main() {
  vUv = uv;
  vec4 pos = vec4(position, 1.0);
  float disp = texture2D(uTexture, uv).r * uStrength;
  float wave = sin(uv.y * 8.0 + uTime * 1.4) * 0.42 + cos(uv.x * 6.0 - uTime * 1.1) * 0.28;
  float zHeave = (uMouse.y - 0.5) * 0.55 + exp(-distance(uv, vec2(uMouse.x, 1.0 - uMouse.y)) * 3.2) * 0.65;
  pos.z += (disp + wave * 0.42 + zHeave * (0.35 + disp)) * 32.0 * uZDepth;
  pos.xy += (uMouse - 0.5) * disp * 5.0;
  gl_Position = projectionMatrix * modelViewMatrix * pos;
}
`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const TYPE_FS = `
varying vec2 vUv;
uniform sampler2D uTexture;
uniform float uTime;
uniform float uAberr;
uniform vec2 uMouse;

void main() {
  vec2 uv = vUv;
  float distToMouse = distance(uv, vec2(uMouse.x, 1.0 - uMouse.y));
  float lens = (1.0 - smoothstep(0.0, 0.45, distToMouse)) * 0.018;
  vec2 sampleUv = uv + (uv - 0.5) * lens;
  vec2 chromaSplit = normalize((uv - vec2(uMouse.x, 1.0 - uMouse.y)) + vec2(0.75, 0.2)) * (0.011 + lens * 1.1) * uAberr;

  float r = texture2D(uTexture, clamp(sampleUv + chromaSplit, 0.002, 0.998)).r;
  float g = texture2D(uTexture, clamp(sampleUv + chromaSplit * 0.14, 0.002, 0.998)).g;
  float b = texture2D(uTexture, clamp(sampleUv - chromaSplit, 0.002, 0.998)).b;
  vec3 texDx = texture2D(uTexture, clamp(sampleUv + vec2(0.004, 0.0), 0.002, 0.998)).rgb;
  float lum = dot(vec3(r, g, b), vec3(0.299, 0.587, 0.114));
  float lumDx = dot(texDx, vec3(0.299, 0.587, 0.114));
  float contrastBand = smoothstep(0.08, 0.52, lum);
  float edge = abs(lum - lumDx);

  // Stark optical scanline + soft framing vignette preserving corner legibility
  float scan = 0.90 + 0.10 * sin(uv.y * 140.0 + uTime * 2.0);
  float vignette = 1.0 - smoothstep(0.45, 1.15, distance(uv, vec2(0.5))) * 0.45;
  float grain = (fract(sin(dot(uv + fract(uTime * 0.05), vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.04;

  vec3 base = vec3((contrastBand * 0.85 + edge * 1.4) * scan * vignette + grain);
  vec3 chroma = vec3(r - g, 0.0, b - g) * (0.58 + uAberr * 0.14);
  gl_FragColor = vec4(clamp(base + chroma, 0.0, 1.0), 1.0);
}
`;

/** Renders a high-contrast optical specimen card into an offscreen canvas for WebGL displacement. */
function paintSpecimenTexture(texCanvas: HTMLCanvasElement, item: TypeItem) {
  // <----INSERT YOUR GALLERY ITEMS----->
  const ctx = texCanvas.getContext('2d');
  if (!ctx) return;
  const w = texCanvas.width;
  const h = texCanvas.height;

  ctx.fillStyle = '#050505';
  ctx.fillRect(0, 0, w, h);

  // Optical vertical bars reacting to item scale & axis
  const barCount = item.axis === 'wdth' ? 28 : item.axis === 'opsz' ? 18 : 22;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.36)';
  ctx.lineWidth = item.axis === 'wght' ? 3.5 : 2;
  for (let i = 1; i < barCount; i++) {
    const x = (w / barCount) * i;
    ctx.beginPath();
    ctx.moveTo(x, 42);
    ctx.lineTo(x, h - 42);
    ctx.stroke();
  }

  // Stark geometric ring / crosshair behind glyph
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.58)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.5, Math.min(w, h) * (0.26 + item.scale * 0.08), 0, Math.PI * 2);
  ctx.stroke();

  // Giant monochrome watermark glyph for shader heightmap
  ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
  ctx.font = `italic 900 ${Math.round(h * 0.44)}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(item.word, w * 0.5, h * 0.52);

  // Crisp perimeter registration ticks
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.lineWidth = 2;
  ctx.strokeRect(28, 28, w - 56, h - 56);
}

// <----INSERT YOUR GALLERY ITEMS----->
const HighContrastTypographyGallery: React.FC<HighContrastTypographyGalleryProps> = ({
  items: itemsProp = DEMO,
  status: statusProp = 'idle',
  error: errorProp,
  onItemSelect,
  reducedMotion: reducedMotionProp = false,
}) => {
  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';

  const scrollOuterRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wordRef = useRef<HTMLSpanElement>(null);
  const axisRef = useRef<HTMLHeadingElement>(null);
  const reticleRef = useRef<HTMLDivElement>(null);

  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [dismissedError, setDismissedError] = useState(false);
  const [systemReducedMotion, setSystemReducedMotion] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);

  const mouseRef = useRef({ x: 0.5, y: 0.5 });
  const targetMouseRef = useRef({ x: 0.5, y: 0.5 });
  const textureRef = useRef<THREE.CanvasTexture | null>(null);
  const offscreenRef = useRef<HTMLCanvasElement | null>(null);
  const renderOnceRef = useRef<(() => void) | null>(null);
  const isScrollModeRef = useRef(isScrollMode);
  const scrollProgressRef = useRef(0);
  const scrollVelRef = useRef(0);
  const lastScrollIdxRef = useRef(-1);
  const activeScaleRef = useRef(1);
  const [aberrScale, setAberrScale] = useState(1.35);
  const [zDepthScale, setZDepthScale] = useState(1.75);
  const aberrScaleRef = useRef(aberrScale);
  aberrScaleRef.current = aberrScale;
  const zDepthScaleRef = useRef(zDepthScale);
  zDepthScaleRef.current = zDepthScale;

  isScrollModeRef.current = isScrollMode;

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
  const safeIndex = items.length > 0 ? activeIndex % items.length : 0;
  const activeItem = items[safeIndex];
  activeScaleRef.current = activeItem?.scale ?? 1;

  const effectiveStatus: TypeStatus =
    !dismissedError && (Boolean(errorProp) || statusProp === 'error')
      ? 'error'
      : statusProp === 'loading'
        ? 'loading'
        : items.length === 0 || statusProp === 'empty'
          ? 'empty'
          : 'idle';

  // Sync specimen offscreen texture whenever active item changes
  useEffect(() => {
    if (!activeItem || !offscreenRef.current || !textureRef.current) return;
    paintSpecimenTexture(offscreenRef.current, activeItem);
    textureRef.current.needsUpdate = true;
    renderOnceRef.current?.();
  }, [activeItem]);

  useEffect(() => {
    if (!isScrollMode || effectiveStatus !== 'idle') {
      scrollProgressRef.current = 0;
      scrollVelRef.current = 0;
      lastScrollIdxRef.current = -1;
      setScrollProgress(0);
      return;
    }

    const outer = scrollOuterRef.current;
    if (!outer) return;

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
      if (prefersReducedMotion) {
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
      } else if (impulseVel) {
        adjustVel(impulseVel);
      }

      if (Math.abs(clamped - scrollProgressRef.current) >= 0.001 || clamped === 0 || clamped === 1) {
        scrollProgressRef.current = clamped;
        setScrollProgress(clamped);
        if (prefersReducedMotion) renderOnceRef.current?.();
      } else {
        scrollProgressRef.current = clamped;
      }

      if (items.length > 0) {
        const idx = Math.min(items.length - 1, Math.floor(clamped * items.length));
        if (idx !== lastScrollIdxRef.current) {
          lastScrollIdxRef.current = idx;
          setActiveIndex(idx);
        }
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
  }, [isScrollMode, effectiveStatus, items.length, prefersReducedMotion]);

  useEffect(() => {
    if (effectiveStatus !== 'idle') return;
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 480);

    const offscreen = document.createElement('canvas');
    offscreen.width = 1024;
    offscreen.height = 640;
    offscreenRef.current = offscreen;
    if (items[0]) {
      paintSpecimenTexture(offscreen, items[safeIndex] ?? items[0]);
    }

    const texture = new THREE.CanvasTexture(offscreen);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.needsUpdate = true;
    textureRef.current = texture;

    const scene = new THREE.Scene();
    const fovRad = (45 * Math.PI) / 180;
    const camera = new THREE.PerspectiveCamera(45, width / Math.max(height, 1), 1, 5000);
    camera.position.z = ((height / 2) / Math.tan(fovRad / 2)) * 1.02;

    const renderer = new THREE.WebGLRenderer({ canvas, alpha: false, antialias: true });
    renderer.setSize(width, height, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 1);

    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const geometry = new THREE.PlaneGeometry(width, height, 72, 48);
    const material = new THREE.ShaderMaterial({
      vertexShader: TYPE_VS,
      fragmentShader: TYPE_FS,
      uniforms: {
        uTime: { value: 0 },
        uStrength: { value: 0.85 },
        uZDepth: { value: zDepthScaleRef.current },
        uAberr: { value: aberrScaleRef.current },
        uMouse: { value: new THREE.Vector2(0.5, 0.5) },
        uTexture: { value: texture },
      },
    });

    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    let disposed = false;
    let rafId = 0;
    const startTime = performance.now();
    const baseScale = { x: 1, y: 1 };

    const updateSize = () => {
      if (disposed) return;
      const w = Math.max(container.clientWidth, 1);
      const h = Math.max(container.clientHeight, 1);
      camera.aspect = w / h;
      camera.position.z = ((h / 2) / Math.tan(fovRad / 2)) * 1.02;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      baseScale.x = w / width;
      baseScale.y = h / height;
      mesh.scale.set(baseScale.x, baseScale.y, 1);
      if (prefersReducedMotion) renderer.render(scene, camera);
    };

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateSize) : null;
    ro?.observe(container);
    window.addEventListener('resize', updateSize);

    const renderFrame = (time: number) => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const elapsed = prefersReducedMotion ? 0 : (time - startTime) / 1000;
      const scrollActive = isScrollModeRef.current;
      const sp = scrollProgressRef.current;
      const sv = prefersReducedMotion ? 0 : scrollVelRef.current;
      if (!prefersReducedMotion) scrollVelRef.current *= 0.9;

      material.uniforms.uTime.value = elapsed + (scrollActive && !prefersReducedMotion ? sp * 2.5 : 0);
      material.uniforms.uAberr.value = aberrScaleRef.current;

      if (scrollActive) {
        material.uniforms.uStrength.value = prefersReducedMotion
          ? 0.35
          : 0.85 + Math.sin(sp * Math.PI * 2) * 0.25 + Math.min(1.4, Math.abs(sv) * 2.8);
        material.uniforms.uMouse.value.set(0.2 + sp * 0.6, 0.5 + Math.cos(sp * Math.PI * 3) * 0.16);
        const breath = prefersReducedMotion ? 1 : 1 + Math.sin(sp * Math.PI) * 0.045;
        mesh.scale.set(baseScale.x * breath, baseScale.y * breath, 1);
      } else {
        material.uniforms.uStrength.value = 0.85;
        mesh.scale.set(baseScale.x, baseScale.y, 1);
        mouseRef.current.x += (targetMouseRef.current.x - mouseRef.current.x) * 0.12;
        mouseRef.current.y += (targetMouseRef.current.y - mouseRef.current.y) * 0.12;
        material.uniforms.uMouse.value.set(mouseRef.current.x, mouseRef.current.y);
      }

      const zScale = prefersReducedMotion ? 0 : zDepthScaleRef.current;
      material.uniforms.uZDepth.value = zScale;
      const tilt = Math.min(1.5, zScale * 0.35);
      mesh.rotation.x = (material.uniforms.uMouse.value.y - 0.5) * -0.18 * tilt;
      mesh.rotation.y = (material.uniforms.uMouse.value.x - 0.5) * 0.16 * tilt;

      if (!prefersReducedMotion) {
        if (scrollActive) {
          const itemScale = 0.92 + activeScaleRef.current * 0.12;
          const skew = (0.5 - sp) * 10;
          if (wordRef.current) {
            wordRef.current.style.transform = `scale(${itemScale.toFixed(3)}) rotate(-2deg) skewX(${skew.toFixed(2)}deg)`;
          }
          if (axisRef.current) {
            axisRef.current.style.transform = `translate3d(${((0.5 - sp) * 24).toFixed(1)}px, 0, 0) scale(${(1 + Math.sin(sp * Math.PI) * 0.04).toFixed(3)})`;
          }
        } else {
          const pulse = 1 + Math.sin(elapsed * 2.2) * 0.045;
          if (wordRef.current) {
            wordRef.current.style.transform = `scale(${pulse}) rotate(-2deg)`;
          }
          if (axisRef.current) {
            axisRef.current.style.transform = `scale(${1 + Math.cos(elapsed * 2.2) * 0.025})`;
          }
          if (reticleRef.current) {
            reticleRef.current.style.left = `${(mouseRef.current.x * 100).toFixed(2)}%`;
            reticleRef.current.style.top = `${(mouseRef.current.y * 100).toFixed(2)}%`;
          }
        }
      }

      renderer.render(scene, camera);
    };
    renderOnceRef.current = () => renderFrame(performance.now());

    const animate = (time: number) => {
      if (disposed || renderer.getContext().isContextLost()) return;
      renderFrame(time);
      if (!prefersReducedMotion) {
        rafId = requestAnimationFrame(animate);
      }
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      renderOnceRef.current = null;
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener('resize', updateSize);
      geometry.dispose();
      material.dispose();
      texture.dispose();
      renderer.dispose();
      textureRef.current = null;
      offscreenRef.current = null;
    };
  }, [effectiveStatus, prefersReducedMotion, items]);

  useEffect(() => {
    renderOnceRef.current?.();
  }, [aberrScale, zDepthScale]);

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (prefersReducedMotion) return;
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect || rect.width === 0 || rect.height === 0) return;
      targetMouseRef.current.x = (e.clientX - rect.left) / rect.width;
      targetMouseRef.current.y = (e.clientY - rect.top) / rect.height;
    },
    [prefersReducedMotion]
  );

  const cycle = useCallback(
    (delta: number) => {
      if (items.length === 0) return;
      setActiveIndex((i) => (i + delta + items.length) % items.length);
    },
    [items.length]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLElement>) => {
      if (items.length === 0) return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        cycle(1);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        cycle(-1);
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (activeItem) onItemSelect?.(activeItem);
      }
    },
    [items.length, cycle, activeItem, onItemSelect]
  );

  if (effectiveStatus === 'loading') {
    return (
      <section
        className="w-full min-h-[680px] bg-[#000000] text-[#ffffff] flex flex-col items-center justify-center p-8"
        role="status"
        aria-label="Loading gallery"
      >
        <Type className="w-10 h-10 animate-spin text-[#ffffff]" />
        <p className="mt-6 tracking-[0.2em] text-xs uppercase opacity-60">Loading contrast surface…</p>
      </section>
    );
  }

  if (effectiveStatus === 'empty') {
    return (
      <section
        className="w-full min-h-[680px] bg-[#000000] text-[#ffffff] flex flex-col items-center justify-center p-8"
        aria-label="Gallery empty"
      >
        <Maximize className="w-12 h-12 opacity-30" />
        <p className="mt-6 tracking-[0.2em] text-xs uppercase opacity-60">No typographic forms loaded.</p>
      </section>
    );
  }

  if (effectiveStatus === 'error') {
    return (
      <section
        className="w-full min-h-[680px] bg-[#000000] text-[#ffffff] flex flex-col items-center justify-center p-8"
        aria-label="Gallery error"
      >
        <p className="text-[#ffffff]/75 tracking-[0.2em] text-xs uppercase">
          {errorProp || 'Typography engine failed.'}
        </p>
        <button
          type="button"
          onClick={() => setDismissedError(true)}
          className="mt-6 px-6 py-2 border border-[#ffffff]/40 text-[#ffffff] tracking-[0.2em] text-xs uppercase hover:bg-[#ffffff] hover:text-[#000000] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffffff]"
        >
          Retry
        </button>
      </section>
    );
  }

  const contrastToneClass =
    activeItem.contrast === 'extreme'
      ? 'text-[#ffffff]'
      : activeItem.contrast === 'high'
        ? 'text-[#ffffff]/80'
        : 'text-[#ffffff]/60';

  const scrollPct = Math.round(scrollProgress * 100);
  const continuousSpecIdx = scrollProgress * Math.max(0, items.length - 1);

  return (
    <div
      ref={scrollOuterRef}
      className={isScrollMode ? 'relative w-full min-h-[250vh] overflow-x-clip bg-[#000000]' : 'relative w-full'}
    >
    <section
      ref={containerRef}
      className={
        isScrollMode
          ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-x-clip bg-[#000000] text-[#ffffff] selection:bg-[#ffffff] selection:text-[#000000] flex flex-col justify-between'
          : 'relative w-full min-h-[700px] bg-[#000000] text-[#ffffff] overflow-hidden selection:bg-[#ffffff] selection:text-[#000000] flex flex-col justify-between'
      }
      onMouseMove={handleMouseMove}
      onMouseLeave={() => {
        targetMouseRef.current.x = 0.5;
        targetMouseRef.current.y = 0.5;
      }}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      role="region"
      aria-label="High-contrast typography gallery"
      aria-roledescription="gallery"
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full z-0 block pointer-events-none"
        aria-hidden="true"
      />

      {/* Foreground Optical Composition */}
      <div className="relative z-10 flex-1 flex flex-col justify-between p-6 sm:p-8 md:p-12 pointer-events-none">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex flex-col gap-2">
            <span className="text-[#ffffff]/60 text-[11px] tracking-[0.45em] uppercase font-medium">
              OPTICAL TYPE SYSTEM
            </span>
            <span
              ref={wordRef}
              className="text-[#ffffff] text-[clamp(3.6rem,10.5vw,9.2rem)] tracking-tighter leading-[0.88] font-serif italic select-none inline-block origin-left -rotate-2 drop-shadow-[0_4px_24px_rgba(0,0,0,0.85)]"
            >
              {activeItem.word}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1 pointer-events-auto">
            <label className="flex items-center gap-2 px-3 py-1 border border-[#ffffff]/25 bg-[#000000]/80 text-[10px] font-mono tracking-[0.18em] uppercase text-[#ffffff]/80">
              <span>Z-Axis</span>
              <input
                type="range"
                min={0}
                max={4}
                step={0.05}
                value={zDepthScale}
                onChange={(e) => setZDepthScale(parseFloat(e.target.value))}
                aria-label="Z-axis relief displacement depth"
                className="w-20 sm:w-24 accent-[#ffffff] cursor-pointer"
              />
              <span className="min-w-[4.2rem] text-right text-[#ffffff]">
                {Math.round(zDepthScale * 100)}%{zDepthScale >= 3.2 ? ' ABS' : ''}
              </span>
            </label>
            <label className="flex items-center gap-2 px-3 py-1 border border-[#ffffff]/25 bg-[#000000]/80 text-[10px] font-mono tracking-[0.18em] uppercase text-[#ffffff]/80">
              <span>Aberr</span>
              <input
                type="range"
                min={0}
                max={4}
                step={0.05}
                value={aberrScale}
                onChange={(e) => setAberrScale(parseFloat(e.target.value))}
                aria-label="Chromatic aberration intensity"
                className="w-20 sm:w-24 accent-[#ffffff] cursor-pointer"
              />
              <span className="min-w-[4.2rem] text-right text-[#ffffff]">
                {Math.round(aberrScale * 100)}%{aberrScale >= 3.2 ? ' ABS' : ''}
              </span>
            </label>
            {isScrollMode && (
              <div className="flex items-center gap-2.5 px-3 py-1 border border-[#ffffff]/25 bg-[#000000]/80">
                <span className="text-[#ffffff] text-[10px] font-mono tracking-[0.22em] uppercase">
                  SCROLL · {String(scrollPct).padStart(2, '0')}%
                </span>
                <span className="w-20 h-[2px] bg-[#ffffff]/20 overflow-hidden" aria-hidden="true">
                  <span className="block h-full bg-[#ffffff]" style={{ width: `${scrollPct}%` }} />
                </span>
              </div>
            )}
            <div className="flex items-center gap-2.5">
              <span className="w-2 h-2 rounded-full bg-[#ffffff] animate-pulse" aria-hidden="true" />
              <span className="text-[#ffffff]/70 text-[11px] font-mono tracking-[0.25em] uppercase">
                TYPE · {String(safeIndex + 1).padStart(2, '0')}/{String(items.length).padStart(2, '0')}
              </span>
            </div>
          </div>
        </div>

        <div className="my-4 sm:my-6 flex flex-col md:flex-row md:items-end justify-between gap-6">
          {/* Interactive Specimen Strip */}
          {isScrollMode ? (
            <div className="w-full md:w-[58%] overflow-hidden pointer-events-auto border-y border-[#ffffff]/15 py-2.5">
              <div
                className="relative left-1/2 w-max flex items-center gap-2.5"
                style={{
                  transform: `translate3d(${-52 - (prefersReducedMotion ? safeIndex : continuousSpecIdx) * 114}px, 0, 0)`,
                  transition: prefersReducedMotion ? 'none' : 'transform 80ms linear',
                }}
              >
                {items.map((item, idx) => {
                  const selected = idx === safeIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveIndex(idx);
                        onItemSelect?.(item);
                      }}
                      aria-pressed={selected}
                      className={`w-[104px] shrink-0 px-3 py-2 text-[11px] font-mono tracking-[0.18em] uppercase border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffffff] cursor-pointer ${
                        selected
                          ? 'bg-[#ffffff] text-[#000000] border-[#ffffff] font-bold'
                          : 'bg-[#000000]/80 text-[#ffffff]/75 border-[#ffffff]/20 hover:border-[#ffffff]/60 hover:text-[#ffffff]'
                      }`}
                    >
                      {item.word}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2 pointer-events-auto">
              <button
                type="button"
                onClick={() => cycle(-1)}
                aria-label="Previous typographic form"
                className="p-2.5 border border-[#ffffff]/25 bg-[#000000]/75 text-[#ffffff] hover:bg-[#ffffff] hover:text-[#000000] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffffff]"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              {items.map((item, idx) => {
                const selected = idx === safeIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveIndex(idx);
                      onItemSelect?.(item);
                    }}
                    aria-pressed={selected}
                    className={`px-3.5 py-2 text-[11px] font-mono tracking-[0.2em] uppercase border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffffff] ${
                      selected
                        ? 'bg-[#ffffff] text-[#000000] border-[#ffffff] font-bold'
                        : 'bg-[#000000]/75 text-[#ffffff]/75 border-[#ffffff]/20 hover:border-[#ffffff]/60 hover:text-[#ffffff]'
                    }`}
                  >
                    {item.word}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => cycle(1)}
                aria-label="Next typographic form"
                className="p-2.5 border border-[#ffffff]/25 bg-[#000000]/75 text-[#ffffff] hover:bg-[#ffffff] hover:text-[#000000] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffffff]"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}

          <div className="text-left md:text-right max-w-md bg-[#000000]/70 backdrop-blur-sm border border-[#ffffff]/15 p-5 pointer-events-auto">
            <span className={`${contrastToneClass} text-[10px] tracking-[0.45em] uppercase font-semibold block mb-2`}>
              Contrast: {activeItem.contrast}
            </span>
            <h1
              ref={axisRef}
              className="text-[#ffffff] text-[clamp(2rem,4vw,3.5rem)] tracking-tighter leading-none font-serif italic select-none"
            >
              Axis: {activeItem.axis.toUpperCase()}
            </h1>
            <p className="mt-3 text-[#ffffff]/70 text-xs font-mono tracking-[0.18em] uppercase">
              Scale ×{activeItem.scale.toFixed(2)} · Use ← → keys or select specimen
            </p>
          </div>
        </div>
      </div>

      {!prefersReducedMotion && !isScrollMode && (
        <div
          ref={reticleRef}
          className="absolute pointer-events-none z-20 w-5 h-5 rounded-full bg-[#ffffff]/80 blur-[1px] mix-blend-difference -translate-x-1/2 -translate-y-1/2"
          style={{ left: '50%', top: '50%' }}
          aria-hidden="true"
        />
      )}
    </section>
    </div>
  );
};

export default HighContrastTypographyGallery;
