import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

/**
 * COMP-202 — Neo-brutalism (God-Level)
 * ------------------------------------
 * Awwwards-caliber neo-brutalist spatial 3D experience.
 *
 * Techniques:
 *   • Three.js blocky concrete geometry with watertight displacement shader (single WebGL context per specimen)
 *   • Reactive Canvas 2D particle/dust field (z-0, ref-driven cursor)
 *   • Asymmetric Swiss/neo-brutalist composition with hard borders & non-overlapping grid
 *   • Real prefers-reduced-motion support, keyboard support & zero-prop standalone mounting
 */

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
const BLOCKS = [
  { id: 'raw', label: 'Raw Concrete', color: 0xd4d4d8, accent: 0x22d3ee, accentHex: '#22d3ee' },
  { id: 'cinder', label: 'Cinder Block', color: 0x9ca3af, accent: 0xff2e63, accentHex: '#ff2e63' },
  { id: 'basalt', label: 'Basalt', color: 0x475569, accent: 0x00ffcc, accentHex: '#00ffcc' },
  { id: 'slag', label: 'Slag', color: 0x78716c, accent: 0xffd700, accentHex: '#ffd700' },
] as const;

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
function DustField({
  mouseRef,
  reducedMotion,
}: {
  mouseRef: React.MutableRefObject<{ x: number; y: number }>;
  reducedMotion: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reducedRef = useRef(reducedMotion);
  reducedRef.current = reducedMotion;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let w = 1;
    let h = 1;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = Math.max(1, canvas.parentElement?.clientWidth || window.innerWidth);
      h = Math.max(1, canvas.parentElement?.clientHeight || window.innerHeight);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const particles = Array.from({ length: 180 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.55,
      vy: (Math.random() - 0.5) * 0.55,
      r: Math.random() * 2 + 1,
      a: Math.random() * Math.PI * 2,
    }));

    let disposed = false;
    let raf = 0;

    const loop = (now: number) => {
      if (disposed) return;
      ctx.clearRect(0, 0, w, h);

      const mx = mouseRef.current.x * w;
      const my = mouseRef.current.y * h;

      for (const p of particles) {
        if (!reducedRef.current) {
          const dx = mx - p.x;
          const dy = my - p.y;
          const dist = Math.sqrt(dx * dx + dy * dy) || 1;
          if (dist < 130) {
            const force = ((130 - dist) / 130) * 0.14;
            p.vx -= (dx / dist) * force;
            p.vy -= (dy / dist) * force;
          }
          p.vx *= 0.94;
          p.vy *= 0.94;
          p.x += p.vx;
          p.y += p.vy;
          if (p.x < 0) p.x = w;
          if (p.x > w) p.x = 0;
          if (p.y < 0) p.y = h;
          if (p.y > h) p.y = 0;
        }
        ctx.fillStyle = `rgba(255,255,255,${0.18 + 0.35 * Math.sin(p.a + now * 0.0018)})`;
        ctx.fillRect(p.x, p.y, p.r, p.r);
      }

      if (!reducedRef.current) {
        raf = requestAnimationFrame(loop);
      }
    };
    raf = requestAnimationFrame(loop);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [mouseRef]);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full z-0 pointer-events-none"
      aria-hidden="true"
    />
  );
}

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
function BrutalBlock({
  block,
  active,
  index,
  wireframeMode,
  reducedMotion,
}: {
  block: (typeof BLOCKS)[number];
  active: boolean;
  index: number;
  wireframeMode: boolean;
  reducedMotion: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const activeRef = useRef(active);
  activeRef.current = active;
  const reducedRef = useRef(reducedMotion);
  reducedRef.current = reducedMotion;
  const wireframeRef = useRef(wireframeMode);
  wireframeRef.current = wireframeMode;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const w = Math.max(120, el.clientWidth || 150);
    const h = Math.max(120, el.clientHeight || 150);
    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 100);
    camera.position.z = 5.4;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    el.appendChild(renderer.domElement);

    const vertexShader = `
      varying vec3 vNormal;
      uniform float uTime;
      uniform float uDisplace;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        vec3 pos = position;
        float noise = sin(pos.x * 2.4 + uTime) * cos(pos.y * 2.4 + uTime) * sin(pos.z * 2.4 + uTime);
        // Displace radially from center so cube edges stay watertight without split-face gaps
        pos += normalize(position) * noise * uDisplace;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `;
    const fragmentShader = `
      varying vec3 vNormal;
      uniform vec3 uColor;
      uniform vec3 uAccent;
      void main() {
        vec3 n = normalize(vNormal);
        float diffuse = 0.45 + 0.55 * max(0.0, dot(n, normalize(vec3(0.5, 0.7, 1.0))));
        float fresnel = pow(1.0 - max(0.0, dot(n, vec3(0.0, 0.0, 1.0))), 3.0);
        vec3 base = uColor * diffuse;
        base = mix(base, uAccent, fresnel * 0.45);
        gl_FragColor = vec4(base, 1.0);
      }
    `;

    // <----3D-DESIGN OF YOUR CHOICE----->
    const material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        uTime: { value: 0 },
        uDisplace: { value: 0.05 },
        uColor: { value: new THREE.Color(block.color) },
        uAccent: { value: new THREE.Color(block.accent) },
      },
      wireframe: wireframeRef.current,
    });

    // <----3D-DESIGN OF YOUR CHOICE----->
    const geometry = new THREE.BoxGeometry(1.45, 1.45, 1.45, 6, 6, 6);
    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    let disposed = false;
    let raf = 0;
    let currentRot = index * 0.55;
    let currentScale = 1;
    const start = performance.now();

    const loop = (now: number) => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const t = reducedRef.current ? 0 : (now - start) * 0.001;
      material.uniforms.uTime.value = t;
      material.uniforms.uDisplace.value = activeRef.current ? 0.12 : 0.04;
      material.wireframe = wireframeRef.current;

      const targetRot = index * 0.55 + (activeRef.current ? 0.9 : 0) + (reducedRef.current ? 0 : t * 0.4);
      const targetScale = activeRef.current ? 1.1 : 1.0;
      currentRot += (targetRot - currentRot) * 0.1;
      currentScale += (targetScale - currentScale) * 0.14;

      mesh.rotation.x = currentRot * 0.45;
      mesh.rotation.y = currentRot;
      mesh.scale.setScalar(currentScale);

      renderer.render(scene, camera);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === el) {
        el.removeChild(renderer.domElement);
      }
    };
  }, [block.id, block.color, block.accent, index]);

  return (
    <div
      ref={ref}
      className="w-[144px] h-[144px] mx-auto flex items-center justify-center overflow-hidden border-4 border-black bg-[#0c0e14]"
    />
  );
}

