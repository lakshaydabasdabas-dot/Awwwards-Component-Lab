/**
 * @file src/components/02-navigation/COMP-243-ParticleNavShell.tsx
 * @description
 * Interactive Three.js WebGL spherical particle cloud navigation shell.
 * Supports magnetic pointer-reactive shader waves, node focusing,
 * prefers-reduced-motion, and zero-prop standalone mounting.
 */

import { useRef, useEffect, useState, useCallback, type RefObject } from 'react';
import * as THREE from 'three';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

export interface ParticleNavShellProps {
  /** Optional container ref injected by a parent component. */
  containerRef?: RefObject<HTMLDivElement | null>;
  /** When true the particle field freezes (prefers-reduced-motion). */
  reducedMotion?: boolean;
  /** Base particle color. */
  particleColor?: string;
  /** Background color (hexadecimal). */
  backgroundColor?: string;
}

// <----INSERT YOUR CHART DATA----->
const SHELL_NODES = [
  { id: 'core', label: 'CORE // 01', region: 'Polar Nucleus', accent: '#38bdf8' },
  { id: 'orbit', label: 'ORBIT // 02', region: 'Equatorial Drift', accent: '#818cf8' },
  { id: 'flux', label: 'FLUX // 03', region: 'Magnetic Halo', accent: '#22d3ee' },
  { id: 'datum', label: 'DATUM // 04', region: 'Deep Telemetry', accent: '#a78bfa' },
];

