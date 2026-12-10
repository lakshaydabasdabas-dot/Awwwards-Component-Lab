import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import * as THREE from 'three';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

/**
 * COMP-025 CinematicDarkNav — Kinetic Menu Architect
 *
 * Cinematic dark navigation built on Three.js WebGL with smooth 3D FBM vertex
 * displacement shader, iridescent Fresnel rim lighting, and volumetric grain.
 * Obsidian Indigo / Mercury palette. Instant interactive mount at frame 0,
 * full keyboard ARIA, prefers-reduced-motion aware, mobile 390px responsive.
 */

interface COMP_025_CinematicDarkNavProps {
  className?: string;
  navLinks?: Array<{ label: string; href: string }>;
  onLinkClick?: (href: string) => void;
  reducedMotion?: boolean;
}

// <----INSERT YOUR NAV LINKS----->
const DEFAULT_LINKS: NonNullable<COMP_025_CinematicDarkNavProps['navLinks']> = [
  { label: 'Studio', href: '/studio' },
  { label: 'Works', href: '/works' },
  { label: 'Press', href: '/press' },
  { label: 'Contact', href: '/contact' },
];

// <----INSERT YOUR CARD DESIGN----->
const CHAPTER_DESCRIPTIONS = [
  'ARCHITECTURAL DIRECTION & REALTIME SYSTEMS',
  'SELECTED MONOLITHS & INTERACTIVE WORLDS',
  'CRITICAL EXHIBITIONS & DESIGN MONOGRAPHS',
  'COMMISSION INQUIRIES & COLLABORATIONS',
];

