/// <reference types="vite/client" />
import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

/**
 * COMP-129 — Cybernetic Interface
 * Palette: Cyber Phosphor (#030A07 bg / #00FFE1 ink / #00FFA3 accent)
 * A wetware neural-mesh dashboard: orbiting metaball icosahedron field, cyber core sphere,
 * animated Canvas 2D circuit-trace overlay, and interactive neural channels.
 * Mounts instantly at frame 0 — zero props required.
 */

interface COMP129Props {
  className?: string;
  pulseSpeed?: number;
}

// <----INSERT YOUR CHART DATA----->
const CHANNELS = [
  { id: 1, name: 'CHANNEL 1', value: '0.84', pct: 64, freq: '14.2 Hz', label: 'SYNAPSE ALPHA' },
  { id: 2, name: 'CHANNEL 2', value: '2.11', pct: 86, freq: '38.7 Hz', label: 'GAMMA SURGE' },
  { id: 3, name: 'CHANNEL 3', value: '0.43', pct: 42, freq: '7.8 Hz', label: 'THETA DRIFT' },
  { id: 4, name: 'CHANNEL 4', value: '1.07', pct: 92, freq: '24.5 Hz', label: 'CORE LINK' },
];

// <----INSERT YOUR CHART DATA----->
export function COMP_129_CyberneticInterface({
  className = '',
  pulseSpeed = 1,
}: COMP129Props = {}): React.ReactElement {
  const rootRef = useRef<HTMLDivElement>(null);
  const circuitCanvasRef = useRef<HTMLCanvasElement>(null);
  const [speedMult, setSpeedMult] = useState(pulseSpeed);
  const [selectedCh, setSelectedCh] = useState(1);
  const [ready, setReady] = useState(false);

  const bg = '#030A07';
  const ink = '#00FFE1';
  const accent = '#00FFA3';

  useEffect(() => {
    setSpeedMult(pulseSpeed);
  }, [pulseSpeed]);

  const simRef = useRef({ speed: speedMult, selectedCh });
  useEffect(() => {
    simRef.current.speed = speedMult;
    simRef.current.selectedCh = selectedCh;
  }, [speedMult, selectedCh]);
  const pointerTargetRef = useRef({ x: 0.5, y: 0.5, active: false });
  const smoothPointerRef = useRef({ x: 0.5, y: 0.5 });

  // Three.js Cybernetic Core + Metaball Orbit Field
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
    const camera = new THREE.PerspectiveCamera(52, w0 / h0, 0.1, 100);
    camera.position.set(0, 1.25, 6.2);
    camera.lookAt(0, 0, 0);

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

    const ambient = new THREE.AmbientLight(0xffffff, 0.3);
    scene.add(ambient);

    const rim = new THREE.SpotLight(accent, 2.5, 30, 0.7, 0.5, 1);
    rim.position.set(3, 4, 4);
    scene.add(rim);
    scene.add(rim.target);

    const fill = new THREE.PointLight(ink, 1.4, 25);
    fill.position.set(-3, -2, 3);
    scene.add(fill);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const ballGeo = new THREE.IcosahedronGeometry(0.28, 1);
    const metaballs: THREE.Mesh[] = [];
    const ballCount = 24;
    const ballGroup = new THREE.Group();
    scene.add(ballGroup);

    for (let i = 0; i < ballCount; i++) {
      // <----3D-DESIGN OF YOUR CHOICE----->
      const mat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(accent),
        emissive: new THREE.Color(ink),
        emissiveIntensity: 0.65,
        metalness: 0.9,
        roughness: 0.15,
      });
      // <----3D-DESIGN OF YOUR CHOICE----->
      const ball = new THREE.Mesh(ballGeo, mat);
      const angle = (i / ballCount) * Math.PI * 2;
      ball.userData = {
        angle,
        radius: 1.55 + (i % 4) * 0.28,
        speed: 0.4 + (i % 5) * 0.14,
        phase: i * 0.5,
        baseScale: 0.75 + (i % 3) * 0.25,
      };
      ballGroup.add(ball);
      metaballs.push(ball);
    }

    // <----3D-DESIGN OF YOUR CHOICE----->
    const coreGeo = new THREE.SphereGeometry(0.56, 48, 48);
    const coreMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(bg),
      emissive: new THREE.Color(accent),
      emissiveIntensity: 0.65,
      metalness: 1,
      roughness: 0.12,
      wireframe: false,
    });
    // <----3D-DESIGN OF YOUR CHOICE----->
    const core = new THREE.Mesh(coreGeo, coreMat);
    core.position.y = 0.25;
    scene.add(core);

    const rings: THREE.Mesh[] = [];
    [1.15, 1.95, 2.75].forEach((radius, i) => {
      // <----3D-DESIGN OF YOUR CHOICE----->
      const geo = new THREE.RingGeometry(radius - 0.025, radius + 0.025, 96);
      const mat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(ink),
        transparent: true,
        opacity: 0.18 + i * 0.08,
        side: THREE.DoubleSide,
      });
      const ring = new THREE.Mesh(geo, mat);
      ring.rotation.x = -Math.PI / 2 + i * 0.18;
      ring.userData = { speed: 0.25 + i * 0.12, phase: i * 1.2 };
      scene.add(ring);
      rings.push(ring);
    });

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
    let accumTime = 0;
    let lastTs = performance.now();

    const animate = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const now = performance.now();
      const dt = Math.min((now - lastTs) / 1000, 0.1);
      lastTs = now;
      if (!prefersReduced) accumTime += dt * simRef.current.speed;
      const t = prefersReduced ? 0.5 : accumTime;
      const activeIdx = simRef.current.selectedCh;
      const pt = pointerTargetRef.current;
      const sp = smoothPointerRef.current;
      const tx = pt.active ? pt.x : 0.5;
      const ty = pt.active ? pt.y : 0.5;
      sp.x += (tx - sp.x) * 0.08;
      sp.y += (ty - sp.y) * 0.08;
      const px = prefersReduced ? 0 : sp.x - 0.5;
      const py = prefersReduced ? 0 : sp.y - 0.5;

      metaballs.forEach((b, i) => {
        const d = b.userData as { angle: number; radius: number; speed: number; phase: number; baseScale: number };
        if (!prefersReduced) d.angle += 0.01 * d.speed * simRef.current.speed;
        const r = d.radius + Math.sin(t * 0.7 + d.phase) * 0.35;
        b.position.set(Math.cos(d.angle) * r, Math.sin(d.angle * 1.3 + d.phase) * 0.9, Math.sin(d.angle) * r);
        b.scale.setScalar(d.baseScale + Math.sin(t * 1.1 + i) * 0.22);
        b.rotation.x += 0.015;
        b.rotation.y += 0.012;
        const bm = b.material as THREE.MeshStandardMaterial;
        bm.emissiveIntensity = i % 4 === activeIdx ? 0.72 : 0.34;
      });

      core.rotation.x += 0.008;
      core.rotation.y += 0.012;
      coreMat.emissiveIntensity = 0.52 + Math.sin(t * 2.2) * 0.2;

      rings.forEach((r, i) => {
        const d = r.userData as { speed: number; phase: number };
        r.rotation.z += 0.008 * d.speed * simRef.current.speed;
        (r.material as THREE.MeshBasicMaterial).opacity = 0.18 + Math.abs(Math.sin(t * 0.6 + d.phase)) * 0.18;
      });

      ballGroup.rotation.y = px * 0.45;
      ballGroup.rotation.x = py * 0.3;
      camera.position.x = px * 1.35;
      camera.position.y = 1.25 - py * 0.85;
      camera.lookAt(0, 0, 0);

      rim.position.set(Math.sin(t * 0.5) * 5 + px * 3, 4 - py * 2, Math.cos(t * 0.4) * 4);
      fill.position.set(-3 + px * 2.5, -2 - py * 2, 3);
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
      ballGeo.dispose();
      metaballs.forEach((b) => (b.material as THREE.Material).dispose());
      coreGeo.dispose();
      coreMat.dispose();
      rings.forEach((r) => {
        r.geometry.dispose();
        (r.material as THREE.Material).dispose();
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  // Animated Canvas 2D Circuit-Trace Overlay
  useEffect(() => {
    const canvas = circuitCanvasRef.current;
    const root = rootRef.current;
    if (!canvas || !root) return;
    // <----INSERT YOUR CHART DATA----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let w = Math.max(1, root.clientWidth);
    let h = Math.max(1, root.clientHeight);
    const sync = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = Math.max(1, root.clientWidth);
      h = Math.max(1, root.clientHeight);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    sync();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(sync) : null;
    ro?.observe(root);

    let disposed = false;
    let rafId = 0;
    const start = performance.now();
    let cpxSmooth = 0.5;
    let cpySmooth = 0.5;

    const draw = () => {
      if (disposed) return;
      const t = prefersReduced ? 0.5 : ((performance.now() - start) / 1000) * simRef.current.speed;
      const pt = pointerTargetRef.current;
      cpxSmooth += ((pt.active ? pt.x : 0.5) - cpxSmooth) * 0.08;
      cpySmooth += ((pt.active ? pt.y : 0.5) - cpySmooth) * 0.08;
      const cpx = prefersReduced ? 0 : cpxSmooth - 0.5;
      const cpy = prefersReduced ? 0 : cpySmooth - 0.5;

      ctx.clearRect(0, 0, w, h);

      if (pt.active && !prefersReduced) {
        const gx = cpxSmooth * w;
        const gy = cpySmooth * h;
        const glow = ctx.createRadialGradient(gx, gy, 0, gx, gy, 170);
        glow.addColorStop(0, 'rgba(0, 255, 225, 0.12)');
        glow.addColorStop(1, 'rgba(0, 255, 225, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(gx, gy, 170, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.strokeStyle = 'rgba(0, 255, 163, 0.14)';
      ctx.lineWidth = 1;

      const rows = 5;
      for (let i = 0; i < rows; i++) {
        const y = h * (0.18 + i * 0.16) + cpy * 18;
        const jogX = w * (0.25 + ((i * 0.17) % 0.5)) + cpx * 44;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(jogX, y);
        ctx.lineTo(jogX + 26, y + (i % 2 === 0 ? 18 : -18));
        ctx.lineTo(w, y + (i % 2 === 0 ? 18 : -18));
        ctx.stroke();

        // Moving phosphor pulse dot
        const pulseX = ((t * 95 + i * 160) % (w + 40)) - 20;
        const pulseY = pulseX > jogX + 26 ? y + (i % 2 === 0 ? 18 : -18) : y;
        ctx.fillStyle = 'rgba(0, 255, 225, 0.55)';
        ctx.beginPath();
        ctx.arc(pulseX, pulseY, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!prefersReduced) {
        rafId = requestAnimationFrame(draw);
      }
    };
    draw();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro?.disconnect();
    };
  }, []);

  const currentChannel = CHANNELS[selectedCh];

  const updatePointer = (el: HTMLElement, clientX: number, clientY: number) => {
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    pointerTargetRef.current.x = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    pointerTargetRef.current.y = Math.min(1, Math.max(0, (clientY - rect.top) / rect.height));
    pointerTargetRef.current.active = true;
  };
  const resetPointer = () => {
    pointerTargetRef.current.active = false;
  };

  return (
    <section
      onPointerMove={(e) => updatePointer(e.currentTarget, e.clientX, e.clientY)}
      onMouseMove={(e) => updatePointer(e.currentTarget, e.clientX, e.clientY)}
      onPointerLeave={resetPointer}
      onMouseLeave={resetPointer}
      className={`relative min-h-[700px] w-full overflow-hidden rounded-3xl bg-[#030A07] text-[#00FFE1] border border-[#00FFA3]/30 shadow-[0_30px_60px_-15px_rgba(0,255,163,0.12)] flex flex-col justify-between ${className}`}
      role="region"
      aria-label="Cybernetic neural-mesh interface"
      data-preview-ready={ready ? 'true' : 'false'}
    >
      <div ref={rootRef} className="absolute inset-0 w-full h-full z-0" />
      <canvas
        ref={circuitCanvasRef}
        className="absolute inset-0 w-full h-full z-[1]"
        aria-hidden="true"
      />

      <div className="relative z-10 p-6 md:p-12 max-w-6xl mx-auto w-full flex-1 flex flex-col justify-between pointer-events-none">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 mb-10">
          <div>
            <span className="inline-block px-3 py-1 rounded text-xs font-mono font-bold tracking-wider uppercase bg-[#00FFA3]/15 text-[#00FFA3] border border-[#00FFA3]/40 mb-4">
              WETWARE // NEURAL MESH · {currentChannel.label}
            </span>
            <h2 className="text-[clamp(2.2rem,5vw,3.8rem)] font-black tracking-tighter leading-[0.95] italic">
              CYBER<br />
              CORE
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-1.5 pointer-events-auto" role="group" aria-label="Pulse speed multiplier">
              {[0.5, 1, 2].map((sp) => (
                <button
                  key={sp}
                  type="button"
                  onClick={() => setSpeedMult(sp)}
                  aria-pressed={speedMult === sp}
                  className={`px-3 py-1.5 rounded font-mono text-xs font-bold border cursor-pointer transition-colors ${
                    speedMult === sp
                      ? 'bg-[#00FFA3] text-[#030A07] border-[#00FFA3]'
                      : 'bg-[#030A07]/70 text-[#00FFE1] border-[#00FFA3]/35 hover:border-[#00FFA3]'
                  }`}
                >
                  {sp}×
                </button>
              ))}
            </div>
            <div className="text-right px-3 py-1.5 rounded-lg bg-[#030A07]/65 backdrop-blur-sm border border-[#00FFA3]/25">
              <div className="font-mono text-[10px] opacity-75 uppercase tracking-widest">NODE ACTIVITY</div>
              <div className="font-mono text-xl font-bold text-[#00FFA3] tabular-nums">
                {currentChannel.freq}
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 my-auto pointer-events-auto">
          {CHANNELS.map((ch, i) => {
            const selected = selectedCh === i;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => setSelectedCh(i)}
                aria-pressed={selected}
                className={`text-left rounded-xl p-6 backdrop-blur-md transition-all cursor-pointer border ${
                  selected
                    ? 'border-[#00FFA3] bg-[#030A07]/70 shadow-[0_0_24px_-6px_rgba(0,255,163,0.45)] ring-1 ring-[#00FFA3]/40'
                    : 'border-[#00FFA3]/25 bg-[#030A07]/65 hover:border-[#00FFA3]/60'
                }`}
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="w-8 h-8 rounded border border-[#00FFA3]/50 flex items-center justify-center text-[#00FFA3]">
                    <span className="text-xs font-black">△</span>
                  </div>
                  <span className="font-mono text-[10px] text-[#00FFE1]/70">{ch.freq}</span>
                </div>
                <div className="font-mono text-xs opacity-70 uppercase tracking-widest mb-1">{ch.name}</div>
                <div className="text-[clamp(1.6rem,3vw,2.2rem)] font-bold font-mono tabular-nums" style={{ color: accent }}>
                  {ch.value}
                </div>
                <div className="mt-3 h-1.5 w-full bg-[#00FFA3]/15 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#00FFA3] transition-all duration-500"
                    style={{ width: `${ch.pct}%` }}
                  />
                </div>
              </button>
            );
          })}
        </div>

        <div className="mt-8 pt-4 border-t border-[#00FFA3]/20 flex flex-wrap justify-between items-center text-xs font-mono tracking-widest text-[#00FFA3]/75">
          <span>COMP-129 · CYBERNETIC INTERFACE · 24-NODE ORBIT</span>
          <span>CHANNEL {currentChannel.id} LOCKED · PULSE {speedMult}×</span>
        </div>
      </div>
    </section>
  );
}

export default COMP_129_CyberneticInterface;
