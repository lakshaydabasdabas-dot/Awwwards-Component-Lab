import React, { useState, useRef, useEffect, useCallback } from 'react';
import * as THREE from 'three';

interface HeroGenerativeProceduralProps {
  className?: string;
}

const PARTICLE_COUNT = 6000;

/**
 * COMP-225 — Generative Procedural Hero
 * Abyssal Void #050811 + Ice Cyan #22D3EE + Indigo #818CF8
 *
 * A Three.js 6,000-particle Fibonacci sphere point-cloud mounted cleanly
 * inside the framed 16:9 interactive stage, with per-particle GLSL shimmer,
 * pointer disturbance, pause/resume toggle, and WebGL error fallback.
 */
// <----INSERT YOUR TYPOGRAPHY / COPY----->
export const HeroGenerativeProcedural: React.FC<HeroGenerativeProceduralProps> = ({ className = '' }) => {
  const [view, setView] = useState<'idle' | 'error'>('idle');
  const [paused, setPaused] = useState(false);
  const [seedPulse, setSeedPulse] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const pausedRef = useRef(paused);
  const reducedRef = useRef(reducedMotion);
  const mouseRef = useRef({ x: 0, y: 0 });
  const pulseTriggerRef = useRef(0);

  pausedRef.current = paused;
  reducedRef.current = reducedMotion;

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const h = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', h);
    return () => mq.removeEventListener('change', h);
  }, []);

  const handleRegenerate = useCallback(() => {
    setView('idle');
    setPaused(false);
    pulseTriggerRef.current = 1.0;
    setSeedPulse((p) => p + 1);
  }, []);

  useEffect(() => {
    const container = stageRef.current;
    if (!container || view !== 'idle') return;

    let disposed = false;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      setView('error');
      return;
    }

    const w0 = container.clientWidth || 960;
    const h0 = container.clientHeight || 540;

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(46, w0 / Math.max(h0, 1), 0.1, 150);
    camera.position.set(0, 0, 38);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(PARTICLE_COUNT * 3);
    const colors = new Float32Array(PARTICLE_COUNT * 3);
    const sizes = new Float32Array(PARTICLE_COUNT);
    const offsets = new Float32Array(PARTICLE_COUNT);
    const color = new THREE.Color();

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const phi = Math.acos(-1 + (2 * i) / PARTICLE_COUNT);
      const theta = Math.sqrt(PARTICLE_COUNT * Math.PI) * phi;
      const r = 13.5;
      positions[i * 3] = r * Math.cos(theta) * Math.sin(phi);
      positions[i * 3 + 1] = r * Math.sin(theta) * Math.sin(phi);
      positions[i * 3 + 2] = r * Math.cos(phi);
      // Abyssal cyan -> indigo -> rose gradient across Fibonacci spiral
      color.setHSL(0.5 + (i / PARTICLE_COUNT) * 0.28, 0.88, 0.62);
      colors[i * 3] = color.r;
      colors[i * 3 + 1] = color.g;
      colors[i * 3 + 2] = color.b;
      sizes[i] = Math.random() * 1.8 + 0.65;
      offsets[i] = Math.random() * Math.PI * 2;
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
    geometry.setAttribute('offset', new THREE.BufferAttribute(offsets, 1));

    // <----3D-DESIGN OF YOUR CHOICE----->
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uMouse: { value: new THREE.Vector2(0, 0) },
        uPulse: { value: 0 },
      },
      vertexShader: `
        attribute float size;
        attribute float offset;
        varying vec3 vColor;
        uniform float uTime;
        uniform vec2 uMouse;
        uniform float uPulse;
        void main() {
          vColor = color;
          vec3 pos = position;
          float wave = sin(uTime * 1.4 + offset) * (0.55 + uPulse * 1.6);
          vec3 dir = normalize(pos);
          pos += dir * wave;
          pos.x += uMouse.x * 1.8 * sin(offset + uTime);
          pos.y += uMouse.y * 1.8 * cos(offset + uTime);
          vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
          gl_PointSize = size * (135.0 / max(-mvPosition.z, 1.0));
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        void main() {
          float r = length(gl_PointCoord - vec2(0.5));
          if (r > 0.5) discard;
          float glow = 1.0 - (r / 0.5);
          gl_FragColor = vec4(vColor, glow * 0.92);
        }
      `,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    // <----3D-DESIGN OF YOUR CHOICE----->
    const points = new THREE.Points(geometry, material);
    scene.add(points);

    renderer.setSize(w0, h0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.domElement.style.position = 'absolute';
    renderer.domElement.style.inset = '0';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.zIndex = '0';
    renderer.domElement.style.pointerEvents = 'none';
    container.appendChild(renderer.domElement);

    const onResize = () => {
      if (disposed || !container) return;
      const w = container.clientWidth || 960;
      const h = container.clientHeight || 540;
      camera.aspect = w / Math.max(h, 1);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    ro?.observe(container);

    let rafId = 0;
    let time = 0;
    const animate = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      rafId = requestAnimationFrame(animate);
      if (!pausedRef.current && !reducedRef.current) {
        time += 0.016;
        points.rotation.y = time * 0.14 + mouseRef.current.x * 0.45;
        points.rotation.x = Math.sin(time * 0.38) * 0.25 + mouseRef.current.y * 0.3;
        pulseTriggerRef.current *= 0.94;
        material.uniforms.uTime.value = time;
        material.uniforms.uPulse.value = pulseTriggerRef.current;
        material.uniforms.uMouse.value.set(mouseRef.current.x, mouseRef.current.y);
      }
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      ro?.disconnect();
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [view]);

  return (
    <section
      onPointerMove={(e) => {
        const rect = stageRef.current?.getBoundingClientRect();
        if (!rect || !rect.width || !rect.height) return;
        mouseRef.current = {
          x: ((e.clientX - rect.left) / rect.width) * 2 - 1,
          y: -((e.clientY - rect.top) / rect.height) * 2 + 1,
        };
      }}
      className={`relative min-h-[700px] w-full overflow-hidden bg-[#050811] text-[#f8fafc] ${className}`}
      aria-label="Generative procedural hero — Three.js particle point-cloud"
    >
      {/* Subtle blueprint grid backdrop */}
      <div
        className="absolute inset-0 z-0 pointer-events-none opacity-30"
        style={{
          backgroundImage:
            'linear-gradient(rgba(34,211,238,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(34,211,238,0.08) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
        aria-hidden="true"
      />

      {view === 'error' && (
        <div className="relative z-20 min-h-[700px] flex flex-col items-center justify-center text-[#94a3b8]">
          <p className="tracking-[0.4em] uppercase text-xs font-mono text-white/80">WebGL unavailable</p>
          <button
            type="button"
            onClick={handleRegenerate}
            className="mt-6 underline underline-offset-4 text-[#22d3ee] hover:text-white transition-colors"
            aria-label="Retry WebGL init"
          >
            Retry
          </button>
        </div>
      )}

      {view === 'idle' && (
        <div className="relative z-10 mx-auto max-w-[1200px] w-full px-6 lg:px-12 py-12 lg:py-16">
          <div className="flex flex-col lg:flex-row items-start lg:items-end justify-between gap-6 mb-10">
            <div className="max-w-[44ch]">
              <p className="tracking-[0.38em] uppercase text-[11px] font-mono font-medium text-[#22d3ee] mb-3">
                Generative field · {PARTICLE_COUNT.toLocaleString()} particles
              </p>
              <h1 className="text-4xl lg:text-6xl font-semibold tracking-tight leading-tight text-[#f8fafc]">
                Procedural visuals
              </h1>
              <p className="mt-3 text-[#cbd5e1] leading-relaxed">
                A procedurally generated Fibonacci sphere point-cloud built with Three.js and custom GLSL per-particle shimmer. Reduced-motion friendly.
              </p>
            </div>
            <div className="flex items-center gap-5 text-[11px] font-mono tracking-[0.35em] uppercase text-[#94a3b8]">
              <span>Engine</span>
              <span className="text-[#22d3ee]">Lab</span>
              <span>WebGL</span>
            </div>
          </div>

          {/* Live Three.js 16:9 Stage */}
          <div
            ref={stageRef}
            className="group relative aspect-[16/9] w-full max-h-[440px] bg-[#070b16] border border-[#22d3ee]/25 rounded-xl overflow-hidden shadow-[0_0_60px_rgba(34,211,238,0.1)]"
          >
            <div className="relative z-10 flex h-full items-end justify-between p-4 pointer-events-none">
              <span className="text-[10px] font-mono tracking-[0.28em] uppercase text-[#94a3b8] bg-[#050811]/75 px-3 py-1.5 rounded border border-white/10">
                {paused ? 'Field paused' : `WebGL active · cycle #${seedPulse + 1}`}
              </span>
              <span className="text-[10px] font-mono tracking-[0.25em] uppercase text-[#22d3ee]/85 bg-[#050811]/75 px-3 py-1.5 rounded border border-[#22d3ee]/25">
                Move cursor to disturb field
              </span>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 text-[11px] font-mono tracking-[0.3em] uppercase text-[#94a3b8]">
            <p>Three.js · Fibonacci Sphere · {PARTICLE_COUNT.toLocaleString()} particles</p>
            <div className="flex items-center gap-5">
              <button
                type="button"
                onClick={handleRegenerate}
                className="underline underline-offset-4 text-[#22d3ee] hover:text-white transition-colors focus:outline-none focus:ring-2 focus:ring-[#22d3ee]"
                aria-label="Pulse and regenerate field"
              >
                Regenerate
              </button>
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                className="underline underline-offset-4 text-[#cbd5e1] hover:text-white transition-colors focus:outline-none focus:ring-2 focus:ring-[#22d3ee]"
                aria-label={paused ? 'Resume WebGL' : 'Pause WebGL'}
              >
                {paused ? 'Resume' : 'Pause'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
