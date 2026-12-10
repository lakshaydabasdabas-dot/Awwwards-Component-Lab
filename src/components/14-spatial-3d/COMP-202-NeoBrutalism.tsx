import * as React from 'react';
import * as THREE from 'three';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

/* ============================================================================
   COMP-202 NeoBrutalism — Botanical Deep Green (#0B1712 / #8FD694 / #D9FF3F)
   Heavyweight spatial neo-brutalism: pointer-rippled banded GLSL backdrop,
   multi-layer Z-exploded extruded monolith with crisp technical wire edges,
   dynamic parallax hard-drop shadow slab, orbiting satellite blocks,
   4 interactive structural presets + native Cursor & Scroll choreography.
   ============================================================================ */

interface COMP202Props {
  className?: string;
  reducedMotion?: boolean;
}

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
const MODES = [
  { id: 'slab', code: '01', label: 'RAW MASS', tag: 'LOCKED BEVEL', spread: 1.0, glow: 0x8fd694, accent: '#8fd694' },
  { id: 'bevel', code: '02', label: 'HARD EDGE', tag: '4PX OFFSET', spread: 1.45, glow: 0x6ee7b7, accent: '#6ee7b7' },
  { id: 'fracture', code: '03', label: 'Z-FRACTURE', tag: 'EXPLODED AXIS', spread: 2.1, glow: 0xa7f3d0, accent: '#a7f3d0' },
  { id: 'overdrive', code: '04', label: 'OVERDRIVE', tag: 'MAX CONTRAST', spread: 2.65, glow: 0xd9ff3f, accent: '#d9ff3f' },
] as const;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const METABALL_VS = `
  varying highp vec3 vPosition;
  varying highp vec3 vNormal;
  uniform float uTime;
  uniform vec2 uMouse;
  uniform float uSpread;
  void main() {
    vPosition = position;
    vNormal = normal;
    vec3 p = position;
    float ptrDist = length(p.xy * 0.14 - uMouse);
    float m = sin(p.x * 1.25 + uTime * 0.9) * 0.22;
    m += cos(p.z * 1.55 - uTime * 1.15) * 0.18;
    m += exp(-ptrDist * 1.6) * 0.42 * uSpread;
    p += normal * m;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const METABALL_FS = `
  varying highp vec3 vPosition;
  varying highp vec3 vNormal;
  uniform float uTime;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  void main() {
    float n = sin(vPosition.x * 1.9 + uTime) * 0.5 + 0.5;
    n += cos(vPosition.z * 2.3 - uTime * 1.25) * 0.5 + 0.5;
    n *= 0.5;
    vec3 color = mix(uColorA, uColorB, n);
    // Hard stepped neo-brutalist color banding
    color.r = floor(color.r * 5.0) / 5.0;
    color.g = floor(color.g * 5.0) / 5.0;
    color.b = floor(color.b * 4.0) / 4.0;
    gl_FragColor = vec4(color, 1.0);
  }
