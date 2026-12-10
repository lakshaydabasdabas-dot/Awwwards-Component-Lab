import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

export interface COMP024LuxuryMenuProps {
  className?: string;
  brand?: string;
  links?: Array<{ label: string; href: string }>;
  surface?: string;
  ink?: string;
  accent?: string;
}

// <----INSERT YOUR CARD DESIGN----->
const EDITION_NOTES = [
  'AUTUMN / WINTER SILHOUETTES',
  'TAILORING & ATELIER ARCHIVE',
  'CRITICAL ESSAYS & MONOGRAPHS',
  'PRIVATE APPOINTMENTS · PARIS',
];

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const FRESNEL_VS = `
  varying vec3 vWorldPos;
  varying vec3 vNormal;
  uniform float uTime;
  uniform float uEnergy;

  float evalRipple(vec3 p) {
    float amp = 0.075 * (0.5 + uEnergy);
    return sin(p.x * 3.1 + uTime * 1.35) * cos(p.y * 2.8 - uTime * 1.1) * amp
      + sin(p.z * 3.8 + uTime * 1.65) * 0.035;
  }

  void main() {
    vec3 pos = position;
    float d = evalRipple(pos);
    float eps = 0.025;
    vec3 grad = vec3(
      evalRipple(pos + vec3(eps, 0.0, 0.0)) - d,
      evalRipple(pos + vec3(0.0, eps, 0.0)) - d,
      evalRipple(pos + vec3(0.0, 0.0, eps)) - d
    ) / eps;

    pos += normal * d;
    vec3 perturbed = normalize(normal - grad * 0.45);
    vNormal = normalize(normalMatrix * perturbed);
    vec4 worldPos = modelMatrix * vec4(pos, 1.0);
    vWorldPos = worldPos.xyz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const FRESNEL_FS = `
  varying vec3 vWorldPos;
  varying vec3 vNormal;
  uniform vec3 uTint;
  uniform vec3 uSurface;
  uniform float uTime;
  uniform float uFresnelPower;
  uniform float uEnergy;

  void main() {
    vec3 n = length(vNormal) > 0.0001 ? normalize(vNormal) : vec3(0.0, 0.0, 1.0);
    float ndv = max(0.0, dot(n, vec3(0.0, 0.0, 1.0)));
    float fresnel = pow(max(0.0001, 1.0 - ndv), uFresnelPower);
    float grad = clamp(vWorldPos.y * 0.45 + 0.52, 0.0, 1.0);
    vec3 base = mix(uSurface, uTint, grad * 0.88);
    float shimmer = sin(vWorldPos.x * 6.5 + vWorldPos.y * 4.5 + uTime * 1.4) * 0.03;
    base += shimmer * vec3(0.22, 0.38, 0.88);
    base += fresnel * (0.52 + uEnergy * 0.28) * vec3(0.88, 0.94, 1.0);
    gl_FragColor = vec4(base, 0.96);
  }
