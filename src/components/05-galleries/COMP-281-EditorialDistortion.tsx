import React, {
  useState,
  useRef,
  useEffect,
  useCallback,
  useMemo,
} from 'react';
import * as THREE from 'three';
import { Scroll, User } from 'lucide-react';
import { useInteractionMode } from '../../lib/interaction/modeContext';

/* ------------------------------------------------------------------ */
/* COMP-281 · 05-galleries · High-fashion editorial                    */
/* Atelier Obsidian & Champagne Gold WebGL displacement gallery with  */
/* chromatic optics, asymmetric magazine framing, and folio selector.  */
/* ------------------------------------------------------------------ */

const makeEditorialSvg = (w: number, h: number, bg: string, accent: string, title: string, idx: number) => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
    <defs>
      <radialGradient id="spot" cx="${35 + idx * 7}%" cy="38%" r="62%">
        <stop offset="0%" stop-color="${accent}" stop-opacity="0.42"/>
        <stop offset="55%" stop-color="${accent}" stop-opacity="0.10"/>
        <stop offset="100%" stop-color="${bg}" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="beam" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#F7F4ED" stop-opacity="0.22"/>
        <stop offset="100%" stop-color="#F7F4ED" stop-opacity="0"/>
      </linearGradient>
    </defs>
    <rect width="100%" height="100%" fill="${bg}"/>
    <rect width="100%" height="100%" fill="url(#spot)"/>
    <path d="M${w * (0.22 + idx * 0.03)} ${h} L${w * 0.45} ${h * 0.14} L${w * 0.68} ${h * 0.14} L${w * 0.85} ${h} Z" fill="url(#beam)"/>
    <circle cx="${w * 0.52}" cy="${h * 0.46}" r="${Math.min(w, h) * 0.24}" fill="none" stroke="${accent}" stroke-opacity="0.45" stroke-width="2"/>
    <line x1="${w * 0.12}" y1="${h * 0.22}" x2="${w * 0.88}" y2="${h * 0.22}" stroke="#F7F4ED" stroke-opacity="0.14" stroke-width="1"/>
    <line x1="${w * 0.12}" y1="${h * 0.78}" x2="${w * 0.88}" y2="${h * 0.78}" stroke="#F7F4ED" stroke-opacity="0.14" stroke-width="1"/>
    <text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#F7F4ED" fill-opacity="0.28" font-family="Georgia, serif" font-style="italic" font-size="78" letter-spacing="12">${title}</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
};

export type HFItem = {
  id: string;
  title: string;
  copy: string;
  src: string;
  alt: string;
  issue?: string;
};

export type HFStatus = 'idle' | 'loading' | 'empty' | 'error';

type HighFashionEditorialGalleryProps = {
  items?: HFItem[];
  status?: HFStatus;
  error?: string;
  onItemSelect?: (item: HFItem) => void;
  reducedMotion?: boolean;
};