`;

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
export function COMP202_NeoBrutalism({
  className = '',
  reducedMotion = false,
}: COMP202Props) {
  const sectionRef = React.useRef<HTMLElement>(null);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const rafRef = React.useRef<number>(0);
  const liftedRef = React.useRef<boolean>(false);
  const modeIdxRef = React.useRef<number>(0);
  const [modeIdx, setModeIdx] = React.useState<number>(0);

  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';
  const scrollProgress = useScrollProgress(sectionRef, isScrollMode);
  const scrollRef = React.useRef(0);
  const isScrollRef = React.useRef(isScrollMode);
  scrollRef.current = scrollProgress;
  isScrollRef.current = isScrollMode;

  React.useEffect(() => {
    if (!isScrollMode) return;
    setModeIdx(Math.min(MODES.length - 1, Math.floor(scrollProgress * (MODES.length - 0.001))));
  }, [isScrollMode, scrollProgress]);

  modeIdxRef.current = modeIdx;

  React.useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;

    let disposed = false;
    const isReduced =
      reducedMotion ||
      (typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches);

    const w0 = el.clientWidth || 800;
    const h0 = el.clientHeight || 680;

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b1712);

    const camera = new THREE.PerspectiveCamera(48, w0 / Math.max(h0, 1), 0.1, 140);
    camera.position.set(0, 0, 12.2);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(w0, h0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x0b1712, 1);
    renderer.domElement.style.position = 'absolute';
    renderer.domElement.style.inset = '0';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.zIndex = '0';
    renderer.domElement.style.pointerEvents = 'none';
    el.appendChild(renderer.domElement);

    /* Lights */
    const ambient = new THREE.AmbientLight(0xffffff, 0.45);
    scene.add(ambient);
    const key = new THREE.DirectionalLight(0xffffff, 1.35);
    key.position.set(6, 10, 7);
    scene.add(key);
    const green = new THREE.DirectionalLight(0x8fd694, 1.15);
    green.position.set(-6, -5, 6);
    scene.add(green);

    /* Banded pointer-reactive backdrop sphere */
    // <----3D-DESIGN OF YOUR CHOICE----->
    const metaGeo = new THREE.SphereGeometry(8.2, 64, 48);
    const metaMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uMouse: { value: new THREE.Vector2(0, 0) },
        uSpread: { value: 1.0 },
        uColorA: { value: new THREE.Color(0x0b1712) },
        uColorB: { value: new THREE.Color(0x8fd694) },
      },
      vertexShader: METABALL_VS,
      fragmentShader: METABALL_FS,
      side: THREE.BackSide,
    });
    // <----3D-DESIGN OF YOUR CHOICE----->
    const metaballs = new THREE.Mesh(metaGeo, metaMat);
    metaballs.position.y = -1.2;
    scene.add(metaballs);

    /* Multi-layer neo-brutalist monolith stack */
    // <----3D-DESIGN OF YOUR CHOICE----->
    const stackGroup = new THREE.Group();
    scene.add(stackGroup);

    // <----INSERT YOUR CARD DESIGN----->
    const cardGeo = new THREE.BoxGeometry(5.2, 3.25, 0.56);
    const cardMat = new THREE.MeshStandardMaterial({ color: 0x0b1712, roughness: 0.7, metalness: 0.16 });
    const card = new THREE.Mesh(cardGeo, cardMat);
    card.position.set(0, 0, 2.25);
    card.userData = { lift: 0 };
    // <----3D-DESIGN OF YOUR CHOICE----->
    const cardEdges = new THREE.LineSegments(
      new THREE.EdgesGeometry(cardGeo),
      new THREE.LineBasicMaterial({ color: 0xd9ff3f, transparent: true, opacity: 0.78 })
    );
    card.add(cardEdges);
    stackGroup.add(card);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const borderGeo = new THREE.BoxGeometry(5.7, 3.75, 0.48);
    const borderMat = new THREE.MeshStandardMaterial({ color: 0x8fd694, roughness: 0.8, metalness: 0.08 });
    const border = new THREE.Mesh(borderGeo, borderMat);
    border.position.set(0, 0, 1.6);
    const borderEdges = new THREE.LineSegments(
      new THREE.EdgesGeometry(borderGeo),
      new THREE.LineBasicMaterial({ color: 0x000000 })
    );
    border.add(borderEdges);
    stackGroup.add(border);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const cageGeo = new THREE.BoxGeometry(6.4, 4.35, 0.85);
    const cage = new THREE.LineSegments(
      new THREE.EdgesGeometry(cageGeo),
      new THREE.LineBasicMaterial({ color: 0x8fd694, transparent: true, opacity: 0.45 })
    );
    cage.position.set(0, 0, 1.15);
    stackGroup.add(cage);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const shadowGeo = new THREE.BoxGeometry(5.7, 3.75, 0.24);
    const shadowMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
    const shadow = new THREE.Mesh(shadowGeo, shadowMat);
    shadow.position.set(0.36, -0.36, 0.85);
    stackGroup.add(shadow);

    /* Orbiting extruded brutalist satellite blocks */
    // <----3D-DESIGN OF YOUR CHOICE----->
    const satGeo = new THREE.BoxGeometry(0.68, 0.68, 0.68);
    const satEdgeGeo = new THREE.EdgesGeometry(satGeo);
    const satMatA = new THREE.MeshStandardMaterial({ color: 0x8fd694, roughness: 0.5, metalness: 0.2 });
    const satMatB = new THREE.MeshStandardMaterial({ color: 0xd9ff3f, roughness: 0.45, metalness: 0.22 });
    const satEdgeMat = new THREE.LineBasicMaterial({ color: 0x000000 });
    const satellites: THREE.Mesh[] = [];
    const satAnchors: [number, number, number][] = [
      [-4.2, 2.3, 0.9], [4.3, 2.2, 1.1], [-4.5, -2.1, 0.8], [4.4, -2.2, 1.2],
      [-5.1, 0.2, 0.2], [5.2, -0.1, 0.4], [-2.1, 2.9, 0.5], [2.4, -2.9, 0.5],
    ];
    satAnchors.forEach(([sx, sy, sz], i) => {
      // <----3D-DESIGN OF YOUR CHOICE----->
      const m = new THREE.Mesh(satGeo, i % 3 === 0 ? satMatB : satMatA);
      m.position.set(sx, sy, sz);
      m.scale.setScalar(0.65 + (i % 3) * 0.28);
      m.add(new THREE.LineSegments(satEdgeGeo, satEdgeMat));
      m.userData = { sx, sy, sz, phase: i * 0.85 };
      scene.add(m);
      satellites.push(m);
    });

    /* Interaction */
    let targetTiltX = 0;
    let targetTiltY = 0;
    let normX = 0;
    let normY = 0;
    const onPointerMove = (e: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      normX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      normY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      targetTiltY = normX * 0.34;
      targetTiltX = -normY * 0.24;
    };
    const onPointerEnter = () => { liftedRef.current = true; };
    const onPointerLeave = () => {
      liftedRef.current = false;
      normX = 0;
      normY = 0;
      targetTiltX = 0;
      targetTiltY = 0;
    };
    el.addEventListener('pointermove', onPointerMove, { passive: true });
    el.addEventListener('pointerenter', onPointerEnter);
    el.addEventListener('pointerleave', onPointerLeave);

    const onResize = () => {
      const w = el.clientWidth || 800;
      const h = el.clientHeight || 680;
      camera.aspect = w / Math.max(h, 1);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    ro?.observe(el);

    const clock = new THREE.Clock();
    const glowTarget = new THREE.Color();

    const stepFrame = () => {
      const t = clock.getElapsedTime();
      const mode = MODES[modeIdxRef.current] ?? MODES[0];
      const isScroll = isScrollRef.current;
      const sp = scrollRef.current;
      const speedMul = 1.0 + modeIdxRef.current * 0.32;

      metaMat.uniforms.uTime.value = isReduced ? 0 : t * speedMul;
      (metaMat.uniforms.uMouse.value as THREE.Vector2).lerp(
        new THREE.Vector2(isScroll ? Math.sin(sp * Math.PI * 2) * 0.6 : normX, isScroll ? (sp - 0.5) * 0.8 : normY),
        0.1
      );
      metaMat.uniforms.uSpread.value += (mode.spread - metaMat.uniforms.uSpread.value) * 0.08;
      glowTarget.setHex(mode.glow);
      (metaMat.uniforms.uColorB.value as THREE.Color).lerp(glowTarget, 0.06);
      borderMat.color.lerp(glowTarget, 0.08);

      if (!isReduced) {
        metaballs.rotation.y = t * 0.1 * speedMul;
        metaballs.rotation.x = Math.sin(t * 0.45) * 0.12;
      }

      const desiredTiltY = isScroll ? (sp - 0.5) * 0.72 : targetTiltY;
      const desiredTiltX = isScroll ? Math.sin(sp * Math.PI * 1.5) * 0.22 : targetTiltX;
      stackGroup.rotation.y += (desiredTiltY - stackGroup.rotation.y) * 0.12;
      stackGroup.rotation.x += (desiredTiltX - stackGroup.rotation.x) * 0.12;

      const spread = mode.spread;
      const targetLift = liftedRef.current || modeIdxRef.current > 0 ? 0.32 : 0;
      card.userData.lift += (targetLift - card.userData.lift) * 0.12;

      card.position.z += (1.75 + 0.55 * spread - card.position.z) * 0.1;
      card.position.y = card.userData.lift;
      border.position.z += (1.5 - 0.18 * spread - border.position.z) * 0.1;
      cage.position.z += (1.0 - 0.52 * spread - cage.position.z) * 0.1;
      shadow.position.x += (0.36 - (isScroll ? (sp - 0.5) * 0.55 : normX * 0.45) - shadow.position.x) * 0.12;
      shadow.position.y += (-0.36 - (isScroll ? 0.15 : normY * 0.35) - shadow.position.y) * 0.12;
      shadow.position.z += (0.75 - 0.55 * spread - shadow.position.z) * 0.1;

      satellites.forEach((sat) => {
        const d = sat.userData;
        const radial = 0.9 + spread * 0.14;
        sat.position.x += (d.sx * radial + Math.cos(t * 0.7 + d.phase) * 0.25 - sat.position.x) * 0.08;
        sat.position.y += (d.sy * radial + Math.sin(t * 0.8 + d.phase) * 0.25 - sat.position.y) * 0.08;
        sat.position.z += (d.sz + (isScroll ? sp * 1.4 : 0) - sat.position.z) * 0.08;
        if (!isReduced) {
          sat.rotation.x += 0.012 * speedMul;
          sat.rotation.y += 0.016 * speedMul;
        }
      });

      camera.position.z += ((isScroll ? 12.6 - sp * 2.2 : 12.2) - camera.position.z) * 0.08;
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
    };

    const animate = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      stepFrame();
      rafRef.current = requestAnimationFrame(animate);
    };

    if (isReduced) stepFrame();
    else rafRef.current = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafRef.current);
      el.removeEventListener('pointermove', onPointerMove);
      el.removeEventListener('pointerenter', onPointerEnter);
      el.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('resize', onResize);
      ro?.disconnect();
      if (renderer.domElement.parentNode === el) {
        el.removeChild(renderer.domElement);
      }
      renderer.dispose();
      scene.traverse((o) => {
        if ((o as THREE.Mesh).geometry) (o as THREE.Mesh).geometry.dispose();
        const mat = (o as THREE.Mesh).material;
        if (mat) (Array.isArray(mat) ? mat : [mat]).forEach((m) => m.dispose());
      });
    };
  }, [reducedMotion]);

  const active = MODES[modeIdx] ?? MODES[0];

  return (
    <section
      ref={sectionRef}
      className={`relative w-full bg-[#0b1712] text-[#8fd694] ${isScrollMode ? 'min-h-[250vh]' : 'min-h-[680px] overflow-hidden'} ${className}`}
      data-preview-ready="true"
      aria-label="Neo-brutalist 3D monolith"
    >
      <div
        ref={containerRef}
        className={`relative w-full flex flex-col justify-between p-6 md:p-10 ${isScrollMode ? 'sticky top-0 h-screen overflow-hidden' : 'min-h-[680px]'}`}
      >
        {/* Top bar */}
        <div className="relative z-20 flex flex-wrap justify-between items-start gap-4 pointer-events-none">
          <div className="border-2 border-[#8fd694] bg-[#0b1712]/90 px-3 py-1.5 shadow-[4px_4px_0_#000000]">
            <span className="text-[11px] font-mono font-bold tracking-[0.26em] uppercase" style={{ color: active.accent }}>
              COMP-202 · STACK {active.code} // {active.label}
            </span>
          </div>

          <div className="border-2 border-black bg-[#8fd694] text-[#0b1712] px-3.5 py-1.5 text-[11px] font-mono font-black tracking-widest uppercase shadow-[4px_4px_0_#000000]">
            {isScrollMode
              ? `SCROLL ${String(Math.round(scrollProgress * 100)).padStart(2, '0')}% · ${active.tag}`
              : active.tag}
          </div>
        </div>

        {/* Center punchy brutalist typography */}
        <div className="relative z-10 pointer-events-none flex flex-col items-center justify-center text-center my-auto py-8">
          <h2
            className="font-black uppercase tracking-[0.16em] leading-none drop-shadow-[6px_6px_0px_#000000]"
            style={{
              fontSize: 'clamp(2.5rem, 8vw, 5.5rem)',
              lineHeight: 0.9,
              WebkitTextStroke: '2px #000000',
              color: active.accent,
            }}
          >
            BRUTAL
          </h2>
          <p className="mt-4 text-xs md:text-sm font-black text-[#0b1712] tracking-[0.24em] uppercase bg-[#d9ff3f] px-5 py-2 border-2 border-black shadow-[5px_5px_0_#000000]">
            {active.label} · Z-DEPTH ×{active.spread.toFixed(2)}
          </p>
        </div>

        {/* Bottom 4-state neo-brutalist switcher */}
        <div className="relative z-20 flex flex-wrap justify-between items-center gap-3 pointer-events-none">
          <span className="text-[11px] font-mono uppercase tracking-widest text-[#8fd694]/80 bg-[#0b1712]/80 px-2.5 py-1 border border-[#8fd694]/30">
            {isScrollMode ? 'Scroll to explode Z-layers' : 'Tilt monolith · Click stack states'}
          </span>

          <div className="pointer-events-auto flex flex-wrap gap-2">
            {MODES.map((m, idx) => {
              const selected = idx === modeIdx;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setModeIdx(idx)}
                  aria-pressed={selected}
                  className={`font-black uppercase tracking-wider border-2 px-3.5 py-2 text-[11px] transition-all duration-150 cursor-pointer ${
                    selected
                      ? 'bg-[#d9ff3f] text-[#0b1712] border-black shadow-[4px_4px_0_#000000] -translate-x-0.5 -translate-y-0.5'
                      : 'bg-[#0b1712]/90 text-[#8fd694] border-[#8fd694] shadow-[3px_3px_0_#000000] hover:bg-[#8fd694] hover:text-[#0b1712]'
                  }`}
                >
                  {m.code} {m.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="sr-only" aria-live="polite" aria-atomic="true">
        Neo-brutalism 3D stack: banded metaballs, multi-layer Z-fracture bevel, dynamic hard drop shadow
      </div>
    </section>
  );
}

export default COMP202_NeoBrutalism;