`;

// <----INSERT YOUR NAV LINKS----->
export function COMP024LuxuryMenu({
  className = '',
  brand = 'MAISON',
  links = [
    { label: 'Collections', href: '/collections' },
    { label: 'Atelier', href: '/atelier' },
    { label: 'Journal', href: '/journal' },
    { label: 'Contact', href: '/contact' },
  ],
  surface = '#FFFDF7',
  ink = '#0B0C10',
  accent = '#2563EB',
}: COMP024LuxuryMenuProps) {
  const navRef = useRef<HTMLElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number>(0);

  const [activeIdx, setActiveIdx] = useState(0);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  );

  const targetEnergyRef = useRef(0);
  targetEnergyRef.current = hoverIdx !== null ? 1.0 : 0.25;
  const activeIdxRef = useRef(activeIdx);
  activeIdxRef.current = activeIdx;

  useEffect(() => {
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    setReducedMotion(mql.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  // WebGL Fresnel sculpture mounts cleanly at frame 0 with strict disposal & context-loss guards.
  useEffect(() => {
    const container = containerRef.current;
    const navEl = navRef.current;
    if (!container || !navEl) return;

    let disposed = false;
    const width = Math.max(300, container.clientWidth || 800);
    const height = Math.max(400, container.clientHeight || 600);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 50);
    camera.position.set(0, 0, 4.1);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const geometry = new THREE.SphereGeometry(1.16, 96, 96);
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uTint: { value: new THREE.Color(accent) },
        uSurface: { value: new THREE.Color(surface) },
        uFresnelPower: { value: 2.6 },
        uEnergy: { value: 0.25 },
      },
      vertexShader: FRESNEL_VS,
      fragmentShader: FRESNEL_FS,
      transparent: true,
      side: THREE.FrontSide,
    });
    // <----3D-DESIGN OF YOUR CHOICE----->
    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    let mx = 0;
    let my = 0;
    let currentEnergy = 0.25;
    const onMove = (e: MouseEvent) => {
      const r = navEl.getBoundingClientRect();
      mx = ((e.clientX - r.left) / Math.max(1, r.width) - 0.5) * 2;
      my = ((e.clientY - r.top) / Math.max(1, r.height) - 0.5) * 2;
    };
    navEl.addEventListener('mousemove', onMove);

    const placeMesh = (w: number) => {
      const desktopOffset = w >= 768 ? 0.72 : 0.18;
      mesh.position.x = desktopOffset + mx * 0.31;
      mesh.position.y = -my * 0.26 + Math.sin(activeIdxRef.current * 0.7) * 0.18;
      const scale = w >= 768 ? 1.0 : 0.72;
      mesh.scale.setScalar(scale);
    };

    const onResize = () => {
      if (disposed) return;
      const w = Math.max(300, container.clientWidth);
      const h = Math.max(400, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    ro?.observe(container);
    window.addEventListener('resize', onResize);

    if (reducedMotion) {
      placeMesh(width);
      if (!renderer.getContext().isContextLost()) {
        renderer.render(scene, camera);
      }
      return () => {
        disposed = true;
        ro?.disconnect();
        navEl.removeEventListener('mousemove', onMove);
        window.removeEventListener('resize', onResize);
        geometry.dispose();
        material.dispose();
        renderer.dispose();
        renderer.domElement.remove();
      };
    }

    const tick = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      currentEnergy += (targetEnergyRef.current - currentEnergy) * 0.18;
      material.uniforms.uTime.value += 0.014 + currentEnergy * 0.008;
      material.uniforms.uEnergy.value = currentEnergy;
      mesh.rotation.y += 0.004 + currentEnergy * 0.004;
      mesh.rotation.x += 0.0025;
      placeMesh(container.clientWidth || width);
      renderer.render(scene, camera);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      ro?.disconnect();
      navEl.removeEventListener('mousemove', onMove);
      window.removeEventListener('resize', onResize);
      cancelAnimationFrame(rafRef.current);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [accent, surface, reducedMotion]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      e.preventDefault();
      setActiveIdx((i) => (i + 1) % links.length);
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      e.preventDefault();
      setActiveIdx((i) => (i - 1 + links.length) % links.length);
    }
  };

  return (
    <nav
      ref={navRef}
      onKeyDown={handleKeyDown}
      className={`relative min-h-screen w-full overflow-hidden flex flex-col justify-between ${className}`}
      style={{ backgroundColor: surface, color: ink }}
      aria-label="Main navigation"
    >
      <div ref={containerRef} className="absolute inset-0 z-0 w-full h-full" />

      <div className="relative z-10 flex flex-col justify-between min-h-screen w-full px-6 py-10 md:px-14 md:py-14 pointer-events-none">
        {/* Luxury Maison Header */}
        <header className="flex items-center justify-between gap-4 pointer-events-auto">
          <div className="flex items-center gap-4">
            <span className="text-xs md:text-sm font-serif font-semibold tracking-[0.34em] uppercase" style={{ color: ink }}>
              {brand}
            </span>
            <span className="w-8 h-px" style={{ backgroundColor: accent }} aria-hidden="true" />
            <span className="font-mono text-[11px] tracking-[0.2em] uppercase opacity-75">
              PARIS · EDITION 04
            </span>
          </div>
          <span className="hidden sm:inline font-mono text-[11px] tracking-[0.2em] uppercase opacity-75">
            {`0${activeIdx + 1} / 0${links.length}`}
          </span>
        </header>

        {/* Left-anchored High-Fashion Editorial Menu */}
        <div className="my-auto max-w-xl py-8">
          <ul className="flex flex-col gap-5 md:gap-7" role="menubar">
            {links.map((link, i) => {
              const isActive = activeIdx === i;
              const isHover = hoverIdx === i;
              const note = EDITION_NOTES[i % EDITION_NOTES.length];
              return (
                <li key={link.href} role="none" className="pointer-events-auto">
                  <a
                    href={link.href}
                    role="menuitem"
                    aria-current={isActive ? 'page' : undefined}
                    className="group inline-flex flex-col py-1 transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 rounded-xs cursor-pointer"
                    style={{ color: isActive || isHover ? accent : ink }}
                    onMouseEnter={() => setHoverIdx(i)}
                    onMouseLeave={() => setHoverIdx(null)}
                    onFocus={() => setActiveIdx(i)}
                    onClick={(e) => {
                      e.preventDefault();
                      setActiveIdx(i);
                    }}
                  >
                    <span className="flex items-baseline gap-4">
                      <span className="font-mono text-xs tracking-widest opacity-70">
                        {`0${i + 1}`}
                      </span>
                      <span className="text-[clamp(2rem,4.8vw,3.75rem)] font-serif font-light leading-[1.02] tracking-tight">
                        {link.label}
                      </span>
                      <span
                        className="text-lg transition-transform duration-300 group-hover:translate-x-2"
                        style={{ opacity: isActive || isHover ? 1 : 0.45 }}
                        aria-hidden="true"
                      >
                        →
                      </span>
                    </span>
                    <span
                      className="pl-8 mt-1 font-mono text-[10px] tracking-[0.22em] uppercase transition-opacity duration-300"
                      style={{ opacity: isActive || isHover ? 0.88 : 0.68, color: ink }}
                    >
                      {note}
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Bottom Editorial Colophon */}
        <footer className="flex flex-wrap items-center justify-between gap-4 pt-5 border-t font-mono text-[11px] tracking-[0.2em] uppercase opacity-75" style={{ borderColor: `${ink}20` }}>
          <span>FRESNEL SILK MONOLITH · POINTER &amp; KEYBOARD REACTIVE</span>
          <span>{reducedMotion ? 'REDUCED MOTION ACTIVE' : 'WEBGL FRESNEL ACTIVE'}</span>
        </footer>
      </div>
    </nav>
  );
}

export default COMP024LuxuryMenu;
