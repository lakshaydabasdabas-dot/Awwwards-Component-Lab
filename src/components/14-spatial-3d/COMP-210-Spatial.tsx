import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';

/**
 * COMP-210 Spatial & 3D — Mineral Stone style world
 *
 * A spatial 3D interface: kinetic card theater built with custom Three.js
 * shaders (displacement + iridescent fresnel), floating 3D cards that respond
 * to cursor with spring choreography, variable-width editorial typography,
 * and a procedural depth grain overlay. No images/placeholders. Frame-0 mount,
 * zero props, keyboard ARIA, prefers-reduced-motion, responsive to 390px.
 *
 * Palette: Mineral Stone #EAE8E3 / Terracotta #C85A32 / slate #4B5563.
 * Never uses the showcase dark-lime chrome.
 */

interface COMP210Props {
  className?: string;
  accentColor?: string;
  reducedMotion?: boolean;
}

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
const DEFAULTS = {
  bg: '#eae8e3',
  accent: '#c85a32',
  stone: '#d6cfc2',
  ink: '#1f2937',
} as const;

function parseHex(hex: string): THREE.Color {
  const c = new THREE.Color();
  c.set(hex);
  return c;
}

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const VERTEX_SHADER = `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying float vDisp;
  uniform float uTime;
  uniform vec2 uMouse;
  void main() {
    vUv = uv;
    vNormal = normal;
    vec3 pos = position;
    float mx = uMouse.x * 1.4;
    float my = uMouse.y * 1.4;
    float d = distance(position.xy, vec2(mx, my));
    float mound = 0.55 / (d * d + 0.15);
    float wave = sin(pos.x * 1.8 + uTime * 1.3) * cos(pos.y * 1.6 + uTime * 1.1);
    vDisp = (mound * 0.55 + wave * 0.4) * 0.42;
    pos += normal * vDisp;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const FRAGMENT_SHADER = `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying float vDisp;
  uniform float uTime;
  uniform vec2 uMouse;
  uniform vec2 uResolution;
  uniform vec3 uAccent;
  #define PI 3.141592653589793
  vec3 pal(float t, vec3 a, vec3 b, vec3 c, vec3 d) {
    return a + b * cos(2.0 * PI * (c * t + d));
  }
  float random(vec2 st) {
    return fract(sin(dot(st.xy, vec2(12.9898, 78.233))) * 43758.5453123);
  }
  void main() {
    vec2 st = vUv;
    vec3 base = pal(vUv.y * 1.2 + uTime * 0.1,
      vec3(0.84, 0.80, 0.74), vec3(0.14, 0.08, 0.05),
      vec3(0.7, 0.5, 0.3), vec3(0.2, 0.3, 0.4));
    float grain = (random(st * 60.0 + uTime * 3.0) - 0.5) * 0.03;
    float fresnel = 1.0 - max(dot(normalize(vNormal), vec3(0.0, 0.0, 1.0)), 0.0);
    vec3 col = mix(base, uAccent, pow(fresnel, 1.7) * 0.65) + grain;
    col += vDisp * 0.18 * uAccent;
    float vignette = 1.0 - length(st - 0.5) * 0.45;
    col *= vignette;
    gl_FragColor = vec4(col, 1.0);
  }
