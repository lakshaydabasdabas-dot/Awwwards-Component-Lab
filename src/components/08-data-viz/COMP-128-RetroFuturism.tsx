/// <reference types="vite/client" />
import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';

/**
 * COMP-128 — Retro-futurism
 * Palette: Obsidian Indigo (#06070A) + Mercury Indigo (#6366F1) + Cyan/Violet accents
 * A neon-lit retro-future data dashboard: CRT scanline overlay, wireframe grid floor,
 * floating kinetic 3D interface cards, and a pulsing synthwave sun.
 * Mounts instantly at frame 0 — zero props required.
 */

interface COMP128Props {
  className?: string;
  intensity?: 'low' | 'high' | 'neon';
}

type IntensityKey = 'low' | 'high' | 'neon';

// <----INSERT YOUR CHART DATA----->
const THEMES: Record<IntensityKey, { bg: string; panel: string; neon: string; ink: string; accent: string; badgeBg: string; border: string }> = {
  low: {
    bg: '#0A0C14',
    panel: 'rgba(18, 22, 38, 0.62)',
    neon: '#818CF8',
    ink: '#E4E4E7',
    accent: '#A5B4FC',
    badgeBg: 'rgba(129, 140, 248, 0.16)',
    border: 'rgba(129, 140, 248, 0.35)',
  },
  high: {
    bg: '#04060A',
    panel: 'rgba(11, 17, 33, 0.62)',
    neon: '#22D3EE',
    ink: '#F8FAFC',
    accent: '#67E8F9',
    badgeBg: 'rgba(34, 211, 238, 0.16)',
    border: 'rgba(34, 211, 238, 0.38)',
  },
  neon: {
    bg: '#06070A',
    panel: 'rgba(14, 20, 40, 0.62)',
    neon: '#6366F1',
    ink: '#FFFFFF',
    accent: '#C084FC',
    badgeBg: 'rgba(99, 102, 241, 0.18)',
    border: 'rgba(192, 132, 252, 0.38)',
  },
};

// <----INSERT YOUR CARD DESIGN----->
const SECTORS = [
  { code: '0x4F', flux: '4.82 THz', state: 'LOCKED' },
  { code: '0xA2', flux: '7.14 THz', state: 'ACTIVE' },
  { code: '0x1C', flux: '2.95 THz', state: 'SYNCED' },
  { code: '0xB9', flux: '8.60 THz', state: 'SURGE' },
  { code: '0x7E', flux: '5.41 THz', state: 'ACTIVE' },
  { code: '0x33', flux: '3.29 THz', state: 'STANDBY' },
];

