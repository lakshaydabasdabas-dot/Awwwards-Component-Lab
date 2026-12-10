import * as React from 'react';
import * as THREE from 'three';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

/**
 * COMP-010 Spatial3DInterface
 * Palette: Obsidian Indigo (#06070A) / Mercury (#6366F1)
 * Techniques: Three.js kinetic floating card array, custom GLSL displacement
 * shader with iridescent fresnel, volumetric grain overlay, pointer-reactive
 * parallax camera, sequential scroll card zoom, full keyboard ARIA,
 * prefers-reduced-motion.
 * Zero-prop standalone mount — full interactive visuals at frame 0.
 */

export interface COMP_010_Spatial3DInterfaceProps {
  heading?: string;
  subheading?: string;
  ctaLabel?: string;
  reducedMotion?: boolean;
}

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const CARD_VS = `
varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vWorldPos;
uniform float uTime;
uniform float uDisplace;
uniform vec2 uMouse;
void main() {
  vUv = uv;
  vec3 worldPos = (modelMatrix * vec4(position, 1.0)).xyz;
  vWorldPos = worldPos;
  float wave = sin(worldPos.x * 1.4 + uTime * 1.8) * cos(worldPos.y * 1.4 + uTime * 1.4) * 0.24;
  float mouseWave = exp(-length(worldPos.xy - uMouse * 3.5) * 0.9) * 0.38;
  vec3 displaced = position + normal * (wave + mouseWave) * uDisplace;
  vNormal = normalize(normalMatrix * normal);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
}
`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const CARD_FS = `
varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vWorldPos;
uniform float uTime;
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform float uFresnel;
uniform float uGrain;
uniform float uFocus;
void main() {
  vec3 n = normalize(vNormal);
  float fresnel = pow(1.0 - abs(n.z), uFresnel);
  float grad = sin(vWorldPos.x * 0.65 + uTime * 0.7) * 0.35 + 0.35 + vUv.y * 0.35;
  vec3 base = mix(uColorA, uColorB, clamp(grad + uFocus * 0.28, 0.0, 1.0));
  base += fresnel * vec3(0.45, 0.72, 1.0) * (1.0 + uFocus * 0.65);
  // Subtle crisp glass card border
  float borderX = step(vUv.x, 0.025) + step(0.975, vUv.x);
  float borderY = step(vUv.y, 0.02) + step(0.98, vUv.y);
  float edge = clamp(borderX + borderY, 0.0, 1.0);
  base = mix(base, mix(vec3(0.55, 0.65, 1.0), vec3(0.42, 0.92, 1.0), uFocus), edge * (0.55 + uFocus * 0.4));
  float grain = (fract(sin(dot(vUv, vec2(12.9898, 78.233)) + fract(uTime)) * 43758.5453) - 0.5) * uGrain;
  gl_FragColor = vec4(base + grain, clamp(0.86 + uFocus * 0.12, 0.0, 0.98));
}
`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const BG_VS = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const BG_FS = `
varying vec2 vUv;
uniform float uTime;
uniform vec2 uMouse;
void main() {
  vec2 centered = vUv - vec2(0.5);
  float ribbon = sin(vUv.x * 4.5 + uTime * 0.5) * cos(vUv.y * 3.5 - uTime * 0.4) * 0.5 + 0.5;
  float halo = exp(-length(vUv - (uMouse * 0.35 + 0.5)) * 2.8) * 0.35;
  float vign = smoothstep(1.0, 0.15, length(centered));
  vec3 voidCol = vec3(0.024, 0.027, 0.039);
  vec3 mercuryCol = vec3(0.24, 0.25, 0.72);
  vec3 col = mix(voidCol, mercuryCol, (ribbon * 0.32 + halo) * vign);
  gl_FragColor = vec4(col, 1.0);
}
`;

