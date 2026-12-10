import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

/**
 * COMP-219 — God-Level Cybernetic Interface: "NeuralLink"
 *
 * Cybernetic neural-interface with:
 *   • Three.js procedural neural-network geometry (nodes + edges) with pointer attraction
 *   • Canvas 2D synaptic particle field with pulse propagation links
 *   • High-tech Swiss typography kinetics & interactive node telemetry
 *   • Real idle / loading / empty / error states + keyboard navigation
 *   • Zero-prop standalone mounting
 */

interface COMP219Props {
  className?: string;
  status?: 'idle' | 'loading' | 'empty' | 'error';
  onAction?: (detail: Record<string, unknown>) => void;
}

// <----INSERT YOUR CHART DATA----->
const NODES = [
  { id: 'n1', label: 'CORE', role: 'NEURAL HUB', hue: '#00f2ff', latency: '0.2ms' },
  { id: 'n2', label: 'SENSOR', role: 'INPUT NODE', hue: '#00ff9f', latency: '0.6ms' },
  { id: 'n3', label: 'PROCESS', role: 'LOGIC GATE', hue: '#9d4edd', latency: '0.4ms' },
  { id: 'n4', label: 'MEMORY', role: 'STORAGE CELL', hue: '#ff0076', latency: '0.9ms' },
  { id: 'n5', label: 'OUTPUT', role: 'ACTION PORT', hue: '#f3ff00', latency: '0.3ms' },
];