// <----INSERT YOUR CHART DATA----->
export function COMP_128_RetroFuturism({
  className = '',
  intensity = 'neon',
}: COMP128Props = {}): React.ReactElement {
  const rootRef = useRef<HTMLDivElement>(null);
  const pointerTargetRef = useRef({ x: 0.5, y: 0.5, active: false });
  const smoothPointerRef = useRef({ x: 0.5, y: 0.5 });
  const [channel, setChannel] = useState<IntensityKey>(intensity);
  const [activeSector, setActiveSector] = useState(1);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setChannel(intensity);
  }, [intensity]);

  const theme = useMemo(() => THEMES[channel] ?? THEMES.neon, [channel]);
  const stateRef = useRef({ theme, activeSector });
  useEffect(() => {
    stateRef.current.theme = theme;
    stateRef.current.activeSector = activeSector;
  }, [theme, activeSector]);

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
    const camera = new THREE.PerspectiveCamera(50, w0 / h0, 0.1, 100);
    camera.position.set(0, 2.2, 7.2);
    camera.lookAt(0, -0.2, 0);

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
    root.appendChild(renderer.domElement);

    const ambient = new THREE.AmbientLight(0xffffff, 0.45);
    scene.add(ambient);

    const keyLight = new THREE.PointLight(stateRef.current.theme.neon, 2.2, 24);
    keyLight.position.set(4, 4, 3);
    scene.add(keyLight);

    const fillLight = new THREE.PointLight(stateRef.current.theme.accent, 1.4, 24);
    fillLight.position.set(-4, -1, 3);
    scene.add(fillLight);

    // ── Retro grid floor (wireframe) ──
    // <----3D-DESIGN OF YOUR CHOICE----->
    const gridGeo = new THREE.PlaneGeometry(42, 42, 44, 44);
    const gridMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(stateRef.current.theme.neon),
      wireframe: true,
      transparent: true,
      opacity: 0.24,
    });
    const grid = new THREE.Mesh(gridGeo, gridMat);
    grid.rotation.x = -Math.PI / 2;
    grid.position.y = -2.1;
    scene.add(grid);

    // ── GLSL synthwave sun disc ──
    const sunVertex = `
      varying vec2 vUv;
      varying float vRipple;
      uniform float uTime;
      uniform float uAmp;
      void main() {
        vUv = uv;
        float r = length(uv - 0.5);
        vRipple = sin(r * 16.0 - uTime * 2.6) * uAmp * 0.25;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position.xy, position.z + vRipple, 1.0);
      }
    `;
    const sunFragment = `
      varying vec2 vUv;
      varying float vRipple;
      uniform vec3 uGlow;
      uniform vec3 uAccent;
      uniform float uTime;
      void main() {
        float d = length(vUv - 0.5);
        float disc = 1.0 - smoothstep(0.32, 0.35, d);
        float scan = step(0.28, fract(vUv.y * 14.0 - uTime * 0.15));
        float stripeMask = mix(1.0, scan, smoothstep(0.42, 0.62, 1.0 - vUv.y));
        float halo = exp(-d * d * 10.0) * 0.65;
        vec3 col = mix(uAccent, uGlow, vUv.y) * (disc * stripeMask + halo + abs(vRipple) * 0.4);
        float alpha = clamp(disc * stripeMask + halo, 0.0, 0.95);
        gl_FragColor = vec4(col, alpha);
      }
    `;
    // <----3D-DESIGN OF YOUR CHOICE----->
    const sunGeo = new THREE.PlaneGeometry(5.2, 5.2, 48, 48);
    const sunMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uAmp: { value: 0.35 },
        uGlow: { value: new THREE.Color(stateRef.current.theme.neon) },
        uAccent: { value: new THREE.Color(stateRef.current.theme.accent) },
      },
      vertexShader: sunVertex,
      fragmentShader: sunFragment,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    // <----3D-DESIGN OF YOUR CHOICE----->
    const sun = new THREE.Mesh(sunGeo, sunMat);
    sun.position.set(0, 0.4, -2.5);
    scene.add(sun);

    // ── Floating kinetic 3D monolith cards ──
    // <----INSERT YOUR CARD DESIGN----->
    const cardGeo = new THREE.BoxGeometry(1.15, 1.65, 0.06);
    const cards: THREE.Mesh[] = [];
    const cardCount = 6;
    for (let i = 0; i < cardCount; i++) {
      const mat = new THREE.MeshStandardMaterial({
        color: new THREE.Color('#0E1428'),
        metalness: 0.7,
        roughness: 0.25,
        emissive: new THREE.Color(stateRef.current.theme.accent),
        emissiveIntensity: 0.18,
      });
      // <----INSERT YOUR CARD DESIGN----->
      const card = new THREE.Mesh(cardGeo, mat);
      const angle = (i / cardCount) * Math.PI * 2;
      const radius = 3.2;
      card.position.set(Math.cos(angle) * radius, Math.sin(angle) * 0.5 - 0.3, Math.sin(angle) * radius);
      card.userData = { angle, radius, baseY: card.position.y, speed: 0.2 + i * 0.04, phase: i * 1.1 };
      scene.add(card);
      cards.push(card);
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
    let pointerStrength = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const t = prefersReduced ? 0.4 : clock.getElapsedTime();
      const { theme: curTheme, activeSector: sel } = stateRef.current;

      const target = pointerTargetRef.current;
      const smooth = smoothPointerRef.current;
      if (!prefersReduced) {
        const tx = target.active ? target.x : 0.5;
        const ty = target.active ? target.y : 0.5;
        smooth.x += (tx - smooth.x) * 0.08;
        smooth.y += (ty - smooth.y) * 0.08;
        pointerStrength += ((target.active ? 1 : 0) - pointerStrength) * 0.18;
      } else {
        smooth.x = 0.5;
        smooth.y = 0.5;
        pointerStrength = 0;
      }
      const px = smooth.x - 0.5;
      const py = smooth.y - 0.5;

      camera.position.x = px * 2.1;
      camera.position.y = 2.2 - py * 1.1;
      camera.lookAt(px * 0.45, -0.2 - py * 0.25, 0);

      sunMat.uniforms.uTime.value = t;
      sunMat.uniforms.uAmp.value = 0.35 + pointerStrength * 0.25 + (Math.abs(px) + Math.abs(py)) * 0.2;
      sun.position.x = px * 0.7;
      sun.position.y = 0.4 - py * 0.35;
      sunMat.uniforms.uGlow.value.set(curTheme.neon);
      sunMat.uniforms.uAccent.value.set(curTheme.accent);
      gridMat.color.set(curTheme.neon);
      keyLight.color.set(curTheme.neon);
      fillLight.color.set(curTheme.accent);
      fillLight.position.x = -4 + px * 5;
      fillLight.position.y = -1 - py * 3;

      grid.position.z = ((t * 1.2) % 1.0);

      cards.forEach((c, i) => {
        const d = c.userData as { angle: number; radius: number; baseY: number; speed: number; phase: number };
        if (!prefersReduced) d.angle += 0.008 * d.speed;
        c.position.set(
          Math.cos(d.angle) * d.radius,
          d.baseY + Math.sin(t * 1.1 + d.phase) * 0.22,
          Math.sin(d.angle) * d.radius,
        );
        c.lookAt(0, 0, 0);
        const m = c.material as THREE.MeshStandardMaterial;
        m.emissive.set(i === sel ? curTheme.neon : curTheme.accent);
        m.emissiveIntensity = i === sel ? 0.65 : 0.14;
      });

      keyLight.position.x = Math.sin(t * 0.6) * 5;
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
      gridGeo.dispose();
      gridMat.dispose();
      sunGeo.dispose();
      sunMat.dispose();
      cardGeo.dispose();
      cards.forEach((c) => (c.material as THREE.Material).dispose());
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  const channelButtons: { id: IntensityKey; label: string }[] = [
    { id: 'low', label: 'CH1' },
    { id: 'high', label: 'CH2' },
    { id: 'neon', label: 'CH3' },
  ];

  const updatePointer = (clientX: number, clientY: number, el: HTMLElement) => {
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    pointerTargetRef.current = {
      x: Math.max(0, Math.min(1, (clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (clientY - rect.top) / rect.height)),
      active: true,
    };
  };

  return (
    <section
      onPointerMove={(e) => updatePointer(e.clientX, e.clientY, e.currentTarget)}
      onMouseMove={(e) => updatePointer(e.clientX, e.clientY, e.currentTarget)}
      onPointerLeave={() => { pointerTargetRef.current.active = false; }}
      onMouseLeave={() => { pointerTargetRef.current.active = false; }}
      className={`relative min-h-[700px] w-full overflow-hidden rounded-3xl flex flex-col justify-between ${className}`}
      style={{
        backgroundColor: theme.bg,
        color: theme.ink,
        border: `1px solid ${theme.border}`,
      }}
      role="region"
      aria-label="Retro-futurist neon data dashboard"
      data-preview-ready={ready ? 'true' : 'false'}
    >
      <div ref={rootRef} className="absolute inset-0 w-full h-full z-0" />

      {/* CRT scanline overlay */}
      <div
        className="absolute inset-0 pointer-events-none z-[1] opacity-30"
        style={{
          backgroundImage:
            'linear-gradient(rgba(18,16,16,0) 50%, rgba(0,0,0,0.35) 50%), linear-gradient(90deg, rgba(255,0,0,0.05), rgba(0,255,0,0.02), rgba(0,0,255,0.05))',
          backgroundSize: '100% 4px, 3px 100%',
        }}
        aria-hidden="true"
      />

      <div className="relative z-10 p-6 md:p-12 max-w-6xl mx-auto w-full flex-1 flex flex-col justify-between pointer-events-none">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 mb-8">
          <div>
            <span
              className="inline-block px-3 py-1 rounded text-xs font-mono font-bold tracking-wider uppercase mb-4"
              style={{
                backgroundColor: theme.badgeBg,
                color: theme.accent,
                border: `1px solid ${theme.border}`,
              }}
            >
              RETRO-FUTURISM // 1984 · {channel.toUpperCase()}
            </span>
            <h2 className="text-[clamp(2.2rem,5vw,3.8rem)] font-black tracking-tighter leading-[0.95] italic">
              NEON<br />
              <span style={{ color: theme.neon }}>GRID</span>
            </h2>
          </div>

          <div className="flex items-center gap-3 pointer-events-auto" role="group" aria-label="Signal frequency channels">
            {channelButtons.map((btn) => {
              const active = channel === btn.id;
              return (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => setChannel(btn.id)}
                  aria-pressed={active}
                  aria-label={`Signal channel ${btn.label} (${btn.id})`}
                  className="w-11 h-11 rounded-full font-mono text-xs font-bold transition-all cursor-pointer backdrop-blur-sm"
                  style={{
                    backgroundColor: active ? theme.neon : theme.panel,
                    color: active ? theme.bg : theme.accent,
                    border: `1.5px solid ${active ? theme.neon : theme.border}`,
                    boxShadow: active ? `0 0 20px ${theme.neon}80` : 'none',
                  }}
                >
                  {btn.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 my-auto pointer-events-auto">
          {SECTORS.map((sec, i) => {
            const selected = activeSector === i;
            return (
              <button
                key={sec.code}
                type="button"
                onClick={() => setActiveSector(i)}
                aria-pressed={selected}
                className="text-left rounded-xl p-6 backdrop-blur-md transition-all cursor-pointer"
                style={{
                  backgroundColor: theme.panel,
                  border: `1.5px solid ${selected ? theme.neon : theme.border}`,
                  boxShadow: selected ? `0 0 26px -6px ${theme.neon}` : 'none',
                }}
              >
                <div className="flex items-center justify-between mb-3">
                  <span
                    className="w-2.5 h-2.5 rounded-full inline-block"
                    style={{ backgroundColor: selected ? theme.neon : theme.accent }}
                    aria-hidden="true"
                  />
                  <span className="font-mono text-[10px] tracking-widest uppercase" style={{ color: theme.accent }}>
                    {sec.state}
                  </span>
                </div>
                <div className="font-mono text-xs opacity-70 mb-1 uppercase tracking-widest">
                  SECTOR {i + 1}
                </div>
                <div className="text-[clamp(1.75rem,3.5vw,2.4rem)] font-black font-mono tabular-nums" style={{ color: theme.ink }}>
                  {sec.code}
                </div>
                <div className="mt-2.5 text-xs font-mono opacity-75">
                  {sec.flux} · Neon flux reading
                </div>
              </button>
            );
          })}
        </div>

        <div className="mt-8 pt-4 border-t border-white/10 flex flex-wrap justify-between items-center text-xs font-mono tracking-widest" style={{ color: theme.accent }}>
          <span>COMP-128 · RETRO-FUTURISM · SYNTHWAVE WEBGL</span>
          <span>ACTIVE: SECTOR {activeSector + 1} ({SECTORS[activeSector].code})</span>
        </div>
      </div>
    </section>
  );
}

export default COMP_128_RetroFuturism;
