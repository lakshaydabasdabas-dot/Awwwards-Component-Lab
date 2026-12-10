import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { FontLoader, Font } from 'three/examples/jsm/loaders/FontLoader.js';
import { TextGeometry } from 'three/examples/jsm/geometries/TextGeometry.js';

/* -------------------------------------------------------------
   COMP-250 — ArchitecturalTypography
   Three.js WebGL architectural type: extruded 3D letterforms
   centered in an asymmetric Swiss grid, basalt & vermilion
   palette, magnetic cursor, depth fog, and camera presets.
   Zero props required; mounts standalone for live showcase.
   ------------------------------------------------------------- */

type ArchitecturalTypographyProps = {
  text?: string;
  onThreeReady?: () => void;
  className?: string;
};

type CameraPreset = 'FRONT' | 'ELEVATION' | 'AXON';

// <----INSERT YOUR TYPOGRAPHY / COPY----->
const PRESET_ROTATIONS: Record<CameraPreset, { x: number; y: number }> = {
  FRONT: { x: 0.04, y: -0.06 },
  ELEVATION: { x: -0.22, y: 0.34 },
  AXON: { x: 0.24, y: -0.42 },
};

// <----INSERT YOUR TYPOGRAPHY / COPY----->
export default function COMP051ArchitecturalTypographyGod({
  text = 'ARCHIVE',
  onThreeReady,
  className = '',
}: ArchitecturalTypographyProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const targetRef = useRef({ x: 0, y: 0 });

  const [phase, setPhase] = useState<'idle' | 'loading' | 'error' | 'empty'>('idle');
  const [preset, setPreset] = useState<CameraPreset>('AXON');
  const [reducedMotion, setReducedMotion] = useState(false);

  const presetRef = useRef<CameraPreset>('AXON');
  presetRef.current = preset;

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
    scene.fog = new THREE.FogExp2(0x0e0f12, 0.03);

    const camera = new THREE.PerspectiveCamera(46, 1, 0.1, 100);
    const updateSize = () => {
      const w = Math.max(section.clientWidth, 1);
      const h = Math.max(section.clientHeight, 1);
      const aspect = w / h;
      camera.aspect = aspect;
      camera.position.set(0, 0, aspect < 1.15 ? 7.4 : 5.6);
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

    // Architectural studio lighting
    const dir = new THREE.DirectionalLight(0xfaf7f2, 1.8);
    dir.position.set(3, 5, 5);
    scene.add(dir);

    const fill = new THREE.PointLight(0xff4d29, 4.5, 16);
    fill.position.set(-3.5, -2.2, 3.5);
    scene.add(fill);

    const rim = new THREE.PointLight(0x94a3b8, 2.5, 16);
    rim.position.set(2.5, -3.5, 2.5);
    scene.add(rim);

    const ambient = new THREE.AmbientLight(0xffffff, 0.35);
    scene.add(ambient);

    // Immediate procedural wireframe monolith while typeface JSON loads
    // <----3D-DESIGN OF YOUR CHOICE----->
    const placeholderGeo = new THREE.BoxGeometry(3.4, 0.9, 0.5, 8, 2, 2);
    const placeholderMat = new THREE.MeshBasicMaterial({
      color: 0xff4d29,
      wireframe: true,
      transparent: true,
      opacity: 0.4,
    });
    const placeholderMesh = new THREE.Mesh(placeholderGeo, placeholderMat);
    scene.add(placeholderMesh);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const matFront = new THREE.MeshStandardMaterial({
      color: 0xf3efe7,
      roughness: 0.25,
      metalness: 0.2,
    });
    const matSide = new THREE.MeshStandardMaterial({
      color: 0xff4d29,
      roughness: 0.38,
      metalness: 0.35,
    });

    let textMesh: THREE.Mesh | null = null;
    const loader = new FontLoader();

    loader.load(
      'https://unpkg.com/three@0.170.0/examples/fonts/helvetiker_regular.typeface.json',
      (font: Font) => {
        if (disposed) return;
        scene.remove(placeholderMesh);
        placeholderGeo.dispose();
        placeholderMat.dispose();

        const geo = new TextGeometry(text, {
          font,
          size: 0.88,
          depth: 0.44,
          curveSegments: 20,
          bevelEnabled: true,
          bevelThickness: 0.03,
          bevelSize: 0.015,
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
        textMesh = new THREE.Mesh(geo, [matFront, matSide]);
        scene.add(textMesh);
        onThreeReady?.();
      },
      undefined,
      () => {
        if (disposed) return;
        scene.remove(placeholderMesh);
        placeholderGeo.dispose();
        placeholderMat.dispose();
        // <----3D-DESIGN OF YOUR CHOICE----->
        const fallbackGeo = new THREE.BoxGeometry(3.2, 0.9, 0.45);
        textMesh = new THREE.Mesh(fallbackGeo, [matFront, matSide, matFront, matSide, matFront, matSide]);
        scene.add(textMesh);
        onThreeReady?.();
      }
    );

    const handleMove = (e: PointerEvent) => {
      const rect = section.getBoundingClientRect();
      targetRef.current.x = ((e.clientX - rect.left) / Math.max(rect.width, 1) - 0.5) * 2.2;
      targetRef.current.y = -((e.clientY - rect.top) / Math.max(rect.height, 1) - 0.5) * 2.2;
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

      const base = PRESET_ROTATIONS[presetRef.current];
      const activeObj = textMesh ?? placeholderMesh;
      activeObj.rotation.x += (base.x + targetRef.current.y * 0.25 - activeObj.rotation.x) * 0.17;
      activeObj.rotation.y += (base.y + targetRef.current.x * 0.28 - activeObj.rotation.y) * 0.17;
      if (!reducedMotion) {
        activeObj.position.y = Math.sin(time * 0.7) * 0.09;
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
      matFront.dispose();
      matSide.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, [text, onThreeReady, phase, reducedMotion]);

  return (
    <section
      ref={sectionRef}
      className={`relative w-full min-h-[680px] bg-[#0e0f12] text-[#f3efe7] overflow-hidden flex flex-col justify-between border border-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff4d29] ${className}`}
      role="region"
      aria-label="Architectural 3D typography — extruded WebGL letterforms on Swiss grid"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === '1') setPhase('idle');
        if (e.key === '2') setPhase('loading');
        if (e.key === '3') setPhase('empty');
        if (e.key === '4') setPhase('error');
      }}
    >
      {/* Centered WebGL canvas host */}
      <div ref={canvasHostRef} className="absolute inset-0 z-0 w-full h-full" aria-hidden="true" />

      {/* Asymmetric Swiss architectural grid */}
      <div
        className="absolute inset-0 pointer-events-none z-[1]"
        style={{
          backgroundImage: `
            linear-gradient(rgba(243,239,231,0.05) 1px, transparent 1px),
            linear-gradient(90deg, rgba(243,239,231,0.05) 1px, transparent 1px),
            linear-gradient(rgba(255,77,41,0.14) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255,77,41,0.1) 1px, transparent 1px)
          `,
          backgroundSize: '96px 96px, 96px 96px, 288px 288px, 288px 288px',
          backgroundPosition: '0 0, 0 0, 48px 48px, 48px 48px',
        }}
      />

      {/* Top architectural spec bar */}
      <header className="relative z-10 pointer-events-none flex items-center justify-between px-6 md:px-12 pt-7 pb-4 border-b border-[#f3efe7]/10 font-mono text-[11px] tracking-[0.26em] uppercase">
        <span className="text-[#ff4d29]">SWISS GRID &bull; EXTRUDED TYPE &bull; WEBGL</span>
        <div className="pointer-events-auto flex items-center gap-2">
          {(['FRONT', 'ELEVATION', 'AXON'] as const).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPreset(p)}
              className={`px-3 py-1 border text-[10px] tracking-widest transition-colors cursor-pointer ${
                preset === p
                  ? 'bg-[#ff4d29] text-[#0e0f12] border-[#ff4d29] font-bold'
                  : 'border-[#f3efe7]/20 text-[#f3efe7]/70 hover:text-white'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </header>

      {/* Open central stage for 3D extruded letterforms */}
      <div className="relative z-10 pointer-events-none flex-1 flex items-center justify-center px-6">
        {phase !== 'idle' && (
          <div className="pointer-events-auto border border-[#f3efe7]/20 bg-[#0e0f12]/90 px-8 py-6 text-center font-mono">
            <p className="text-xs tracking-[0.25em] uppercase text-[#ff4d29]">
              {phase === 'loading'
                ? 'CALCULATING EXTRUSION…'
                : phase === 'empty'
                  ? 'ARCHIVE VOLUME EMPTY'
                  : 'WEBGL RENDER PAUSED'}
            </p>
            <button
              type="button"
              onClick={() => setPhase('idle')}
              className="mt-4 px-4 py-2 bg-[#ff4d29] text-[#0e0f12] text-xs font-bold uppercase tracking-widest"
            >
              Restore Blueprint
            </button>
          </div>
        )}
      </div>

      {/* Bottom Swiss axis footer */}
      <footer className="relative z-10 pointer-events-none px-6 md:px-12 py-5 border-t border-[#f3efe7]/10 flex flex-wrap items-center justify-between gap-4 font-mono text-[11px] tracking-[0.22em] uppercase text-[#f3efe7]/70">
        <span>MAGNETIC CURSOR &bull; DEPTH FOG &bull; ACES TONEMAPPING</span>
        <div className="pointer-events-auto flex items-center gap-2">
          {(['idle', 'loading', 'empty', 'error'] as const).map((st, idx) => (
            <button
              key={st}
              type="button"
              onClick={() => setPhase(st)}
              className={`px-2 py-0.5 border text-[10px] uppercase transition-colors cursor-pointer ${
                phase === st ? 'border-[#ff4d29] text-[#ff4d29]' : 'border-[#f3efe7]/15 hover:text-white'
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

COMP051ArchitecturalTypographyGod.displayName = 'COMP051ArchitecturalTypographyGod';