export function COMP_025_CinematicDarkNav(
  props: COMP_025_CinematicDarkNavProps = {},
): React.ReactElement {
  const {
    className = '',
    navLinks = DEFAULT_LINKS,
    onLinkClick,
    reducedMotion: propReducedMotion,
  } = props;

  const [osReducedMotion, setOsReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  );
  const reducedMotion = propReducedMotion ?? osReducedMotion;

  const [activeIdx, setActiveIdx] = useState(0);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const containerRef = useRef<HTMLElement>(null);
  const scrollWrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);
  const mouseRef = useRef({ x: 0.5, y: 0.5 });
  const targetMouseRef = useRef({ x: 0.5, y: 0.5 });
  const hoverEnergyRef = useRef(0.2);

  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';
  const scrollProgress = useScrollProgress(scrollWrapRef, isScrollMode);

  hoverEnergyRef.current =
    hoverIdx !== null ? 1.0 : isScrollMode ? 0.55 + Math.sin(scrollProgress * Math.PI) * 0.35 : 0.25;

  useEffect(() => {
    if (!isScrollMode) return;
    const nextIdx = Math.min(
      navLinks.length - 1,
      Math.floor(scrollProgress * navLinks.length),
    );
    setActiveIdx(nextIdx);
    const angle = scrollProgress * Math.PI * 2;
    targetMouseRef.current = {
      x: 0.5 + Math.cos(angle) * 0.34,
      y: 0.5 + Math.sin(angle * 0.85) * 0.28,
    };
  }, [isScrollMode, scrollProgress, navLinks.length]);

  useEffect(() => {
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setOsReducedMotion(e.matches);
    setOsReducedMotion(mql.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  const onPointerMove = useCallback((event: MouseEvent) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    targetMouseRef.current.x = (event.clientX - rect.left) / Math.max(1, rect.width);
    targetMouseRef.current.y = 1 - (event.clientY - rect.top) / Math.max(1, rect.height);
  }, []);

  const onTouchMove = useCallback((event: TouchEvent) => {
    const el = containerRef.current;
    if (!el || event.touches.length === 0) return;
    const rect = el.getBoundingClientRect();
    const t = event.touches[0];
    targetMouseRef.current.x = (t.clientX - rect.left) / Math.max(1, rect.width);
    targetMouseRef.current.y = 1 - (t.clientY - rect.top) / Math.max(1, rect.height);
  }, []);

  // Three.js scene created & disposed cleanly inside useEffect (StrictMode safe).
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    let disposed = false;
    const width = Math.max(300, container.clientWidth || window.innerWidth);
    const height = Math.max(400, container.clientHeight || window.innerHeight);

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.setClearColor(0x06070a, 1);

    const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 20);
    camera.position.set(0, 0.15, 2.35);
    camera.lookAt(0, 0, 0);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x06070a);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const geometry = new THREE.PlaneGeometry(5.6, 3.8, 128, 96);
    const shaderMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uMouse: { value: new THREE.Vector2(0.5, 0.5) },
        uHoverBoost: { value: 0.25 },
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vWorldPos;
        varying float vDisp;
        uniform float uTime;
        uniform vec2 uMouse;
        uniform float uHoverBoost;

        float hash3(vec3 p) {
          p = fract(p * vec3(0.1031, 0.1030, 0.0973));
          p += dot(p, p.yxz + 33.33);
          return fract((p.x + p.y) * p.z);
        }

        float smoothNoise(vec3 p) {
          vec3 i = floor(p);
          vec3 f = fract(p);
          vec3 u = f * f * (3.0 - 2.0 * f);
          float n000 = hash3(i + vec3(0.0, 0.0, 0.0));
          float n100 = hash3(i + vec3(1.0, 0.0, 0.0));
          float n010 = hash3(i + vec3(0.0, 1.0, 0.0));
          float n110 = hash3(i + vec3(1.0, 1.0, 0.0));
          float n001 = hash3(i + vec3(0.0, 0.0, 1.0));
          float n101 = hash3(i + vec3(1.0, 0.0, 1.0));
          float n011 = hash3(i + vec3(0.0, 1.0, 1.0));
          float n111 = hash3(i + vec3(1.0, 1.0, 1.0));
          float nx00 = mix(n000, n100, u.x);
          float nx10 = mix(n010, n110, u.x);
          float nx01 = mix(n001, n101, u.x);
          float nx11 = mix(n011, n111, u.x);
          float nxy0 = mix(nx00, nx10, u.y);
          float nxy1 = mix(nx01, nx11, u.y);
          return mix(nxy0, nxy1, u.z);
        }

        float fbm(vec3 p) {
          float v = 0.0;
          float a = 0.5;
          for (int i = 0; i < 4; ++i) {
            v += a * smoothNoise(p);
            p = p * 2.02 + vec3(17.1, 31.7, 11.3);
            a *= 0.5;
          }
          return v;
        }

        float evalDisp(vec2 uv, vec3 basePos) {
          float d = fbm(vec3(basePos.xy * 0.9, uTime * 0.24));
          d += 0.45 * fbm(vec3(basePos.xy * 1.9 + vec2(uTime * 0.14, -uTime * 0.12), uTime * 0.18));
          float pointerDist = distance(uv, uMouse);
          float ripple = exp(-pointerDist * 5.2) * (0.28 + 0.22 * uHoverBoost);
          return (d - 0.48) * (0.58 + uHoverBoost * 0.22) + ripple;
        }

        void main() {
          vUv = uv;
          vec3 pos = position;
          float d = evalDisp(uv, pos);
          float dx = evalDisp(uv + vec2(0.01, 0.0), pos + vec3(0.04, 0.0, 0.0)) - d;
          float dy = evalDisp(uv + vec2(0.0, 0.01), pos + vec3(0.0, 0.04, 0.0)) - d;
          pos.z += d;
          vDisp = d;
          vNormal = normalize(normalMatrix * normalize(vec3(-dx * 16.0, -dy * 16.0, 1.0)));
          vec4 world = modelMatrix * vec4(pos, 1.0);
          vWorldPos = world.xyz;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: `
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vWorldPos;
        varying float vDisp;
        uniform float uTime;
        uniform vec2 uMouse;
        uniform float uHoverBoost;

        float random(vec2 st) {
          return fract(sin(dot(st.xy, vec2(12.9898, 78.233))) * 43758.5453123);
        }

        void main() {
          vec3 n = length(vNormal) > 0.0 ? normalize(vNormal) : vec3(0.0, 0.0, 1.0);
          float fresnel = pow(max(0.0001, 1.0 - max(0.0, dot(n, vec3(0.0, 0.0, 1.0)))), 2.4);

          vec3 obsidian = vec3(0.024, 0.027, 0.042);
          vec3 indigo = vec3(0.24, 0.26, 0.68);
          vec3 mercury = vec3(0.65, 0.70, 0.98);

          float contour = smoothstep(0.04, 0.22, abs(fract(vDisp * 6.5) - 0.5));
          vec3 color = mix(obsidian, indigo, clamp(fresnel * 1.15 + vDisp * 0.45, 0.0, 1.0));
          color = mix(color, mercury, fresnel * 0.52 * (1.0 - contour * 0.45));

          // Subtle cursor halo
          float mouseDist = distance(vUv, uMouse);
          float halo = exp(-mouseDist * 6.0) * (0.28 + uHoverBoost * 0.25);
          color += vec3(0.39, 0.40, 0.95) * halo;

          // Edge vignette into #06070A
          float vig = smoothstep(0.92, 0.2, length((vUv - 0.5) * vec2(1.15, 1.25)));
          color = mix(obsidian, color, vig);

          // Fine volumetric film grain
          color += (random(vUv * 240.0 + uTime * 0.8) - 0.5) * 0.035;

          gl_FragColor = vec4(color, 1.0);
        }
      `,
      side: THREE.DoubleSide,
    });

    // <----3D-DESIGN OF YOUR CHOICE----->
    const mesh = new THREE.Mesh(geometry, shaderMaterial);
    mesh.rotation.x = -0.34;
    scene.add(mesh);

    let timeAcc = 0;
    let currentBoost = 0.25;
    let lastTime = performance.now();

    const onResize = () => {
      if (disposed) return;
      const w = Math.max(300, container.clientWidth);
      const h = Math.max(400, container.clientHeight);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    ro?.observe(container);
    window.addEventListener('resize', onResize);
    container.addEventListener('mousemove', onPointerMove);
    container.addEventListener('touchmove', onTouchMove, { passive: true });

    if (reducedMotion) {
      shaderMaterial.uniforms.uTime.value = 1.2;
      if (!renderer.getContext().isContextLost()) {
        renderer.render(scene, camera);
      }
      return () => {
        disposed = true;
        ro?.disconnect();
        window.removeEventListener('resize', onResize);
        container.removeEventListener('mousemove', onPointerMove);
        container.removeEventListener('touchmove', onTouchMove);
        geometry.dispose();
        shaderMaterial.dispose();
        renderer.dispose();
      };
    }

    const animate = (now: number) => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const dt = Math.min((now - lastTime) * 0.001, 0.05);
      lastTime = now;
      timeAcc += dt;

      mouseRef.current.x += (targetMouseRef.current.x - mouseRef.current.x) * 0.18;
      mouseRef.current.y += (targetMouseRef.current.y - mouseRef.current.y) * 0.18;
      currentBoost += (hoverEnergyRef.current - currentBoost) * 0.08;

      shaderMaterial.uniforms.uTime.value = timeAcc;
      shaderMaterial.uniforms.uMouse.value.set(mouseRef.current.x, mouseRef.current.y);
      shaderMaterial.uniforms.uHoverBoost.value = currentBoost;

      mesh.rotation.y = (mouseRef.current.x - 0.5) * 0.26 + Math.sin(timeAcc * 0.35) * 0.14;
      mesh.rotation.x = -0.34 + (mouseRef.current.y - 0.5) * 0.18;

      renderer.render(scene, camera);
      rafRef.current = requestAnimationFrame(animate);
    };
    rafRef.current = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafRef.current);
      ro?.disconnect();
      window.removeEventListener('resize', onResize);
      container.removeEventListener('mousemove', onPointerMove);
      container.removeEventListener('touchmove', onTouchMove);
      geometry.dispose();
      shaderMaterial.dispose();
      renderer.dispose();
    };
  }, [reducedMotion, onPointerMove, onTouchMove]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        e.preventDefault();
        setActiveIdx((i) => (i + 1) % navLinks.length);
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        e.preventDefault();
        setActiveIdx((i) => (i - 1 + navLinks.length) % navLinks.length);
      }
    },
    [navLinks.length],
  );

  const activeLink = navLinks[activeIdx] ?? navLinks[0];

  return (
    <div
      ref={scrollWrapRef}
      className={isScrollMode ? 'relative min-h-[250vh] w-full overflow-x-clip bg-[#06070A]' : 'relative w-full'}
    >
      <nav
        ref={containerRef}
        onKeyDown={handleKeyDown}
        className={[
          isScrollMode
            ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px]'
            : 'relative min-h-screen',
          'w-full overflow-hidden bg-[#06070A] text-[#F5F3EE]',
          'font-sans selection:bg-[#6366F1] selection:text-white flex flex-col justify-between',
          className,
        ].filter(Boolean).join(' ')}
        aria-label="Main navigation"
      >
      {/* Full-stage WebGL displacement field at z-0 */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 z-0 w-full h-full block"
        aria-hidden="true"
      />

      {/* Foreground cinematic editorial menu */}
      <div
        className={`relative z-10 flex flex-col justify-between w-full px-6 md:px-14 pointer-events-none ${
          isScrollMode ? 'h-full py-6 md:py-8' : 'min-h-screen py-10 md:py-14'
        }`}
      >
        <header className="flex items-center justify-between gap-4 border-b border-white/10 pb-5 pointer-events-auto">
          <h1 className="text-[clamp(1.1rem,2vw,1.6rem)] font-light tracking-[-0.02em] text-[#F5F3EE]">
            <span className="text-[#818CF8] font-medium">studio.</span>nav
          </h1>
          <span className="font-mono text-[11px] tracking-[0.22em] uppercase text-[#A5B4FC]/75">
            OBSIDIAN MERCURY · {`0${activeIdx + 1}/0${navLinks.length}`}
          </span>
        </header>

        <div className="my-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-center py-8">
          <ul
            role="menubar"
            className="lg:col-span-7 flex flex-col items-start gap-4 md:gap-5"
            aria-label="Navigation menu"
          >
            {navLinks.map((link, index) => {
              const isActive = activeIdx === index;
              const isHover = hoverIdx === index;
              return (
                <li key={link.href} role="none" className="pointer-events-auto">
                  <a
                    href={link.href}
                    role="menuitem"
                    aria-current={isActive ? 'page' : undefined}
                    onMouseEnter={() => setHoverIdx(index)}
                    onMouseLeave={() => setHoverIdx(null)}
                    onFocus={() => setActiveIdx(index)}
                    onClick={(e) => {
                      e.preventDefault();
                      setActiveIdx(index);
                      onLinkClick?.(link.href);
                    }}
                    className="group relative inline-flex items-baseline gap-5 py-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#818CF8] rounded-xs cursor-pointer"
                  >
                    <span className="font-mono text-xs tracking-[0.2em] text-[#818CF8]/75">
                      {`0${index + 1}`}
                    </span>
                    <span
                      className="text-[clamp(2rem,5.2vw,4rem)] font-light tracking-[-0.03em] leading-none transition-all duration-300"
                      style={{
                        color: isActive || isHover ? '#FFFFFF' : '#9498B8',
                        transform: isHover && !reducedMotion ? 'translateX(10px)' : 'none',
                      }}
                    >
                      {link.label}
                    </span>
                    <span
                      className="absolute bottom-0 left-9 right-0 h-[2px] bg-[#6366F1] origin-left transition-transform duration-300"
                      style={{
                        transform: isActive || isHover ? 'scaleX(1)' : 'scaleX(0)',
                      }}
                      aria-hidden="true"
                    />
                  </a>
                </li>
              );
            })}
          </ul>

          {/* Active Chapter Metadata Card */}
          <aside className="lg:col-span-5 pointer-events-auto bg-[#0A0C14]/75 backdrop-blur-md border border-[#6366F1]/30 p-6 md:p-8">
            <p className="font-mono text-[11px] tracking-[0.24em] uppercase text-[#818CF8]">
              ACTIVE CHANNEL // {activeLink.href}
            </p>
            <h2 className="mt-3 text-2xl md:text-3xl font-light tracking-tight text-white">
              {activeLink.label}
            </h2>
            <p className="mt-3 font-mono text-xs leading-relaxed tracking-[0.14em] uppercase text-[#C7CBE8]/80">
              {CHAPTER_DESCRIPTIONS[activeIdx % CHAPTER_DESCRIPTIONS.length]}
            </p>
          </aside>
        </div>

        <footer className="border-t border-white/10 pt-4 flex flex-wrap items-center justify-between gap-4 font-mono text-[11px] tracking-[0.18em] uppercase text-[#9498B8]">
          <span>GLSL FBM FRESNEL SURFACE · KEYBOARD ARROWS SUPPORTED</span>
          <span>prefers-reduced-motion: {reducedMotion ? 'on' : 'off'}</span>
        </footer>
      </div>
      </nav>
    </div>
  );
}

export default COMP_025_CinematicDarkNav;
