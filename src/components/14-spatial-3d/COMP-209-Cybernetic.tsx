import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';

/**
 * COMP-209 Cybernetic — Cyber Phosphor style world
 *
 * Cybernetic interface: holographic raymarched-metaball aesthetic via custom
 * GLSL displacement shader, neon phosphor grid lines, terminal-style variable
 * monospace typography, and magnetic spring choreography for interactive cards.
 * Procedural only — no images/placeholders. Frame-0 mount, zero props,
 * keyboard ARIA, prefers-reduced-motion, 390px mobile.
 *
 * Palette: Cyber Phosphor #0FFFCB / deep void #02040A / slate #64748B.
 * Never uses the showcase dark-lime chrome.
 */

interface COMP209Props {
  className?: string;
  accentColor?: string;
  reducedMotion?: boolean;
}

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
const DEFAULTS = {
  bg: '#02040a',
  accent: '#0fffca',
  grid: '#0d1b2a',
  ink: '#e2e8f0',
} as const;

function parseHex(hex: string): THREE.Color {
  const c = new THREE.Color();
  c.set(hex);
  return c;
}

// <----3D-DESIGN OF YOUR CHOICE----->
const VERTEX_SHADER = `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying float vElevation;
  uniform float uTime;
  uniform vec2 uMouse;
  void main() {
    vUv = uv;
    vNormal = normal;
    float mx = uMouse.x * 2.2;
    float my = uMouse.y * 1.6;
    float d = distance(position.xy, vec2(mx, my));
    float metaball = 0.65 / (d * d + 0.18);
    float wave = sin(position.x * 2.2 + uTime * 2.0) * cos(position.y * 1.8 + uTime * 1.5);
    vElevation = (metaball * 0.65 + wave * 0.35) * 0.75;
    vec3 pos = position + normal * vElevation;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

// <----3D-DESIGN OF YOUR CHOICE----->
const FRAGMENT_SHADER = `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying float vElevation;
  uniform float uTime;
  uniform vec2 uMouse;
  uniform vec2 uResolution;
  uniform vec3 uAccent;
  void main() {
    vec2 st = vUv;
    float gx = step(0.95, fract(st.x * 22.0));
    float gy = step(0.95, fract(st.y * 14.0));
    float grid = clamp(gx + gy, 0.0, 1.0);
    float pulse = 0.5 + 0.5 * sin(uTime * 3.0 + vUv.x * 6.0 + vUv.y * 4.0);
    vec3 darkVoid = vec3(0.015, 0.032, 0.068);
    vec3 base = mix(darkVoid, uAccent * 0.65, clamp(pulse * 0.32 + vElevation * 0.35, 0.0, 0.85));
    base += grid * uAccent * 0.42;
    float fresnel = 1.0 - max(dot(normalize(vNormal), vec3(0.0, 0.0, 1.0)), 0.0);
    base = mix(base, uAccent, pow(fresnel, 2.0) * 0.45);
    gl_FragColor = vec4(base, 1.0);
  }
