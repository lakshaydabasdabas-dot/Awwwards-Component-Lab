import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const VERTEX_SHADER = `
varying vec3 vNormal;
varying vec3 vPosition;
varying vec2 vUv;
uniform float uTime;
uniform float uDisplace;
void main() {
  vNormal = normalMatrix * normal;
  vPosition = position;
  vUv = uv;
  float disp = sin(position.x * 2.2 + uTime) * cos(position.y * 2.1 + uTime * 0.8) * 0.16;
  disp += sin(position.y * 3.1 + uTime * 0.5) * 0.08;
  vec3 p = position + normal * disp * uDisplace;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}
`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const FRAGMENT_SHADER = `
varying vec3 vNormal;
varying vec3 vPosition;
varying vec2 vUv;
uniform float uTime;
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform vec3 uRim;
uniform sampler2D uGrain;
void main() {
  vec3 N = normalize(vNormal);
  vec3 V = normalize(vec3(0.0, 0.0, 1.8));
  float fresnel = pow(1.0 - max(abs(dot(N, V)), 0.0), 2.1);
  float irid = sin(uTime * 2.1 + vPosition.x * 1.4 + vPosition.y * 1.1) * 0.5 + 0.5;
  vec3 base = mix(uColorA, uColorB, 0.25 + irid * 0.45 + fresnel * 0.4);
  base += uRim * pow(fresnel, 1.4) * 0.85;

  float edgeX = step(vUv.x, 0.022) + step(0.978, vUv.x);
  float edgeY = step(vUv.y, 0.018) + step(0.982, vUv.y);
  base = mix(base, uRim, clamp(edgeX + edgeY, 0.0, 1.0) * 0.65);

  vec4 grain = texture2D(uGrain, vUv * 2.2 + uTime * 0.05);
  float noise = (grain.r * 2.0 - 1.0) * 0.04;
  gl_FragColor = vec4(base + vec3(noise), 0.92);
}
`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const METABALL_VERTEX = `
varying vec3 vNormal;
varying vec3 vPos;
uniform float uTime;
uniform float uEnergy;
void main() {
  vec3 p = position;
  float lobe1 = sin(p.x * 2.8 + uTime * 1.7) * cos(p.y * 2.5 - uTime * 1.3);
  float lobe2 = sin(p.z * 3.1 - uTime * 1.4) * cos(p.x * 2.2 + uTime);
  float disp = (lobe1 * 0.55 + lobe2 * 0.45) * 0.22 * uEnergy;
  vec3 displaced = p + normal * disp;
  vPos = displaced;
  vec3 perturbedNormal = normalize(normal + vec3(lobe1, lobe2, lobe1 - lobe2) * 0.35 * uEnergy);
  vNormal = normalize(normalMatrix * perturbedNormal);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
}
`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const METABALL_FRAGMENT = `
varying vec3 vNormal;
varying vec3 vPos;
uniform float uTime;
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform vec3 uHighlight;
void main() {
  vec3 N = normalize(vNormal);
  vec3 V = vec3(0.0, 0.0, 1.0);
  float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.4);
  float spec = pow(max(dot(N, normalize(vec3(0.5, 0.7, 0.9))), 0.0), 14.0);
  float band = sin(vPos.y * 4.0 + uTime * 2.0) * 0.5 + 0.5;
  vec3 col = mix(uColorA, uColorB, band * 0.55 + fresnel * 0.45);
  col += uHighlight * (fresnel * 0.55 + spec * 0.5);
  float alpha = 0.28 + fresnel * 0.65 + spec * 0.25;
  gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.92));
}
`;

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
const DEPTH_PRESETS = [
  {
    code: '01',
    label: 'Core',
    z: 10.8,
    energy: 0.95,
    scrollTarget: 0,
    subtitle: 'Volumetric GLSL core framed inside the ten-card iridescent Fresnel ring.',
  },
  {
    code: '02',
    label: 'Orbit',
    z: 12.6,
    energy: 1.45,
    scrollTarget: 0.5,
    subtitle: 'Elevated orbital arc with heightened metaball shear and ring tilt.',
  },
  {
    code: '03',
    label: 'Field',
    z: 6.4,
    energy: 1.75,
    scrollTarget: 1,
    subtitle: 'Interior axial dive past displaced Fresnel planes into core flux.',
  },
];

