import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Droplet, Palette, Sparkles, Droplets } from 'lucide-react';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

/**
 * COMP-200 — Glass, Metallic & Liquid Material Treatments (God-Level)
 * -------------------------------------------------------------------
 * Awwwards-caliber material laboratory.
 *
 * Techniques:
 *   • Three.js custom shaders: glass (refraction + fresnel), metallic (environment reflection), liquid (flow/noise displacement)
 *   • Reactive Canvas 2D fluid/particle field behind the materials (ref-driven cursor, zero re-init)
 *   • SVG turbulence/gooey displacement filter on liquid surface
 *   • Asymmetric Swiss typography composition
 *   • Zero-prop standalone mounting, keyboard support & reduced motion
 */

const PARTICLE_COUNT = 75;

// <----INSERT YOUR FORM INPUTS----->
const MATERIALS = [
  {
    id: 'glass',
    label: 'Frosted Glass',
    icon: Droplet,
    desc: 'Refraction + fresnel edge highlight',
    color: 0x00ffcc,
    accentHex: '#00ffcc',
  },
  {
    id: 'metal',
    label: 'Brushed Metal',
    icon: Palette,
    desc: 'Anisotropic environment reflection',
    color: 0xe2e8f0,
    accentHex: '#e2e8f0',
  },
  {
    id: 'liquid',
    label: 'Mercury Liquid',
    icon: Droplets,
    desc: 'Turbulence displacement + gooey merge',
    color: 0x8b5cf6,
    accentHex: '#a78bfa',
  },
  {
    id: 'chrome',
    label: 'Liquid Chrome',
    icon: Sparkles,
    desc: 'High-contrast specular reflection',
    color: 0xff0080,
    accentHex: '#ff4da6',
  },
  {
    id: 'ice',
    label: 'Glacial Ice',
    icon: Droplet,
    desc: 'Subsurface scattering + caustics',
    color: 0x67e8f9,
    accentHex: '#67e8f9',
  },
  {
    id: 'oil',
    label: 'Iridescent Oil',
    icon: Palette,
    desc: 'Thin-film interference shift',
    color: 0xc084fc,
    accentHex: '#c084fc',
  },
] as const;

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
function FluidBackground({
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

    let w = 0;
    let h = 0;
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

    const particles = Array.from({ length: PARTICLE_COUNT }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.45,
      vy: (Math.random() - 0.5) * 0.45,
      r: Math.random() * 1.6 + 0.6,
      phase: Math.random() * Math.PI * 2,
    }));

    let disposed = false;
    let raf = 0;

    const loop = (now: number) => {
      if (disposed) return;
      ctx.clearRect(0, 0, w, h);

      const mx = mouseRef.current.x * w;
      const my = mouseRef.current.y * h;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (!reducedRef.current) {
          const dx = mx - p.x;
          const dy = my - p.y;
          const dist = Math.sqrt(dx * dx + dy * dy) || 1;
          if (dist < 160) {
            const force = ((160 - dist) / 160) * 0.14;
            p.vx += (dx / dist) * force;
            p.vy += (dy / dist) * force;
          }
          p.vx *= 0.96;
          p.vy *= 0.96;
          p.x += p.vx;
          p.y += p.vy;
          if (p.x < 0) p.x = w;
          if (p.x > w) p.x = 0;
          if (p.y < 0) p.y = h;
          if (p.y > h) p.y = 0;
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(0, 255, 204, ${0.22 + 0.3 * Math.sin(p.phase + now * 0.002)})`;
        ctx.fill();
      }

      ctx.lineWidth = 0.6;
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const pa = particles[i];
          const pb = particles[j];
          const dx = pa.x - pb.x;
          const dy = pa.y - pb.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < 130 * 130) {
            const alpha = 0.11 * (1 - Math.sqrt(distSq) / 130);
            ctx.beginPath();
            ctx.moveTo(pa.x, pa.y);
            ctx.lineTo(pb.x, pb.y);
            ctx.strokeStyle = `rgba(0, 255, 204, ${alpha})`;
            ctx.stroke();
          }
        }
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
function MaterialSphere({
  material,
  active,
  index,
  reducedMotion,
}: {
  material: (typeof MATERIALS)[number];
  active: boolean;
  index: number;
  reducedMotion: boolean;
}) {
  const mountRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef(active);
  activeRef.current = active;
  const reducedRef = useRef(reducedMotion);
  reducedRef.current = reducedMotion;

  // Initialized ONCE per material.id so WebGLRenderer is never recreated on hover/spring ticks
  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const w = Math.max(120, el.clientWidth || 140);
    const h = Math.max(120, el.clientHeight || 140);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 100);
    camera.position.z = 3.8;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    el.appendChild(renderer.domElement);

    const vertexShader = `
      varying vec3 vNormal;
      varying vec3 vPosition;
      uniform float uTime;
      uniform float uDisplace;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        vPosition = position;
        vec3 pos = position;
        float disp = sin(position.x * 3.2 + uTime) * cos(position.y * 3.2 + uTime) * uDisplace;
        pos += normalize(position) * disp;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `;

    let fragmentShader = `
      varying vec3 vNormal;
      uniform float uTime;
      uniform vec3 uColor;
      uniform vec3 uFresnelColor;
      void main() {
        vec3 n = normalize(vNormal);
        float fresnel = pow(1.0 - max(0.0, dot(n, vec3(0.0, 0.0, 1.0))), 3.0);
        float spec = pow(max(0.0, dot(n, normalize(vec3(0.5, 0.8, 1.0)))), 32.0);
        vec3 color = uColor * (0.45 + 0.55 * max(0.0, n.y * 0.5 + 0.5)) + uFresnelColor * fresnel + vec3(spec) * 0.7;
        gl_FragColor = vec4(color, 0.95);
      }
    `;

    const uniforms = {
      uTime: { value: 0 },
      uDisplace: { value: 0.04 },
      uColor: { value: new THREE.Color(material.color) },
      uFresnelColor: { value: new THREE.Color(0xffffff) },
    };

    switch (material.id) {
      case 'glass':
        uniforms.uDisplace.value = 0.025;
        uniforms.uFresnelColor.value = new THREE.Color(0x00ffcc);
        fragmentShader = `
          varying vec3 vNormal;
          uniform float uTime;
          uniform vec3 uColor;
          void main() {
            vec3 n = normalize(vNormal);
            float fresnel = pow(1.0 - max(0.0, dot(n, vec3(0.0, 0.0, 1.0))), 3.5);
            vec3 refraction = uColor * (0.55 + 0.45 * sin(uTime + n * 2.5));
            gl_FragColor = vec4(mix(uColor * 0.35, refraction, fresnel * 0.85 + 0.2), 0.9);
          }
        `;
        break;
      case 'metal':
        uniforms.uDisplace.value = 0.015;
        fragmentShader = `
          varying vec3 vNormal;
          uniform vec3 uColor;
          void main() {
            vec3 n = normalize(vNormal);
            float fresnel = pow(1.0 - max(0.0, dot(n, vec3(0.0, 0.0, 1.0))), 3.5);
            vec3 env = uColor * (0.28 + 0.72 * abs(n.x));
            float spec = pow(max(0.0, dot(n, normalize(vec3(0.6, 0.7, 1.0)))), 48.0);
            gl_FragColor = vec4(mix(env, vec3(1.0), spec * 0.9 + fresnel * 0.4), 1.0);
          }
        `;
        break;
      case 'liquid':
        uniforms.uDisplace.value = 0.14;
        fragmentShader = `
          varying vec3 vNormal;
          uniform float uTime;
          uniform vec3 uColor;
          void main() {
            vec3 n = normalize(vNormal);
            float flow = sin(n.x * 4.5 + uTime * 2.0) * cos(n.y * 4.5 + uTime * 2.0);
            vec3 col = mix(uColor, vec3(0.25, 0.1, 0.75), flow * 0.5 + 0.5);
            float fresnel = pow(1.0 - max(0.0, dot(n, vec3(0.0, 0.0, 1.0))), 2.8);
            gl_FragColor = vec4(col * (0.85 + fresnel * 0.8), 0.96);
          }
        `;
        break;
      case 'chrome':
        uniforms.uDisplace.value = 0.03;
        fragmentShader = `
          varying vec3 vNormal;
          uniform vec3 uColor;
          void main() {
            vec3 n = normalize(vNormal);
            vec3 refl = uColor * (0.25 + 0.75 * abs(dot(n, vec3(0.0, 1.0, 0.0))));
            float spec = pow(max(0.0, dot(n, normalize(vec3(0.4, 0.9, 1.0)))), 64.0);
            gl_FragColor = vec4(refl + vec3(spec) * 1.4, 1.0);
          }
        `;
        break;
      case 'ice':
        uniforms.uDisplace.value = 0.045;
        fragmentShader = `
          varying vec3 vNormal;
          uniform float uTime;
          uniform vec3 uColor;
          void main() {
            vec3 n = normalize(vNormal);
            float caustic = sin(n.x * 6.0 + uTime) * cos(n.z * 6.0 + uTime) * 0.28;
            vec3 col = uColor * (0.65 + caustic);
            float fresnel = pow(1.0 - max(0.0, dot(n, vec3(0.0, 0.0, 1.0))), 3.5);
            gl_FragColor = vec4(mix(col, vec3(1.0), fresnel * 0.55), 0.92);
          }
        `;
        break;
      case 'oil':
        uniforms.uDisplace.value = 0.07;
        fragmentShader = `
          varying vec3 vNormal;
          uniform float uTime;
          uniform vec3 uColor;
          void main() {
            vec3 n = normalize(vNormal);
            float irid = sin(uTime * 2.4 + n.x * 5.0 + n.y * 3.0) * 0.5 + 0.5;
            vec3 col = mix(uColor, vec3(0.0, 0.9, 0.85), irid * 0.65);
            float fresnel = pow(1.0 - max(0.0, dot(n, vec3(0.0, 0.0, 1.0))), 2.5);
            gl_FragColor = vec4(col * (0.85 + fresnel * 0.7), 0.95);
          }
        `;
        break;
    }

    // <----3D-DESIGN OF YOUR CHOICE----->
    const geometry = new THREE.IcosahedronGeometry(1.22, 3);
    const materialObj = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms,
      transparent: true,
    });
    const mesh = new THREE.Mesh(geometry, materialObj);
    scene.add(mesh);

    let disposed = false;
    let raf = 0;
    const baseDisplace = uniforms.uDisplace.value;
    let currentRot = index * 0.7;
    let currentScale = 1;
    const start = performance.now();

    const loop = (now: number) => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const t = reducedRef.current ? 0 : (now - start) * 0.001;
      uniforms.uTime.value = t;
      uniforms.uDisplace.value = baseDisplace + (reducedRef.current ? 0 : Math.sin(t * 1.4) * 0.015);

      const targetRot = index * 0.7 + (activeRef.current ? 1.2 : 0) + (reducedRef.current ? 0 : t * 0.35);
      const targetScale = activeRef.current ? 1.12 : 1.0;
      currentRot += (targetRot - currentRot) * 0.1;
      currentScale += (targetScale - currentScale) * 0.14;

      mesh.rotation.x = currentRot * 0.5;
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
      materialObj.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === el) {
        el.removeChild(renderer.domElement);
      }
    };
  }, [material.id, material.color, index]);

  return (
    <div
      ref={mountRef}
      className="w-[136px] h-[136px] mx-auto flex items-center justify-center overflow-hidden"
    />
  );
}

export default function COMP200GlassMetalLiquidMaterials() {
  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';
  const scrollWrapRef = useRef<HTMLDivElement>(null);
  const scrollProgress = useScrollProgress(scrollWrapRef, isScrollMode);

  const [activeId, setActiveId] = useState<string>('glass');
  const [appliedId, setAppliedId] = useState<string | null>(null);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const reducedMotion = useMemo(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    []
  );
  const mouseRef = useRef({ x: 0.5, y: 0.5 });

  useEffect(() => {
    if (!isScrollMode) return;
    const idx = Math.min(MATERIALS.length - 1, Math.floor(scrollProgress * MATERIALS.length));
    setActiveId(MATERIALS[idx].id);
    mouseRef.current = {
      x: 0.25 + scrollProgress * 0.5,
      y: 0.5 + Math.sin(scrollProgress * Math.PI * 2) * 0.22,
    };
  }, [isScrollMode, scrollProgress]);

  const activeMat = MATERIALS.find((m) => m.id === activeId) ?? MATERIALS[0];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        const idx = MATERIALS.findIndex((m) => m.id === activeId);
        setActiveId(MATERIALS[(idx + 1) % MATERIALS.length].id);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        const idx = MATERIALS.findIndex((m) => m.id === activeId);
        setActiveId(MATERIALS[(idx + MATERIALS.length - 1) % MATERIALS.length].id);
      } else if (e.key === 'Escape') {
        setActiveId(MATERIALS[0].id);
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
          : 'relative w-full min-h-[720px] bg-[#050507] text-white overflow-hidden p-6 md:p-10 flex flex-col justify-between gap-6'
      }
      aria-label="Glass, metallic and liquid material treatments"
      role="region"
    >
      <FluidBackground mouseRef={mouseRef} reducedMotion={reducedMotion} />

      {/* Top row: Header + Active Material Inspector (zero overlap) */}
      <div className="relative z-10 flex flex-col lg:flex-row lg:items-start justify-between gap-6">
        <div className="max-w-md flex flex-col gap-3">
          <span className="text-[10px] uppercase tracking-[0.3em] text-[#00ffcc] font-mono">
            {isScrollMode
              ? `SCROLL · ${String(scrollPct).padStart(2, '0')}% · SPECIMEN 0${MATERIALS.findIndex((m) => m.id === activeId) + 1}/0${MATERIALS.length}`
              : 'MATERIAL LAB · COMP-200'}
          </span>
          <h1 className="text-[clamp(28px,4.5vw,48px)] font-black tracking-tighter leading-none">
            SURFACE
          </h1>
          <p className="text-slate-300 text-xs font-mono leading-relaxed">
            Real-time WebGL shaders · refraction · anisotropic metal · procedural turbulence
          </p>
        </div>

        <div className="w-full lg:w-96 border border-white/15 bg-[#0b0e14]/85 backdrop-blur-md p-5">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span
              className="px-2 py-0.5 text-[10px] uppercase tracking-widest border font-mono"
              style={{
                color: activeMat.accentHex,
                borderColor: `${activeMat.accentHex}55`,
                backgroundColor: `${activeMat.accentHex}15`,
              }}
            >
              {activeMat.label.toUpperCase()}
            </span>
            <span className="text-[10px] font-mono text-slate-400">
              #{activeMat.color.toString(16).padStart(6, '0')}
            </span>
          </div>
          <h2 className="text-xl font-black tracking-tight text-white mb-3">
            {activeMat.desc}
          </h2>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setAppliedId(activeMat.id)}
              className="flex-1 py-2 bg-[#00ffcc] text-[#050507] text-xs font-bold uppercase tracking-widest hover:bg-[#38fbd2] transition-colors active:scale-95"
            >
              {appliedId === activeMat.id ? 'Applied ✓' : 'Apply Shader'}
            </button>
            <button
              type="button"
              onClick={() => toggleSave(activeMat.id)}
              className="px-3.5 py-2 border border-white/25 text-slate-200 text-xs font-bold uppercase tracking-widest hover:bg-white/10 transition-colors active:scale-95"
            >
              {savedIds.includes(activeMat.id) ? 'Saved' : 'Save'}
            </button>
          </div>
        </div>
      </div>

      {/* Material Specimen Grid */}
      <div
        role="tablist"
        aria-label="Material shader specimens"
        className="relative z-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 max-w-6xl w-full mx-auto"
      >
        {MATERIALS.map((m, i) => {
          const isActive = m.id === activeId;
          const Icon = m.icon;
          return (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-label={m.label}
              onClick={() => setActiveId(m.id)}
              className={`relative group text-left overflow-hidden border p-4 bg-[#0a0d13]/75 backdrop-blur-md transition-all duration-300 focus-visible:ring-2 focus-visible:ring-[#00ffcc] outline-none ${
                isActive
                  ? 'border-[#00ffcc]/75 bg-[#0f1722]/90 shadow-[0_0_28px_rgba(0,255,204,0.2)]'
                  : 'border-white/15 hover:border-white/35 hover:bg-white/[0.06]'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <Icon size={14} strokeWidth={2} style={{ color: m.accentHex }} />
                <span className="text-[10px] font-mono uppercase tracking-widest text-slate-400">
                  0{i + 1}
                </span>
              </div>
              <MaterialSphere
                material={m}
                active={isActive}
                index={i}
                reducedMotion={reducedMotion}
              />
              <div className="mt-2 pt-2 border-t border-white/10">
                <h3 className="text-sm font-bold tracking-tight text-white group-hover:text-[#00ffcc] transition-colors">
                  {m.label}
                </h3>
                <p className="text-[11px] text-slate-300 font-mono leading-snug mt-0.5">
                  {m.desc}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Footer */}
      <div className="relative z-10 flex flex-wrap justify-between items-center gap-2 border-t border-white/10 pt-3 text-[10px] uppercase tracking-widest text-slate-400 font-mono">
        <span>← → CYCLE SPECIMENS · ESC RESET</span>
        <span>COMP-200 · GLASS · METAL · LIQUID · CHROME · ICE · OIL</span>
      </div>
    </section>
    </div>
  );
}