`;

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
export function COMP_209_Cybernetic({
  className = '',
  accentColor = DEFAULTS.accent,
  reducedMotion: propReducedMotion,
}: COMP209Props): React.ReactElement {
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
      const width = stage.clientWidth || 800;
      const height = stage.clientHeight || 360;

      // <----3D-DESIGN OF YOUR CHOICE----->
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 60);
      camera.position.set(0, -0.5, 4.4);
      camera.lookAt(0, 0, 0);

      const renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
      renderer.setSize(width, height);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setClearColor(0x02040a, 1);
      renderer.domElement.style.cssText =
        'position:absolute; inset:0; width:100%; height:100%; display:block; z-index:0; pointer-events:none;';
      stage.appendChild(renderer.domElement);

      const uniforms = THREE.UniformsUtils.clone(baseUniforms);
      uniforms.uResolution.value.set(width, height);

      // <----3D-DESIGN OF YOUR CHOICE----->
      const geometry = new THREE.PlaneGeometry(7.2, 4.4, 96, 64);
      const material = new THREE.ShaderMaterial({
        uniforms,
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        transparent: false,
        side: THREE.DoubleSide,
      });
      // <----3D-DESIGN OF YOUR CHOICE----->
      const mesh = new THREE.Mesh(geometry, material);
      mesh.rotation.x = -0.35;
      scene.add(mesh);

      const handleResize = () => {
        const w = stage.clientWidth || 800;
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
          mesh.rotation.x = -0.32 + Math.sin(t * 0.35) * 0.14;
          mesh.rotation.y = Math.sin(t * 0.4) * 0.2;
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
        renderer.dispose();
        if (renderer.domElement.parentNode === stage) {
          stage.removeChild(renderer.domElement);
        }
      };
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Three.js init failed');
    }
  }, [baseUniforms, reduced]);

  useEffect(() => {
    const cleanup = start();
    return () => cleanup && cleanup();
  }, [start]);

  const cards = useMemo(
    () => [
      { id: 'neural', label: 'Neural Link', desc: 'Holographic data relay' },
      { id: 'core', label: 'Core Dump', desc: 'System memory telemetry' },
      { id: 'node', label: 'Node 09', desc: 'Edge compute cluster' },
    ],
    []
  );

  const [cardPos, setCardPos] = useState<Record<string, { x: number; y: number }>>(() =>
    cards.reduce((acc, c) => ({ ...acc, [c.id]: { x: 0, y: 0 } }), {})
  );

  const handleCardMove = useCallback((e: React.MouseEvent, id: string) => {
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const dx = Math.max(-16, Math.min(16, (e.clientX - (rect.left + rect.width / 2)) * 0.14));
    const dy = Math.max(-12, Math.min(12, (e.clientY - (rect.top + rect.height / 2)) * 0.14));
    setCardPos((prev) => ({
      ...prev,
      [id]: { x: dx, y: dy },
    }));
  }, []);

  const resetCard = useCallback(
    (id: string) =>
      setCardPos((prev) => ({ ...prev, [id]: { x: 0, y: 0 } })),
    []
  );

  if (error) {
    return (
      <div
        className={`min-h-[620px] w-full overflow-x-clip bg-[#02040a] text-[#e2e8f0] flex items-center justify-center p-8 font-mono text-sm ${className}`}
        role="alert"
        aria-live="polite"
      >
        <p>Cybernetic interface could not initialize: {error}</p>
      </div>
    );
  }

  return (
    <div
      className={`relative min-h-[640px] w-full overflow-x-hidden bg-[#02040a] text-[#e2e8f0] ${className}`}
      role="region"
      aria-label="Cybernetic interface"
      data-preview-ready="true"
      tabIndex={-1}
    >
      <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden" aria-hidden="true">
        <div
          className="absolute top-0 left-1/4 w-48 h-48 bg-[#0fffca]/20 rounded-full blur-[120px] mix-blend-screen"
          style={{ transform: 'translate(-50%, -50%)' }}
        />
        <div
          className="absolute bottom-0 right-1/4 w-64 h-64 bg-[#3b82f6]/15 rounded-full blur-[140px] mix-blend-screen"
          style={{ transform: 'translate(50%, 50%)' }}
        />
      </div>

      <main className="relative z-10 w-full max-w-6xl mx-auto px-6 py-8 flex flex-col">
        <header className="text-center mb-8 max-w-2xl mx-auto">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded border border-[#0fffca]/35 bg-[#0fffca]/10 text-[#0fffca] font-mono text-xs tracking-widest uppercase mb-4">
            CYBER<span className="w-px h-3 bg-[#0fffca]/30 mx-1" />NET
          </div>
          <h1
            className="text-[#e2e8f0] leading-none tracking-tighter font-mono"
            style={{
              fontSize: 'clamp(1.75rem, 5.5vw, 3.75rem)',
              letterSpacing: '-0.03em',
            }}
          >
            Cyber<span style={{ color: accentColor }}>netic</span>
          </h1>
          <p
            className="mt-3 text-[#94a3b8] font-mono"
            style={{ fontSize: 'clamp(0.85rem, 1.8vw, 0.98rem)', lineHeight: 1.6 }}
          >
            Holographic metaball displacement, neon phosphor grid and magnetic
            spring cards — a procedural cybernetic control surface.
          </p>
        </header>

        {/* Holographic Three.js metaball surface */}
        <div
          ref={stageRef}
          className="relative w-full max-w-5xl mx-auto aspect-[16/9] min-h-[280px] max-h-[360px] rounded-2xl overflow-hidden border border-[#0fffca]/30 bg-[#050a14] shadow-2xl"
          role="img"
          aria-label="Cybernetic holographic metaball surface"
        >
          <div
            className="relative z-10 pointer-events-none h-full flex flex-col justify-between p-5"
          >
            <div className="flex justify-between items-center text-[11px] font-mono uppercase tracking-widest text-[#0fffca]/80">
              <span>COMP-209 // PHOSPHOR GRID</span>
              <span>GLSL METABALL</span>
            </div>
            <div className="flex justify-between items-center text-[11px] font-mono uppercase tracking-widest text-[#e2e8f0]/65">
              <span>Move pointer to warp wave</span>
              <span>ONLINE</span>
            </div>
          </div>
        </div>

        {/* Magnetic spring cyber cards */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-5">
          {cards.map((card) => {
            const pos = cardPos[card.id] || { x: 0, y: 0 };
            const cardStyle: React.CSSProperties = {
              transform: reduced ? undefined : `translate(${pos.x}px, ${pos.y}px)`,
              transition: reduced ? 'none' : 'transform 0.14s cubic-bezier(0.2, 1, 0.3, 1)',
            };
            return (
              <article
                key={card.id}
                onMouseMove={(e) => handleCardMove(e, card.id)}
                onMouseLeave={() => resetCard(card.id)}
                onFocus={() => resetCard(card.id)}
                style={cardStyle}
                className="group relative p-6 rounded-2xl border border-[#0fffca]/30 bg-[#070d19]/85 backdrop-blur-md shadow-lg hover:border-[#0fffca]/70 transition-colors"
                role="button"
                tabIndex={0}
                aria-label={`Cyber card ${card.label}`}
              >
                <div className="absolute top-4 bottom-4 right-4 w-1 rounded-full bg-[#0fffca]/40" aria-hidden="true" />
                <span className="text-[#0fffca] font-mono text-xs tracking-widest uppercase mb-1.5 block">
                  {card.id}
                </span>
                <h3 className="text-[#e2e8f0] font-mono text-lg leading-tight mb-2">
                  {card.label}
                </h3>
                <p className="text-[#94a3b8] font-mono text-xs leading-relaxed">
                  {card.desc}
                </p>
                <div className="mt-4 flex gap-2">
                  {[0, 1, 2].map((i) => (
                    <div
                      key={i}
                      className={`w-2 h-2 rounded-full ${i === 0 ? 'bg-[#0fffca]' : 'bg-[#64748b]/45'}`}
                      aria-hidden="true"
                    />
                  ))}
                </div>
              </article>
            );
          })}
        </div>

        <div className="mt-8 flex flex-wrap justify-center gap-4 text-xs text-[#94a3b8]/75 font-mono">
          <span>{reduced ? 'Reduced motion active' : 'Metaball surface • magnetic cards'}</span>
          <span>GLSL displacement</span>
          <span>Magnetic spring</span>
        </div>
      </main>
    </div>
  );
}

export default COMP_209_Cybernetic;