// <----INSERT YOUR FORM INPUTS----->
const FIELD_MODES = [
  { id: 'orbit', label: 'Orbit', spread: 1.0, displace: 0.45 },
  { id: 'expand', label: 'Expand', spread: 1.4, displace: 0.85 },
  { id: 'converge', label: 'Converge', spread: 0.68, displace: 0.28 },
] as const;

// <----INSERT YOUR TYPOGRAPHY / COPY----->
export function COMP_010_Spatial3DInterface({
  heading = 'SPATIAL INTERFACE',
  subheading = 'Kinetic floating cards in a volumetric 3D field. Move your pointer to displace the surface.',
  ctaLabel = 'Enter the Field',
  reducedMotion = false,
}: COMP_010_Spatial3DInterfaceProps = {}) {
  const containerRef = React.useRef<HTMLElement>(null);
  const stageRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);

  const isScrollMode = useInteractionMode() === 'scroll';
  const scrollProgress = useScrollProgress(containerRef, isScrollMode);
  const scrollRef = React.useRef(0);
  scrollRef.current = scrollProgress;
  const isScrollModeRef = React.useRef(isScrollMode);
  isScrollModeRef.current = isScrollMode;

  const [fieldEntered, setFieldEntered] = React.useState(false);
  const [modeIdx, setModeIdx] = React.useState(0);

  const mouseRef = React.useRef({ x: 0, y: 0 });
  const spreadTargetRef = React.useRef<number>(FIELD_MODES[0].spread);
  const displaceTargetRef = React.useRef<number>(FIELD_MODES[0].displace);

  const isReducedMotion = React.useMemo(
    () =>
      reducedMotion ||
      (typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches),
    [reducedMotion]
  );

  React.useEffect(() => {
    const mode = FIELD_MODES[modeIdx];
    spreadTargetRef.current = mode.spread * (fieldEntered ? 1.18 : 1.0);
    displaceTargetRef.current = mode.displace * (fieldEntered ? 1.35 : 1.0);
  }, [modeIdx, fieldEntered]);

  React.useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return undefined;

    let disposed = false;
    let rafId = 0;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: false,
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return undefined;
    }

    const initW = stage.clientWidth || 1280;
    const initH = stage.clientHeight || 720;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(48, initW / initH, 0.1, 100);
    camera.position.set(0, 0.4, 8.6);

    renderer.setSize(initW, initH, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x06070a, 1);
    renderer.autoClear = false;

    // Full-screen background quad
    const bgScene = new THREE.Scene();
    const bgCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const bgGeo = new THREE.PlaneGeometry(2, 2);
    const bgMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uMouse: { value: new THREE.Vector2(0, 0) },
      },
      vertexShader: BG_VS,
      fragmentShader: BG_FS,
      depthWrite: false,
      depthTest: false,
    });
    bgScene.add(new THREE.Mesh(bgGeo, bgMat));

    const makeCardMaterial = () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uDisplace: { value: displaceTargetRef.current },
          uMouse: { value: new THREE.Vector2(0, 0) },
          uColorA: { value: new THREE.Color(0x0b0e1e) },
          uColorB: { value: new THREE.Color(0x6366f1) },
          uFresnel: { value: 2.6 },
          uGrain: { value: 0.04 },
          uFocus: { value: 0 },
        },
        vertexShader: CARD_VS,
        fragmentShader: CARD_FS,
        transparent: true,
        side: THREE.DoubleSide,
      });

    interface CardMeta {
      mesh: THREE.Mesh;
      mat: THREE.ShaderMaterial;
      baseX: number;
      baseY: number;
      baseZ: number;
      baseRX: number;
      baseRY: number;
      floatOffset: number;
      floatSpeed: number;
    }

    // <----INSERT YOUR CARD DESIGN----->
    const cards: CardMeta[] = [];
    const cardCount = 16;
    const cardGeo = new THREE.PlaneGeometry(1.55, 2.15, 28, 36);

    for (let i = 0; i < cardCount; i++) {
      const angle = (i / cardCount) * Math.PI * 2;
      const ring = 2.6 + (i % 3) * 1.45;
      const baseX = Math.cos(angle) * ring * 1.45;
      const baseY = Math.sin(angle) * ring * 0.72;
      const baseZ = ((i % 5) - 2) * 1.15;
      const baseRX = Math.sin(angle) * 0.28;
      const baseRY = -Math.cos(angle) * 0.36;

      const mat = makeCardMaterial();
      // <----INSERT YOUR CARD DESIGN----->
      const mesh = new THREE.Mesh(cardGeo, mat);
      mesh.position.set(baseX, baseY, baseZ);
      mesh.rotation.set(baseRX, baseRY, 0);
      scene.add(mesh);

      cards.push({
        mesh,
        mat,
        baseX,
        baseY,
        baseZ,
        baseRX,
        baseRY,
        floatOffset: i * 0.55,
        floatSpeed: 0.55 + (i % 4) * 0.2,
      });
    }

    const onResize = () => {
      if (disposed) return;
      const w = stage.clientWidth || 1;
      const h = stage.clientHeight || 1;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    ro?.observe(stage);
    window.addEventListener('resize', onResize);

    const onPointerMove = (e: PointerEvent) => {
      const rect = stage.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      mouseRef.current.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouseRef.current.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };
    stage.addEventListener('pointermove', onPointerMove, { passive: true });

    let spread = spreadTargetRef.current;
    let smoothDisplace = displaceTargetRef.current;
    const smoothMouse = new THREE.Vector2(0, 0);
    let smoothScroll = 0;
    const start = performance.now();

    const renderFrame = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const t = isReducedMotion ? 0 : (performance.now() - start) * 0.001;
      spread += (spreadTargetRef.current - spread) * 0.06;
      smoothDisplace += (displaceTargetRef.current - smoothDisplace) * 0.18;
      smoothMouse.lerp(new THREE.Vector2(mouseRef.current.x, mouseRef.current.y), 0.1);

      const spTarget = isScrollModeRef.current ? scrollRef.current : 0;
      smoothScroll += (spTarget - smoothScroll) * (isReducedMotion ? 1 : 0.36);
      const scrollEngage = THREE.MathUtils.smoothstep(smoothScroll, 0.0, 0.04);
      const seqNorm = THREE.MathUtils.clamp((smoothScroll - 0.04) / 0.94, 0, 1);
      const focusIdx = seqNorm * (cardCount - 1);

      bgMat.uniforms.uTime.value = t + smoothScroll * 2.5;
      bgMat.uniforms.uMouse.value.copy(smoothMouse);

      for (let i = 0; i < cards.length; i++) {
        const c = cards[i];
        const d = i - focusIdx;
        const focus = scrollEngage * Math.exp(-(d * d) * 2.4);
        const centerPull = THREE.MathUtils.smoothstep(scrollEngage * Math.exp(-(d * d) * 1.4), 0.15, 0.72);

        const baseTx = c.baseX * spread + smoothMouse.x * 0.9 * (1 - scrollEngage * 0.7);
        const baseTy = c.baseY * spread + smoothMouse.y * 0.65 * (1 - scrollEngage * 0.7);
        const baseTz =
          c.baseZ +
          Math.sin(t * c.floatSpeed + c.floatOffset) * 0.45 -
          scrollEngage * (1 - focus) * 1.35;

        const tx = THREE.MathUtils.lerp(baseTx, 0, centerPull);
        const ty = THREE.MathUtils.lerp(baseTy, 0, centerPull);
        const tz = THREE.MathUtils.lerp(baseTz, 5.25, centerPull);
        const targetRX = THREE.MathUtils.lerp(c.baseRX + smoothMouse.y * 0.25, 0, centerPull);
        const targetRY = THREE.MathUtils.lerp(c.baseRY + smoothMouse.x * 0.25, Math.sin(t * 0.8 + i) * 0.14 * focus, centerPull);
        const targetScale = 1 + centerPull * 0.26 - scrollEngage * (1 - centerPull) * 0.16;

        const lerpFactor = isScrollModeRef.current ? 0.42 : 0.06;
        c.mesh.position.x += (tx - c.mesh.position.x) * lerpFactor;
        c.mesh.position.y += (ty - c.mesh.position.y) * lerpFactor;
        c.mesh.position.z += (tz - c.mesh.position.z) * lerpFactor;
        c.mesh.rotation.x += (targetRX - c.mesh.rotation.x) * lerpFactor;
        c.mesh.rotation.y += (targetRY - c.mesh.rotation.y) * lerpFactor;
        c.mesh.scale.setScalar(c.mesh.scale.x + (targetScale - c.mesh.scale.x) * lerpFactor);
        c.mesh.renderOrder = focus > 0.45 ? 20 : i;

        c.mat.uniforms.uTime.value = t;
        c.mat.uniforms.uDisplace.value = smoothDisplace * (1 - focus * 0.65);
        c.mat.uniforms.uMouse.value.copy(smoothMouse);
        c.mat.uniforms.uFocus.value = focus;
      }

      const camTargetX = mouseRef.current.x * 1.4 * (1 - scrollEngage * 0.75);
      const camTargetY = 0.4 * (1 - scrollEngage * 0.75) + mouseRef.current.y * 0.9 * (1 - scrollEngage * 0.75);
      camera.position.x += (camTargetX - camera.position.x) * 0.06;
      camera.position.y += (camTargetY - camera.position.y) * 0.06;
      camera.lookAt(0, 0, 0);

      renderer.clear();
      renderer.render(bgScene, bgCam);
      renderer.clearDepth();
      renderer.render(scene, camera);
    };

    const animate = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      renderFrame();
      if (!isReducedMotion || isScrollModeRef.current) {
        rafId = requestAnimationFrame(animate);
      }
    };
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener('resize', onResize);
      stage.removeEventListener('pointermove', onPointerMove);
      bgGeo.dispose();
      bgMat.dispose();
      cardGeo.dispose();
      for (const c of cards) c.mat.dispose();
      renderer.dispose();
    };
  }, [isReducedMotion]);

  const heroReveal = isScrollMode ? Math.max(0, 1 - scrollProgress * 12) : 1;
  const scrollPct = Math.round(scrollProgress * 100);
  const activeCardIdx = Math.min(16, Math.max(1, Math.round(Math.max(0, (scrollProgress - 0.04) / 0.94) * 15) + 1));

  return (
    <section
      ref={containerRef}
      className={`relative isolate w-full ${isScrollMode ? 'min-h-[340vh] overflow-x-clip' : 'min-h-screen overflow-hidden'} bg-[#06070A] text-white`}
      role="region"
      aria-label="Spatial 3D interface hero"
    >
      <div
        ref={stageRef}
        className={
          isScrollMode
            ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-x-clip flex items-center'
            : 'relative w-full min-h-screen flex items-center'
        }
      >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 z-0 block w-full h-full pointer-events-none"
        aria-hidden="true"
      />

      {/* Radial focal contrast scrim */}
      <div
        className="absolute inset-0 z-[1] pointer-events-none transition-opacity duration-200"
        style={{
          opacity: heroReveal,
          background:
            'radial-gradient(circle at 50% 50%, rgba(6, 7, 10, 0.72) 0%, rgba(6, 7, 10, 0.28) 46%, rgba(6, 7, 10, 0) 76%)',
        }}
        aria-hidden="true"
      />

      {isScrollMode && scrollProgress > 0.02 && (
        <div className="absolute top-6 inset-x-6 z-20 flex items-center justify-between gap-4 pointer-events-none">
          <span className="px-3.5 py-1 rounded-full bg-[#0B0D18]/85 border border-[#818CF8]/45 text-[#C7D2FE] text-[11px] font-mono tracking-[0.22em] uppercase backdrop-blur-sm">
            CARD {String(activeCardIdx).padStart(2, '0')} / 16 · ZOOMED
          </span>
          <div className="flex items-center gap-2.5 bg-[#0B0D18]/85 border border-[#818CF8]/35 px-3 py-1 rounded-full backdrop-blur-sm">
            <span className="w-20 h-[2px] bg-white/15 overflow-hidden rounded-full" aria-hidden="true">
              <span className="block h-full bg-[#67E8F9]" style={{ width: `${scrollPct}%` }} />
            </span>
            <span className="text-[11px] font-mono text-[#67E8F9] font-bold tracking-[0.2em]">
              SCROLL · {String(scrollPct).padStart(2, '0')}%
            </span>
          </div>
        </div>
      )}

      <div
        className={`relative z-10 w-full mx-auto max-w-4xl px-6 py-20 flex flex-col items-center text-center pointer-events-none transition-all duration-300 ${
          heroReveal < 0.08 ? 'invisible' : ''
        }`}
        style={{
          opacity: heroReveal,
          transform: isScrollMode ? `scale(${0.92 + heroReveal * 0.08})` : undefined,
        }}
      >
        <span className="pointer-events-auto inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#0B0D18]/85 border border-[#818CF8]/45 text-[#C7D2FE] text-xs font-mono tracking-widest uppercase mb-6 backdrop-blur-sm">
          Spatial Render Engine · {FIELD_MODES[modeIdx].label}
        </span>

        <h1
          className="pointer-events-auto font-black tracking-tighter mb-5 leading-none bg-gradient-to-r from-[#A5B4FC] via-[#67E8F9] to-[#818CF8] bg-clip-text text-transparent"
          style={{ fontSize: 'clamp(2.6rem, 7vw, 5.75rem)', lineHeight: 0.96 }}
        >
          {heading}
        </h1>

        <p
          className="pointer-events-auto text-[#E0E7FF]/90 max-w-xl mx-auto mb-8 font-light leading-relaxed"
          style={{ fontSize: 'clamp(1rem, 1.5vw, 1.25rem)' }}
        >
          {subheading}
        </p>

        {/* Field choreography presets */}
        <div
          className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 mb-8"
          role="tablist"
          aria-label="Spatial field formations"
        >
          {FIELD_MODES.map((m, idx) => (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={modeIdx === idx}
              onClick={() => setModeIdx(idx)}
              className={`px-3.5 py-1.5 rounded-md text-xs font-mono uppercase tracking-wider border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE] ${
                modeIdx === idx
                  ? 'bg-[#6366F1] border-[#818CF8] text-white font-bold'
                  : 'bg-[#0B0D18]/80 border-[#818CF8]/35 text-[#C7D2FE] hover:border-[#22D3EE]'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setFieldEntered((v) => !v)}
          aria-pressed={fieldEntered}
          className="pointer-events-auto inline-flex items-center justify-center gap-2.5 px-8 py-4 bg-[#6366F1] text-white font-mono text-sm uppercase tracking-widest font-bold rounded-lg hover:bg-[#4F46E5] transition-all duration-300 shadow-[0_0_26px_rgba(99,102,241,0.5)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE]"
          aria-label={ctaLabel}
        >
          <span>{fieldEntered ? 'Collapse Field Depth' : ctaLabel}</span>
          <span aria-hidden="true">▸</span>
        </button>

        <div className="mt-14 pointer-events-none">
          <div className="w-10 h-px bg-[#818CF8]/60 mx-auto" />
          <p className="text-xs text-[#A5B4FC]/90 font-mono mt-2.5 tracking-[0.25em] uppercase">
            {fieldEntered ? '16 VOLUMETRIC SURFACES EXPANDED' : 'FIELD ACTIVE'}
          </p>
        </div>
      </div>
      </div>
    </section>
  );
}

export default COMP_010_Spatial3DInterface;
