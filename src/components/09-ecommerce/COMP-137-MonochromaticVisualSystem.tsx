import * as React from 'react';
import * as THREE from 'three';

interface COMP137Props {
  className?: string;
  height?: string;
}

// <----INSERT YOUR FORM INPUTS----->
const MODES = [
  { id: 'obsidian', label: 'Obsidian Core', mix: 0.22, accent: '#6366f1' },
  { id: 'mercury', label: 'Mercury Foil', mix: 0.45, accent: '#818cf8' },
  { id: 'iridescent', label: 'Prism Rim', mix: 0.65, accent: '#a5b4fc' },
] as const;

/**
 * COMP-137 — Monochromatic Visual System
 * World: Obsidian Indigo / Mercury (#06070A / #6366F1)
 * Technique: Three.js subdivided kinetic 3D card, true front/back fresnel GLSL,
 * volumetric grain, magnetic pointer tracking, monochromatic palette.
 * Mounts at frame 0. Zero required props. Mobile 390px safe.
 */
// <----INSERT YOUR FORM INPUTS----->
export function COMP_137_MonochromaticVisualSystem({
  className = '',
  height = '90vh',
}: COMP137Props = {}): React.JSX.Element {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const pointer = React.useRef({ x: 0, y: 0 });
  const targetPointer = React.useRef({ x: 0, y: 0 });
  const [modeIdx, setModeIdx] = React.useState<number>(0);
  const [pulseBoost, setPulseBoost] = React.useState<boolean>(false);
  const modeRef = React.useRef<number>(0);
  const pulseRef = React.useRef<boolean>(false);

  const [reducedMotion, setReducedMotion] = React.useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  );

  React.useEffect(() => {
    modeRef.current = modeIdx;
  }, [modeIdx]);

  React.useEffect(() => {
    pulseRef.current = pulseBoost;
  }, [pulseBoost]);

  React.useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return undefined;

    let disposed = false;
    let rafId = 0;

    const getSize = () => ({
      w: Math.max(1, container.clientWidth || 800),
      h: Math.max(1, container.clientHeight || 600),
    });

    const { w: initW, h: initH } = getSize();
    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x06070a, 0.045);

    const camera = new THREE.PerspectiveCamera(44, initW / initH, 0.1, 100);
    camera.position.set(0, 0, 7.6);

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.setSize(initW, initH);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x06070a, 1);

    const cardVert = `
      varying vec3 vNormal;
      varying vec3 vView;
      varying vec2 vUv;
      varying float vRipple;
      uniform float uTime;
      uniform float uPulse;
      void main() {
        vUv = uv;
        vec3 pos = position;
        float ripple = sin(pos.x * 1.6 + uTime * 1.4) * cos(pos.y * 1.4 - uTime * 1.1) * (0.08 + uPulse * 0.08);
        pos.z += ripple;
        vRipple = ripple;
        vNormal = normalize(normalMatrix * normal);
        vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
        vView = normalize(-mvPosition.xyz);
        gl_Position = projectionMatrix * mvPosition;
      }
    `;

    const cardFrag = `
      varying vec3 vNormal;
      varying vec3 vView;
      varying vec2 vUv;
      varying float vRipple;
      uniform float uTime;
      uniform float uMix;
      uniform float uPulse;
      void main() {
        vec3 N = normalize(vNormal);
        vec3 V = normalize(vView);
        // Use abs(dot) so back faces never saturate fresnel to 1.0
        float ndotv = clamp(abs(dot(N, V)), 0.0, 1.0);
        float fresnel = pow(1.0 - ndotv, 3.2);

        vec3 obsidian = vec3(0.032, 0.036, 0.068);
        vec3 indigo = vec3(0.388, 0.400, 0.945);
        vec3 mercury = vec3(0.76, 0.80, 1.0);

        float sweep = sin(uTime * 0.75 + vUv.x * 4.5 + vUv.y * 3.0) * 0.5 + 0.5;
        vec3 sheen = mix(indigo, mercury, sweep);

        // Edge border line on the monolith card
        float edgeX = smoothstep(0.0, 0.025, vUv.x) * smoothstep(1.0, 0.975, vUv.x);
        float edgeY = smoothstep(0.0, 0.02, vUv.y) * smoothstep(1.0, 0.98, vUv.y);
        float border = 1.0 - edgeX * edgeY;

        vec3 color = mix(obsidian, indigo * 0.55, uMix * (0.35 + 0.35 * sweep));
        color += sheen * fresnel * (0.85 + uPulse * 0.35);
        color += mercury * border * 0.38;
        color += indigo * smoothstep(0.02, 0.12, vRipple) * 0.28;

        gl_FragColor = vec4(color, 1.0);
      }
    `;

    // <----INSERT YOUR CARD DESIGN----->
    const cardMat = new THREE.ShaderMaterial({
      vertexShader: cardVert,
      fragmentShader: cardFrag,
      uniforms: {
        uTime: { value: 0 },
        uMix: { value: MODES[0].mix },
        uPulse: { value: 0 },
      },
      side: THREE.FrontSide,
    });

    // Subdivided geometry so vertex ripple bends smoothly
    // <----INSERT YOUR CARD DESIGN----->
    const cardGeo = new THREE.BoxGeometry(2.35, 3.25, 0.09, 24, 32, 1);
    const card = new THREE.Mesh(cardGeo, cardMat);
    scene.add(card);

    // Subtle mercury halo ring framing the kinetic card
    // <----3D-DESIGN OF YOUR CHOICE----->
    const ringGeo = new THREE.TorusGeometry(2.1, 0.016, 12, 96);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x6366f1,
      transparent: true,
      opacity: 0.35,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI * 0.38;
    scene.add(ring);

    // Volumetric indigo grain particles
    const grainCount = 240;
    const grainPos = new Float32Array(grainCount * 3);
    for (let i = 0; i < grainCount; i++) {
      grainPos[i * 3] = (Math.random() - 0.5) * 14;
      grainPos[i * 3 + 1] = (Math.random() - 0.5) * 10;
      grainPos[i * 3 + 2] = (Math.random() - 0.5) * 6 - 1;
    }
    // <----3D-DESIGN OF YOUR CHOICE----->
    const grainGeo = new THREE.BufferGeometry();
    grainGeo.setAttribute('position', new THREE.BufferAttribute(grainPos, 3));
    const grainMat = new THREE.PointsMaterial({
      color: 0x818cf8,
      size: 0.032,
      transparent: true,
      opacity: 0.55,
      sizeAttenuation: true,
    });
    // <----3D-DESIGN OF YOUR CHOICE----->
    const grain = new THREE.Points(grainGeo, grainMat);
    scene.add(grain);

    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      targetPointer.current.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      targetPointer.current.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };
    const onPointerLeave = () => {
      targetPointer.current.x = 0;
      targetPointer.current.y = 0;
    };
    container.addEventListener('pointermove', onPointerMove);
    container.addEventListener('pointerleave', onPointerLeave);

    const onResize = () => {
      if (disposed || !container) return;
      const { w, h } = getSize();
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    ro?.observe(container);
    window.addEventListener('resize', onResize);

    const start = performance.now();
    const tick = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const t = reducedMotion ? 0 : (performance.now() - start) * 0.001;
      const activeMode = MODES[modeRef.current] ?? MODES[0];

      cardMat.uniforms.uTime.value = t;
      cardMat.uniforms.uMix.value += (activeMode.mix - cardMat.uniforms.uMix.value) * 0.08;
      const targetPulse = pulseRef.current ? 1 : 0;
      cardMat.uniforms.uPulse.value += (targetPulse - cardMat.uniforms.uPulse.value) * 0.18;

      pointer.current.x += (targetPointer.current.x - pointer.current.x) * 0.17;
      pointer.current.y += (targetPointer.current.y - pointer.current.y) * 0.17;

      // Keep card cleanly offset right on wide viewports so left typography never overlaps
      const desktopOffset = container.clientWidth >= 768 ? 1.35 : 0;
      card.position.x = desktopOffset + pointer.current.x * 0.35;
      card.position.y = (container.clientWidth >= 768 ? 0.0 : -0.45) + pointer.current.y * 0.25;
      card.rotation.x = 0.14 + pointer.current.y * 0.35;
      card.rotation.y = -0.26 + pointer.current.x * 0.45 + Math.sin(t * 0.5) * 0.18;
      card.rotation.z = Math.sin(t * 0.7) * 0.06;

      ring.position.set(card.position.x, card.position.y, -0.35);
      ring.rotation.y = t * 0.25 + pointer.current.x * 0.2;
      ring.rotation.z = Math.cos(t * 0.35) * 0.12;

      grain.rotation.y = t * 0.05;
      grain.position.x = Math.cos(t * 0.35) * 0.25;

      renderer.render(scene, camera);
      if (!reducedMotion) {
        rafId = requestAnimationFrame(tick);
      }
    };
    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('resize', onResize);
      cardMat.dispose();
      cardGeo.dispose();
      ringMat.dispose();
      ringGeo.dispose();
      grainMat.dispose();
      grainGeo.dispose();
      renderer.dispose();
    };
  }, [reducedMotion]);

  const currentMode = MODES[modeIdx] ?? MODES[0];

  return (
    <section
      ref={containerRef}
      data-preview-ready="true"
      aria-label="Monochromatic obsidian indigo visual system"
      role="region"
      className={`relative w-full min-h-[680px] flex flex-col overflow-hidden bg-[#06070a] text-[#f4f4f0] ${className}`}
      style={{ height }}
    >
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block z-0" />

      {/* Editorial foreground overlay */}
      <div className="relative z-10 flex-1 flex flex-col justify-between p-6 sm:p-10 pointer-events-none">
        <div className="max-w-md bg-[#06070a]/72 backdrop-blur-sm border border-[#6366f1]/20 rounded-2xl p-5 sm:p-6">
          <span className="block text-xs tracking-[0.18em] uppercase text-[#818cf8] font-bold mb-2">
            Monochromatic visual system · obsidian indigo
          </span>
          <h1
            className="m-0 text-[clamp(2.4rem,2rem+2.3vw,4.5rem)] leading-[0.98] font-serif font-black tracking-tighter text-[#f4f4f0] mb-4"
            style={{ fontVariationSettings: `'wght' 900` }}
          >
            Void<span style={{ color: '#6366f1' }}>.</span>Card
          </h1>
          <p className="m-0 text-sm sm:text-base leading-relaxed text-[#f4f4f0]/80 font-light">
            Obsidian indigo and mercury fresnel optics. A subdivided kinetic 3D card with
            volumetric grain, deformed by a magnetic pointer spring.
          </p>
        </div>

        {/* Bottom controls & shader state */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="pointer-events-auto flex flex-wrap items-center gap-2 bg-[#0a0b14]/85 backdrop-blur-md border border-[#6366f1]/30 rounded-full px-3.5 py-2">
            {MODES.map((m, idx) => {
              const active = idx === modeIdx;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setModeIdx(idx)}
                  aria-pressed={active}
                  className={`px-3 py-1 rounded-full text-[11px] font-mono uppercase tracking-wider transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#6366f1] text-white font-bold'
                      : 'text-[#c7d2fe]/80 hover:text-white'
                  }`}
                >
                  {m.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setPulseBoost((p) => !p)}
              aria-pressed={pulseBoost}
              className={`px-3 py-1 rounded-full text-[11px] font-mono uppercase tracking-wider border transition-colors cursor-pointer ${
                pulseBoost
                  ? 'border-[#a5b4fc] bg-white/15 text-white'
                  : 'border-[#6366f1]/35 text-[#a5b4fc] hover:border-[#a5b4fc]'
              }`}
            >
              {pulseBoost ? 'Ripple: High' : 'Ripple: Subtle'}
            </button>
          </div>

          <div className="inline-flex items-center gap-2 rounded-full bg-[#6366f1]/18 px-3.5 py-1.5 border border-[#6366f1]/45 text-xs text-[#a5b4fc] font-bold tracking-wide shadow-lg shadow-[#6366f1]/25">
            <span className="w-1.5 h-1.5 rounded-full bg-[#818cf8]" aria-hidden="true" />
            {currentMode.label}
          </div>
        </div>
      </div>
    </section>
  );
}

export default COMP_137_MonochromaticVisualSystem;