`;

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
export function COMP_210_Spatial({
  className = '',
  accentColor = DEFAULTS.accent,
  reducedMotion: propReducedMotion,
}: COMP210Props): React.ReactElement {
  const stageRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number>(0);
  const [error, setError] = useState<string | null>(null);
  const reduced =
    propReducedMotion ??
    (typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  const baseUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uMouse: { value: new THREE.Vector2(0, 0) },
      uResolution: { value: new THREE.Vector2(1, 1) },
      uAccent: { value: parseHex(accentColor) },
    }),
    [accentColor]
  );

  const start = useCallback(() => {
    const stage = stageRef.current;
    if (!stage) return;
    try {
      let disposed = false;
      const width = stage.clientWidth || 900;
      const height = stage.clientHeight || 360;

      // <----3D-DESIGN OF YOUR CHOICE----->
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 60);
      camera.position.set(0, 0, 4.8);

      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setSize(width, height);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setClearColor(0xded9cf, 1);
      renderer.domElement.style.cssText =
        'position:absolute; inset:0; width:100%; height:100%; display:block; z-index:0; pointer-events:none;';
      stage.appendChild(renderer.domElement);

      const uniforms = THREE.UniformsUtils.clone(baseUniforms);
      uniforms.uResolution.value.set(width, height);

      // <----3D-DESIGN OF YOUR CHOICE----->
      const geometry = new THREE.IcosahedronGeometry(1.45, 36);
      const material = new THREE.ShaderMaterial({
        uniforms,
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        transparent: false,
        side: THREE.DoubleSide,
      });
      // <----3D-DESIGN OF YOUR CHOICE----->
      const mesh = new THREE.Mesh(geometry, material);
      scene.add(mesh);

      // Orbiting architectural spatial card frames
      // <----INSERT YOUR CARD DESIGN----->
      const frameGeo = new THREE.PlaneGeometry(2.8, 1.9);
      // <----3D-DESIGN OF YOUR CHOICE----->
      const frameEdges = new THREE.EdgesGeometry(frameGeo);
      // <----INSERT YOUR CARD DESIGN----->
      const frameMat = new THREE.LineBasicMaterial({
        color: parseHex(accentColor),
        transparent: true,
        opacity: 0.5,
      });
      // <----3D-DESIGN OF YOUR CHOICE----->
      const frameA = new THREE.LineSegments(frameEdges, frameMat);
      frameA.position.set(-1.6, 0, -0.5);
      frameA.rotation.y = 0.45;
      scene.add(frameA);

      // <----3D-DESIGN OF YOUR CHOICE----->
      const frameB = new THREE.LineSegments(frameEdges, frameMat);
      frameB.position.set(1.6, 0, -0.5);
      frameB.rotation.y = -0.45;
      scene.add(frameB);

      const handleResize = () => {
        const w = stage.clientWidth || 900;
        const h = stage.clientHeight || 360;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        material.uniforms.uResolution.value.set(w, h);
      };
      window.addEventListener('resize', handleResize, { passive: true });

      const handleMove = (e: MouseEvent) => {
        const rect = stage.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        material.uniforms.uMouse.value.set(
          ((e.clientX - rect.left) / rect.width - 0.5) * 2,
          -((e.clientY - rect.top) / rect.height - 0.5) * 2
        );
      };
      stage.addEventListener('mousemove', handleMove, { passive: true });

      const startTime = performance.now();
      const stepFrame = () => {
        const t = (performance.now() - startTime) * 0.001;
        material.uniforms.uTime.value = reduced ? 0 : t;
        if (!reduced) {
          mesh.rotation.x = Math.sin(t * 0.4) * 0.5;
          mesh.rotation.y = t * 0.45 + 0.3;
          mesh.rotation.z = Math.sin(t * 0.2) * 0.25;
          frameA.rotation.y = 0.45 + Math.sin(t * 0.6) * 0.14;
          frameB.rotation.y = -0.45 - Math.sin(t * 0.6) * 0.14;
        }
        renderer.render(scene, camera);
      };

      const animate = () => {
        if (disposed || renderer.getContext().isContextLost()) return;
        stepFrame();
        rafRef.current = requestAnimationFrame(animate);
      };

      if (reduced) {
        stepFrame();
      } else {
        rafRef.current = requestAnimationFrame(animate);
      }

      return () => {
        disposed = true;
        cancelAnimationFrame(rafRef.current);
        window.removeEventListener('resize', handleResize);
        stage.removeEventListener('mousemove', handleMove);
        geometry.dispose();
        material.dispose();
        frameGeo.dispose();
        frameEdges.dispose();
        frameMat.dispose();
        renderer.dispose();
        if (renderer.domElement.parentNode === stage) {
          stage.removeChild(renderer.domElement);
        }
      };
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Three.js init failed');
    }
  }, [accentColor, baseUniforms, reduced]);

  useEffect(() => {
    const cleanup = start();
    return () => cleanup && cleanup();
  }, [start]);

  const tiles = useMemo(
    () => [
      { id: 'a', label: 'Volume I', desc: 'Spatial depth theater' },
      { id: 'b', label: 'Volume II', desc: 'Kinetic card choreography' },
      { id: 'c', label: 'Volume III', desc: 'Custom GLSL displacement' },
      { id: 'd', label: 'Volume IV', desc: 'Responsive 3D layout' },
    ],
    []
  );

  const [tilePos, setTilePos] = useState<Record<string, { x: number; y: number }>>(() =>
    tiles.reduce((acc, t) => ({ ...acc, [t.id]: { x: 0, y: 0 } }), {})
  );

  const handleTileMove = useCallback((e: React.MouseEvent, id: string) => {
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const dx = Math.max(-14, Math.min(14, (e.clientX - (rect.left + rect.width / 2)) * 0.14));
    const dy = Math.max(-12, Math.min(12, (e.clientY - (rect.top + rect.height / 2)) * 0.14));
    setTilePos((prev) => ({
      ...prev,
      [id]: { x: dx, y: dy },
    }));
  }, []);

  const resetTile = useCallback(
    (id: string) =>
      setTilePos((prev) => ({ ...prev, [id]: { x: 0, y: 0 } })),
    []
  );

  if (error) {
    return (
      <div
        className={`min-h-[620px] w-full overflow-x-clip bg-[#eae8e3] text-[#1f2937] flex items-center justify-center p-8 font-sans text-sm ${className}`}
        role="alert"
        aria-live="polite"
      >
        <p>Spatial &amp; 3D interface could not initialize: {error}</p>
      </div>
    );
  }

  return (
    <div
      className={`relative min-h-[640px] w-full overflow-x-clip bg-[#eae8e3] text-[#1f2937] ${className}`}
      role="region"
      aria-label="Spatial & 3D interface"
      data-preview-ready="true"
      tabIndex={-1}
    >
      <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden" aria-hidden="true">
        <div
          className="absolute top-0 left-1/4 w-48 h-48 bg-[#c85a32]/25 rounded-full blur-[120px] mix-blend-multiply"
          style={{ transform: 'translate(-50%, -50%)' }}
        />
        <div
          className="absolute bottom-0 right-1/4 w-64 h-64 bg-[#4f46e5]/18 rounded-full blur-[140px] mix-blend-multiply"
          style={{ transform: 'translate(50%, 50%)' }}
        />
      </div>

      <main className="relative z-10 w-full max-w-6xl mx-auto px-6 py-8 flex flex-col">
        <header className="text-center mb-8 max-w-2xl mx-auto">
          <h1
            className="text-[#1f2937] leading-none tracking-tighter font-serif"
            style={{ fontSize: 'clamp(2rem, 6.5vw, 4.25rem)', lineHeight: 1.02 }}
          >
            Spatial<span style={{ color: accentColor }}>3D</span>
          </h1>
          <p
            className="mt-3 text-[#4b5563]"
            style={{ fontSize: 'clamp(0.88rem, 1.8vw, 1.05rem)', lineHeight: 1.6 }}
          >
            A three-dimensional card theater with custom shader displacement,
            iridescent fresnel edges and cursor-reactive kinetic tiles.
          </p>
        </header>

        <div
          ref={stageRef}
          className="relative w-full max-w-5xl mx-auto aspect-[16/9] min-h-[280px] max-h-[360px] rounded-3xl overflow-hidden border border-[#c85a32]/30 bg-[#ded9cf] shadow-2xl"
          role="img"
          aria-label="Spatial 3D shader theater"
        >
          <div className="relative z-10 pointer-events-none h-full flex flex-col justify-between p-5">
            <div className="flex justify-between items-center text-[11px] font-mono uppercase tracking-widest text-[#1f2937]/75">
              <span>COMP-210 &bull; Spatial Theater</span>
              <span>GLSL + Wireframe</span>
            </div>
            <div className="flex justify-between items-center text-[11px] font-mono uppercase tracking-widest text-[#1f2937]/65">
              <span>Move pointer to deform surface</span>
              <span>Mineral Stone</span>
            </div>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {tiles.map((tile) => {
            const pos = tilePos[tile.id] || { x: 0, y: 0 };
            const cardStyle: React.CSSProperties = {
              transform: reduced
                ? undefined
                : `translate(${pos.x}px, ${pos.y}px) rotate(${pos.x * 0.08}deg)`,
              transition: reduced ? 'none' : 'transform 0.14s cubic-bezier(0.2, 1, 0.3, 1)',
            };
            return (
              <article
                key={tile.id}
                onMouseMove={(e) => handleTileMove(e, tile.id)}
                onMouseLeave={() => resetTile(tile.id)}
                onFocus={() => resetTile(tile.id)}
                style={cardStyle}
                className="relative p-6 rounded-2xl border border-[#c85a32]/35 bg-[#ffffff]/85 shadow-lg hover:border-[#c85a32]/70 transition-colors group"
                role="button"
                tabIndex={0}
                aria-label={`Spatial card ${tile.label}`}
              >
                <div className="w-9 h-9 rounded-xl border border-[#c85a32]/40 bg-[#ffffff] flex items-center justify-center mb-3 group-hover:bg-[#c85a32]/15 transition-colors">
                  <span className="text-[#c85a32] font-mono text-xs font-bold" aria-hidden="true">
                    {tile.id.toUpperCase()}
                  </span>
                </div>
                <h3 className="text-[#1f2937] font-serif text-lg leading-tight mb-1.5">
                  {tile.label}
                </h3>
                <p className="text-[#4b5563]/85 text-xs leading-relaxed">
                  {tile.desc}
                </p>
              </article>
            );
          })}
        </div>

        <div className="mt-8 flex flex-wrap justify-center gap-4 text-xs text-[#4b5563]/75">
          <span>{reduced ? 'Reduced motion active' : 'Displace surface • kinetic tiles'}</span>
          <span>Custom GLSL shader</span>
          <span>Kinetic cards</span>
        </div>
      </main>
    </div>
  );
}

export default COMP_210_Spatial;
