import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

/**
 * COMP-019 HelixWayfinder — Scroll-driven double-helix wayfinder & navigation hero.
 * Double-helix WebGL sculpture built with CatmullRomCurve3 TubeGeometry,
 * orbital waypoint rings, Fresnel depth shader, scroll-driven waypoint progression, and keyboard navigation.
 */

export interface COMP019HelixWayfinderProps {
  className?: string;
  title?: string;
  intro?: string;
  navLinks?: Array<{ label: string; href: string }>;
  accent?: string;
  surface?: string;
}

// <----INSERT YOUR NAV LINKS----->
const DEFAULT_NAV = [
  { label: 'Studio', href: '/studio' },
  { label: 'Works', href: '/works' },
  { label: 'Research', href: '/research' },
  { label: 'Contact', href: '/contact' },
];

// <----INSERT YOUR NAV LINKS----->
const WAYPOINT_NOTES = [
  'SPATIAL IDENTITY & MOTION LAB',
  'SELECTED ARCHITECTURAL ARCHIVE',
  'GLSL SHADERS & PROCEDURAL SYSTEMS',
  'COMMISSIONS & COLLABORATIONS',
];

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const HELIX_VS = `
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying float vHeight;
  uniform float uTime;
  uniform float uEnergy;

  void main() {
    vUv = uv;
    vec3 p = position;
    float wave = sin(p.y * 2.2 + uTime * 1.8) * 0.035 * (0.4 + uEnergy);
    p += normal * wave;
    vHeight = clamp((p.y + 2.4) / 4.8, 0.0, 1.0);
    vNormalView = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const HELIX_FS = `
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying float vHeight;
  uniform vec3 uTint;
  uniform vec3 uSecondary;
  uniform float uTime;
  uniform float uEnergy;

  void main() {
    vec3 n = length(vNormalView) > 0.0001 ? normalize(vNormalView) : vec3(0.0, 0.0, 1.0);
    float viewDot = max(0.0, dot(n, vec3(0.0, 0.0, 1.0)));
    float fresnel = pow(1.0 - viewDot, 2.3);

    vec3 core = mix(uSecondary, uTint, vHeight);
    float pulse = 0.5 + 0.5 * sin(vUv.x * 28.0 - uTime * 2.6);
    vec3 color = core * (0.45 + 0.4 * viewDot);
    color += uTint * pulse * (0.28 + uEnergy * 0.25);
    color += fresnel * vec3(0.88, 0.91, 1.0) * (0.75 + uEnergy * 0.35);

    gl_FragColor = vec4(color, 1.0);
  }