function findScrollContainer(el: HTMLElement | null): HTMLElement | null {
  if (!el) return null;
  const stage = el.closest<HTMLElement>('[data-showcase-scroll-stage="true"]');
  if (stage) return stage;
  let cur: HTMLElement | null = el.parentElement;
  while (cur && cur !== document.body && cur !== document.documentElement) {
    const oy = window.getComputedStyle(cur).overflowY;
    if ((oy === 'auto' || oy === 'scroll' || oy === 'overlay') && cur.scrollHeight > cur.clientHeight + 4) {
      return cur;
    }
    cur = cur.parentElement;
  }
  return null;
}

function readScrollProgress(outer: HTMLElement, scroller: HTMLElement | null): { progress: number; scrollable: boolean } {
  const outerRect = outer.getBoundingClientRect();
  if (scroller) {
    const maxScroll = scroller.scrollHeight - scroller.clientHeight;
    if (maxScroll > 4) {
      if (scroller.scrollHeight <= outerRect.height + 260) {
        return { progress: Math.min(1, Math.max(0, scroller.scrollTop / maxScroll)), scrollable: true };
      }
      const scrollerRect = scroller.getBoundingClientRect();
      const travel = Math.max(1, outerRect.height - scrollerRect.height);
      return { progress: Math.min(1, Math.max(0, (scrollerRect.top - outerRect.top) / travel)), scrollable: true };
    }
  }
  const doc = document.scrollingElement || document.documentElement;
  const vh = window.innerHeight || 720;
  const maxDoc = doc.scrollHeight - vh;
  if (maxDoc > 4) {
    if (doc.scrollHeight <= outerRect.height + 260) {
      return { progress: Math.min(1, Math.max(0, (window.scrollY || doc.scrollTop) / maxDoc)), scrollable: true };
    }
    const travel = Math.max(1, outerRect.height - vh);
    return { progress: Math.min(1, Math.max(0, -outerRect.top / travel)), scrollable: true };
  }
  return { progress: 0, scrollable: false };
}

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
export function COMP_090_Spatial3D({
  className = '',
}: { className?: string } = {}): React.ReactElement {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const outerRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number>(0);
  const pointerRef = useRef({ x: 0, y: 0 });
  const targetProgressRef = useRef(0);
  const progressRef = useRef(0);
  const wheelVelRef = useRef(0);
  const lastPctRef = useRef(0);
  const presetIdxRef = useRef(0);
  const reducedRef = useRef(false);

  const [presetIdx, setPresetIdx] = useState(0);
  const [progressPct, setProgressPct] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    presetIdxRef.current = presetIdx;
  }, [presetIdx]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mql.matches);
    reducedRef.current = mql.matches;
    const onChange = () => {
      setReducedMotion(mql.matches);
      reducedRef.current = mql.matches;
    };
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  const scrollToProgress = useCallback((target: number, instant = false) => {
    const clamped = Math.min(1, Math.max(0, target));
    const outer = outerRef.current;
    const behavior: ScrollBehavior = instant || reducedRef.current ? 'auto' : 'smooth';
    if (outer) {
      const scroller = findScrollContainer(outer);
      if (scroller) {
        const maxScroll = scroller.scrollHeight - scroller.clientHeight;
        if (maxScroll > 4) {
          const outerRect = outer.getBoundingClientRect();
          const top =
            scroller.scrollHeight <= outerRect.height + 260
              ? clamped * maxScroll
              : scroller.scrollTop +
                (outerRect.top - scroller.getBoundingClientRect().top) +
                clamped * Math.max(1, outerRect.height - scroller.clientHeight);
          scroller.scrollTo({ top, behavior });
          return;
        }
      }
      const doc = document.scrollingElement || document.documentElement;
      const vh = window.innerHeight || 720;
      const maxDoc = doc.scrollHeight - vh;
      if (maxDoc > 4) {
        const outerRect = outer.getBoundingClientRect();
        const top =
          doc.scrollHeight <= outerRect.height + 260
            ? clamped * maxDoc
            : (window.scrollY || doc.scrollTop) + outerRect.top + clamped * Math.max(1, outerRect.height - vh);
        window.scrollTo({ top, behavior });
        return;
      }
    }
    targetProgressRef.current = clamped;
    const pct = Math.round(clamped * 100);
    if (pct !== lastPctRef.current) {
      lastPctRef.current = pct;
      setProgressPct(pct);
    }
  }, []);

  const handlePointerMove = useCallback((event: PointerEvent) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    pointerRef.current = {
      x: ((event.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 1.8,
      y: ((event.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 1.8,
    };
  }, []);

  const handlePointerLeave = useCallback(() => {
    pointerRef.current = { x: 0, y: 0 };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const outer = outerRef.current;
    const stage = stageRef.current;
    if (!canvas || !outer || !stage) return undefined;

    let disposed = false;
    stage.addEventListener('pointermove', handlePointerMove);
    stage.addEventListener('pointerleave', handlePointerLeave);

    const w0 = Math.max(1, stage.clientWidth);
    const h0 = Math.max(1, stage.clientHeight);
    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x06070a);
    scene.fog = new THREE.FogExp2(0x06070a, 0.025);

    const camera = new THREE.PerspectiveCamera(45, w0 / h0, 0.1, 200);
    camera.position.set(0, 0, DEPTH_PRESETS[0].z);

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(w0, h0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    // Grain texture
    const grainSize = 256;
    const grainCanvas = document.createElement('canvas');
    grainCanvas.width = grainSize;
    grainCanvas.height = grainSize;
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const grainCtx = grainCanvas.getContext('2d');
    if (grainCtx) {
      const imgData = grainCtx.createImageData(grainSize, grainSize);
      for (let i = 0; i < imgData.data.length; i += 4) {
        const v = Math.random() * 255;
        imgData.data[i] = v;
        imgData.data[i + 1] = v;
        imgData.data[i + 2] = v;
        imgData.data[i + 3] = 255;
      }
      grainCtx.putImageData(imgData, 0, 0);
    }
    const grainTexture = new THREE.CanvasTexture(grainCanvas);
    grainTexture.wrapS = THREE.RepeatWrapping;
    grainTexture.wrapT = THREE.RepeatWrapping;

    // <----INSERT YOUR CARD DESIGN----->
    const cardMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uDisplace: { value: 0.7 },
        uColorA: { value: new THREE.Color(0x111026) },
        uColorB: { value: new THREE.Color(0x5b4bc4) },
        uRim: { value: new THREE.Color(0xa78bfa) },
        uGrain: { value: grainTexture },
      },
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      transparent: true,
      side: THREE.DoubleSide,
    });

    // <----INSERT YOUR CARD DESIGN----->
    const cardGeometry = new THREE.PlaneGeometry(1.75, 2.35, 28, 36);
    const cardGroup = new THREE.Group();
    const radius = 6.2;
    const cardCount = 10;

    for (let i = 0; i < cardCount; i++) {
      const theta = (i / cardCount) * Math.PI * 2;
      const phi = Math.sin(i * 1.9) * 0.45;
      const x = Math.cos(theta) * radius * Math.cos(phi);
      const z = Math.sin(theta) * radius * Math.cos(phi);
      const y = Math.sin(theta * 2.0) * 1.8 + phi * 2.1;

      // <----INSERT YOUR CARD DESIGN----->
      const mesh = new THREE.Mesh(cardGeometry, cardMaterial);
      mesh.position.set(x, y, z);
      mesh.lookAt(0, 0, 0);
      mesh.rotation.z += Math.sin(i * 2.3) * 0.22;
      mesh.userData = { baseX: x, baseY: y, baseZ: z, baseRotZ: mesh.rotation.z };
      cardGroup.add(mesh);
    }
    scene.add(cardGroup);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const metaballGeometry = new THREE.IcosahedronGeometry(1.45, 5);
    const metaballMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uEnergy: { value: 1.0 },
        uColorA: { value: new THREE.Color(0x4c1d95) },
        uColorB: { value: new THREE.Color(0x8b5cf6) },
        uHighlight: { value: new THREE.Color(0xe9d5ff) },
      },
      vertexShader: METABALL_VERTEX,
      fragmentShader: METABALL_FRAGMENT,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    // <----3D-DESIGN OF YOUR CHOICE----->
    const metaball = new THREE.Mesh(metaballGeometry, metaballMaterial);
    scene.add(metaball);

    const scroller = findScrollContainer(outer);

    const applyProgress = (next: number) => {
      const clamped = Math.min(1, Math.max(0, next));
      targetProgressRef.current = clamped;
      const pct = Math.round(clamped * 100);
      if (pct !== lastPctRef.current) {
        lastPctRef.current = pct;
        setProgressPct(pct);
      }
      const nextIdx = clamped < 0.34 ? 0 : clamped < 0.72 ? 1 : 2;
      if (nextIdx !== presetIdxRef.current) {
        presetIdxRef.current = nextIdx;
        setPresetIdx(nextIdx);
      }
    };

    const onScroll = () => {
      if (disposed) return;
      const { progress, scrollable } = readScrollProgress(outer, scroller ?? findScrollContainer(outer));
      if (scrollable) applyProgress(progress);
    };

    const onWheel = (e: WheelEvent) => {
      if (disposed || Math.abs(e.deltaY) < 0.01) return;
      const impulse = (Math.sign(e.deltaY) * Math.min(Math.abs(e.deltaY), 160)) / 420;
      wheelVelRef.current = Math.max(-1.2, Math.min(1.2, wheelVelRef.current + impulse));
      const { scrollable } = readScrollProgress(outer, scroller ?? findScrollContainer(outer));
      if (!scrollable || !e.isTrusted) {
        applyProgress(targetProgressRef.current + e.deltaY / 1100);
      }
    };

    let t = 0;

    const animate = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      rafRef.current = requestAnimationFrame(animate);

      const reduced = reducedRef.current;
      if (!reduced) {
        t += 0.016;
      }

      progressRef.current += (targetProgressRef.current - progressRef.current) * (reduced ? 1 : 0.14);
      wheelVelRef.current *= 0.9;
      const p = progressRef.current;
      const vel = wheelVelRef.current;

      // Smoothly interpolate camera depth across Core (0) -> Orbit (0.5) -> Field (1.0)
      const targetZ =
        p <= 0.5
          ? DEPTH_PRESETS[0].z + (DEPTH_PRESETS[1].z - DEPTH_PRESETS[0].z) * (p * 2)
          : DEPTH_PRESETS[1].z + (DEPTH_PRESETS[2].z - DEPTH_PRESETS[1].z) * ((p - 0.5) * 2);
      const targetEnergy =
        p <= 0.5
          ? DEPTH_PRESETS[0].energy + (DEPTH_PRESETS[1].energy - DEPTH_PRESETS[0].energy) * (p * 2)
          : DEPTH_PRESETS[1].energy + (DEPTH_PRESETS[2].energy - DEPTH_PRESETS[1].energy) * ((p - 0.5) * 2);

      const mx = pointerRef.current.x;
      const my = pointerRef.current.y;
      camera.position.z += (targetZ - vel * 0.45 - camera.position.z) * 0.1;
      camera.position.y += (Math.sin(p * Math.PI) * 1.1 - my * 0.28 - camera.position.y) * 0.1;
      camera.lookAt(0, 0, 0);

      cardGroup.rotation.y = (reduced ? 0 : t * 0.14) + p * Math.PI * 1.35 + mx * 0.24;
      cardGroup.rotation.x = (p - 0.5) * 0.34 - my * 0.18;

      metaball.rotation.y = (reduced ? 0 : t * 0.45) + p * 2.1;
      metaball.rotation.x = (reduced ? 0 : t * 0.25) + p * 0.85;
      metaballMaterial.uniforms.uTime.value = t;
      metaballMaterial.uniforms.uEnergy.value +=
        ((reduced ? 0.35 + p * 0.45 : targetEnergy + Math.abs(vel) * 0.45) - metaballMaterial.uniforms.uEnergy.value) *
        0.1;

      cardMaterial.uniforms.uTime.value = t;
      cardMaterial.uniforms.uDisplace.value = reduced
        ? 0.2 + p * 0.25
        : 0.55 + p * 0.55 + Math.abs(vel) * 0.3 + (Math.sin(t * 1.1) * 0.5 + 0.5) * 0.22;

      const radialBoost = 1 + Math.sin(p * Math.PI) * 0.16;
      cardGroup.children.forEach((child, i) => {
        const mesh = child as THREE.Mesh;
        const data = mesh.userData as { baseX: number; baseY: number; baseZ: number; baseRotZ: number };
        const wave = reduced ? 0 : Math.sin(t * 1.3 + i * 0.8) * 0.2;
        mesh.position.x = data.baseX * radialBoost;
        mesh.position.z = data.baseZ * radialBoost;
        mesh.position.y = data.baseY + wave + (p - 0.5) * (i % 2 === 0 ? 0.75 : -0.75);
        mesh.rotation.z = data.baseRotZ + p * 0.35 + (reduced ? 0 : Math.cos(t * 0.9 + i) * 0.07);
      });

      renderer.render(scene, camera);
    };
    animate();

    const onResize = () => {
      if (disposed) return;
      const w = Math.max(1, stage.clientWidth);
      const h = Math.max(1, stage.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      onScroll();
    };

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    ro?.observe(stage);
    ro?.observe(outer);
    const wheelTarget: EventTarget = scroller?.dataset.showcaseScrollStage === 'true' ? scroller : outer;
    scroller?.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('scroll', onScroll, { passive: true, capture: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    wheelTarget.addEventListener('wheel', onWheel as EventListener, { passive: true });
    window.addEventListener('resize', onResize);
    onScroll();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafRef.current);
      ro?.disconnect();
      scroller?.removeEventListener('scroll', onScroll);
      document.removeEventListener('scroll', onScroll, { capture: true });
      window.removeEventListener('scroll', onScroll);
      wheelTarget.removeEventListener('wheel', onWheel as EventListener);
      window.removeEventListener('resize', onResize);
      stage.removeEventListener('pointermove', handlePointerMove);
      stage.removeEventListener('pointerleave', handlePointerLeave);
      cardGeometry.dispose();
      cardMaterial.dispose();
      metaballGeometry.dispose();
      metaballMaterial.dispose();
      grainTexture.dispose();
      renderer.dispose();
    };
  }, [handlePointerMove, handlePointerLeave]);

  return (
    <section
      ref={outerRef}
      className={`relative w-full min-h-[240vh] overflow-x-clip bg-[#06070a] text-[#f4f4f0] ${className}`}
      role="region"
      aria-label="Spatial and 3D interface"
      data-preview-ready="true"
      data-component="COMP-090"
      tabIndex={-1}
    >
      {/* Sticky WebGL Viewport Stage */}
      <div
        ref={stageRef}
        className="sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-hidden flex flex-col justify-between p-6 md:p-10"
      >
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block z-0" aria-hidden="true" />

        {/* Top HUD + Live Scroll Progress */}
        <div className="relative z-10 pointer-events-none flex flex-wrap items-center justify-between gap-4 text-xs font-mono uppercase tracking-[0.24em] text-[#a78bfa]/90">
          <span>[ SCROLL · 090 ]</span>
          <div className="flex items-center gap-3">
            <span className="hidden sm:inline">DEPTH PRESET: {DEPTH_PRESETS[presetIdx].label}</span>
            <div className="w-24 sm:w-32 h-1.5 bg-white/10 rounded-full overflow-hidden" aria-hidden="true">
              <div
                className="h-full bg-[#a78bfa] transition-[width] duration-75"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <span className="tabular-nums text-[#e9d5ff] w-10 text-right">{progressPct}%</span>
          </div>
        </div>

        {/* Center Display */}
        <div className="relative z-10 pointer-events-none flex flex-col items-center justify-center text-center my-auto px-4">
          <h2
            className="text-[clamp(2.5rem,6.4vw,5rem)] font-black tracking-tight text-[#f4f4f0] italic leading-none drop-shadow-[0_6px_30px_rgba(6,7,10,0.9)]"
            style={{ fontVariationSettings: `'wght' 950` }}
          >
            SPATIAL <span className="text-[#a78bfa] not-italic font-light tracking-[0.18em]">3D</span>
          </h2>
          <p className="mt-4 text-[#d8d4ec] bg-[#06070a]/60 backdrop-blur-xs px-4 py-1.5 rounded-full border border-[#a78bfa]/25 text-[clamp(0.82rem,1.3vw,1rem)] tracking-[0.18em] max-w-xl uppercase">
            GLSL volumetric core &bull; scroll-driven axial depth &bull; pointer orbit
          </p>
        </div>

        {/* Bottom Camera Controls */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-4">
          <div className="flex items-center gap-2" role="tablist" aria-label="Camera depth presets">
            {DEPTH_PRESETS.map((p, idx) => (
              <button
                key={p.label}
                type="button"
                role="tab"
                aria-selected={idx === presetIdx}
                onClick={() => {
                  setPresetIdx(idx);
                  scrollToProgress(p.scrollTarget);
                }}
                className={`px-3 py-1.5 rounded text-xs font-mono uppercase tracking-widest border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a78bfa] ${
                  idx === presetIdx
                    ? 'bg-[#7c3aed] text-white border-[#a78bfa]'
                    : 'bg-[#06070a]/80 text-[#c4b5fd] border-[#a78bfa]/30 hover:border-[#a78bfa]'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <span className="font-mono text-[0.72rem] text-[#a78bfa]/80 tracking-widest uppercase">
            {reducedMotion ? 'REDUCED MOTION · SCROLL TO STEP' : 'SCROLL OR WHEEL TO DIVE · POINTER TO ORBIT'}
          </span>
        </div>
      </div>

      {/* Scrolled Axial Depth Checkpoints */}
      <div className="relative z-10 pointer-events-none px-6 md:px-10 py-[12vh] pb-[18vh] space-y-[24vh]">
        {DEPTH_PRESETS.map((cp, idx) => {
          const active = idx === presetIdx;
          return (
            <article
              key={cp.code}
              className="pointer-events-auto max-w-sm ml-auto border backdrop-blur-md p-5 transition-colors"
              style={{
                borderColor: active ? '#a78bfa' : 'rgba(167,139,250,0.22)',
                backgroundColor: active ? 'rgba(17,16,38,0.88)' : 'rgba(6,7,10,0.76)',
              }}
            >
              <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.22em] text-[#a78bfa]">
                <span>
                  {cp.code} · {cp.label}
                </span>
                <span className="tabular-nums">Z {cp.z.toFixed(1)}</span>
              </div>
              <p className="mt-2 text-sm text-[#e9d5ff]/90 leading-relaxed">{cp.subtitle}</p>
              <button
                type="button"
                onClick={() => {
                  setPresetIdx(idx);
                  scrollToProgress(cp.scrollTarget);
                }}
                className="mt-3 px-3 py-1 font-mono text-[11px] uppercase tracking-widest border border-[#a78bfa]/40 text-[#e9d5ff] hover:bg-[#7c3aed] hover:border-[#a78bfa] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a78bfa]"
              >
                Focus {Math.round(cp.scrollTarget * 100)}%
              </button>
            </article>
          );
        })}
      </div>
    </section>
  );
}

export default COMP_090_Spatial3D;

export function disposeScene(scene: THREE.Scene) {
  scene.traverse((object) => {
    const mesh = object as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    if (mesh.material) {
      if (Array.isArray(mesh.material)) mesh.material.forEach((m) => m.dispose());
      else mesh.material.dispose();
    }
  });
}
