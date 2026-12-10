import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

export interface COMP133Props {
  className?: string;
  height?: string;
}

// <----INSERT YOUR CHART DATA----->
const SEASONS = [
  { id: 'ss26', label: 'SS26', engagement: '88', reach: '44', amp: 1.0, tint: 0.25 },
  { id: 'aw26', label: 'AW26', engagement: '94', reach: '62', amp: 1.45, tint: 0.65 },
  { id: 'cruise', label: 'CRUISE', engagement: '79', reach: '51', amp: 0.72, tint: 0.9 },
] as const;

/**
 * COMP-133 — High-Fashion Editorial Data-Viz
 * World: Swiss Ivory / Vermilion (#F5F3EE / #FF3B00)
 * Technique: Three.js GLSL iridescent fresnel ribbon data-sculpture + particle metrics,
 * clamp variable-width optical typography, magnetic pointer tracking.
 * Mounts full interactive visuals at frame 0. Zero required props. Mobile 390px safe.
 */
// <----INSERT YOUR CHART DATA----->
export function COMP_133_HighFashionEditorialViz({
  className = '',
  height = 'min(90vh, 720px)',
}: COMP133Props = {}) {
  const containerRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [seasonIdx, setSeasonIdx] = useState(0);
  const [ready, setReady] = useState(false);

  const simRef = useRef({ px: 0, py: 0, tx: 0, ty: 0, amp: 1.0, tint: 0.25 });

  useEffect(() => {
    const s = SEASONS[seasonIdx];
    simRef.current.amp = s.amp;
    simRef.current.tint = s.tint;
  }, [seasonIdx]);

  const handleMove = useCallback((e: PointerEvent) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    simRef.current.tx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    simRef.current.ty = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return undefined;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setReady(true);
      return undefined;
    }

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0xf5f3ee, 0.018);

    const w0 = Math.max(1, container.clientWidth);
    const h0 = Math.max(1, container.clientHeight);
    const camera = new THREE.PerspectiveCamera(45, w0 / h0, 0.1, 100);
    camera.position.set(0, 0, 7.2);

    renderer.setSize(w0, h0, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0xf5f3ee, 1);

    // ---- Iridescent fresnel couture ribbon (open smooth S-curve, zero self-intersection) ----
    const ribbonVertex = `
      varying vec3 vNormal;
      varying vec3 vView;
      varying float vUv;
      uniform float uTime;
      uniform float uAmp;
      void main() {
        vUv = uv.x;
        vec3 pos = position;
        pos.x += sin(pos.y * 0.65 + uTime * 0.7) * 0.22 * uAmp;
        pos.z += cos(pos.y * 0.55 - uTime * 0.5) * 0.28 * uAmp;
        pos.y += sin(pos.x * 0.7 + uTime * 0.6) * 0.08 * uAmp;
        vNormal = normalize(normalMatrix * normal);
        vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
        vView = normalize(-mvPosition.xyz);
        gl_Position = projectionMatrix * mvPosition;
      }
    `;

    const ribbonFragment = `
      precision highp float;
      varying vec3 vNormal;
      varying vec3 vView;
      varying float vUv;
      uniform float uTime;
      uniform float uTint;

      void main() {
        vec3 n = normalize(vNormal);
        vec3 v = normalize(vView);
        float ndotv = clamp(dot(n, v), 0.0, 1.0);
        float fresnel = pow(1.0 - ndotv, 2.5);

        vec3 keyLight = normalize(vec3(0.45, 0.75, 0.55));
        float diff = 0.55 + 0.45 * max(dot(n, keyLight), 0.0);

        vec3 pearl = vec3(0.976, 0.965, 0.945);
        vec3 vermilion = vec3(1.0, 0.231, 0.0);
        vec3 coral = vec3(0.988, 0.52, 0.46);
        vec3 iris = mix(vec3(0.32, 0.56, 0.96), vec3(0.96, 0.42, 0.68), sin(uTime * 0.6 + vUv * 6.283 + uTint * 3.14) * 0.5 + 0.5);

        float sheen = 0.5 + 0.5 * sin(vUv * 18.0 - uTime * 0.9);
        vec3 base = mix(pearl, coral, 0.28 + sheen * 0.14) * diff;
        vec3 color = mix(base, vermilion, fresnel * 0.85) + iris * fresnel * 0.35;

        gl_FragColor = vec4(color, 1.0);
      }
    `;

    // <----3D-DESIGN OF YOUR CHOICE----->
    const ribbonMat = new THREE.ShaderMaterial({
      vertexShader: ribbonVertex,
      fragmentShader: ribbonFragment,
      uniforms: {
        uTime: { value: 0 },
        uAmp: { value: 1.0 },
        uTint: { value: 0.25 },
      },
      side: THREE.FrontSide,
      depthWrite: true,
    });

    const spine = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(-3.3, -3.55, 0.7),
        new THREE.Vector3(-1.3, -1.45, -0.55),
        new THREE.Vector3(0.25, 0.1, 0.65),
        new THREE.Vector3(1.55, 1.6, -0.48),
        new THREE.Vector3(3.45, 3.6, 0.6),
      ],
      false,
    );
    // <----3D-DESIGN OF YOUR CHOICE----->
    const ribbon = new THREE.TubeGeometry(spine, 140, 0.45, 36, false);
    const ribbonMesh = new THREE.Mesh(ribbon, ribbonMat);
    ribbonMesh.scale.set(1.0, 1.0, 0.36);
    ribbonMesh.position.x = 0.45;
    scene.add(ribbonMesh);

    // ---- Particle metrics cloud ----
    const particleCount = 140;
    const posAttr = new Float32Array(particleCount * 3);
    const velAttr = new Float32Array(particleCount);
    const scaleAttr = new Float32Array(particleCount);
    for (let i = 0; i < particleCount; i++) {
      posAttr[i * 3] = (Math.random() - 0.5) * 9.5;
      posAttr[i * 3 + 1] = (Math.random() - 0.5) * 8.5;
      posAttr[i * 3 + 2] = (Math.random() - 0.5) * 4;
      velAttr[i] = 0.15 + Math.random() * 0.4;
      scaleAttr[i] = 0.05 + Math.random() * 0.12;
    }
    // <----3D-DESIGN OF YOUR CHOICE----->
    const particlesGeo = new THREE.BufferGeometry();
    particlesGeo.setAttribute('position', new THREE.BufferAttribute(posAttr, 3));
    particlesGeo.setAttribute('aVel', new THREE.BufferAttribute(velAttr, 1));
    particlesGeo.setAttribute('aScale', new THREE.BufferAttribute(scaleAttr, 1));

    const particlesVert = `
      attribute float aVel;
      attribute float aScale;
      varying float vAlpha;
      uniform float uTime;
      void main() {
        vec3 pos = position;
        pos.y += sin(uTime * aVel * 1.4 + position.x) * 0.14;
        pos.x += cos(uTime * aVel * 1.1 + position.y) * 0.1;
        vAlpha = sin(uTime * aVel + position.z * 0.5) * 0.4 + 0.55;
        vec4 mv = modelViewMatrix * vec4(pos, 1.0);
        gl_PointSize = aScale * (260.0 / max(1.0, -mv.z));
        gl_Position = projectionMatrix * mv;
      }
    `;
    const particlesFrag = `
      precision highp float;
      varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        if (d > 0.5) discard;
        float alpha = (1.0 - smoothstep(0.05, 0.5, d)) * vAlpha;
        gl_FragColor = vec4(0.11, 0.11, 0.11, alpha * 0.75);
      }
    `;
    // <----3D-DESIGN OF YOUR CHOICE----->
    const particlesMat = new THREE.ShaderMaterial({
      vertexShader: particlesVert,
      fragmentShader: particlesFrag,
      uniforms: { uTime: { value: 0 } },
      transparent: true,
      depthWrite: false,
    });
    // <----3D-DESIGN OF YOUR CHOICE----->
    const particleSystem = new THREE.Points(particlesGeo, particlesMat);
    scene.add(particleSystem);

    container.addEventListener('pointermove', handleMove);

    const onResize = () => {
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    ro?.observe(container);
    window.addEventListener('resize', onResize);

    let disposed = false;
    let rafId = 0;
    const start = performance.now();

    const tick = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const t = prefersReduced ? 0.5 : (performance.now() - start) * 0.001;
      const s = simRef.current;

      ribbonMat.uniforms.uTime.value = t;
      ribbonMat.uniforms.uAmp.value += (s.amp - ribbonMat.uniforms.uAmp.value) * 0.08;
      ribbonMat.uniforms.uTint.value += (s.tint - ribbonMat.uniforms.uTint.value) * 0.08;
      particlesMat.uniforms.uTime.value = t;

      s.px += (s.tx - s.px) * 0.08;
      s.py += (s.ty - s.py) * 0.08;
      ribbonMesh.rotation.x = s.py * 0.22;
      ribbonMesh.rotation.y = s.px * 0.32;
      ribbonMesh.position.x = 0.45 + s.px * 0.45;
      ribbonMesh.position.y = -s.py * 0.32;

      particleSystem.rotation.y = t * 0.1;
      particleSystem.position.x = Math.sin(t * 0.5) * 0.35;

      renderer.render(scene, camera);
      if (!prefersReduced) {
        rafId = requestAnimationFrame(tick);
      }
    };
    tick();
    setReady(true);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      container.removeEventListener('pointermove', handleMove);
      window.removeEventListener('resize', onResize);
      ribbon.dispose();
      ribbonMat.dispose();
      particlesGeo.dispose();
      particlesMat.dispose();
      renderer.dispose();
    };
  }, [handleMove]);

  const activeSeason = SEASONS[seasonIdx];

  return (
    <section
      ref={containerRef}
      data-preview-ready={ready ? 'true' : 'false'}
      className={`relative w-full min-h-[680px] overflow-hidden bg-[#f5f3ee] text-[#111111] ${className}`}
      style={{ height }}
      role="region"
      aria-label="High-fashion editorial data-sculpture"
    >
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block z-0" aria-hidden="true" />
      {/* Editorial overlay — clamp variable-width optical typography */}
      <div className="absolute inset-0 z-10 flex flex-col justify-between p-8 md:p-10 pointer-events-none">
        <div className="flex flex-col items-start">
          <span className="text-[clamp(0.75rem,0.7rem+0.35vw,1rem)] tracking-[0.18em] uppercase text-[#ff3b00]/85 font-semibold mb-2">
            Editorial data-sculpture · {activeSeason.label} · {new Date().getFullYear()}
          </span>
          <h2
            className="text-[clamp(2.5rem,2rem+2.5vw,5rem)] leading-tight font-serif font-bold tracking-tighter text-[#111111] mb-4"
            style={{ fontVariationSettings: `'wght' 800` }}
          >
            Maison<span style={{ color: '#ff3b00' }}>.</span>Metrics
          </h2>
          <p className="text-[clamp(0.95rem,0.85rem+0.3vw,1.2rem)] leading-relaxed max-w-[44ch] text-[#111111]/75 font-light">
            A kinetic data-sculpture that translates seasonal metrics into an iridescent
            fresnel ribbon. Magnetic pointer deforms the form; particles trace the data flow.
          </p>
        </div>

        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="flex items-center gap-2 pointer-events-auto" role="group" aria-label="Seasonal telemetry">
            {SEASONS.map((s, idx) => {
              const selected = idx === seasonIdx;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSeasonIdx(idx)}
                  aria-pressed={selected}
                  className={`px-3.5 py-1.5 rounded-full font-mono text-[11px] font-bold tracking-widest uppercase border transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[#ff3b00] text-[#f5f3ee] border-[#ff3b00]'
                      : 'bg-[#f5f3ee]/70 text-[#111111] border-[#111111]/25 hover:border-[#ff3b00]'
                  }`}
                >
                  {s.label}
                </button>
              );
            })}
          </div>

          <div className="space-y-2 text-right">
            <div className="flex items-baseline justify-end gap-2">
              <span className="text-[#ff3b00] font-mono font-bold text-[clamp(1.75rem,1.3rem+1.2vw,2.5rem)] leading-none tabular-nums">
                {activeSeason.engagement}
              </span>
              <span className="text-[#111111]/65 text-xs font-semibold tracking-wider uppercase">engagement</span>
            </div>
            <div className="flex items-baseline justify-end gap-2">
              <span className="text-[#111111] font-mono font-bold text-[clamp(1.3rem,1rem+0.9vw,1.8rem)] leading-none tabular-nums">
                {activeSeason.reach}
              </span>
              <span className="text-[#111111]/65 text-xs font-semibold tracking-wider uppercase">reach</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default COMP_133_HighFashionEditorialViz;
