import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

/**
 * COMP-120 — Glass, metallic and liquid material treatments DataViz (08-data-viz)
 *
 * A Three.js data visualisation sphere whose surface material morphs between
 * glass, metallic and liquid treatments driven by an audio-like data stream.
 * Includes interactive / loading / empty / error states, keyboard control
 * (1/2/3 to switch material), responsive canvas sizing and
 * prefers-reduced-motion support.
 */
export interface GlassMetallicLiquidVizProps {
  width?: number;
  height?: number;
  status?: 'idle' | 'loading' | 'empty' | 'error';
  onMaterialChange?: (material: 'glass' | 'metallic' | 'liquid') => void;
  className?: string;
}

const MATERIAL_STYLES: Record<
  'glass' | 'metallic' | 'liquid',
  { idx: number; color: number; label: string; desc: string; accent: string }
> = {
  glass: {
    idx: 0,
    color: 0x38bdf8,
    label: 'Glass',
    desc: 'Refractive crystal shell with subtle Fresnel rim',
    accent: '#38bdf8',
  },
  metallic: {
    idx: 1,
    color: 0xcbd5e1,
    label: 'Metallic',
    desc: 'Anisotropic brushed chrome with tight specular peaks',
    accent: '#e2e8f0',
  },
  liquid: {
    idx: 2,
    color: 0xf97316,
    label: 'Liquid',
    desc: 'Data-driven ferrofluid surface ripples',
    accent: '#fb923c',
  },
};