// <----INSERT YOUR NAV LINKS----->
const LINKS = [
  ['n1', 'n2'], ['n1', 'n3'], ['n1', 'n4'], ['n1', 'n5'],
  ['n2', 'n3'], ['n3', 'n4'], ['n4', 'n5'], ['n2', 'n5'],
];

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReduced(mq.matches);
    setReduced(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return reduced;
}

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
export default function COMP219GodLevelCybernetic({
  className,
  status = 'idle',
  onAction,
}: COMP219Props) {
  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';
  const scrollWrapRef = useRef<HTMLDivElement>(null);
  const scrollProgress = useScrollProgress(scrollWrapRef, isScrollMode);

  const reduced = useReducedMotion();
  const [cursor, setCursor] = useState({ x: 0.5, y: 0.5 });
  const [activeNode, setActiveNode] = useState<string | null>('n1');

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const threeRef = useRef<HTMLDivElement>(null);
  const cursorRef = useRef({ x: 0.5, y: 0.5 });
  const isScrollRef = useRef(isScrollMode);
  const scrollProgressRef = useRef(0);
  const reducedRef = useRef(reduced);
  reducedRef.current = reduced;
  isScrollRef.current = isScrollMode;
  scrollProgressRef.current = scrollProgress;
  const activeNodeRef = useRef<string | null>(activeNode);
  activeNodeRef.current = activeNode;

  useEffect(() => {
    if (!isScrollMode) return;
    const idx = Math.min(NODES.length - 1, Math.floor(scrollProgress * NODES.length));
    setActiveNode(NODES[idx].id);
    cursorRef.current = { x: 0.2 + scrollProgress * 0.6, y: 0.5 + Math.sin(scrollProgress * Math.PI * 2) * 0.2 };
  }, [isScrollMode, scrollProgress]);

  // Three.js neural network geometry — initialized once
  useEffect(() => {
    const container = threeRef.current;
    if (!container) return;

    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(58, w / h, 0.1, 100);
    camera.position.set(0, 0, 5.8);

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.domElement.style.position = 'absolute';
    renderer.domElement.style.inset = '0';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    const positions: { x: number; y: number; z: number }[] = [];
    const phi = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < NODES.length; i++) {
      const y = 1 - (i / (NODES.length - 1)) * 2;
      const radius = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = phi * i;
      positions.push({
        x: Math.cos(theta) * radius * 2.7,
        y: y * 2.1,
        z: Math.sin(theta) * radius * 2.2,
      });
    }

    // <----3D-DESIGN OF YOUR CHOICE----->
    const networkGroup = new THREE.Group();
    scene.add(networkGroup);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const edgeMaterial = new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.45,
    });
    const edgeGeometry = new THREE.BufferGeometry();
    const edgeVertices: number[] = [];
    for (const [a, b] of LINKS) {
      const pa = positions[NODES.findIndex((n) => n.id === a)];
      const pb = positions[NODES.findIndex((n) => n.id === b)];
      edgeVertices.push(pa.x, pa.y, pa.z, pb.x, pb.y, pb.z);
    }
    edgeGeometry.setAttribute('position', new THREE.Float32BufferAttribute(edgeVertices, 3));
    // <----3D-DESIGN OF YOUR CHOICE----->
    const edges = new THREE.LineSegments(edgeGeometry, edgeMaterial);
    networkGroup.add(edges);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const nodeGeo = new THREE.SphereGeometry(0.18, 20, 20);
    const ringGeo = new THREE.TorusGeometry(0.32, 0.025, 12, 32);
    const nodeMeshes: { mesh: THREE.Mesh; ring: THREE.Mesh; id: string }[] = [];

    NODES.forEach((n, i) => {
      // <----3D-DESIGN OF YOUR CHOICE----->
      const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(n.hue) });
      const m = new THREE.Mesh(nodeGeo, mat);
      m.position.set(positions[i].x, positions[i].y, positions[i].z);
      networkGroup.add(m);

      // <----3D-DESIGN OF YOUR CHOICE----->
      const rMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(n.hue),
        transparent: true,
        opacity: 0.45,
      });
      const ring = new THREE.Mesh(ringGeo, rMat);
      ring.position.copy(m.position);
      networkGroup.add(ring);

      nodeMeshes.push({ mesh: m, ring, id: n.id });
    });

    const onResize = () => {
      const rw = Math.max(1, container.clientWidth);
      const rh = Math.max(1, container.clientHeight);
      camera.aspect = rw / rh;
      camera.updateProjectionMatrix();
      renderer.setSize(rw, rh);
    };
    window.addEventListener('resize', onResize);

    let disposed = false;
    let raf = 0;
    let last = performance.now();

    const loop = (now: number) => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const dt = Math.min((now - last) / 16, 2);
      last = now;
      if (!reducedRef.current) {
        networkGroup.rotation.y = isScrollRef.current
          ? scrollProgressRef.current * Math.PI * 1.6
          : networkGroup.rotation.y + 0.0025 * dt;
        networkGroup.rotation.x = (cursorRef.current.y - 0.5) * 0.35;
        nodeMeshes.forEach(({ mesh, ring, id }, i) => {
          const isSel = activeNodeRef.current === id;
          const pulse = 1 + Math.sin(now * 0.003 + i) * 0.16;
          mesh.scale.setScalar(isSel ? pulse * 1.4 : pulse);
          ring.scale.setScalar(isSel ? 1.55 : 1.0);
          ring.lookAt(camera.position);
        });
      }
      renderer.render(scene, camera);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      edgeMaterial.dispose();
      edgeGeometry.dispose();
      nodeGeo.dispose();
      ringGeo.dispose();
      nodeMeshes.forEach(({ mesh, ring }) => {
        (mesh.material as THREE.Material).dispose();
        (ring.material as THREE.Material).dispose();
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Canvas 2D synaptic particle field — ref-driven cursor
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let w = 1;
    let h = 1;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = Math.max(1, canvas.clientWidth);
      h = Math.max(1, canvas.clientHeight);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const particles = Array.from({ length: 65 }, () => ({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * 0.0004,
      vy: (Math.random() - 0.5) * 0.0004,
      life: Math.random(),
      hue: 180 + Math.random() * 120,
    }));

    let disposed = false;
    let raf = 0;
    let last = performance.now();

    const loop = (now: number) => {
      if (disposed) return;
      const dt = Math.min((now - last) / 16, 2);
      last = now;
      ctx.clearRect(0, 0, w, h);

      const cx = cursorRef.current.x;
      const cy = cursorRef.current.y;

      for (const p of particles) {
        if (!reducedRef.current) {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          if (p.x < 0 || p.x > 1) p.vx *= -1;
          if (p.y < 0 || p.y > 1) p.vy *= -1;
          p.life = (p.life + 0.002 * dt) % 1;
          const dx = cx - p.x;
          const dy = cy - p.y;
          const dist = Math.sqrt(dx * dx + dy * dy) || 0.001;
          if (dist < 0.18) {
            const force = (0.18 - dist) / 0.18;
            p.x -= (dx / dist) * force * 0.0014 * dt;
            p.y -= (dy / dist) * force * 0.0014 * dt;
          }
        }
        ctx.fillStyle = `hsla(${p.hue}, 100%, 66%, ${0.45 + 0.25 * Math.sin(p.life * 6)})`;
        ctx.beginPath();
        ctx.arc(p.x * w, p.y * h, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.lineWidth = 0.7;
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const a = particles[i];
          const b = particles[j];
          const dx = (a.x - b.x) * w;
          const dy = (a.y - b.y) * h;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 130) {
            ctx.strokeStyle = `rgba(0, 242, 255, ${0.14 * (1 - dist / 130)})`;
            ctx.beginPath();
            ctx.moveTo(a.x * w, a.y * h);
            ctx.lineTo(b.x * w, b.y * h);
            ctx.stroke();
          }
        }
      }

      if (!reducedRef.current) {
        raf = requestAnimationFrame(loop);
      }
    };
    raf = requestAnimationFrame(loop);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, []);

  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const next = {
      x: (e.clientX - rect.left) / (rect.width || 1),
      y: (e.clientY - rect.top) / (rect.height || 1),
    };
    cursorRef.current = next;
    setCursor(next);
  }, []);

  const handleKey = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveNode(null);
        return;
      }
      const ids = NODES.map((n) => n.id);
      const idx = activeNode ? ids.indexOf(activeNode) : -1;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveNode(ids[(idx + 1) % ids.length]);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveNode(ids[(idx - 1 + ids.length) % ids.length]);
      }
    },
    [activeNode]
  );

  const stateContent = useMemo(() => {
    if (status === 'loading') {
      return (
        <div className="relative z-20 flex flex-col items-center justify-center flex-1 text-center text-cyan-300 p-8">
          <div className="w-16 h-16 mb-5 border-2 border-cyan-400/40 rounded-full flex items-center justify-center relative">
            <div className="absolute inset-0 rounded-full border-t-2 border-cyan-400 animate-spin" />
            <span className="text-cyan-400 font-mono font-bold">⟡</span>
          </div>
          <h3 className="text-2xl font-mono font-bold tracking-tight text-cyan-200 mb-2">NEURAL HANDSHAKE</h3>
          <p className="text-cyan-300/75 text-xs tracking-widest">Initializing cybernetic nodes & synaptic buffers…</p>
        </div>
      );
    }
    if (status === 'empty') {
      return (
        <div className="relative z-20 flex flex-col items-center justify-center flex-1 text-center text-cyan-300 p-8">
          <h3 className="text-2xl font-mono font-bold tracking-tight text-cyan-200 mb-2">NEURAL VOID</h3>
          <p className="text-cyan-300/70 text-xs tracking-widest">No nodes detected. Awaiting synaptic pulse.</p>
          <button
            type="button"
            onClick={() => onAction?.({ action: 'reset' })}
            className="mt-6 px-6 py-2 border border-cyan-500/40 hover:bg-cyan-500/15 text-cyan-200 text-xs font-mono tracking-widest transition-all"
          >
            REINITIALIZE NETWORK
          </button>
        </div>
      );
    }
    if (status === 'error') {
      return (
        <div className="relative z-20 flex flex-col items-center justify-center flex-1 text-center text-red-400 p-8">
          <div className="w-14 h-14 rounded-full border-2 border-red-400 flex items-center justify-center mb-4 text-red-400 font-bold text-xl">!</div>
          <h3 className="text-2xl font-mono font-bold tracking-tight text-red-200 mb-2">NEURAL BREACH</h3>
          <p className="text-red-300/75 text-xs tracking-widest">Cybernetic interface corruption detected.</p>
          <button
            type="button"
            onClick={() => onAction?.({ action: 'retry' })}
            className="mt-6 px-6 py-2 border border-red-400/50 hover:bg-red-500/15 text-red-200 text-xs font-mono tracking-widest transition-all"
          >
            PURGE & REBOOT
          </button>
        </div>
      );
    }
    return null;
  }, [status, onAction]);

  const selected = NODES.find((n) => n.id === activeNode);

  return (
    <div
      ref={scrollWrapRef}
      className={isScrollMode ? 'relative w-full min-h-[250vh] overflow-x-clip bg-[#02040a]' : 'relative w-full'}
    >
    <section
      className={[
        isScrollMode
          ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-hidden bg-[#02040a] text-white selection:bg-[#00f2ff]/30 flex flex-col'
          : 'relative overflow-hidden w-full min-h-[700px] bg-[#02040a] text-white selection:bg-[#00f2ff]/30 flex flex-col',
        className,
      ].join(' ')}
      onPointerMove={handlePointerMove}
      onKeyDown={handleKey}
      tabIndex={0}
      role="region"
      aria-label="God-level cybernetic neural interface"
    >
      <svg className="absolute w-0 h-0 pointer-events-none" aria-hidden="true">
        <defs>
          <filter id="distort" x="-30%" y="-30%" width="160%" height="160%">
            <feTurbulence type="turbulence" baseFrequency="0.015" numOctaves="3" result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="8" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>
      </svg>

      {/* z-0 WebGL & Canvas 2D layers visible behind translucent UI */}
      <div ref={threeRef} className="absolute inset-0 w-full h-full z-0 pointer-events-none" aria-hidden="true" />
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full z-0 pointer-events-none" aria-hidden="true" />

      {stateContent ? (
        stateContent
      ) : (
        <div className="relative z-10 flex-1 w-full p-6 md:p-12 flex flex-col justify-between gap-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-4xl md:text-6xl font-black tracking-tighter text-white leading-none">
                NEURAL<span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-blue-400 to-fuchsia-400">LINK</span>
              </h1>
              <p className="mt-2 text-cyan-300/85 text-xs tracking-[0.28em] uppercase font-mono">
                {isScrollMode
                  ? `SCROLL · ${String(Math.round(scrollProgress * 100)).padStart(2, '0')}% · ${selected?.label ?? 'CORE'} UPLINK`
                  : 'CYBERNETIC NEURAL INTERFACE · NODE SYNC v9.4 · UPLINK Ω'}
              </p>
            </div>
            <div className="px-3 py-1.5 rounded-full border border-cyan-400/35 bg-[#040a16]/75 text-xs font-mono text-cyan-200">
              {selected ? `LOCKED: ${selected.label} (${selected.latency})` : 'ALL NODES IDLE'}
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 md:gap-5 max-w-6xl w-full mx-auto">
            {NODES.map((node) => {
              const isActive = activeNode === node.id;
              return (
                <button
                  key={node.id}
                  type="button"
                  onMouseEnter={() => setActiveNode(node.id)}
                  onClick={() => {
                    const next = activeNode === node.id ? null : node.id;
                    setActiveNode(next);
                    onAction?.({ action: 'select', node: next });
                  }}
                  aria-pressed={isActive}
                  aria-label={`Neural node ${node.label}: ${node.role}`}
                  className={[
                    'relative text-left overflow-hidden group cursor-pointer select-none',
                    'border rounded-2xl p-5 bg-[#050914]/65 backdrop-blur-md transition-all duration-300',
                    isActive
                      ? 'border-cyan-300/75 shadow-[0_0_32px_rgba(0,242,255,0.22)] bg-[#081224]/80'
                      : 'border-white/15 hover:border-white/35 hover:bg-[#081020]/75',
                  ].join(' ')}
                  style={{
                    transform: reduced ? 'none' : `scale(${isActive ? 1.05 : 1})`,
                  }}
                >
                  <div
                    className="w-3 h-3 rounded-full mb-4"
                    style={{ background: node.hue, boxShadow: `0 0 12px ${node.hue}` }}
                  />
                  <h3 className="text-lg font-bold tracking-tight text-white">{node.label}</h3>
                  <p className="mt-1 text-[11px] text-cyan-200/80 tracking-widest uppercase font-mono">
                    {node.role}
                  </p>
                  <div className="mt-4 h-[1px] w-12 bg-white/25" />
                  <p className="mt-2 text-xs text-slate-300 leading-snug">
                    Synaptic link active · {node.latency} pulse nominal
                  </p>
                </button>
              );
            })}
          </div>

          <div className="pt-4 border-t border-white/15 flex flex-wrap justify-between items-center gap-4">
            <div className="text-xs text-slate-300 tracking-widest uppercase font-mono">
              NETWORK STATUS: {status.toUpperCase()} · ← → STEP NODES · ESC CLEAR
            </div>
            <div className="flex gap-2">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className={`w-1.5 h-3.5 bg-cyan-400/80 rounded-full ${reduced ? '' : 'animate-pulse'}`}
                  style={{ animationDelay: `${i * 0.15}s` }}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {!reduced && !isScrollMode && (
        <div
          className="absolute pointer-events-none z-30 w-3 h-3 rounded-full bg-cyan-300/90 shadow-[0_0_18px_rgba(0,242,255,0.7)]"
          style={{
            left: `${cursor.x * 100}%`,
            top: `${cursor.y * 100}%`,
            transform: 'translate(-50%, -50%)',
          }}
          aria-hidden="true"
        />
      )}
    </section>
    </div>
  );
}
