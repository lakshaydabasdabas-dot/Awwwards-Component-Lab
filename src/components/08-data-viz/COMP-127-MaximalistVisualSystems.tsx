/// <reference types="vite/client" />
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

/**
 * COMP-127 — Maximalist Visual Systems
 * Palette: Botanical Deep Green (#0B1712 / #8FD694) + Mineral + Swiss palettes
 * A lush, ornate data-visualization world: volumetric depth layers, GLSL displacement
 * fluid-field, metallic sphere cluster, orbital rings, and a layered Canvas 2D radar grid.
 * Mounts instantly at frame 0 — zero props required.
 */

interface COMP127Props {
  className?: string;
  palette?: 'botanical' | 'mineral' | 'swiss';
}

type PaletteKey = 'botanical' | 'mineral' | 'swiss';

// <----INSERT YOUR CHART DATA----->
const WORLDS: Record<PaletteKey, { bg: string; ink: string; accent: string; glow: string; cardBg: string; border: string; fieldA: string; fieldB: string }> = {
  botanical: {
    bg: '#0B1712',
    ink: '#E8EFEA',
    accent: '#8FD694',
    glow: '#3E8E5A',
    cardBg: 'rgba(11, 23, 18, 0.72)',
    border: 'rgba(143, 214, 148, 0.28)',
    fieldA: '#0b1712',
    fieldB: '#1b4d3e',
  },
  mineral: {
    bg: '#EAE8E3',
    ink: '#141413',
    accent: '#C85A32',
    glow: '#8B4A3A',
    cardBg: 'rgba(234, 232, 227, 0.78)',
    border: 'rgba(200, 90, 50, 0.35)',
    fieldA: '#d9d3c7',
    fieldB: '#c85a32',
  },
  swiss: {
    bg: '#F5F3EE',
    ink: '#111111',
    accent: '#FF3B00',
    glow: '#FF8C40',
    cardBg: 'rgba(245, 243, 238, 0.82)',
    border: 'rgba(17, 17, 17, 0.28)',
    fieldA: '#ece8df',
    fieldB: '#ff3b00',
  },
};

// <----INSERT YOUR CHART DATA----->
const METRICS = [
  { label: 'METRIC 1', value: '8.4', channel: 'Orbital Resonance' },
  { label: 'METRIC 2', value: '42', channel: 'Active Nodes' },
  { label: 'METRIC 3', value: '0.91', channel: 'Field Coherence' },
  { label: 'METRIC 4', value: '210', channel: 'Flux Bandwidth' },
];