export default function COMP202NeoBrutalism() {
  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';
  const scrollWrapRef = useRef<HTMLDivElement>(null);
  const scrollProgress = useScrollProgress(scrollWrapRef, isScrollMode);

  const [activeId, setActiveId] = useState<string>('raw');
  const [wireframeMode, setWireframeMode] = useState(false);
  const [appliedId, setAppliedId] = useState<string | null>(null);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const reducedMotion = useMemo(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    []
  );
  const mouseRef = useRef({ x: 0.5, y: 0.5 });

  useEffect(() => {
    if (!isScrollMode) return;
    const idx = Math.min(BLOCKS.length - 1, Math.floor(scrollProgress * BLOCKS.length));
    setActiveId(BLOCKS[idx].id);
    mouseRef.current = { x: 0.2 + scrollProgress * 0.6, y: 0.5 + Math.cos(scrollProgress * Math.PI * 2) * 0.22 };
  }, [isScrollMode, scrollProgress]);

  const activeBlock = BLOCKS.find((b) => b.id === activeId) ?? BLOCKS[0];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        const idx = BLOCKS.findIndex((b) => b.id === activeId);
        setActiveId(BLOCKS[(idx + 1) % BLOCKS.length].id);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        const idx = BLOCKS.findIndex((b) => b.id === activeId);
        setActiveId(BLOCKS[(idx + BLOCKS.length - 1) % BLOCKS.length].id);
      } else if (e.key === 'Escape') {
        setActiveId(BLOCKS[0].id);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeId]);

  const toggleSave = (id: string) => {
    setSavedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const scrollPct = Math.round(scrollProgress * 100);

  return (
    <div
      ref={scrollWrapRef}
      className={isScrollMode ? 'relative w-full min-h-[250vh] overflow-x-clip bg-[#050507]' : 'relative w-full'}
    >
    <section
      onPointerMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        mouseRef.current = {
          x: (e.clientX - rect.left) / (rect.width || 1),
          y: (e.clientY - rect.top) / (rect.height || 1),
        };
      }}
      className={
        isScrollMode
          ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full bg-[#050507] text-white overflow-hidden p-5 md:p-8 flex flex-col justify-between gap-4'
          : 'relative w-full min-h-[700px] bg-[#050507] text-white overflow-hidden p-6 md:p-10 flex flex-col justify-between gap-6'
      }
      aria-label="Neo-brutalism"
      role="region"
    >
      <DustField mouseRef={mouseRef} reducedMotion={reducedMotion} />

      {/* Top Row: Brutalist Header + Material Inspector (zero overlap) */}
      <div className="relative z-10 flex flex-col lg:flex-row justify-between items-start gap-6">
        <div className="w-full lg:w-80 flex flex-col gap-3 border-4 border-white bg-black p-5 shadow-[8px_8px_0px_rgba(255,255,255,0.35)]">
          <span className="text-[10px] uppercase tracking-widest font-bold text-slate-300">
            {isScrollMode
              ? `SCROLL · ${String(scrollPct).padStart(2, '0')}% · ${activeBlock.label.toUpperCase()}`
              : 'COMP-202 · BRUTAL SPECIMENS'}
          </span>
          <h1 className="text-4xl md:text-5xl font-black tracking-tighter leading-none uppercase">
            NEO<br />
            <span style={{ color: activeBlock.accentHex }}>BRUTALISM</span>
          </h1>
          <div className="flex gap-2 mt-1">
            <button
              type="button"
              onClick={() => setWireframeMode(false)}
              className={`flex-1 border-2 border-white px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest transition-colors ${
                !wireframeMode ? 'bg-white text-black' : 'bg-black text-white hover:bg-white/15'
              }`}
            >
              Solid
            </button>
            <button
              type="button"
              onClick={() => setWireframeMode(true)}
              className={`flex-1 border-2 border-white px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest transition-colors ${
                wireframeMode ? 'bg-white text-black' : 'bg-black text-white hover:bg-white/15'
              }`}
            >
              Wireframe
            </button>
          </div>
        </div>

        <div className="w-full lg:w-96 flex flex-col gap-3 border-4 border-white bg-black p-5 shadow-[8px_8px_0px_rgba(255,255,255,0.35)]">
          <div className="flex items-center justify-between gap-2">
            <span
              className="px-2.5 py-0.5 text-[10px] uppercase tracking-widest font-black text-black border-2 border-black"
              style={{ backgroundColor: activeBlock.accentHex }}
            >
              {activeBlock.label.toUpperCase()}
            </span>
            <span className="text-[10px] font-mono text-slate-300">
              #{activeBlock.color.toString(16).padStart(6, '0')}
            </span>
          </div>
          <h2 className="text-2xl font-black tracking-tight uppercase">
            Material Study
          </h2>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setAppliedId(activeBlock.id)}
              className="flex-1 border-2 border-white bg-black px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest text-white shadow-[3px_3px_0px_rgba(255,255,255,0.35)] hover:bg-white hover:text-black active:scale-95 transition-colors"
            >
              {appliedId === activeBlock.id ? 'Applied ✓' : 'Apply'}
            </button>
            <button
              type="button"
              onClick={() => toggleSave(activeBlock.id)}
              className="px-4 py-1.5 border-2 border-white bg-black text-[10px] font-bold uppercase tracking-widest text-white shadow-[3px_3px_0px_rgba(255,255,255,0.35)] hover:bg-white hover:text-black active:scale-95 transition-colors"
            >
              {savedIds.includes(activeBlock.id) ? 'Saved' : 'Save'}
            </button>
          </div>
          <div className="grid grid-cols-4 gap-1.5 mt-1">
            {[0.25, 0.5, 0.75, 1].map((r, ri) => (
              <div
                key={ri}
                className="h-2 border border-white/40"
                style={{
                  backgroundColor: r >= 0.75 ? activeBlock.accentHex : '#ffffff',
                }}
              />
            ))}
          </div>
          <p className="text-[10px] text-slate-300 font-mono">
            Three.js radial displacement shader · {wireframeMode ? 'WIREFRAME' : 'SOLID'}
          </p>
        </div>
      </div>

      {/* 4 Brutalist 3D Block Specimens */}
      <div
        role="tablist"
        aria-label="Brutalist material blocks"
        className="relative z-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 max-w-6xl w-full mx-auto"
      >
        {BLOCKS.map((b, i) => {
          const isActive = b.id === activeId;
          return (
            <button
              key={b.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-label={b.label}
              onClick={() => setActiveId(b.id)}
              className="relative group text-left overflow-hidden border-4 border-black bg-white p-4 shadow-[6px_6px_0px_rgba(255,255,255,0.25)] transition-transform duration-200 focus-visible:ring-4 focus-visible:ring-[#00ffcc] outline-none"
              style={{
                transform: reducedMotion ? 'none' : isActive ? 'translate(-3px, -3px)' : 'none',
                boxShadow: isActive ? `8px 8px 0px ${b.accentHex}` : '6px 6px 0px rgba(255,255,255,0.25)',
              }}
            >
              <BrutalBlock
                block={b}
                active={isActive}
                index={i}
                wireframeMode={wireframeMode}
                reducedMotion={reducedMotion}
              />
              <div className="mt-3 flex items-center justify-between gap-2">
                <span className="text-[11px] uppercase tracking-wider font-black text-black bg-white px-2 py-0.5 border-2 border-black">
                  {b.label}
                </span>
                <span
                  className="w-3 h-3 border-2 border-black"
                  style={{ backgroundColor: b.accentHex }}
                />
              </div>
            </button>
          );
        })}
      </div>

      {/* Footer */}
      <div className="relative z-10 flex flex-wrap justify-between items-center gap-2 text-[10px] uppercase tracking-widest text-slate-300 font-mono border-t border-white/15 pt-3">
        <span>← → CYCLE BLOCKS · ESC RESET</span>
        <span>COMP-202 · NEO-BRUTALISM</span>
      </div>
    </section>
    </div>
  );
}
