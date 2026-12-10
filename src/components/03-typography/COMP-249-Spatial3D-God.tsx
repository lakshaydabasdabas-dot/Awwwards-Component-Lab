import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { TextGeometry } from 'three/examples/jsm/geometries/TextGeometry.js';
import { FontLoader, Font } from 'three/examples/jsm/loaders/FontLoader.js';

/* -------------------------------------------------------------
   COMP-249 — Spatial3D Typography
   Real Three.js WebGL: full-stage extruded 3D text geometry with
   custom iridescent shader, magnetic cursor parallax, immediate
   procedural geometry while font loads, and clean disposal.
   Zero props required; mounts standalone for live showcase.
   ------------------------------------------------------------- */

type SpatialTypographyProps = {
  text?: string;
  onThreeReady?: () => void;
  className?: string;
};

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const VERTEX_SHADER = `
  varying vec3 vNormal;
  varying vec3 vPosition;
  uniform float uTime;
  uniform float uWave;
  void main() {
    vNormal = normal;
    vPosition = position;
    vec3 pos = position;
    pos.z += sin(pos.x * 2.2 + uTime * 1.4) * 0.04 * uWave;
    pos.y += cos(pos.x * 1.8 + uTime * 0.9) * 0.025 * uWave;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const FRAGMENT_SHADER = `
  varying vec3 vNormal;
  varying vec3 vPosition;
  uniform vec3 uColor;
  uniform vec3 uRimColor;
  uniform float uTime;
  uniform float uIntensity;
  void main() {
    float ripple = sin(vPosition.x * 6.0 + uTime * 1.6) * cos(vPosition.y * 6.0 - uTime);
    float rim = 1.0 - abs(dot(normalize(vNormal), vec3(0.0, 0.0, 1.0)));
    vec3 base = uColor * (0.68 + 0.32 * ripple);
    vec3 color = base + uRimColor * pow(rim, 1.35) * 0.95;
    gl_FragColor = vec4(color * uIntensity, 0.98);
  }