// <----INSERT YOUR CHART DATA----->
export function GlassMetallicLiquidViz({
  status = 'idle',
  onMaterialChange,
  className,
}: GlassMetallicLiquidVizProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const animRef = useRef<number>(0);

  const [material, setMaterial] = useState<'glass' | 'metallic' | 'liquid'>('glass');
  const [reducedMotion, setReducedMotion] = useState(false);

  const materialRef = useRef(material);
  materialRef.current = material;
  const reducedRef = useRef(reducedMotion);
  reducedRef.current = reducedMotion;
  const pointerTargetRef = useRef({ x: 0.5, y: 0.5, active: false });
  const smoothPointerRef = useRef({ x: 0.5, y: 0.5 });

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const h = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', h);
    return () => mq.removeEventListener('change', h);
  }, []);

  const selectMaterial = (m: 'glass' | 'metallic' | 'liquid') => {
    setMaterial(m);
    onMaterialChange?.(m);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === '1') {
      e.preventDefault();
      selectMaterial('glass');
    } else if (e.key === '2') {
      e.preventDefault();
      selectMaterial('metallic');
    } else if (e.key === '3') {
      e.preventDefault();
      selectMaterial('liquid');
    }
  };

  // Single WebGLRenderer lifecycle (never recreated on material switch)
  useEffect(() => {
    const container = stageRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas || status !== 'idle') return;

    let disposed = false;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = container.getBoundingClientRect();
    const w = Math.max(1, rect.width);
    const h = Math.max(1, rect.height);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 100);
    camera.position.z = 3.2;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, premultipliedAlpha: false });
    renderer.setSize(w, h, false);
    renderer.setPixelRatio(dpr);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;

    // <----3D-DESIGN OF YOUR CHOICE----->
    const geo = new THREE.IcosahedronGeometry(1.05, 16);

    const size = 16;
    const data = new Uint8Array(size * size * 4);
    const dataTexture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
    dataTexture.needsUpdate = true;

    const uniforms = {
      uTime: { value: 0 },
      uMaterial: { value: MATERIAL_STYLES[materialRef.current].idx },
      uData: { value: dataTexture },
      uColor: { value: new THREE.Color(MATERIAL_STYLES[materialRef.current].color) },
      uPointer: { value: new THREE.Vector2(0, 0) },
    };

    const vertexShader = `
      uniform float uTime;
      uniform float uMaterial;
      uniform sampler2D uData;
      varying vec3 vViewNormal;
      varying vec3 vViewPos;
      varying vec3 vLocalPos;
      varying vec2 vUv;

      void main() {
        vUv = uv;
        vLocalPos = position;
        float disp = 0.0;
        vec4 streamSample = texture2D(uData, uv);
        float streamEnergy = streamSample.r * 0.08;

        if (uMaterial > 1.5) {
          vec3 p = position * 2.4 + vec3(uTime * 0.5);
          disp = sin(p.x * 2.0 + uTime) * cos(p.z * 2.0 - uTime) * 0.09;
          disp += sin(p.y * 3.0 + uTime * 0.7) * 0.05 + streamEnergy;
        } else if (uMaterial < 0.5) {
          disp = sin(position.y * 2.5 + uTime * 0.8) * 0.025;
        }

        vec3 newPosition = position + normal * disp;
        vec4 mvPosition = modelViewMatrix * vec4(newPosition, 1.0);
        vViewPos = -mvPosition.xyz;
        vViewNormal = normalize(normalMatrix * normalize(normal + newPosition * disp * 0.8));
        gl_Position = projectionMatrix * mvPosition;
      }
    `;

    const fragmentShader = `
      uniform float uTime;
      uniform float uMaterial;
      uniform vec3 uColor;
      uniform vec2 uPointer;
      varying vec3 vViewNormal;
      varying vec3 vViewPos;
      varying vec3 vLocalPos;
      varying vec2 vUv;

      void main() {
        vec3 N = normalize(vViewNormal);
        vec3 V = normalize(vViewPos);
        float dotNV = clamp(dot(N, V), 0.0, 1.0);

        vec3 keyDir = normalize(vec3(0.55 + uPointer.x * 1.1, 0.75 - uPointer.y * 1.1, 0.65));
        vec3 rimDir = normalize(vec3(-0.7, 0.25, 0.45));
        float keyDiff = max(dot(N, keyDir), 0.0);
        float rimDiff = max(dot(N, rimDir), 0.0);
        vec3 H = normalize(keyDir + V);
        float fresnel = pow(max(1.0 - dotNV, 0.0001), 2.8);

        if (uMaterial < 0.5) {
          // Refractive tinted glass: dark translucent core + crisp sky-blue Fresnel rim + specular glint
          float spec = pow(max(dot(N, H), 0.0001), 72.0);
          vec3 core = mix(vec3(0.03, 0.09, 0.18), uColor * 0.48, keyDiff * 0.7 + 0.15);
          vec3 glass = core + uColor * fresnel * 0.85 + vec3(0.95) * spec * 0.9;
          gl_FragColor = vec4(clamp(glass, 0.0, 1.0), 0.76 + fresnel * 0.22);
        } else if (uMaterial < 1.5) {
          // Brushed anisotropic metallic
          float brush = 0.88 + 0.12 * sin(vLocalPos.y * 28.0);
          float spec = pow(max(dot(N, H), 0.0001), 48.0);
          vec3 base = mix(vec3(0.08, 0.1, 0.14), uColor * 0.62, keyDiff) * brush;
          vec3 metallic = base + vec3(0.92, 0.95, 1.0) * spec * 0.85 + vec3(0.35, 0.45, 0.6) * rimDiff * 0.4;
          gl_FragColor = vec4(clamp(metallic, 0.0, 1.0), 1.0);
        } else {
          // Glossy ferrofluid liquid
          float shine = pow(max(dot(N, H), 0.0001), 64.0);
          float wave = 0.5 + 0.5 * sin(vLocalPos.x * 5.0 + vLocalPos.y * 4.0 + uTime * 2.0);
          vec3 base = mix(vec3(0.06, 0.03, 0.04), uColor * 0.75, keyDiff * 0.6 + wave * 0.4);
          vec3 liquid = base + uColor * fresnel * 0.7 + vec3(1.0, 0.92, 0.85) * shine * 0.9;
          gl_FragColor = vec4(clamp(liquid, 0.0, 1.0), 0.98);
        }
      }
    `;

    // <----3D-DESIGN OF YOUR CHOICE----->
    const mat = new THREE.ShaderMaterial({
      uniforms,
      vertexShader,
      fragmentShader,
      transparent: true,
    });

    // <----3D-DESIGN OF YOUR CHOICE----->
    const mesh = new THREE.Mesh(geo, mat);
    scene.add(mesh);

    const startTime = performance.now();

    const updateData = (t: number) => {
      for (let i = 0; i < size * size * 4; i += 4) {
        const x = (i / 4) % size;
        const y = Math.floor(i / 4 / size);
        const v = 0.5 + 0.5 * Math.sin(t + x * 0.7 + y * 0.5) * Math.cos(t * 0.6 + x * 0.3);
        data[i] = Math.floor(v * 255);
        data[i + 1] = Math.floor((0.4 + 0.3 * Math.sin(t * 1.3 + y)) * 255);
        data[i + 2] = 140;
        data[i + 3] = 255;
      }
      dataTexture.needsUpdate = true;
    };

    const resize = () => {
      if (disposed) return;
      const r = container.getBoundingClientRect();
      const nw = Math.max(1, r.width);
      const nh = Math.max(1, r.height);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh, false);
    };
    window.addEventListener('resize', resize);

    const targetColor = new THREE.Color();
    const loop = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const t = (performance.now() - startTime) * 0.001;
      const styleCfg = MATERIAL_STYLES[materialRef.current];
      const pt = pointerTargetRef.current;
      const sp = smoothPointerRef.current;
      const tx = pt.active ? pt.x : 0.5;
      const ty = pt.active ? pt.y : 0.5;
      sp.x += (tx - sp.x) * 0.08;
      sp.y += (ty - sp.y) * 0.08;
      const px = reducedRef.current ? 0 : sp.x - 0.5;
      const py = reducedRef.current ? 0 : sp.y - 0.5;

      if (!reducedRef.current) {
        mesh.rotation.x = t * 0.22 + py * 0.65;
        mesh.rotation.y = t * 0.36 + px * 0.85;
      }

      uniforms.uTime.value = reducedRef.current ? 1.0 : t;
      uniforms.uMaterial.value = styleCfg.idx;
      uniforms.uPointer.value.set(px, py);
      targetColor.setHex(styleCfg.color);
      uniforms.uColor.value.lerp(targetColor, 0.1);
      camera.position.x = px * 0.45;
      camera.position.y = -py * 0.35;
      camera.lookAt(0, 0, 0);

      updateData(t);
      renderer.render(scene, camera);

      if (!reducedRef.current) {
        animRef.current = requestAnimationFrame(loop);
      }
    };

    loop();

    return () => {
      disposed = true;
      cancelAnimationFrame(animRef.current);
      window.removeEventListener('resize', resize);
      geo.dispose();
      mat.dispose();
      dataTexture.dispose();
      renderer.dispose();
    };
  }, [status, reducedMotion]);

  const activeStyle = MATERIAL_STYLES[material];

  const updatePointer = (el: HTMLElement, clientX: number, clientY: number) => {
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    pointerTargetRef.current.x = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    pointerTargetRef.current.y = Math.min(1, Math.max(0, (clientY - rect.top) / rect.height));
    pointerTargetRef.current.active = true;
  };
  const resetPointer = () => {
    pointerTargetRef.current.active = false;
  };

  return (
    <section
      className={`relative w-full min-h-[640px] flex flex-col items-center justify-between rounded-2xl border border-white/12 bg-[#050811] p-8 md:p-12 text-center overflow-hidden ${className || ''}`}
      onPointerMove={(e) => updatePointer(e.currentTarget, e.clientX, e.clientY)}
      onMouseMove={(e) => updatePointer(e.currentTarget, e.clientX, e.clientY)}
      onPointerLeave={resetPointer}
      onMouseLeave={resetPointer}
      onKeyDown={handleKeyDown}
      tabIndex={-1}
      role="region"
      aria-label={`Data visualisation showing ${activeStyle.label} material treatment`}
    >
      <div className="relative z-10 w-full flex items-center justify-between text-[11px] font-mono tracking-[0.25em] uppercase text-[#cbd5e1]/70">
        <span>MATERIAL SHADER · 3D</span>
        <span style={{ color: activeStyle.accent }}>{activeStyle.label}</span>
      </div>

      {/* Aspect-locked 3D stage so sphere never distorts */}
      <div
        ref={stageRef}
        className="relative z-10 w-full max-w-[440px] h-[360px] flex items-center justify-center my-4"
      >
        {status === 'loading' ? (
          <p className="text-xs font-mono text-[#cbd5e1] animate-pulse">Loading visualisation…</p>
        ) : status === 'empty' ? (
          <p className="text-xs font-mono text-[#94a3b8]">— no data —</p>
        ) : status === 'error' ? (
          <p className="text-xs font-mono text-rose-400">Visualisation error</p>
        ) : (
          <canvas ref={canvasRef} className="block w-full h-full" aria-hidden="true" />
        )}
      </div>

      <div className="relative z-10 flex flex-col items-center gap-3">
        <p className="text-[11px] font-mono tracking-[0.28em] text-[#cbd5e1] uppercase">
          Material treatment
        </p>
        <div className="flex gap-2" role="radiogroup" aria-label="Material selector">
          {(['glass', 'metallic', 'liquid'] as const).map((m, idx) => {
            const selected = material === m;
            return (
              <button
                key={m}
                type="button"
                role="radio"
                aria-checked={selected}
                aria-label={MATERIAL_STYLES[m].label}
                onClick={() => selectMaterial(m)}
                className={`px-3.5 h-8 rounded-full border text-[11px] font-mono font-semibold tracking-wider uppercase transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                  selected
                    ? 'bg-[#f8fafc] text-[#050811] border-[#f8fafc]'
                    : 'bg-white/[0.06] text-[#cbd5e1] border-white/20 hover:border-white/50 hover:text-white'
                }`}
              >
                {idx + 1} · {MATERIAL_STYLES[m].label}
              </button>
            );
          })}
        </div>
        <p className="text-xs text-[#94a3b8] tracking-wide">
          {activeStyle.desc} · press 1/2/3
        </p>
      </div>
    </section>
  );
}