// <----INSERT YOUR GALLERY ITEMS----->
const DEMO: HFItem[] = [
  {
    id: 'hf-01',
    title: 'NOCTURNE',
    copy: 'A study in silhouette and negative space, shot on 65mm under a single tungsten source.',
    src: makeEditorialSvg(1200, 900, '#121014', '#D4AF37', 'NOCTURNE', 0),
    alt: 'High-fashion editorial portrait',
    issue: 'Issue 04 · Autumn',
  },
  {
    id: 'hf-02',
    title: 'ARCHIVE',
    copy: 'Tailoring reimagined through architectural folding and raw-edged selvedge.',
    src: makeEditorialSvg(1200, 900, '#141218', '#E0B96B', 'ARCHIVE', 1),
    alt: 'High-fashion editorial garment',
    issue: 'Issue 04 · Autumn',
  },
  {
    id: 'hf-03',
    title: 'MERIDIAN',
    copy: 'Hard light at noon. Chromatic separation across matte and gloss surfaces.',
    src: makeEditorialSvg(1200, 900, '#101318', '#C89B3C', 'MERIDIAN', 2),
    alt: 'High-fashion editorial still life',
    issue: 'Issue 05 · Spring',
  },
  {
    id: 'hf-04',
    title: 'VEIL',
    copy: 'Translucent layers over bleached cotton. Movement held in a fraction of a second.',
    src: makeEditorialSvg(1200, 900, '#151116', '#D4AF37', 'VEIL', 3),
    alt: 'High-fashion editorial detail',
    issue: 'Issue 05 · Spring',
  },
  {
    id: 'hf-05',
    title: 'OBSIDIAN',
    copy: 'Gloss-black surfaces, specular highlights, zero concessions to flatness.',
    src: makeEditorialSvg(1200, 900, '#0E0D11', '#E2C275', 'OBSIDIAN', 4),
    alt: 'High-fashion editorial accessory',
    issue: 'Issue 06 · Winter',
  },
  {
    id: 'hf-06',
    title: 'PRIMAL',
    copy: 'Raw edges, unfinished seams, the quiet discipline of the unpolished.',
    src: makeEditorialSvg(1200, 900, '#141112', '#C9A24B', 'PRIMAL', 5),
    alt: 'High-fashion editorial textile',
    issue: 'Issue 06 · Winter',
  },
];

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const VERTEX_SHADER = `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uStrength;
  uniform float uZDepth;
  uniform vec2 uMouse;

  void main() {
    vUv = uv;
    vec3 pos = position;
    float d = distance(uv, uMouse);
    float ripple = sin(d * 10.0 - uTime * 1.8) * exp(-d * 2.2) * uStrength * 48.0;
    float heave = (sin(uv.y * 5.0 + uTime * 1.5) * 18.0 + (uMouse.y - 0.5) * 34.0) * uStrength;
    pos.z += (ripple + heave) * uZDepth;
    pos.x += (uMouse.x - 0.5) * uStrength * 4.0;
    pos.y += (uMouse.y - 0.5) * uStrength * 4.0;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const FRAGMENT_SHADER = `
  varying vec2 vUv;
  uniform sampler2D uTexture;
  uniform float uTime;
  uniform float uAberration;
  uniform vec2 uMouse;
  uniform vec2 uResolution;

  void main() {
    vec2 uv = vUv;
    float aberration = uAberration * 0.022;
    float d = distance(uv, uMouse);
    float lens = exp(-d * 2.8) * 0.048 * min(1.8, max(0.0, uAberration));
    vec2 offset = vec2(
      aberration * sin(uv.y * 12.0 + uTime * 1.4) + (uv.x - uMouse.x) * lens + 0.008 * clamp(uAberration, 0.0, 1.0),
      aberration * cos(uv.x * 10.0 - uTime * 1.1) * 0.55 + (uv.y - uMouse.y) * lens
    );

    float r = texture2D(uTexture, clamp(uv + offset, 0.002, 0.998)).r;
    float g = texture2D(uTexture, clamp(uv + offset * 0.14, 0.002, 0.998)).g;
    float b = texture2D(uTexture, clamp(uv - offset, 0.002, 0.998)).b;
    vec3 color = vec3(r, g, b);

    // Subtle warm champagne studio glow tracking pointer
    color += vec3(0.83, 0.69, 0.25) * exp(-d * 3.2) * 0.2;

    float aspect = uResolution.x / max(uResolution.y, 1.0);
    float vigDist = length((uv - 0.5) * vec2(aspect * 0.75, 1.0));
    float vignette = smoothstep(0.45, 1.15, vigDist);
    color *= mix(1.0, 0.42, vignette);

    float grain = fract(sin(dot(uv * 240.0, vec2(12.9898, 78.233))) * 43758.5453 + uTime * 0.5) - 0.5;
    color += grain * 0.025;

    gl_FragColor = vec4(color, 1.0);
  }