`;

// <----INSERT YOUR TYPOGRAPHY / COPY----->
export function COMP019HelixWayfinder({
  className = '',
  title = 'Helix Wayfinder',
  intro = 'Scroll-driven navigation through displaced space — an intertwined double-helix coordinate system unlocking sector waypoints as you climb.',
  navLinks = DEFAULT_NAV,
  accent = '#6366F1',
  surface = '#06070A',
}: COMP019HelixWayfinderProps) {
  const outerRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);

  const isScrollMode = useInteractionMode() === 'scroll';
  const scrollProgress = useScrollProgress(outerRef, isScrollMode);
  const scrollRef = useRef(0);
  scrollRef.current = scrollProgress;
  const isScrollModeRef = useRef(isScrollMode);
  isScrollModeRef.current = isScrollMode;

  const [activeIdx, setActiveIdx] = useState(0);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  );

  const activeIdxRef = useRef(activeIdx);
  activeIdxRef.current = activeIdx;
  const energyTargetRef = useRef(0.25);
  energyTargetRef.current = hoverIdx !== null ? 1.0 : isScrollMode ? 0.4 + scrollProgress * 0.65 : 0.35;

  useEffect(() => {
    if (!isScrollMode) return;
    const nextIdx = Math.min(navLinks.length - 1, Math.floor(scrollProgress * navLinks.length));
    setActiveIdx(nextIdx);
  }, [isScrollMode, scrollProgress, navLinks.length]);

  useEffect(() => {
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    setReducedMotion(mql.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  // WebGL double-helix sculpture mounts cleanly at frame 0 with strict resource disposal.
  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;

    let disposed = false;
    const width = Math.max(300, stage.clientWidth || window.innerWidth);
    const height = Math.max(400, stage.clientHeight || window.innerHeight);

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.setClearColor(0x000000, 0);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 50);
    camera.position.set(0, 0, 6.2);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const helixGroup = new THREE.Group();
    scene.add(helixGroup);

    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];

    // <----3D-DESIGN OF YOUR CHOICE----->
    const strandMatA = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uEnergy: { value: 0.3 },
        uTint: { value: new THREE.Color(accent) },
        uSecondary: { value: new THREE.Color('#1E1B4B') },
      },
      vertexShader: HELIX_VS,
      fragmentShader: HELIX_FS,
    });
    // <----3D-DESIGN OF YOUR CHOICE----->
    const strandMatB = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uEnergy: { value: 0.3 },
        uTint: { value: new THREE.Color('#A5B4FC') },
        uSecondary: { value: new THREE.Color('#312E81') },
      },
      vertexShader: HELIX_VS,
      fragmentShader: HELIX_FS,
    });
    materials.push(strandMatA, strandMatB);

    const buildHelixCurve = (phaseOffset: number) => {
      const pts: THREE.Vector3[] = [];
      const steps = 64;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const y = (t - 0.5) * 4.4;
        const angle = t * Math.PI * 3.5 + phaseOffset;
        const r = 0.85 + Math.sin(t * Math.PI) * 0.18;
        pts.push(new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r));
      }
      return new THREE.CatmullRomCurve3(pts);
    };

    // <----3D-DESIGN OF YOUR CHOICE----->
    const tubeGeoA = new THREE.TubeGeometry(buildHelixCurve(0), 120, 0.085, 16, false);
    const tubeGeoB = new THREE.TubeGeometry(buildHelixCurve(Math.PI), 120, 0.075, 16, false);
    geometries.push(tubeGeoA, tubeGeoB);

    // <----3D-DESIGN OF YOUR CHOICE----->
    helixGroup.add(new THREE.Mesh(tubeGeoA, strandMatA));
    helixGroup.add(new THREE.Mesh(tubeGeoB, strandMatB));

    // Architectural cross-rungs & waypoint rings along the helix axis
    // <----3D-DESIGN OF YOUR CHOICE----->
    const rungGeo = new THREE.CylinderGeometry(0.016, 0.016, 1.85, 8);
    const nodeGeo = new THREE.SphereGeometry(0.075, 16, 16);
    const ringGeo = new THREE.TorusGeometry(1.18, 0.012, 10, 64);
    geometries.push(rungGeo, nodeGeo, ringGeo);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const ringMat = new THREE.MeshBasicMaterial({
      color: accent,
      transparent: true,
      opacity: 0.35,
    });
    const nodeMat = new THREE.MeshBasicMaterial({ color: '#E0E7FF' });
    materials.push(ringMat, nodeMat);

    for (let i = 0; i < 9; i++) {
      const t = (i + 1) / 10;
      const y = (t - 0.5) * 4.2;
      const angle = t * Math.PI * 3.5;
      // <----3D-DESIGN OF YOUR CHOICE----->
      const rung = new THREE.Mesh(rungGeo, ringMat);
      rung.position.y = y;
      rung.rotation.z = Math.PI / 2;
      rung.rotation.y = -angle;
      helixGroup.add(rung);

      if (i % 2 === 0) {
        // <----3D-DESIGN OF YOUR CHOICE----->
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.position.y = y;
        ring.rotation.x = Math.PI / 2 + 0.14;
        helixGroup.add(ring);

        const r = 0.85 + Math.sin(t * Math.PI) * 0.18;
        // <----3D-DESIGN OF YOUR CHOICE----->
        const node = new THREE.Mesh(nodeGeo, nodeMat);
        node.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
        helixGroup.add(node);
      }
    }

    let curEnergy = 0.35;

    const placeGroup = (w: number, targetRotOffset: number, sp: number) => {
      const desktop = w >= 768;
      helixGroup.position.x = desktop ? 1.35 : 0.4;
      helixGroup.position.y = (desktop ? 0.0 : -0.25) + (sp - 0.5) * 0.9;
      helixGroup.scale.setScalar((desktop ? 1.05 : 0.78) + sp * 0.12);
      helixGroup.rotation.z = -0.22 + (sp - 0.5) * 0.28;
      helixGroup.rotation.x = 0.14 + (sp - 0.5) * 0.24;
      helixGroup.rotation.y = targetRotOffset;
      camera.position.y = (0.5 - sp) * 1.25;
      camera.position.z = 6.2 - sp * 1.45;
      camera.lookAt(0, (0.5 - sp) * 0.35, 0);
    };

    const onResize = () => {
      if (disposed) return;
      const w = Math.max(300, stage.clientWidth);
      const h = Math.max(400, stage.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    ro?.observe(stage);
    window.addEventListener('resize', onResize);

    if (reducedMotion) {
      const sp = isScrollModeRef.current ? scrollRef.current : 0;
      placeGroup(width, activeIdxRef.current * 0.9 + sp * Math.PI * 2, sp);
      if (!renderer.getContext().isContextLost()) {
        renderer.render(scene, camera);
      }
      return () => {
        disposed = true;
        ro?.disconnect();
        window.removeEventListener('resize', onResize);
        geometries.forEach((g) => g.dispose());
        materials.forEach((m) => m.dispose());
        renderer.dispose();
      };
    }

    let timeAcc = 0;
    let lastTime = performance.now();
    let spinOffset = 0;
    let smoothSp = 0;

    const tick = (now: number) => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const dt = Math.min((now - lastTime) * 0.001, 0.05);
      lastTime = now;
      timeAcc += dt;

      const spTarget = isScrollModeRef.current ? scrollRef.current : 0;
      smoothSp += (spTarget - smoothSp) * 0.12;
      curEnergy += (energyTargetRef.current - curEnergy) * 0.08;

      const desiredAngle = timeAcc * 0.35 + activeIdxRef.current * 0.9 + smoothSp * Math.PI * 3.5;
      spinOffset += (desiredAngle - spinOffset) * 0.1;

      strandMatA.uniforms.uTime.value = timeAcc + smoothSp * 4.0;
      strandMatA.uniforms.uEnergy.value = curEnergy;
      strandMatB.uniforms.uTime.value = timeAcc + smoothSp * 4.0;
      strandMatB.uniforms.uEnergy.value = curEnergy;

      placeGroup(stage.clientWidth || width, spinOffset, smoothSp);
      renderer.render(scene, camera);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafRef.current);
      ro?.disconnect();
      window.removeEventListener('resize', onResize);
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      renderer.dispose();
    };
  }, [accent, reducedMotion]);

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
  const scrollPct = Math.round(scrollProgress * 100);

  return (
    <section
      ref={outerRef}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      className={`relative w-full ${isScrollMode ? 'min-h-[260vh] overflow-x-clip' : 'min-h-screen overflow-hidden'} text-[#F5F3EE] focus:outline-none ${className}`}
      style={{ backgroundColor: surface }}
      aria-label={title}
    >
      <div
        ref={stageRef}
        className={
          isScrollMode
            ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-x-clip flex flex-col justify-between'
            : 'relative min-h-screen w-full flex flex-col justify-between'
        }
      >
      {/* Subtle radial atmospheric glow + WebGL Helix Canvas at z-0 */}
      <div
        className="absolute inset-0 z-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 72% 50%, rgba(99, 102, 241, 0.18) 0%, rgba(17, 24, 39, 0.08) 42%, transparent 72%)',
        }}
        aria-hidden="true"
      />
      <canvas
        ref={canvasRef}
        className="absolute inset-0 z-0 w-full h-full block"
        aria-hidden="true"
      />

      {/* Foreground Wayfinder Layout */}
      <div className="relative z-10 flex flex-col justify-between h-full min-h-[640px] w-full px-6 py-8 md:px-14 md:py-10 pointer-events-none">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4 pointer-events-auto">
          <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-[#818CF8]/45 bg-[#6366F1]/10 text-[11px] font-bold tracking-[0.2em] uppercase text-[#C7D2FE]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#818CF8]" aria-hidden="true" />
            {isScrollMode ? 'SCROLL WAYFINDER' : 'Experimental navigation'}
          </span>
          <div className="flex items-center gap-3">
            {isScrollMode && (
              <div className="flex items-center gap-2">
                <span className="font-mono text-[11px] tracking-[0.2em] uppercase text-[#C7D2FE]">
                  SCROLL · {String(scrollPct).padStart(2, '0')}%
                </span>
                <span className="w-20 h-[2px] bg-white/15 overflow-hidden rounded-full" aria-hidden="true">
                  <span className="block h-full bg-[#818CF8]" style={{ width: `${scrollPct}%` }} />
                </span>
              </div>
            )}
            <span className="font-mono text-[11px] tracking-[0.2em] uppercase text-[#A5B4FC]">
              WAYPOINT {`0${activeIdx + 1}/0${navLinks.length}`} · {activeLink.label.toUpperCase()}
            </span>
          </div>
        </header>

        <div className="my-auto max-w-xl py-8">
          <h1 className="text-[clamp(2.35rem,5.8vw,4.5rem)] font-bold tracking-[-0.035em] leading-[0.95] text-[#F5F3EE] pointer-events-auto">
            {title}
          </h1>
          <p className="mt-5 text-base md:text-lg text-[#CBD5E1] leading-relaxed max-w-md pointer-events-auto">
            {intro}
          </p>

          <nav className="mt-8 pointer-events-auto" aria-label="Main navigation">
            <ul role="menubar" className="flex flex-wrap gap-3">
              {navLinks.map((link, i) => {
                const isActive = activeIdx === i;
                const isHover = hoverIdx === i;
                return (
                  <li key={link.href} role="none">
                    <a
                      href={link.href}
                      role="menuitem"
                      aria-current={isActive ? 'page' : undefined}
                      onMouseEnter={() => setHoverIdx(i)}
                      onMouseLeave={() => setHoverIdx(null)}
                      onFocus={() => setActiveIdx(i)}
                      onClick={(e) => {
                        e.preventDefault();
                        setActiveIdx(i);
                      }}
                      className="inline-flex items-center gap-2.5 px-5 py-2.5 rounded-full border text-sm font-medium tracking-wide transition-all duration-250 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#818CF8]"
                      style={{
                        backgroundColor: isActive ? accent : 'rgba(15, 23, 42, 0.72)',
                        borderColor: isActive || isHover ? '#A5B4FC' : 'rgba(165, 180, 252, 0.35)',
                        color: isActive ? '#FFFFFF' : '#E2E8F0',
                      }}
                    >
                      <span className="font-mono text-[10px] opacity-75">{`0${i + 1}`}</span>
                      <span>{link.label}</span>
                    </a>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="mt-6 inline-block rounded-lg border border-[#818CF8]/30 bg-[#0B0E18]/80 backdrop-blur-md px-4 py-3 pointer-events-auto">
            <p className="font-mono text-[11px] tracking-[0.18em] uppercase text-[#A5B4FC]">
              ACTIVE SECTOR // {activeLink.href}
            </p>
            <p className="mt-1 text-xs tracking-wider uppercase text-[#E2E8F0]">
              {WAYPOINT_NOTES[activeIdx % WAYPOINT_NOTES.length]}
            </p>
          </div>
        </div>

        <footer className="border-t border-white/10 pt-4 flex flex-wrap items-center justify-between gap-4 font-mono text-[11px] tracking-[0.18em] uppercase text-[#94A3B8]">
          <span>
            {isScrollMode
              ? 'DOUBLE HELIX WAYFINDER · SCROLL TO CLIMB SECTORS'
              : 'DOUBLE HELIX COORDINATE FIELD · ARROWS OR CLICK WAYPOINTS'}
          </span>
          <span>{reducedMotion ? 'REDUCED MOTION: STATIC HELIX' : 'WEBGL TUBE SHADER ACTIVE'}</span>
        </footer>
      </div>
      </div>
    </section>
  );
}

export default COMP019HelixWayfinder;
