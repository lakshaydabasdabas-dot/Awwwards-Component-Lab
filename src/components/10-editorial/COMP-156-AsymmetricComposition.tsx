import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

/**
 * COMP-156 — AsymmetricComposition
 * High-Fashion Lookbook Commerce | Editorial / Asymmetric compositions
 *
 * Museum-grade Three.js asymmetric composition system.
 * - Floating 3D architectural monolith shards with custom GLSL displacement
 * - Asymmetrical golden-ratio spiral / cantilever / orbital layouts with spring lerping
 * - Tactile mineral charcoal, raw limestone, and vermilion lacquer finishes
 * - Swiss Ivory #F5F3EE / Vermilion #FF3B00 / Charcoal #1B1816 studio palette
 * - Zero props. Instant mount at frame 0. Full keyboard ARIA. 390px mobile.
 */

type Formation = 'spiral' | 'cantilever' | 'orbit';

const FORMATION_INFO: Record<
  Formation,
  { label: string; ratio: string; note: string }
> = {
  spiral: {
    label: 'Golden Spiral',
    ratio: 'φ 137.5° · FIBONACCI',
    note: 'Twelve beveled monoliths suspended along a golden-angle logarithmic field.',
  },
  cantilever: {
    label: 'Cantilever',
    ratio: 'ASYMMETRIC · 7:5 GRID',
    note: 'Counterbalanced architectural planes shifted off-axis for editorial tension.',
  },
  orbit: {
    label: 'Eccentric Orbit',
    ratio: 'ELLIPTICAL · 1.618:1',
    note: 'Inclined satellite slabs tracing an asymmetric orbital trajectory.',
  },
};

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const SHARD_VS = `
  varying vec2 vUv;
  varying vec3 vViewNormal;
  varying float vDepth;
  uniform float uTime;
  uniform vec2 uMouse;
  uniform float uStrength;
  uniform float uSeed;

  void main() {
    vUv = uv;
    float d = distance(uv, uMouse);
    float wave = sin(d * 14.0 - uTime * 3.0 + uSeed * 4.0) * exp(-d * 3.2);
    float twist = sin(position.y * 2.6 + uTime * 1.1 + uSeed) * 0.08 * uStrength;

    vec3 pos = position;
    pos.z += (wave * 0.14 + twist) * uStrength;
    pos.x += cos(position.y * 1.8 + uTime * 0.9 + uSeed) * 0.04 * uStrength;

    vViewNormal = normalize(normalMatrix * normal);
    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    vDepth = clamp((-mvPosition.z - 4.0) / 6.0, 0.0, 1.0);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const SHARD_FS = `
  varying vec2 vUv;
  varying vec3 vViewNormal;
  varying float vDepth;
  uniform float uTime;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uRimColor;

  void main() {
    vec3 N = normalize(vViewNormal);
    vec3 L = normalize(vec3(0.45, 0.75, 0.9));
    float diff = max(dot(N, L), 0.0);
    float fresnel = pow(1.0 - clamp(abs(dot(N, vec3(0.0, 0.0, 1.0))), 0.0, 1.0), 2.2);

    vec3 base = mix(uColorA, uColorB, 0.25 + diff * 0.65 + vUv.y * 0.15);
    float grain = (fract(sin(dot(vUv * 12.0 + uTime * 0.01, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.02;
    vec3 rim = uRimColor * fresnel * 0.65;
    vec3 color = mix(base + rim + grain, vec3(0.961, 0.953, 0.933), vDepth * 0.16);

    gl_FragColor = vec4(color, 1.0);
  }
`;

const SHARD_COUNT = 12;

// <----INSERT YOUR TYPOGRAPHY / COPY----->
export function COMP_156_AsymmetricComposition({
  className = '',
  style = {},
}: {
  className?: string;
  style?: React.CSSProperties;
} = {}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [formation, setFormation] = useState<Formation>('spiral');
  const [tension, setTension] = useState<number>(0.85);

  const formationRef = useRef<Formation>(formation);
  const tensionRef = useRef<number>(tension);
  useEffect(() => {
    formationRef.current = formation;
  }, [formation]);
  useEffect(() => {
    tensionRef.current = tension;
  }, [tension]);

  const [reducedMotion, setReducedMotion] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );
  const reducedRef = useRef(reducedMotion);
  useEffect(() => {
    reducedRef.current = reducedMotion;
  }, [reducedMotion]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const container = hostRef.current;
    if (!container) return undefined;

    let disposed = false;
    let rafId = 0;

    const getSize = () => {
      const r = container.getBoundingClientRect();
      return {
        w: Math.max(1, Math.floor(r.width || container.clientWidth || 800)),
        h: Math.max(1, Math.floor(r.height || container.clientHeight || 600)),
      };
    };

    const { w: initW, h: initH } = getSize();
    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf5f3ee);

    const camera = new THREE.PerspectiveCamera(46, initW / initH, 0.1, 100);
    camera.position.set(0, 0, 7.2);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    renderer.setSize(initW, initH);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0xf5f3ee, 1);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const makeMaterial = (a: number, b: number, rim: number, seed: number) =>
      // <----3D-DESIGN OF YOUR CHOICE----->
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uMouse: { value: new THREE.Vector2(0.5, 0.5) },
          uStrength: { value: tensionRef.current },
          uSeed: { value: seed },
          uColorA: { value: new THREE.Color(a) },
          uColorB: { value: new THREE.Color(b) },
          uRimColor: { value: new THREE.Color(rim) },
        },
        vertexShader: SHARD_VS,
        fragmentShader: SHARD_FS,
        side: THREE.DoubleSide,
      });

    const materials = [
      makeMaterial(0x1b1816, 0x3b3530, 0xff3b00, 0.3), // Obsidian Charcoal
      makeMaterial(0xd7cfc2, 0xbab0a0, 0xc85a32, 1.4), // Raw Travertine
      makeMaterial(0xd93200, 0xff5a28, 0x1b1816, 2.5), // Vermilion Lacquer
    ];

    const shards: THREE.Mesh[] = [];
    const geometries: THREE.BufferGeometry[] = [];

    for (let i = 0; i < SHARD_COUNT; i++) {
      const w = 0.42 + ((i * 37) % 10) * 0.045;
      const h = 0.56 + ((i * 53) % 10) * 0.065;
      const d = 0.22 + (i % 3) * 0.08;
      // <----3D-DESIGN OF YOUR CHOICE----->
      const geo = new THREE.BoxGeometry(w, h, d, 6, 6, 3);

      // Subtle architectural bevel/skew for asymmetry
      const posAttr = geo.attributes.position;
      for (let v = 0; v < posAttr.count; v++) {
        const px = posAttr.getX(v);
        const py = posAttr.getY(v);
        posAttr.setX(v, px + py * 0.16 * (i % 2 === 0 ? 1 : -1));
        posAttr.setY(v, py + px * 0.1 * Math.cos(i + 0.5));
      }
      posAttr.needsUpdate = true;
      geo.computeVertexNormals();
      geometries.push(geo);

      const mat = materials[i % materials.length];
      // <----3D-DESIGN OF YOUR CHOICE----->
      const mesh = new THREE.Mesh(geo, mat);

      const angle = i * 2.399963;
      const radius = 0.85 + i * 0.25;
      const sx = Math.cos(angle) * radius + 0.55;
      const sy = Math.sin(angle) * radius * 0.72;
      const sz = ((i % 3) - 1) * 0.55;

      mesh.position.set(sx, sy, sz);
      mesh.rotation.set(0.35 + i * 0.27, 0.5 + i * 0.41, 0.2 * i);
      mesh.userData = {
        index: i,
        offset: i * 0.65,
        rotBaseX: 0.35 + i * 0.27,
        rotBaseY: 0.5 + i * 0.41,
        targetPos: new THREE.Vector3(sx, sy, sz),
      };
      scene.add(mesh);
      shards.push(mesh);
    }

    const computeTargets = (mode: Formation) => {
      shards.forEach((mesh, i) => {
        const ud = mesh.userData as { targetPos: THREE.Vector3 };
        if (mode === 'cantilever') {
          const col = i % 4;
          const row = Math.floor(i / 4);
          ud.targetPos.set(
            -1.45 + col * 1.15 + (row % 2) * 0.55,
            1.15 - row * 1.08,
            ((i % 3) - 1) * 0.6
          );
        } else if (mode === 'orbit') {
          const ang = (i / SHARD_COUNT) * Math.PI * 2;
          const rx = 2.65 + (i % 2) * 0.55;
          const ry = 1.35 + (i % 3) * 0.25;
          ud.targetPos.set(Math.cos(ang) * rx + 0.3, Math.sin(ang) * ry, Math.sin(ang * 2) * 0.65);
        } else {
          const angle = i * 2.399963;
          const radius = 0.85 + i * 0.25;
          ud.targetPos.set(
            Math.cos(angle) * radius + 0.55,
            Math.sin(angle) * radius * 0.72,
            ((i % 3) - 1) * 0.55
          );
        }
      });
    };

    const target = new THREE.Vector2(0.5, 0.5);
    const current = new THREE.Vector2(0.5, 0.5);

    const section = container.parentElement ?? container;
    const onPointerMove = (e: PointerEvent | TouchEvent) => {
      const cx = 'touches' in e && e.touches.length > 0 ? e.touches[0].clientX : (e as PointerEvent).clientX;
      const cy = 'touches' in e && e.touches.length > 0 ? e.touches[0].clientY : (e as PointerEvent).clientY;
      const rect = section.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      target.set(
        Math.max(0, Math.min(1, (cx - rect.left) / rect.width)),
        Math.max(0, Math.min(1, 1 - (cy - rect.top) / rect.height))
      );
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const step = 0.04;
      if (e.key === 'ArrowLeft') target.x = Math.max(0, target.x - step);
      if (e.key === 'ArrowRight') target.x = Math.min(1, target.x + step);
      if (e.key === 'ArrowUp') target.y = Math.min(1, target.y + step);
      if (e.key === 'ArrowDown') target.y = Math.max(0, target.y - step);
    };

    section.addEventListener('pointermove', onPointerMove as EventListener, { passive: true });
    section.addEventListener('touchmove', onPointerMove as EventListener, { passive: true });
    section.addEventListener('keydown', onKeyDown as EventListener);

    const onResize = () => {
      if (disposed) return;
      const { w, h } = getSize();
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    ro?.observe(container);
    window.addEventListener('resize', onResize);

    let lastFormation: Formation = formationRef.current;
    let last = performance.now();

    const animate = (now: number) => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      if (lastFormation !== formationRef.current) {
        lastFormation = formationRef.current;
        computeTargets(lastFormation);
      }

      current.lerp(target, 0.08);
      camera.position.x = (current.x - 0.5) * 1.1;
      camera.position.y = (current.y - 0.5) * 0.85;
      camera.lookAt(0, 0, 0);

      for (const mat of materials) {
        mat.uniforms.uStrength.value = tensionRef.current;
        mat.uniforms.uMouse.value.copy(current);
        if (!reducedRef.current) {
          mat.uniforms.uTime.value += dt;
        }
      }

      if (!reducedRef.current) {
        const t = now * 0.001;
        for (const shard of shards) {
          const ud = shard.userData as {
            offset: number;
            rotBaseX: number;
            rotBaseY: number;
            targetPos: THREE.Vector3;
          };
          const drift = tensionRef.current * 0.14;
          const tx = ud.targetPos.x + Math.sin(t * 0.85 + ud.offset) * drift;
          const ty = ud.targetPos.y + Math.cos(t * 0.72 + ud.offset) * drift;
          const tz = ud.targetPos.z + Math.sin(t * 0.65 + ud.offset) * drift;
          shard.position.x += (tx - shard.position.x) * 0.07;
          shard.position.y += (ty - shard.position.y) * 0.07;
          shard.position.z += (tz - shard.position.z) * 0.07;
          shard.rotation.x = ud.rotBaseX + t * 0.22 + (current.y - 0.5) * 0.45;
          shard.rotation.y = ud.rotBaseY + t * 0.28 + (current.x - 0.5) * 0.45;
        }
      }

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
      section.removeEventListener('pointermove', onPointerMove as EventListener);
      section.removeEventListener('touchmove', onPointerMove as EventListener);
      section.removeEventListener('keydown', onKeyDown as EventListener);
      window.removeEventListener('resize', onResize);
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const info = FORMATION_INFO[formation];

  return (
    <section
      className={`relative min-h-[680px] md:h-[80vh] w-full overflow-hidden bg-[#f5f3ee] text-[#1b1816] flex flex-col ${className}`}
      style={style}
      role="region"
      aria-label="Asymmetric golden-ratio composition — high-fashion lookbook commerce"
      tabIndex={0}
    >
      <div ref={hostRef} className="absolute inset-0 z-0" aria-hidden="true" />

      <div className="relative z-10 flex-1 w-full mx-auto max-w-[1280px] p-6 sm:p-10 md:p-14 flex flex-col justify-between pointer-events-none">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-black/15 pb-4">
          <span className="text-xs font-mono font-bold tracking-[0.26em] uppercase text-[#c82e00]">
            10 · EDITORIAL · ASYMMETRIC COMPOSITION
          </span>
          <span className="text-xs font-mono uppercase tracking-widest text-[#1b1816]/75">
            {info.ratio}
          </span>
        </div>

        <div className="my-auto grid grid-cols-1 lg:grid-cols-12 items-center">
          <div className="lg:col-span-7 text-left">
            <h1
              className="m-0 font-black uppercase text-[#d93200] leading-[0.9] drop-shadow-[0_2px_18px_rgba(245,243,238,0.9)]"
              style={{
                fontSize: 'clamp(2.85rem, 8vw, 6rem)',
                letterSpacing: '-0.05em',
              }}
            >
              ASYMMETRY
            </h1>
            <p className="mt-4 text-xs sm:text-sm tracking-[0.22em] text-[#1b1816] uppercase font-bold bg-[#f5f3ee]/70 inline-block px-2 py-1 backdrop-blur-[2px]">
              HIGH-FASHION LOOKBOOK COMMERCE
            </p>
          </div>
        </div>

        <div className="flex flex-col md:flex-row items-stretch md:items-end justify-between gap-4">
          <div className="pointer-events-auto max-w-md border border-black/15 bg-[#f5f3ee]/90 p-4 sm:p-5 backdrop-blur-md">
            <span className="block text-[10px] font-mono font-bold tracking-[0.22em] uppercase text-[#c82e00]">
              {info.ratio}
            </span>
            <p className="m-0 mt-1.5 text-xs sm:text-sm leading-relaxed text-[#1b1816]/85">
              {info.note}
            </p>
          </div>

          <div className="pointer-events-auto flex flex-wrap items-center gap-3 border border-black/15 bg-[#f5f3ee]/92 px-4 py-3 backdrop-blur-md">
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Asymmetric formation">
              {(['spiral', 'cantilever', 'orbit'] as Formation[]).map((f) => {
                const active = formation === f;
                return (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setFormation(f)}
                    aria-pressed={active}
                    className={`px-3 py-1.5 text-[11px] font-mono font-bold uppercase tracking-wider border transition-colors cursor-pointer ${
                      active
                        ? 'border-[#d93200] bg-[#d93200] text-[#f5f3ee]'
                        : 'border-black/20 bg-white/80 text-[#1b1816] hover:border-[#d93200]'
                    }`}
                  >
                    {FORMATION_INFO[f].label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 pl-1">
              <label htmlFor="comp156-tension" className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#1b1816]">
                Warp
              </label>
              <input
                id="comp156-tension"
                type="range"
                min="0.1"
                max="1.5"
                step="0.05"
                value={tension}
                onChange={(e) => setTension(parseFloat(e.target.value))}
                className="w-20 cursor-pointer"
                style={{ accentColor: '#d93200' }}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default COMP_156_AsymmetricComposition;
