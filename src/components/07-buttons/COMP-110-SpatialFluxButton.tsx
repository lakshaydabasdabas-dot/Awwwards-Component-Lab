import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import * as THREE from 'three';

/**
 * COMP-110 — SpatialFluxButton
 * Category: 07-buttons · Spatial and 3D interfaces
 *
 * Obsidian Indigo / Mercury art-directed world (#06070A / #6366F1).
 * A full-stage Three.js WebGL spatial 3D monolith button: fixes the camera frustum
 * clipping plane, renders an iridescent shaded 3D card + volumetric particle field,
 * and tilts magnetically toward the pointer with mode switching & keyboard ARIA.
 */

interface COMP_110_Props {
  label?: string;
  onPress?: () => void;
  className?: string;
}

// <----INSERT YOUR BUTTON / CTA DESIGN----->
const FLUX_MODES = [
  { id: 'mercury', label: 'Mercury', color: 0x6366f1, emissive: 0x2563eb, hex: '#6366F1' },
  { id: 'cyan', label: 'Ion Cyan', color: 0x38bdf8, emissive: 0x0284c7, hex: '#38BDF8' },
  { id: 'violet', label: 'Prism', color: 0xa855f7, emissive: 0x6d28d9, hex: '#A855F7' },
];

// <----INSERT YOUR BUTTON / CTA DESIGN----->
export function COMP_110_SpatialFluxButton({
  label = 'ENTER SPACE',
  onPress,
  className = '',
}: COMP_110_Props = {}) {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const onPressRef = useRef(onPress);
  const targetRef = useRef({ x: 14, y: -9 });
  const currentRef = useRef({ x: 14, y: -9 });
  const isPressedRef = useRef(false);
  const warpRef = useRef(0);
  const reducedRef = useRef(false);
  const modeRef = useRef(FLUX_MODES[0]);

  const [isPressed, setIsPressed] = useState(false);
  const [warpCount, setWarpCount] = useState(0);
  const [modeIdx, setModeIdx] = useState(0);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    onPressRef.current = onPress;
  }, [onPress]);

  useEffect(() => {
    modeRef.current = FLUX_MODES[modeIdx];
  }, [modeIdx]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      reducedRef.current = mq.matches;
      setPrefersReducedMotion(mq.matches);
    };
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  // Single WebGL scene initialized once per mount with proper far clipping plane.
  useEffect(() => {
    const canvas = canvasRef.current;
    const section = sectionRef.current;
    if (!canvas || !section) return;

    let disposed = false;
    let rafId = 0;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(44, 1.5, 0.1, 1000);
    camera.position.set(0, 0, 210);

    // <----INSERT YOUR CARD DESIGN----->
    const cardGeo = new THREE.BoxGeometry(156, 72, 8, 24, 12, 2);
    const cardMat = new THREE.ShaderMaterial({
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vViewPos;
        uniform float uTime;
        uniform float uWarp;
        void main() {
          vUv = uv;
          vec3 pos = position;
          float dist = length(uv - 0.5);
          pos.z += sin(dist * 12.0 - uTime * 3.0) * uWarp * 4.5;
          vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
          vViewPos = -mvPos.xyz;
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vViewPos;
        uniform float uTime;
        uniform float uWarp;
        uniform vec3 uColor;
        uniform vec3 uEmissive;
        void main() {
          vec3 N = normalize(vNormal);
          vec3 V = normalize(vViewPos);
          float ndotv = clamp(abs(dot(N, V)), 0.0, 1.0);
          float fresnel = pow(1.0 - ndotv, 2.2);

          float sweepCoord = vUv.x * 0.72 + vUv.y * 0.58 + sin(uTime * 0.65) * 0.08;
          float sheen = exp(-pow((sweepCoord - 0.68) * 4.2, 2.0));
          float grain = fract(sin(dot(floor(vUv * vec2(180.0, 90.0)), vec2(12.9898, 78.233))) * 43758.5453);

          float gx = smoothstep(0.47, 0.5, abs(fract(vUv.x * 10.0) - 0.5));
          float gy = smoothstep(0.47, 0.5, abs(fract(vUv.y * 5.0) - 0.5));
          float gridLine = max(gx, gy);

          vec3 baseDark = mix(vec3(0.04, 0.05, 0.11), uEmissive * 0.68, 0.35 + 0.45 * vUv.y);
          vec3 color = baseDark;
          color += uColor * (0.24 * (1.0 - length(vUv - 0.5)) + sheen * 0.62);
          color += mix(uColor, vec3(0.92, 0.96, 1.0), 0.55) * fresnel * 0.9;
          color += uColor * gridLine * 0.14;
          color += (grain - 0.5) * 0.03;

          float d = length(vUv - 0.5);
          float ring = exp(-pow((d - (1.0 - uWarp) * 0.65) * 18.0, 2.0)) * uWarp;
          color += vec3(0.88, 0.94, 1.0) * ring * 0.85;

          float edge = smoothstep(0.44, 0.495, max(abs(vUv.x - 0.5), abs(vUv.y - 0.5)));
          color += uColor * edge * 0.5;

          gl_FragColor = vec4(color, 1.0);
        }
      `,
      uniforms: {
        uTime: { value: 0 },
        uWarp: { value: 0 },
        uColor: { value: new THREE.Color(modeRef.current.color) },
        uEmissive: { value: new THREE.Color(modeRef.current.emissive) },
      },
    });
    // <----INSERT YOUR CARD DESIGN----->
    const card = new THREE.Mesh(cardGeo, cardMat);
    card.position.z = 12;
    scene.add(card);

    // Wireframe spatial halo cage around the monolith
    // <----3D-DESIGN OF YOUR CHOICE----->
    const haloGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(168, 82, 12));
    const haloMat = new THREE.LineBasicMaterial({ color: 0xa5b4fc, transparent: true, opacity: 0.55 });
    const halo = new THREE.LineSegments(haloGeo, haloMat);
    card.add(halo);

    const grainCount = 160;
    // <----3D-DESIGN OF YOUR CHOICE----->
    const grainGeo = new THREE.BufferGeometry();
    const grainPos = new Float32Array(grainCount * 3);
    const grainAlpha = new Float32Array(grainCount);
    for (let i = 0; i < grainCount; i++) {
      grainPos[i * 3] = (Math.random() - 0.5) * 380;
      grainPos[i * 3 + 1] = (Math.random() - 0.5) * 240;
      grainPos[i * 3 + 2] = (Math.random() - 0.5) * 90 - 25;
      grainAlpha[i] = 0.35 + Math.random() * 0.65;
    }
    grainGeo.setAttribute('position', new THREE.BufferAttribute(grainPos, 3));
    grainGeo.setAttribute('aAlpha', new THREE.BufferAttribute(grainAlpha, 1));

    // <----3D-DESIGN OF YOUR CHOICE----->
    const grainMat = new THREE.ShaderMaterial({
      vertexShader: `
        attribute float aAlpha;
        varying float vAlpha;
        void main() {
          vAlpha = aAlpha;
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = 2.6 * (220.0 / max(1.0, -mvPosition.z));
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        varying float vAlpha;
        void main() {
          float r = length(gl_PointCoord - 0.5);
          if (r > 0.5) discard;
          float alpha = (1.0 - r * 2.0) * vAlpha * 0.75;
          gl_FragColor = vec4(0.68, 0.72, 1.0, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
    });
    // <----3D-DESIGN OF YOUR CHOICE----->
    const grain = new THREE.Points(grainGeo, grainMat);
    scene.add(grain);

    const resize = () => {
      if (disposed || !section) return;
      const w = Math.max(320, section.clientWidth);
      const h = Math.max(480, section.clientHeight);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
    };
    resize();

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(section);
    window.addEventListener('resize', resize);

    const start = performance.now();
    const animate = (now: number) => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const t = (now - start) * 0.001;

      cardMat.uniforms.uTime.value = t;
      cardMat.uniforms.uWarp.value = warpRef.current;
      cardMat.uniforms.uColor.value.setHex(modeRef.current.color);
      cardMat.uniforms.uEmissive.value.setHex(modeRef.current.emissive);

      currentRef.current.x += (targetRef.current.x - currentRef.current.x) * 0.14;
      currentRef.current.y += (targetRef.current.y - currentRef.current.y) * 0.14;

      if (!reducedRef.current) {
        card.rotation.x = (currentRef.current.y / 180) * Math.PI + Math.sin(t * 0.9) * 0.04;
        card.rotation.y = (currentRef.current.x / 180) * Math.PI + Math.cos(t * 0.7) * 0.05;
        card.position.z = 12 + warpRef.current * 14;
        grain.rotation.y = t * 0.05;
        grain.rotation.x = t * 0.025;
      } else {
        card.rotation.set(0, 0, 0);
        card.position.z = 12;
      }

      const pressScale = isPressedRef.current ? 0.93 : 1.0 + warpRef.current * 0.06;
      card.scale.set(pressScale, pressScale, 1);
      warpRef.current *= 0.9;
      if (warpRef.current < 0.01) warpRef.current = 0;

      renderer.render(scene, camera);
      if (!reducedRef.current) {
        rafId = requestAnimationFrame(animate);
      }
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener('resize', resize);
      cardGeo.dispose();
      cardMat.dispose();
      haloGeo.dispose();
      haloMat.dispose();
      grainGeo.dispose();
      grainMat.dispose();
      renderer.dispose();
    };
  }, [prefersReducedMotion]);

  const triggerFlux = useCallback(() => {
    isPressedRef.current = true;
    warpRef.current = 1;
    setIsPressed(true);
    setWarpCount((c) => c + 1);
    onPressRef.current?.();
  }, []);

  const releaseFlux = useCallback(() => {
    isPressedRef.current = false;
    setIsPressed(false);
  }, []);

  return (
    <section
      ref={sectionRef}
      onPointerMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const nx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
        const ny = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
        targetRef.current = { x: nx * 38, y: ny * -28 };
      }}
      onPointerLeave={() => {
        targetRef.current = { x: 14, y: -9 };
      }}
      className={[
        'relative w-full min-h-[680px] rounded-[2rem] overflow-hidden border border-[#6366F1]/25 bg-[#06070A] text-[#E5E7EB] px-8 py-10 md:px-14 md:py-12 flex flex-col justify-between',
        className,
      ]
        .join(' ')
        .trim()}
      data-component="COMP-110"
      role="region"
      aria-label="Spatial 3D flux button studio"
    >
      {/* Full-stage Three.js 3D WebGL scene */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full z-0 block" />

      <header className="relative z-10 pointer-events-none flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
        <div className="flex items-center gap-3">
          <span
            className="h-2.5 w-2.5 rounded-full"
            style={{
              backgroundColor: FLUX_MODES[modeIdx].hex,
              boxShadow: `0 0 12px ${FLUX_MODES[modeIdx].hex}`,
            }}
            aria-hidden="true"
          />
          <span className="font-mono text-xs font-semibold uppercase tracking-[0.22em] text-indigo-300">
            COMP-110 · SPATIAL FLUX MONOLITH
          </span>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          {FLUX_MODES.map((m, idx) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setModeIdx(idx)}
              aria-pressed={modeIdx === idx}
              className="rounded-lg border px-3 py-1 font-mono text-[11px] uppercase tracking-wider transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
              style={{
                borderColor: modeIdx === idx ? m.hex : 'rgba(255,255,255,0.18)',
                backgroundColor: modeIdx === idx ? `${m.hex}33` : 'rgba(6,7,10,0.65)',
                color: modeIdx === idx ? '#ffffff' : '#94a3b8',
              }}
            >
              {m.label}
            </button>
          ))}
        </div>
      </header>

      {/* Center Interactive CTA Label Target Aligned Over 3D WebGL Card */}
      <div className="relative z-10 pointer-events-none my-auto flex items-center justify-center">
        <div
          data-preview-ready="true"
          data-reduced-motion={prefersReducedMotion ? 'true' : 'false'}
          role="button"
          tabIndex={0}
          aria-label={label}
          aria-pressed={isPressed}
          onPointerDown={triggerFlux}
          onPointerUp={releaseFlux}
          onPointerLeave={releaseFlux}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              triggerFlux();
            }
          }}
          onKeyUp={releaseFlux}
          className="pointer-events-auto inline-flex items-center justify-center w-[280px] h-[112px] rounded-xl cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
        >
          <span
            className="pointer-events-none font-mono text-sm font-bold tracking-[0.24em] uppercase text-white"
            style={{
              transform: isPressed ? 'scale(0.94)' : 'scale(1)',
              transition: prefersReducedMotion ? 'none' : 'transform 0.14s ease-out',
              textShadow: '0 2px 16px rgba(6,7,10,0.85)',
            }}
          >
            {label}
          </span>
        </div>
      </div>

      <footer className="relative z-10 pointer-events-none border-t border-white/10 pt-5 flex flex-wrap items-center justify-between gap-4 text-xs font-mono text-slate-300">
        <span>3D metallic shader monolith · volumetric starfield</span>
        <span className="tabular-nums text-indigo-300">
          WARPS: {String(warpCount).padStart(2, '0')} · {FLUX_MODES[modeIdx].label.toUpperCase()}
        </span>
      </footer>
    </section>
  );
}

export default COMP_110_SpatialFluxButton;