`;

// <----INSERT YOUR TYPOGRAPHY / COPY----->
export default function COMP050SpatialTypographyGod({
  text = 'SPATIAL',
  onThreeReady,
  className = '',
}: SpatialTypographyProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const targetRef = useRef({ x: 0, y: 0 });
  const waveRef = useRef(1);

  const [phase, setPhase] = useState<'idle' | 'loading' | 'error' | 'empty'>('idle');
  const [waveMode, setWaveMode] = useState<'LIQUID' | 'RIGID'>('LIQUID');
  const [reducedMotion, setReducedMotion] = useState(false);

  waveRef.current = waveMode === 'LIQUID' ? 1 : 0.15;

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const section = sectionRef.current;
    const host = canvasHostRef.current;
    if (!section || !host || phase !== 'idle') return undefined;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setPhase('error');
      return undefined;
    }

    let disposed = false;
    let raf = 0;

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x050711, 0.03);

    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);

    const updateSize = () => {
      const w = Math.max(section.clientWidth, 1);
      const h = Math.max(section.clientHeight, 1);
      const aspect = w / h;
      camera.aspect = aspect;
      camera.position.set(0, 0, aspect < 1.15 ? 7.2 : 5.4);
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w, h);
    };
    updateSize();

    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    host.appendChild(renderer.domElement);

    const uniforms: Record<string, THREE.IUniform> = {
      uColor: { value: new THREE.Color('#38bdf8') },
      uRimColor: { value: new THREE.Color('#a78bfa') },
      uTime: { value: 0 },
      uIntensity: { value: 1.05 },
      uWave: { value: waveRef.current },
    };

    // <----3D-DESIGN OF YOUR CHOICE----->
    const material = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms,
      transparent: true,
      side: THREE.DoubleSide,
    });

    // Immediate procedural wireframe anchor while typeface JSON loads
    // <----3D-DESIGN OF YOUR CHOICE----->
    const placeholderGeo = new THREE.TorusKnotGeometry(0.85, 0.22, 96, 16);
    const placeholderMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      wireframe: true,
      transparent: true,
      opacity: 0.35,
    });
    const placeholderMesh = new THREE.Mesh(placeholderGeo, placeholderMat);
    scene.add(placeholderMesh);

    // Subtle spatial particle field
    // <----3D-DESIGN OF YOUR CHOICE----->
    const starGeo = new THREE.BufferGeometry();
    const starPos = new Float32Array(220 * 3);
    for (let i = 0; i < 220; i++) {
      starPos[i * 3] = (Math.random() - 0.5) * 14;
      starPos[i * 3 + 1] = (Math.random() - 0.5) * 9;
      starPos[i * 3 + 2] = (Math.random() - 0.5) * 8 - 1;
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    // <----3D-DESIGN OF YOUR CHOICE----->
    const starMat = new THREE.PointsMaterial({ color: 0x7dd3fc, size: 0.045, transparent: true, opacity: 0.55 });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    let textMesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> | null = null;
    const loader = new FontLoader();

    loader.load(
      'https://unpkg.com/three@0.170.0/examples/fonts/helvetiker_bold.typeface.json',
      (font: Font) => {
        if (disposed) return;
        scene.remove(placeholderMesh);
        placeholderGeo.dispose();
        placeholderMat.dispose();

        const geo = new TextGeometry(text, {
          font,
          size: 0.85,
          depth: 0.22,
          curveSegments: 16,
          bevelEnabled: true,
          bevelThickness: 0.025,
          bevelSize: 0.012,
          bevelSegments: 5,
        });
        geo.center();
        geo.computeBoundingBox();
        if (geo.boundingBox) {
          const width = geo.boundingBox.max.x - geo.boundingBox.min.x;
          if (width > 4.2) {
            const fit = 4.2 / width;
            geo.scale(fit, fit, fit);
          }
        }

        // <----3D-DESIGN OF YOUR CHOICE----->
        textMesh = new THREE.Mesh(geo, material);
        scene.add(textMesh);
        onThreeReady?.();
      },
      undefined,
      () => {
        if (disposed) return;
        // Fallback procedural 3D sculptural knot using custom shader
        scene.remove(placeholderMesh);
        placeholderGeo.dispose();
        placeholderMat.dispose();
        // <----3D-DESIGN OF YOUR CHOICE----->
        const fallbackGeo = new THREE.TorusKnotGeometry(0.9, 0.24, 128, 24);
        textMesh = new THREE.Mesh(fallbackGeo, material);
        scene.add(textMesh);
        onThreeReady?.();
      }
    );

    const handleMove = (e: PointerEvent) => {
      const rect = section.getBoundingClientRect();
      targetRef.current.x = ((e.clientX - rect.left) / Math.max(rect.width, 1) - 0.5) * 2;
      targetRef.current.y = -((e.clientY - rect.top) / Math.max(rect.height, 1) - 0.5) * 2;
    };
    const handleLeave = () => {
      targetRef.current.x = 0;
      targetRef.current.y = 0;
    };

    section.addEventListener('pointermove', handleMove, { passive: true });
    section.addEventListener('pointerleave', handleLeave);

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateSize) : null;
    ro?.observe(section);
    window.addEventListener('resize', updateSize);

    let time = 0;
    const animate = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      time += 0.016;

      material.uniforms.uTime.value = reducedMotion ? 0 : time;
      material.uniforms.uWave.value = reducedMotion ? 0 : waveRef.current;

      const activeObj = textMesh ?? placeholderMesh;
      activeObj.rotation.x += (targetRef.current.y * 0.42 - activeObj.rotation.x) * 0.18;
      activeObj.rotation.y += (targetRef.current.x * 0.48 - activeObj.rotation.y) * 0.18;
      if (!reducedMotion) {
        activeObj.position.y = Math.sin(time * 0.85) * 0.1;
        stars.rotation.y = time * 0.03;
      }

      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);

      if (!reducedMotion && !disposed) {
        raf = requestAnimationFrame(animate);
      }
    };

    animate();

    return () => {
      disposed = true;
      if (raf) cancelAnimationFrame(raf);
      ro?.disconnect();
      window.removeEventListener('resize', updateSize);
      section.removeEventListener('pointermove', handleMove);
      section.removeEventListener('pointerleave', handleLeave);
      if (textMesh) {
        textMesh.geometry.dispose();
      }
      placeholderGeo.dispose();
      placeholderMat.dispose();
      starGeo.dispose();
      starMat.dispose();
      material.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, [text, onThreeReady, phase, reducedMotion]);

  return (
    <section
      ref={sectionRef}
      className={`relative w-full min-h-[680px] bg-[#050711] text-[#e2e8f0] overflow-hidden flex flex-col justify-between border border-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#38bdf8] ${className}`}
      role="region"
      aria-label="Spatial 3D typography — WebGL volumetric text with magnetic cursor"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === '1') setPhase('idle');
        if (e.key === '2') setPhase('loading');
        if (e.key === '3') setPhase('empty');
        if (e.key === '4') setPhase('error');
      }}
    >
      {/* Dedicated WebGL canvas host centered across the full stage */}
      <div ref={canvasHostRef} className="absolute inset-0 z-0 w-full h-full" aria-hidden="true" />

      {/* Subtle ambient glow */}
      <div
        className="absolute inset-0 pointer-events-none z-[1]"
        style={{
          background:
            'radial-gradient(circle at 50% 50%, rgba(56, 189, 248, 0.1) 0%, rgba(167, 139, 250, 0.05) 36%, transparent 72%)',
        }}
      />

      {/* Top HUD */}
      <header className="relative z-10 pointer-events-none flex items-center justify-between px-6 md:px-12 pt-7 pb-4 border-b border-white/10 font-mono text-[11px] tracking-[0.26em] uppercase">
        <span className="text-[#38bdf8]">WEBGL &bull; THREE.JS &bull; VOLUMETRIC TYPE</span>
        <div className="pointer-events-auto flex items-center gap-2">
          {(['LIQUID', 'RIGID'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setWaveMode(mode)}
              className={`px-3 py-1 rounded-full border text-[10px] tracking-widest transition-colors cursor-pointer ${
                waveMode === mode
                  ? 'bg-[#38bdf8] text-[#050711] border-[#38bdf8] font-bold'
                  : 'border-white/20 text-[#94a3b8] hover:text-white'
              }`}
            >
              {mode}
            </button>
          ))}
        </div>
      </header>

      {/* Center transparent overlay (leaves center stage clear for 3D WebGL text) */}
      <div className="relative z-10 pointer-events-none flex-1 flex items-center justify-center px-6">
        {phase !== 'idle' && (
          <div className="pointer-events-auto rounded-2xl border border-white/15 bg-[#050711]/90 px-8 py-6 text-center font-mono">
            <p className="text-xs tracking-[0.25em] uppercase text-[#38bdf8]">
              {phase === 'loading'
                ? 'REBUILDING EXTRUDED MESH…'
                : phase === 'empty'
                  ? 'NO SPATIAL TEXT LOADED'
                  : 'WEBGL RENDER PAUSED'}
            </p>
            <button
              type="button"
              onClick={() => setPhase('idle')}
              className="mt-4 px-4 py-2 rounded bg-[#38bdf8] text-[#050711] text-xs font-bold uppercase tracking-widest"
            >
              Resume 3D Stage
            </button>
          </div>
        )}
      </div>

      {/* Bottom HUD */}
      <footer className="relative z-10 pointer-events-none px-6 md:px-12 py-5 border-t border-white/10 flex flex-wrap items-center justify-between gap-4 font-mono text-[11px] tracking-[0.22em] uppercase text-[#94a3b8]">
        <span>MAGNETIC CURSOR &bull; SHADER DISPLACEMENT &bull; {reducedMotion ? 'STATIC' : '60FPS'}</span>
        <div className="pointer-events-auto flex items-center gap-2">
          {(['idle', 'loading', 'empty', 'error'] as const).map((st, idx) => (
            <button
              key={st}
              type="button"
              onClick={() => setPhase(st)}
              className={`px-2 py-0.5 rounded border text-[10px] uppercase transition-colors cursor-pointer ${
                phase === st ? 'border-[#38bdf8] text-[#38bdf8]' : 'border-white/15 hover:text-white'
              }`}
            >
              {idx + 1}&middot;{st}
            </button>
          ))}
        </div>
      </footer>
    </section>
  );
}

COMP050SpatialTypographyGod.displayName = 'COMP050SpatialTypographyGod';