// <----INSERT YOUR NAV LINKS----->
export function ParticleNavShell({
  containerRef,
  reducedMotion: reducedMotionProp,
  particleColor = '#38bdf8',
  backgroundColor = '#050814',
}: ParticleNavShellProps) {
  const internalContainerRef = useRef<HTMLDivElement | null>(null);
  const scrollWrapRef = useRef<HTMLDivElement | null>(null);
  const webglHostRef = useRef<HTMLDivElement | null>(null);
  const activeContainerRef = containerRef ?? internalContainerRef;

  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';
  const scrollProgress = useScrollProgress(scrollWrapRef, isScrollMode);

  const [activeNode, setActiveNode] = useState(0);
  const [sysReduced, setSysReduced] = useState(false);

  const mouseRef = useRef({ x: 0, y: 0 });
  const targetRef = useRef({ x: 0, y: 0 });
  const activeNodeRef = useRef(0);
  activeNodeRef.current = activeNode;

  useEffect(() => {
    if (!isScrollMode) return;
    const nextIdx = Math.min(SHELL_NODES.length - 1, Math.floor(scrollProgress * SHELL_NODES.length));
    setActiveNode(nextIdx);
    const angle = scrollProgress * Math.PI * 2;
    mouseRef.current = {
      x: Math.cos(angle) * 0.78,
      y: Math.sin(angle * 0.85) * 0.62,
    };
  }, [isScrollMode, scrollProgress]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setSysReduced(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setSysReduced(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const reducedMotion = reducedMotionProp ?? sysReduced;

  useEffect(() => {
    const container = activeContainerRef.current;
    const host = webglHostRef.current;
    if (!container || !host) return undefined;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return undefined;
    }

    let disposed = false;
    let raf: number | null = null;

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const initW = Math.max(container.clientWidth, 1);
    const initH = Math.max(container.clientHeight, 1);
    const camera = new THREE.PerspectiveCamera(55, initW / initH, 0.1, 1000);
    camera.position.z = 135;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(initW, initH);
    renderer.setClearColor(new THREE.Color(backgroundColor), 0);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    host.appendChild(renderer.domElement);

    const count = reducedMotion ? 450 : 1400;
    // <----3D-DESIGN OF YOUR CHOICE----->
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const offsets = new Float32Array(count * 3);
    const scales = new Float32Array(count);
    const phases = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const phi = Math.random() * Math.PI * 2;
      const theta = Math.acos(2 * Math.random() - 1);
      const r = 34 + Math.random() * 52;
      positions[i * 3] = r * Math.sin(theta) * Math.cos(phi);
      positions[i * 3 + 1] = r * Math.sin(theta) * Math.sin(phi);
      positions[i * 3 + 2] = r * Math.cos(theta);
      offsets[i * 3] = (Math.random() - 0.5) * 6;
      offsets[i * 3 + 1] = (Math.random() - 0.5) * 6;
      offsets[i * 3 + 2] = (Math.random() - 0.5) * 6;
      scales[i] = 0.9 + Math.random() * 1.8;
      phases[i] = Math.random() * Math.PI * 2;
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('offset', new THREE.BufferAttribute(offsets, 3));
    geometry.setAttribute('scale', new THREE.BufferAttribute(scales, 1));
    geometry.setAttribute('phase', new THREE.BufferAttribute(phases, 1));

    // <----3D-DESIGN OF YOUR CHOICE----->
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new THREE.Color(particleColor) },
        uSecondary: { value: new THREE.Color('#818cf8') },
        uMouse: { value: new THREE.Vector2(0, 0) },
        uReduced: { value: reducedMotion ? 1 : 0 },
      },
      vertexShader: `
        attribute vec3 offset;
        attribute float scale;
        attribute float phase;
        uniform float uTime;
        uniform vec2 uMouse;
        uniform float uReduced;
        varying float vAlpha;
        varying float vMix;
        void main() {
          vec3 pos = position + offset;
          vec3 radialDir = normalize(position + vec3(0.0001));
          if (uReduced < 0.5) {
            float d = distance(pos.xy, uMouse * 70.0);
            float wave = sin(uTime * 1.5 + phase) * 5.5;
            pos += radialDir * (wave * (1.0 - smoothstep(0.0, 55.0, d)));
            pos.y += sin(uTime * 0.8 + phase * 2.0) * 2.2;
            pos.x += cos(uTime * 1.1 + phase) * 1.8;
          }
          vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
          gl_PointSize = scale * (110.0 / max(-mvPosition.z, 10.0));
          gl_Position = projectionMatrix * mvPosition;
          vAlpha = 0.55 + 0.38 * sin(uTime * 1.8 + phase);
          vMix = 0.5 + 0.5 * sin(phase + uTime * 0.5);
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform vec3 uSecondary;
        varying float vAlpha;
        varying float vMix;
        void main() {
          float r = length(gl_PointCoord - 0.5);
          if (r > 0.5) discard;
          float glow = 1.0 - smoothstep(0.0, 0.5, r);
          vec3 col = mix(uColor, uSecondary, vMix);
          gl_FragColor = vec4(col, vAlpha * glow);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    // <----3D-DESIGN OF YOUR CHOICE----->
    const particles = new THREE.Points(geometry, material);
    scene.add(particles);

    const onMove = (ev: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      mouseRef.current.x = ((ev.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
      mouseRef.current.y = -((ev.clientY - rect.top) / Math.max(rect.height, 1)) * 2 + 1;
    };
    const onLeave = () => {
      mouseRef.current.x = 0;
      mouseRef.current.y = 0;
    };
    container.addEventListener('mousemove', onMove, { passive: true });
    container.addEventListener('mouseleave', onLeave);

    const onResize = () => {
      const w = Math.max(container.clientWidth, 1);
      const h = Math.max(container.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w, h);
    };
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    ro?.observe(container);
    window.addEventListener('resize', onResize, { passive: true });

    let elapsed = 0;
    let last = performance.now();
    const loop = (now: number) => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const dt = Math.min((now - last) * 0.001, 0.1);
      last = now;
      elapsed += dt;

      targetRef.current.x += (mouseRef.current.x - targetRef.current.x) * 0.12;
      targetRef.current.y += (mouseRef.current.y - targetRef.current.y) * 0.12;

      material.uniforms.uTime.value = elapsed;
      material.uniforms.uMouse.value.set(targetRef.current.x, targetRef.current.y);
      material.uniforms.uReduced.value = reducedMotion ? 1 : 0;

      const targetYaw = targetRef.current.x * 0.35 + activeNodeRef.current * 0.45;
      const targetPitch = -targetRef.current.y * 0.25;
      particles.rotation.y += (targetYaw + (reducedMotion ? 0 : elapsed * 0.08) - particles.rotation.y) * 0.15;
      particles.rotation.x += (targetPitch - particles.rotation.x) * 0.15;

      renderer.render(scene, camera);
      if (!reducedMotion && !disposed) {
        raf = requestAnimationFrame(loop);
      }
    };

    loop(performance.now());

    return () => {
      disposed = true;
      if (raf !== null) cancelAnimationFrame(raf);
      ro?.disconnect();
      container.removeEventListener('mousemove', onMove);
      container.removeEventListener('mouseleave', onLeave);
      window.removeEventListener('resize', onResize);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, [activeContainerRef, reducedMotion, particleColor, backgroundColor]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveNode((n) => (n + 1) % SHELL_NODES.length);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveNode((n) => (n - 1 + SHELL_NODES.length) % SHELL_NODES.length);
    }
  }, []);

  const current = SHELL_NODES[activeNode];

  return (
    <div
      ref={scrollWrapRef}
      className={isScrollMode ? 'relative min-h-[250vh] w-full overflow-x-clip' : 'relative w-full'}
      style={{ backgroundColor }}
    >
      <div
        ref={activeContainerRef}
        onKeyDown={handleKeyDown}
        tabIndex={0}
        role="region"
        aria-label="Particle navigation shell"
        className={`${
          isScrollMode
            ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px]'
            : 'relative min-h-[680px] h-full'
        } w-full overflow-hidden flex flex-col justify-between text-[#e2e8f0] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#38bdf8]`}
        style={{ backgroundColor }}
      >
      {/* Dedicated WebGL mount node (no React children) */}
      <div ref={webglHostRef} className="absolute inset-0 z-0 w-full h-full" aria-hidden="true" />

      {/* Top HUD */}
      <div className="relative z-10 pointer-events-none flex items-center justify-between px-6 md:px-12 pt-8 pb-4 border-b border-white/10">
        <div className="flex items-center gap-3 font-mono text-xs tracking-[0.25em] uppercase">
          <span className="w-2 h-2 rounded-full bg-[#38bdf8] shadow-[0_0_10px_#38bdf8]" />
          <span>Particle Shell // WebGL2</span>
        </div>
        <div className="font-mono text-[11px] tracking-[0.22em] uppercase text-[#94a3b8]">
          {reducedMotion ? 'Frozen Field' : '1,400 Magnetic Nodes'}
        </div>
      </div>

      {/* Center Shell Callout */}
      <div className="relative z-10 pointer-events-none flex-1 flex flex-col items-center justify-center px-6 text-center">
        <p className="font-mono text-[11px] tracking-[0.32em] uppercase text-[#38bdf8] mb-3">
          {current.region}
        </p>
        <h2 className="text-4xl md:text-6xl font-bold tracking-tight text-white drop-shadow-[0_4px_24px_rgba(56,189,248,0.28)]">
          {current.label}
        </h2>
        <p className="mt-3 max-w-md text-sm text-[#cbd5e1]/80">
          Spherical harmonic particle volume responding to pointer parallax and directional shell nodes.
        </p>
      </div>

      {/* Bottom Interactive Node Selector */}
      <div className="relative z-10 pointer-events-none px-6 md:px-12 pb-8 pt-4">
        <div
          role="tablist"
          aria-label="Particle shell nodes"
          className="pointer-events-auto max-w-3xl mx-auto grid grid-cols-2 sm:grid-cols-4 gap-3"
        >
          {SHELL_NODES.map((node, i) => {
            const active = i === activeNode;
            return (
              <button
                key={node.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveNode(i)}
                className={`px-4 py-3 rounded-xl border text-left font-mono transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#38bdf8] ${
                  active
                    ? 'bg-[#0f172a]/90 border-[#38bdf8] text-white shadow-[0_0_24px_rgba(56,189,248,0.25)]'
                    : 'bg-[#090d1f]/65 border-white/10 text-[#94a3b8] hover:border-white/25 hover:text-white'
                }`}
              >
                <div className="text-[10px] tracking-[0.2em] uppercase opacity-75">Node 0{i + 1}</div>
                <div className="mt-1 text-xs font-semibold tracking-wider text-white">{node.id.toUpperCase()}</div>
              </button>
            );
          })}
        </div>
      </div>
      </div>
    </div>
  );
}

export default ParticleNavShell;