`;

// <----INSERT YOUR GALLERY ITEMS----->
const HighFashionEditorialGallery: React.FC<HighFashionEditorialGalleryProps> = ({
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
  const cursorDotRef = useRef<HTMLDivElement>(null);
  const meshRef = useRef<THREE.Mesh | null>(null);
  const textureRef = useRef<THREE.Texture | null>(null);
  const renderOnceRef = useRef<(() => void) | null>(null);
  const rafRef = useRef<number>(0);
  const mouseRef = useRef({ x: 0.55, y: 0.45 });
  const targetMouseRef = useRef({ x: 0.55, y: 0.45 });
  const isScrollModeRef = useRef(isScrollMode);
  const scrollProgressRef = useRef(0);
  const scrollVelRef = useRef(0);
  const lastScrollIdxRef = useRef(-1);

  isScrollModeRef.current = isScrollMode;

  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [aberrBoost, setAberrBoost] = useState<number>(1.25);
  const [zDepthScale, setZDepthScale] = useState<number>(1.75);
  const aberrBoostRef = useRef(aberrBoost);
  aberrBoostRef.current = aberrBoost;
  const zDepthScaleRef = useRef(zDepthScale);
  zDepthScaleRef.current = zDepthScale;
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
  const effectiveStatus = isError ? 'error' : isLoading ? 'loading' : items.length === 0 ? 'empty' : statusProp;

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

  // Initialize Three.js displacement stage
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
    const fovRad = (45 * Math.PI) / 180;
    const camera = new THREE.PerspectiveCamera(45, initW / Math.max(initH, 1), 1, 5000);
    camera.position.z = ((initH / 2) / Math.tan(fovRad / 2)) * 0.92;

    renderer.setSize(initW, initH, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x0b0a0d, 1);

    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const geometry = new THREE.PlaneGeometry(initW, initH, 48, 48);
    const textureLoader = new THREE.TextureLoader();
    const firstSrc = items[safeIndex]?.src || makeEditorialSvg(1200, 900, '#121014', '#D4AF37', 'EDITORIAL', 0);
    const initialTex = textureLoader.load(firstSrc, () => {
      if (!disposed && prefersReducedMotion) renderer.render(scene, camera);
    });
    initialTex.colorSpace = THREE.SRGBColorSpace;
    textureRef.current = initialTex;

    const material = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms: {
        uTime: { value: 0 },
        uStrength: { value: 0.65 },
        uZDepth: { value: zDepthScaleRef.current },
        uMouse: { value: new THREE.Vector2(0.55, 0.45) },
        uTexture: { value: initialTex },
        uAberration: { value: 0.75 },
        uResolution: { value: new THREE.Vector2(initW, initH) },
      },
    });

    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);
    meshRef.current = mesh;

    const baseScale = { x: 1, y: 1 };
    const syncSize = () => {
      if (disposed || !container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w <= 0 || h <= 0) return;
      camera.aspect = w / Math.max(h, 1);
      camera.position.z = ((h / 2) / Math.tan(fovRad / 2)) * 0.92;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      baseScale.x = w / initW;
      baseScale.y = h / initH;
      mesh.scale.set(baseScale.x, baseScale.y, 1);
      (material.uniforms.uResolution.value as THREE.Vector2).set(w, h);
      if (prefersReducedMotion) renderer.render(scene, camera);
    };

    const ro = new ResizeObserver(syncSize);
    ro.observe(container);

    const clock = new THREE.Clock();
    const renderFrame = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const elapsed = prefersReducedMotion ? 0.5 : clock.getElapsedTime();
      const scrollActive = isScrollModeRef.current;
      const sp = scrollProgressRef.current;
      const sv = prefersReducedMotion ? 0 : scrollVelRef.current;
      if (!prefersReducedMotion) scrollVelRef.current *= 0.9;

      material.uniforms.uTime.value = elapsed + (scrollActive && !prefersReducedMotion ? sp * 3.0 : 0);
      if (scrollActive) {
        material.uniforms.uStrength.value = prefersReducedMotion
          ? 0.25
          : 0.65 + Math.sin(sp * Math.PI) * 0.35 + Math.min(1.1, Math.abs(sv) * 2.4);
        material.uniforms.uAberration.value = (prefersReducedMotion
          ? 0.45
          : 0.75 + Math.sin(sp * Math.PI * Math.max(1, items.length - 1)) * 0.55 + Math.min(1.4, Math.abs(sv) * 2.8)) * aberrBoostRef.current;
        const breath = prefersReducedMotion ? 1 : 1 + Math.sin(sp * Math.PI) * 0.055;
        mesh.scale.set(baseScale.x * breath, baseScale.y * breath, 1);
        (material.uniforms.uMouse.value as THREE.Vector2).set(
          0.26 + sp * 0.48,
          1.0 - (0.42 + Math.sin(sp * Math.PI * 2) * 0.14)
        );
      } else {
        material.uniforms.uStrength.value = 0.65;
        material.uniforms.uAberration.value = 0.75 * aberrBoostRef.current;
        mesh.scale.set(baseScale.x, baseScale.y, 1);
        mouseRef.current.x += (targetMouseRef.current.x - mouseRef.current.x) * (prefersReducedMotion ? 1 : 0.1);
        mouseRef.current.y += (targetMouseRef.current.y - mouseRef.current.y) * (prefersReducedMotion ? 1 : 0.1);
        (material.uniforms.uMouse.value as THREE.Vector2).set(
          mouseRef.current.x,
          1.0 - mouseRef.current.y
        );
      }
      const zScale = prefersReducedMotion ? 0 : zDepthScaleRef.current;
      material.uniforms.uZDepth.value = zScale;
      const tilt = Math.min(1.5, zScale * 0.35);
      mesh.rotation.x = ((material.uniforms.uMouse.value as THREE.Vector2).y - 0.5) * 0.16 * tilt;
      mesh.rotation.y = ((material.uniforms.uMouse.value as THREE.Vector2).x - 0.5) * 0.14 * tilt;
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

  // Swap texture cleanly on item selection
  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh || items.length === 0) return;
    const item = items[safeIndex];
    if (!item) return;

    const loader = new THREE.TextureLoader();
    const nextTex = loader.load(item.src, () => {
      renderOnceRef.current?.();
    });
    nextTex.colorSpace = THREE.SRGBColorSpace;
    const material = mesh.material as THREE.ShaderMaterial;
    const prevTex = textureRef.current;
    material.uniforms.uTexture.value = nextTex;
    textureRef.current = nextTex;
    if (prevTex && prevTex !== nextTex) {
      prevTex.dispose();
    }
    renderOnceRef.current?.();
  }, [safeIndex, items]);

  useEffect(() => {
    renderOnceRef.current?.();
  }, [aberrBoost, zDepthScale]);

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLElement>) => {
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect || !rect.width || !rect.height) return;
      const nx = (e.clientX - rect.left) / rect.width;
      const ny = (e.clientY - rect.top) / rect.height;
      targetMouseRef.current = { x: nx, y: ny };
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
      } else if (e.key === 'Enter' || e.key === ' ') {
        if (e.target === e.currentTarget) {
          e.preventDefault();
          onItemSelect?.(items[safeIndex]);
        }
      }
    },
    [items, safeIndex, onItemSelect]
  );

  const activeItem = items[safeIndex];

  if (effectiveStatus === 'loading') {
    return (
      <section
        className="w-full min-h-[680px] md:min-h-screen bg-[#0B0A0D] text-[#F7F4ED] flex flex-col items-center justify-center p-8"
        role="status"
        aria-label="Loading gallery"
      >
        <Scroll className="w-10 h-10 animate-spin text-[#D4AF37]" />
        <p className="mt-6 tracking-[0.2em] text-sm text-[#D6D0C4]">
          Assembling editorial surface…
        </p>
      </section>
    );
  }

  if (effectiveStatus === 'empty') {
    return (
      <section
        className="w-full min-h-[680px] md:min-h-screen bg-[#0B0A0D] text-[#F7F4ED] flex flex-col items-center justify-center p-8"
        aria-label="Gallery empty"
      >
        <User className="w-14 h-14 text-[#D4AF37]/40" />
        <p className="mt-6 tracking-[0.2em] text-sm text-[#A8A29E]">
          No editorial works available.
        </p>
      </section>
    );
  }

  if (effectiveStatus === 'error') {
    return (
      <section
        className="w-full min-h-[680px] md:min-h-screen bg-[#0B0A0D] text-[#F7F4ED] flex flex-col items-center justify-center p-8"
        aria-label="Gallery error"
      >
        <p className="text-[#F87171] tracking-[0.2em] text-sm">{errorProp || 'Editorial surface failed to load.'}</p>
        <button
          type="button"
          onClick={() => {
            setIsError(false);
            setIsLoading(false);
          }}
          className="mt-6 px-6 py-2 border border-[#D4AF37] text-[#D4AF37] tracking-[0.2em] text-xs uppercase hover:bg-[#D4AF37] hover:text-[#0B0A0D] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
        >
          Retry
        </button>
      </section>
    );
  }

  const scrollPct = Math.round(scrollProgress * 100);
  const withinPlate = items.length > 1 ? (scrollProgress * items.length) % 1 : scrollProgress;
  const parallaxOffset = isScrollMode && !prefersReducedMotion ? (0.5 - withinPlate) * 20 : 0;
  const continuousFolioIdx = scrollProgress * Math.max(0, items.length - 1);

  return (
    <div
      ref={scrollOuterRef}
      className={isScrollMode ? 'relative w-full min-h-[250vh] overflow-x-clip bg-[#0B0A0D]' : 'relative w-full'}
    >
    <section
      ref={containerRef}
      className={
        isScrollMode
          ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-x-clip isolate bg-transparent text-[#F7F4ED] selection:bg-[#D4AF37] selection:text-[#0B0A0D]'
          : 'relative isolate w-full min-h-[680px] md:min-h-screen bg-transparent text-[#F7F4ED] overflow-hidden selection:bg-[#D4AF37] selection:text-[#0B0A0D]'
      }
      onMouseMove={handleMouseMove}
      onMouseLeave={() => {
        targetMouseRef.current = { x: 0.55, y: 0.45 };
        if (cursorDotRef.current) cursorDotRef.current.style.opacity = '0';
      }}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      role="region"
      aria-label="High-fashion editorial gallery"
      aria-roledescription="gallery"
    >
      <canvas ref={canvasRef} className="absolute inset-0 z-0 block w-full h-full pointer-events-none" aria-hidden="true" />

      {!prefersReducedMotion && !isScrollMode && (
        <div
          ref={cursorDotRef}
          className="absolute top-0 left-0 pointer-events-none z-30 w-4 h-4 rounded-full bg-[#D4AF37]/80 blur-[1px] opacity-0 transition-opacity duration-200"
          aria-hidden="true"
        />
      )}

      {/* Editorial composition layer */}
      <div
        className={
          isScrollMode
            ? 'relative z-10 h-full flex flex-col justify-between p-5 sm:p-8 md:p-12 pointer-events-none'
            : 'relative z-10 min-h-[680px] md:min-h-screen flex flex-col justify-between p-6 sm:p-10 md:p-14 pointer-events-none'
        }
      >
        {/* Top masthead */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex flex-col gap-2">
            <span className="text-[#D4AF37] text-[11px] tracking-[0.38em] uppercase font-semibold">
              THE ATELIER · ARCHIVE
            </span>
            <span className="text-[#F7F4ED] text-[clamp(2rem,5.4vw,4.8rem)] tracking-tighter leading-[0.9] font-serif italic">
              {activeItem.issue || 'Issue 04 · Autumn'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3 pointer-events-auto">
            <label className="flex items-center gap-2 px-3 py-1.5 border border-[#D4AF37]/35 bg-[#0B0A0D]/80 backdrop-blur-sm text-[10px] font-mono tracking-[0.18em] uppercase text-[#D4AF37]">
              <span>Z-Axis</span>
              <input
                type="range"
                min={0}
                max={4}
                step={0.05}
                value={zDepthScale}
                onChange={(e) => setZDepthScale(parseFloat(e.target.value))}
                aria-label="Z-axis relief displacement depth"
                className="w-20 sm:w-24 accent-[#E0B96B] cursor-pointer"
              />
              <span className="min-w-[4.2rem] text-right text-[#F7F4ED]">
                {Math.round(zDepthScale * 100)}%{zDepthScale >= 3.2 ? ' ABS' : ''}
              </span>
            </label>
            <label className="flex items-center gap-2 px-3 py-1.5 border border-[#D4AF37]/35 bg-[#0B0A0D]/80 backdrop-blur-sm text-[10px] font-mono tracking-[0.18em] uppercase text-[#D4AF37]">
              <span>Aberr</span>
              <input
                type="range"
                min={0}
                max={4}
                step={0.05}
                value={aberrBoost}
                onChange={(e) => setAberrBoost(parseFloat(e.target.value))}
                aria-label="Chromatic aberration intensity"
                className="w-20 sm:w-24 accent-[#D4AF37] cursor-pointer"
              />
              <span className="min-w-[4.2rem] text-right text-[#F7F4ED]">
                {Math.round(aberrBoost * 100)}%{aberrBoost >= 3.2 ? ' ABS' : ''}
              </span>
            </label>
            {isScrollMode && (
              <div className="flex items-center gap-2.5 px-3 py-1.5 border border-[#D4AF37]/35 bg-[#0B0A0D]/80 backdrop-blur-sm">
                <span className="text-[#D4AF37] text-[10px] font-mono tracking-[0.22em] uppercase">
                  SCROLL · {String(scrollPct).padStart(2, '0')}%
                </span>
                <span className="w-20 h-[2px] bg-white/15 overflow-hidden" aria-hidden="true">
                  <span className="block h-full bg-[#D4AF37]" style={{ width: `${scrollPct}%` }} />
                </span>
              </div>
            )}
            <div className="flex items-center gap-2.5 px-3 py-1.5 border border-[#D4AF37]/35 bg-[#0B0A0D]/75 backdrop-blur-sm">
              <div className="w-2 h-2 rounded-full bg-[#D4AF37] animate-pulse" aria-hidden="true" />
              <span className="text-[#F7F4ED] text-[11px] font-mono tracking-[0.22em] uppercase">
                PLATE {String(safeIndex + 1).padStart(2, '0')} / {String(items.length).padStart(2, '0')}
              </span>
            </div>
          </div>
        </div>

        {/* Center-right feature plate */}
        <div className="my-4 sm:my-6 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div
            className="max-w-[260px] border-l border-[#D4AF37]/40 pl-4 transition-transform duration-150"
            style={{ transform: `translate3d(0, ${(-parallaxOffset * 0.6).toFixed(1)}px, 0)` }}
          >
            <span className="text-[#D4AF37]/85 text-[10px] tracking-[0.3em] uppercase block mb-1">
              Shot on 65mm
            </span>
            <span className="text-[#E7E2D8] text-sm tracking-wide">
              Single tungsten key · Optical chromatic displacement
            </span>
          </div>

          <div
            className="text-left md:text-right max-w-xl ml-auto transition-transform duration-150"
            style={{ transform: `translate3d(0, ${parallaxOffset.toFixed(1)}px, 0)` }}
          >
            <span className="text-[#D4AF37] text-[11px] tracking-[0.38em] uppercase font-semibold block mb-2">
              FEATURED PLATE
            </span>
            <h1 className="text-[#F7F4ED] text-[clamp(2.4rem,6.6vw,5.25rem)] tracking-tighter leading-[0.92] font-serif italic">
              {activeItem.title}
            </h1>
            <p className="mt-3 text-[#D6D0C4] text-sm sm:text-base leading-relaxed max-w-[44ch] md:ml-auto">
              {activeItem.copy}
            </p>
          </div>
        </div>

        {/* Interactive plate selector + keyboard hint */}
        {isScrollMode ? (
          <div className="pt-4 border-t border-white/15 w-full overflow-hidden pointer-events-auto" role="tablist" aria-label="Editorial plates">
            <div
              className="relative left-1/2 w-max flex items-center gap-2.5 py-1"
              style={{
                transform: `translate3d(${-76 - (prefersReducedMotion ? safeIndex : continuousFolioIdx) * 162}px, 0, 0)`,
                transition: prefersReducedMotion ? 'none' : 'transform 80ms linear',
              }}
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
                    className={`w-[152px] shrink-0 px-3 py-2 text-[10px] tracking-[0.18em] uppercase font-semibold border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] cursor-pointer truncate ${
                      selected
                        ? 'bg-[#D4AF37] text-[#0B0A0D] border-[#D4AF37]'
                        : 'bg-[#0B0A0D]/75 text-[#E7E2D8] border-white/20 hover:border-[#D4AF37] hover:text-[#D4AF37]'
                    }`}
                  >
                    {String(idx + 1).padStart(2, '0')} · {item.title}
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="pt-5 border-t border-white/15 flex flex-wrap items-center justify-between gap-4 pointer-events-auto">
            <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Editorial plates">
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
                    className={`px-3 py-1.5 text-[10px] tracking-[0.2em] uppercase font-semibold border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] ${
                      selected
                        ? 'bg-[#D4AF37] text-[#0B0A0D] border-[#D4AF37]'
                        : 'bg-[#0B0A0D]/75 text-[#E7E2D8] border-white/20 hover:border-[#D4AF37] hover:text-[#D4AF37]'
                    }`}
                  >
                    {String(idx + 1).padStart(2, '0')} · {item.title}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-3 text-[#D6D0C4] text-[11px] tracking-[0.18em] uppercase">
              <kbd className="px-2 py-0.5 border border-white/25 bg-[#0B0A0D]/70 text-[10px] font-mono">← →</kbd>
              <span>Navigate plates</span>
            </div>
          </div>
        )}
      </div>
    </section>
    </div>
  );
};

export default HighFashionEditorialGallery;