// <----INSERT YOUR CHART DATA----->
export function COMP_127_MaximalistVisualSystems({
  className = '',
  palette = 'botanical',
}: COMP127Props = {}): React.ReactElement {
  const rootRef = useRef<HTMLDivElement>(null);
  const radarCanvasRef = useRef<HTMLCanvasElement>(null);
  const pointerTargetRef = useRef({ x: 0.5, y: 0.5, active: false });
  const smoothPointerRef = useRef({ x: 0.5, y: 0.5 });
  const [activePalette, setActivePalette] = useState<PaletteKey>(palette);

  const handlePointerMove = useCallback((e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    pointerTargetRef.current.x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    pointerTargetRef.current.y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    pointerTargetRef.current.active = true;
  }, []);

  const handlePointerLeave = useCallback(() => {
    pointerTargetRef.current.active = false;
  }, []);
  const [selectedMetric, setSelectedMetric] = useState(0);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setActivePalette(palette);
  }, [palette]);

  const colors = useMemo(() => WORLDS[activePalette] ?? WORLDS.botanical, [activePalette]);
  const stateRef = useRef({ colors, selectedMetric });
  useEffect(() => {
    stateRef.current.colors = colors;
    stateRef.current.selectedMetric = selectedMetric;
  }, [colors, selectedMetric]);

  // Three.js WebGL world (single persistent renderer; palette updates via refs)
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const w0 = Math.max(1, root.clientWidth);
    const h0 = Math.max(1, root.clientHeight);
    const camera = new THREE.PerspectiveCamera(45, w0 / h0, 0.1, 100);
    camera.position.set(0, 2.3, 6.4);
    camera.lookAt(0, 0, 0);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      setReady(true);
      return;
    }

    renderer.setSize(w0, h0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.ReinhardToneMapping;
    root.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.rotateSpeed = 0.55;
    controls.enableZoom = false;

    const ambient = new THREE.AmbientLight(0xffffff, 0.45);
    scene.add(ambient);

    const dirLight = new THREE.DirectionalLight(0xffffff, 0.65);
    dirLight.position.set(3, 6, 4);
    scene.add(dirLight);

    const accentLight = new THREE.PointLight(stateRef.current.colors.accent, 1.8, 22);
    accentLight.position.set(-3, 2, -3);
    scene.add(accentLight);

    const displacementVertex = `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying float vElev;
      uniform float uTime;
      uniform float uDisplace;

      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(in vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), f.x),
                   mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
      }

      void main() {
        vUv = uv;
        vec3 pos = position;
        float n = noise(position.xy * 1.8 + uTime * 0.35)
                + noise(position.xy * 4.1 - uTime * 0.5) * 0.5;
        pos.z += n * uDisplace;
        float dx = (noise(position.xy * 1.8 + vec2(0.05, 0.0) + uTime * 0.35) - noise(position.xy * 1.8 - vec2(0.05, 0.0) + uTime * 0.35)) * uDisplace;
        float dy = (noise(position.xy * 1.8 + vec2(0.0, 0.05) + uTime * 0.35) - noise(position.xy * 1.8 - vec2(0.0, 0.05) + uTime * 0.35)) * uDisplace;
        vNormal = normalize(vec3(-dx * 10.0, -dy * 10.0, 1.0));
        vElev = clamp(n / 1.5, 0.0, 1.0);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `;

    const displacementFragment = `
      varying vec3 vNormal;
      varying float vElev;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      uniform vec3 uGlow;

      void main() {
        vec3 base = mix(uColorA, uColorB, vElev);
        vec3 light = normalize(vec3(0.55, 0.8, 0.6));
        float diff = max(dot(vNormal, light), 0.15);
        vec3 col = base * diff + uGlow * vElev * 0.45;
        gl_FragColor = vec4(col, 0.72);
      }
    `;

    // <----3D-DESIGN OF YOUR CHOICE----->
    const planeGeo = new THREE.PlaneGeometry(10, 10, 96, 96);
    const planeMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uDisplace: { value: 0.6 },
        uColorA: { value: new THREE.Color(stateRef.current.colors.fieldA) },
        uColorB: { value: new THREE.Color(stateRef.current.colors.fieldB) },
        uGlow: { value: new THREE.Color(stateRef.current.colors.glow) },
      },
      vertexShader: displacementVertex,
      fragmentShader: displacementFragment,
      transparent: true,
      side: THREE.DoubleSide,
    });
    // <----3D-DESIGN OF YOUR CHOICE----->
    const field = new THREE.Mesh(planeGeo, planeMat);
    field.rotation.x = -0.95;
    field.position.y = -1.75;
    scene.add(field);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const sphereGeo = new THREE.SphereGeometry(0.45, 32, 32);
    const spheres: THREE.Mesh[] = [];
    for (let i = 0; i < 8; i++) {
      const mat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(stateRef.current.colors.ink),
        metalness: 0.72,
        roughness: 0.38,
        emissive: new THREE.Color(stateRef.current.colors.accent),
        emissiveIntensity: 0.22,
      });
      // <----3D-DESIGN OF YOUR CHOICE----->
      const sphere = new THREE.Mesh(sphereGeo, mat);
      const angle = (i / 8) * Math.PI * 2;
      sphere.position.set(Math.cos(angle) * 2.5, (i % 3) * 0.7 - 0.6, Math.sin(angle) * 2.1);
      sphere.scale.setScalar(0.75 + (i % 3) * 0.3);
      sphere.userData = {
        basePos: sphere.position.clone(),
        speed: 0.45 + i * 0.12,
        phase: i * 0.8,
      };
      scene.add(sphere);
      spheres.push(sphere);
    }

    const rings: THREE.Mesh[] = [];
    for (let i = 0; i < 5; i++) {
      const radius = 1.2 + i * 0.82;
      // <----3D-DESIGN OF YOUR CHOICE----->
      const geo = new THREE.RingGeometry(radius - 0.035, radius + 0.035, 72);
      const mat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(stateRef.current.colors.accent),
        transparent: true,
        opacity: 0.2 + i * 0.06,
        side: THREE.DoubleSide,
      });
      const ring = new THREE.Mesh(geo, mat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = -1.55;
      ring.userData = { baseY: -1.55, speed: 0.35 + i * 0.1, phase: i * 0.9 };
      scene.add(ring);
      rings.push(ring);
    }

    const syncSize = () => {
      const w = Math.max(1, root.clientWidth);
      const h = Math.max(1, root.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(syncSize) : null;
    ro?.observe(root);
    window.addEventListener('resize', syncSize);

    let disposed = false;
    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const t = prefersReduced ? 0.5 : clock.getElapsedTime();
      const { colors: curColors, selectedMetric: activeIdx } = stateRef.current;

      planeMat.uniforms.uTime.value = t;
      planeMat.uniforms.uDisplace.value = 0.45 + activeIdx * 0.12;
      planeMat.uniforms.uColorA.value.set(curColors.fieldA);
      planeMat.uniforms.uColorB.value.set(curColors.fieldB);
      planeMat.uniforms.uGlow.value.set(curColors.glow);
      accentLight.color.set(curColors.accent);

      spheres.forEach((s, i) => {
        const d = s.userData as { basePos: THREE.Vector3; speed: number; phase: number };
        s.position.y = d.basePos.y + Math.sin(t * d.speed + d.phase) * 0.45;
        s.rotation.x += 0.008;
        s.rotation.y += 0.01;
        const m = s.material as THREE.MeshStandardMaterial;
        m.color.set(curColors.ink);
        m.emissive.set(curColors.accent);
        m.emissiveIntensity = i % 4 === activeIdx ? 0.65 : 0.2;
      });

      rings.forEach((r, i) => {
        const d = r.userData as { baseY: number; speed: number; phase: number };
        r.position.y = d.baseY + Math.sin(t * d.speed + d.phase) * 0.12;
        r.rotation.z += 0.005 * (i + 1);
        const rm = r.material as THREE.MeshBasicMaterial;
        rm.color.set(curColors.accent);
        rm.opacity = i === activeIdx ? 0.65 : 0.2 + i * 0.04;
      });

      const ptr = pointerTargetRef.current;
      const sm = smoothPointerRef.current;
      const tx = ptr.active && !prefersReduced ? ptr.x : 0.5;
      const ty = ptr.active && !prefersReduced ? ptr.y : 0.5;
      const lerp = prefersReduced ? 1 : 0.08;
      sm.x += (tx - sm.x) * lerp;
      sm.y += (ty - sm.y) * lerp;
      const ox = sm.x - 0.5;
      const oy = sm.y - 0.5;

      scene.rotation.y = ox * 0.25;
      scene.rotation.x = oy * 0.14;

      accentLight.position.x = Math.sin(t * 0.7) * 4 + ox * 3.5;
      accentLight.position.z = Math.cos(t * 0.5) * 4 + oy * 3.5;

      controls.update();
      renderer.render(scene, camera);
      if (!prefersReduced) {
        rafId = requestAnimationFrame(animate);
      }
    };
    animate();
    setReady(true);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener('resize', syncSize);
      controls.dispose();
      planeGeo.dispose();
      planeMat.dispose();
      sphereGeo.dispose();
      spheres.forEach((s) => (s.material as THREE.Material).dispose());
      rings.forEach((r) => {
        r.geometry.dispose();
        (r.material as THREE.Material).dispose();
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  // Ornamental Canvas 2D Radar Overlay
  useEffect(() => {
    const canvas = radarCanvasRef.current;
    const root = rootRef.current;
    if (!canvas || !root) return;
    // <----INSERT YOUR CHART DATA----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let w = Math.max(1, root.clientWidth);
    let h = Math.max(1, root.clientHeight);
    const sync = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = Math.max(1, root.clientWidth);
      h = Math.max(1, root.clientHeight);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    sync();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(sync) : null;
    ro?.observe(root);

    let disposed = false;
    let rafId = 0;
    const start = performance.now();
    let radarPx = 0.5;
    let radarPy = 0.5;

    const drawRadar = () => {
      if (disposed) return;
      const t = prefersReduced ? 0 : (performance.now() - start) / 1000;
      const { colors: cur } = stateRef.current;
      const ptr = pointerTargetRef.current;
      const tx = ptr.active && !prefersReduced ? ptr.x : 0.5;
      const ty = ptr.active && !prefersReduced ? ptr.y : 0.5;
      const lerp = prefersReduced ? 1 : 0.08;
      radarPx += (tx - radarPx) * lerp;
      radarPy += (ty - radarPy) * lerp;
      const ox = radarPx - 0.5;
      const oy = radarPy - 0.5;

      ctx.clearRect(0, 0, w, h);

      const cx = w * 0.5 + ox * 24;
      const cy = h * 0.52 + oy * 18;
      const maxR = Math.min(w, h) * 0.42;

      ctx.strokeStyle = cur.accent;
      ctx.globalAlpha = 0.18;
      ctx.lineWidth = 1;
      for (let i = 1; i <= 3; i++) {
        ctx.beginPath();
        ctx.arc(cx, cy, (maxR / 3) * i, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Rotating sweep crosshair
      const sweep = t * 0.35 + ox * 0.6;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(sweep) * maxR, cy + Math.sin(sweep) * maxR);
      ctx.lineTo(cx - Math.cos(sweep) * maxR, cy - Math.sin(sweep) * maxR);
      ctx.stroke();

      ctx.globalAlpha = 1;
      if (!prefersReduced) {
        rafId = requestAnimationFrame(drawRadar);
      }
    };
    drawRadar();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro?.disconnect();
    };
  }, []);

  return (
    <section
      onPointerMove={handlePointerMove}
      onMouseMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onMouseLeave={handlePointerLeave}
      className={`relative min-h-[700px] w-full overflow-hidden rounded-3xl flex flex-col justify-between ${className}`}
      style={{
        backgroundColor: colors.bg,
        color: colors.ink,
        border: `1px solid ${colors.border}`,
      }}
      role="region"
      aria-label="Maximalist visual system — interactive 3D data field"
      data-preview-ready={ready ? 'true' : 'false'}
    >
      <canvas
        ref={radarCanvasRef}
        className="absolute inset-0 w-full h-full z-0"
        aria-hidden="true"
      />
      <div ref={rootRef} className="absolute inset-0 w-full h-full z-[1]" />

      {/* Top Palette Switcher */}
      <div className="relative z-10 px-6 md:px-12 pt-8 flex flex-wrap items-center justify-between gap-4 pointer-events-none">
        <span
          className="font-mono text-[11px] font-bold uppercase tracking-[0.22em] pointer-events-auto"
          style={{ color: colors.accent }}
        >
          ORNATE TELEMETRY // DRAG TO ORBIT
        </span>
        <div className="flex items-center gap-2 pointer-events-auto" role="group" aria-label="Color world selector">
          {(['botanical', 'mineral', 'swiss'] as const).map((key) => {
            const active = activePalette === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setActivePalette(key)}
                aria-pressed={active}
                className="px-3.5 py-1 rounded-full font-mono text-[11px] font-bold uppercase tracking-wider cursor-pointer transition-all"
                style={{
                  backgroundColor: active ? colors.accent : colors.cardBg,
                  color: active ? colors.bg : colors.ink,
                  border: `1px solid ${colors.border}`,
                }}
              >
                {key}
              </button>
            );
          })}
        </div>
      </div>

      <div className="relative z-10 px-6 md:px-12 py-10 max-w-6xl mx-auto w-full pointer-events-none">
        <div className="flex flex-col lg:flex-row gap-10 items-start lg:items-center">
          <div className="lg:w-5/12">
            <h2
              className="text-[clamp(2rem,4.5vw,3.6rem)] font-black tracking-tighter italic leading-[0.98] mb-5"
              style={{ color: colors.accent }}
            >
              Maximalist<br />
              Visual<br />
              Systems
            </h2>
            <p className="text-[clamp(0.95rem,1.15vw,1.1rem)] leading-relaxed opacity-90 max-w-md">
              Layered GLSL displacement terrain, metallic sphere clusters, architectural ring systems, and an
              orbital radar grid. Select a metric card to pulse its corresponding ring layer.
            </p>
          </div>
          <div className="lg:w-7/12 grid grid-cols-2 gap-4 w-full pointer-events-auto">
            {METRICS.map((item, i) => {
              const selected = selectedMetric === i;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => setSelectedMetric(i)}
                  aria-pressed={selected}
                  className="text-left rounded-2xl p-5 backdrop-blur-md transition-all cursor-pointer"
                  style={{
                    backgroundColor: colors.cardBg,
                    border: `1.5px solid ${selected ? colors.accent : colors.border}`,
                    boxShadow: selected ? `0 0 28px -8px ${colors.accent}` : 'none',
                  }}
                >
                  <div className="flex items-center justify-between mb-3">
                    <span
                      className="w-3 h-3 rounded-full inline-block"
                      style={{ backgroundColor: colors.accent }}
                      aria-hidden="true"
                    />
                    <span className="font-mono text-[10px] uppercase tracking-widest opacity-70">
                      RING 0{i + 1}
                    </span>
                  </div>
                  <div className="text-xs font-bold tracking-wider uppercase opacity-75 mb-1">
                    {item.label}
                  </div>
                  <div className="text-[clamp(1.6rem,3vw,2.35rem)] font-black tabular-nums" style={{ color: colors.ink }}>
                    {item.value}
                  </div>
                  <p className="text-xs opacity-70 mt-1.5">{item.channel}</p>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="relative z-10 px-6 md:px-12 pb-6 flex justify-between items-center text-xs font-mono tracking-widest opacity-70 pointer-events-none">
        <span>COMP-127 • MAXIMALIST VISUAL SYSTEMS</span>
        <span>WORLD: {activePalette.toUpperCase()}</span>
      </div>
    </section>
  );
}

export default COMP_127_MaximalistVisualSystems;
