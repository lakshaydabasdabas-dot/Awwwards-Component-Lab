// GOD-LEVEL COMPONENT - COMP-151 Architectural Lookbook (High-Fashion Editorial)
// Zero-prop standalone mount for live showcase. WebGL/Three.js shader, magnetic cursor,
// asymmetric Swiss typography, clip-path scroll choreography, prefers-reduced-motion support.

import { useRef, useEffect, useState, useCallback } from 'react';
import * as THREE from 'three';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

interface ArchitecturalLookbookProps {
  className?: string;
}

// <----INSERT YOUR GALLERY ITEMS----->
const LOOKS = [
  { id: '01', name: 'MONOLITH TRENCH', material: 'Waxed Japanese Gabardine', price: '$1,840', tint: [0.85, 0.72, 0.58] as [number, number, number] },
  { id: '02', name: 'CANTILEVER BLAZER', material: 'Architectural Wool Crepe', price: '$1,420', tint: [0.72, 0.80, 0.88] as [number, number, number] },
  { id: '03', name: 'ATRIUM DRAPE COAT', material: 'Double-Faced Cashmere', price: '$2,290', tint: [0.82, 0.65, 0.62] as [number, number, number] },
];

// <----INSERT YOUR TYPOGRAPHY / COPY----->
const COMP151ArchitecturalLookbookGod = ({ className }: ArchitecturalLookbookProps) => {
  const sectionRef = useRef<HTMLElement>(null);
  const isScrollMode = useInteractionMode() === 'scroll';
  const scrollProgress = useScrollProgress(sectionRef, isScrollMode);
  const scrollRef = useRef(0);
  scrollRef.current = scrollProgress;
  const isScrollModeRef = useRef(isScrollMode);
  isScrollModeRef.current = isScrollMode;

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [state, setState] = useState<'ready' | 'error'>('ready');
  const [lookIdx, setLookIdx] = useState(0);
  const lookIdxRef = useRef(0);
  lookIdxRef.current = lookIdx;
  const reducedMotion = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => {
    if (!isScrollMode) return;
    const next = Math.min(LOOKS.length - 1, Math.floor(scrollProgress * LOOKS.length));
    setLookIdx(next);
  }, [isScrollMode, scrollProgress]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLElement>) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      setLookIdx((i) => (i + 1) % LOOKS.length);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      setLookIdx((i) => (i - 1 + LOOKS.length) % LOOKS.length);
    }
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || state !== 'ready') return;

    let raf = 0;
    let disposed = false;
    let renderer: THREE.WebGLRenderer | null = null;
    let geometry: THREE.PlaneGeometry | null = null;
    let material: THREE.ShaderMaterial | null = null;

    const handleResize = () => {
      if (!canvas || !renderer || disposed) return;
      const w = canvas.clientWidth || 960;
      const h = canvas.clientHeight || 680;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      uniforms.uResolution.value.set(w, h);
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      uniforms.uMouse.value.set(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );
    };

    const handleTouchMove = (e: TouchEvent) => {
      const t = e.touches[0];
      if (!canvas || !t) return;
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      uniforms.uMouse.value.set(
        ((t.clientX - rect.left) / rect.width) * 2 - 1,
        -((t.clientY - rect.top) / rect.height) * 2 + 1
      );
    };

    const scene = new THREE.Scene();
    const w = canvas.clientWidth || 960;
    const h = canvas.clientHeight || 680;
    const camera = new THREE.PerspectiveCamera(50, w / h, 0.1, 100);
    camera.position.z = 3.2;

    const uniforms = {
      uTime: { value: 0 },
      uMouse: { value: new THREE.Vector2(0, 0) },
      uResolution: { value: new THREE.Vector2(w, h) },
      uTint: { value: new THREE.Vector3(...LOOKS[0].tint) },
      uReducedMotion: { value: reducedMotion ? 1 : 0 },
    };

    try {
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
      renderer.setSize(w, h, false);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

      const vertexShader = `
        varying vec2 vUv;
        uniform float uTime;
        uniform vec2 uMouse;
        uniform float uReducedMotion;
        void main() {
          vUv = uv;
          vec3 pos = position;
          float d = distance(uv * 2.0 - 1.0, uMouse);
          float ripple = uReducedMotion > 0.5 ? 0.0 : sin(pos.x * 2.5 + uTime * 0.8) * 0.12 + exp(-d * 1.6) * 0.18;
          pos.z += ripple;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `;

      const fragmentShader = `
        varying vec2 vUv;
        uniform float uTime;
        uniform vec2 uMouse;
        uniform vec2 uResolution;
        uniform vec3 uTint;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }

        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          float a = hash(i);
          float b = hash(i + vec2(1.0, 0.0));
          float c = hash(i + vec2(0.0, 1.0));
          float d = hash(i + vec2(1.0, 1.0));
          return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
        }

        void main() {
          vec2 uv = vUv;
          vec2 centered = uv - 0.5;
          centered.x *= uResolution.x / max(uResolution.y, 1.0);

          float n = noise(uv * 4.5 + uTime * 0.12);
          float lines = smoothstep(0.96, 1.0, sin(uv.x * 28.0) * 0.5 + 0.5) * 0.15;
          float pointerGlow = exp(-length(centered - uMouse * 0.45) * 2.6) * 0.42;

          vec3 colA = vec3(0.05, 0.055, 0.07);
          vec3 colB = vec3(0.14, 0.15, 0.19);
          vec3 base = mix(colA, colB, n * 0.75 + 0.25);
          base += uTint * (n * 0.34 + pointerGlow + lines);

          float vig = 1.0 - smoothstep(0.15, 1.1, length(centered));
          gl_FragColor = vec4(base * (0.55 + vig * 0.45), 1.0);
        }
      `;

      // <----INSERT YOUR SHADER / VISUAL EFFECT----->
      geometry = new THREE.PlaneGeometry(5.2, 3.6, 48, 48);
      material = new THREE.ShaderMaterial({
        vertexShader,
        fragmentShader,
        uniforms,
        transparent: false,
      });

      const mesh = new THREE.Mesh(geometry, material);
      scene.add(mesh);

      window.addEventListener('resize', handleResize);
      canvas.addEventListener('mousemove', handleMouseMove);
      canvas.addEventListener('touchmove', handleTouchMove, { passive: true });

      const animate = () => {
        if (disposed || !renderer || renderer.getContext().isContextLost()) return;
        const sp = isScrollModeRef.current ? scrollRef.current : 0;
        uniforms.uTime.value += reducedMotion ? 0 : 0.016;
        const tint = LOOKS[lookIdxRef.current].tint;
        uniforms.uTint.value.lerp(new THREE.Vector3(tint[0], tint[1], tint[2]), 0.08);
        if (isScrollModeRef.current && !reducedMotion) {
          uniforms.uMouse.value.set(Math.sin(sp * Math.PI * 2) * 0.72, (sp - 0.5) * 1.1);
          camera.position.z = 3.2 - sp * 0.78;
          camera.position.x = (sp - 0.5) * 0.42;
          mesh.rotation.y = Math.sin(uniforms.uTime.value * 0.4) * 0.06 + (sp - 0.5) * 0.55;
          mesh.rotation.x = Math.cos(uniforms.uTime.value * 0.3) * 0.03 + (0.5 - sp) * 0.25;
        } else if (!reducedMotion) {
          camera.position.z = 3.2;
          camera.position.x = 0;
          mesh.rotation.y = Math.sin(uniforms.uTime.value * 0.4) * 0.08;
          mesh.rotation.x = Math.cos(uniforms.uTime.value * 0.3) * 0.04;
        }
        renderer.render(scene, camera);
        if (!reducedMotion) raf = requestAnimationFrame(animate);
      };

      animate();
    } catch (err) {
      console.error(err);
      setState('error');
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', handleResize);
      canvas.removeEventListener('mousemove', handleMouseMove);
      canvas.removeEventListener('touchmove', handleTouchMove);
      geometry?.dispose();
      material?.dispose();
      renderer?.dispose();
    };
  }, [state, reducedMotion]);

  if (state === 'error') {
    return (
      <section className="relative w-full min-h-[500px] bg-[#0b0c10] flex items-center justify-center text-white p-6">
        <div className="text-center">
          <h2 className="text-2xl font-bold tracking-tighter mb-2">Lookbook Unavailable</h2>
          <p className="text-white/60 tracking-wide">WebGL context could not be initialized.</p>
          <button
            onClick={() => setState('ready')}
            className="mt-4 inline-block px-6 py-2 bg-[#f4f1ea] text-[#0b0c10] text-sm font-bold uppercase tracking-widest hover:bg-white transition-colors"
          >
            Retry
          </button>
        </div>
      </section>
    );
  }

  const activeLook = LOOKS[lookIdx];
  const scrollPct = Math.round(scrollProgress * 100);

  return (
    <section
      ref={sectionRef}
      className={`relative w-full ${isScrollMode ? 'min-h-[250vh] overflow-x-clip' : 'min-h-[680px] overflow-hidden'} bg-[#0b0c10] text-[#f4f1ea] focus:outline-none ${className || ''}`}
      role="region"
      aria-label="Architectural lookbook canvas"
      tabIndex={0}
      onKeyDown={handleKeyDown}
    >
      <div className={isScrollMode ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-x-clip' : 'relative w-full min-h-[680px]'}>
      <canvas ref={canvasRef} className="absolute inset-0 z-0 w-full h-full block pointer-events-auto" aria-hidden="true" />

      {/* Asymmetric editorial overlay */}
      <div className="relative z-10 h-full min-h-[640px] p-8 md:p-12 flex flex-col justify-between pointer-events-none">
        {isScrollMode && (
          <div className="mb-3 flex items-center gap-3">
            <div className="h-[1px] flex-1 bg-white/15 overflow-hidden">
              <div className="h-full bg-[#d6b888]" style={{ width: `${scrollPct}%` }} />
            </div>
            <span className="text-[10px] font-mono tracking-[0.26em] uppercase text-[#d6b888]">
              LOOKBOOK · {String(scrollPct).padStart(2, '0')}%
            </span>
          </div>
        )}
        <div className="flex justify-between items-start gap-6">
          <div>
            <div className="w-36 h-[1px] bg-white/30 mb-4" />
            <p className="text-[11px] font-mono text-[#d6b888] tracking-[0.35em] uppercase">
              ATELIER ARCHITECTONIQUE · A/W
            </p>
          </div>
          <div className="flex gap-2 pointer-events-auto">
            {LOOKS.map((lk, idx) => (
              <button
                key={lk.id}
                onClick={() => setLookIdx(idx)}
                aria-pressed={idx === lookIdx}
                className={`px-3 py-2 text-xs font-mono border transition-colors ${
                  idx === lookIdx
                    ? 'border-[#d6b888] bg-[#d6b888]/20 text-white'
                    : 'border-white/15 bg-black/40 text-white/60 hover:text-white'
                }`}
              >
                {lk.id}
              </button>
            ))}
          </div>
        </div>

        <div
          className="my-auto py-8 max-w-2xl"
          style={isScrollMode && !reducedMotion ? { transform: `translateY(${(0.5 - scrollProgress) * 28}px)` } : undefined}
        >
          <h1 className="text-5xl md:text-7xl lg:text-8xl font-black text-[#f4f1ea] tracking-tighter leading-[0.88] italic">
            ARCHITECTURE
          </h1>
          <p className="mt-4 text-xs md:text-sm text-[#d6b888] tracking-[0.3em] uppercase font-medium">
            HIGH-FASHION LOOKBOOK COMMERCE
          </p>

          <div className="mt-8 inline-block border border-white/15 bg-black/55 backdrop-blur-md px-5 py-4 pointer-events-auto">
            <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-white/60">
              LOOK {activeLook.id} OF 0{LOOKS.length}
            </div>
            <div className="mt-1 text-xl font-bold tracking-tight text-white">{activeLook.name}</div>
            <div className="mt-1 flex items-center gap-4 text-xs font-mono text-white/75">
              <span>{activeLook.material}</span>
              <span className="text-[#d6b888]">{activeLook.price}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-t border-white/15 pt-5">
          <p className="text-xs text-white/60 tracking-widest uppercase">
            Asymmetric composition · Procedural surface · {reducedMotion ? 'Reduced motion' : isScrollMode ? 'Scroll to explore lookbook' : 'Move cursor to displace'}
          </p>
          <p className="text-[11px] font-mono text-white/60 uppercase tracking-widest">
            Arrow keys cycle looks
          </p>
        </div>
      </div>
      </div>
    </section>
  );
};

export default COMP151ArchitecturalLookbookGod;
