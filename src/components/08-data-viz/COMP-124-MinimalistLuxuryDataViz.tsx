import * as THREE from 'three';
import { useRef, useEffect, useState } from 'react';

export interface COMP124Props {
  className?: string;
  'aria-label'?: string;
}

interface LuxuryIndex {
  id: string;
  label: string;
  score: string;
  clarity: number;
  spread: number;
  note: string;
}

// <----INSERT YOUR CHART DATA----->
const INDICES: LuxuryIndex[] = [
  { id: 'alpha', label: 'ATELIER INDEX', score: '9.8', clarity: 98, spread: 1.0, note: 'Peak harmonic stillness across 900 lattice nodes.' },
  { id: 'beta', label: 'CALIBRE RATIO', score: '9.4', clarity: 94, spread: 1.45, note: 'Balanced fresnel elevation with subtle orbital tension.' },
  { id: 'gamma', label: 'RESONANCE', score: '9.9', clarity: 99, spread: 0.72, note: 'Ultra-tight coherence tuned for quiet luxury surfaces.' },
];

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const VERTEX_SHADER = `
  attribute float aPhase;
  varying float vFresnel;
  varying float vPulse;
  uniform float uTime;
  uniform float uSpread;
  uniform vec2 uPointer;

  void main() {
    vec3 pos = position;
    pos.xy *= uSpread;
    float d = distance(pos.xy, uPointer * 3.0);
    float lift = exp(-d * 0.85) * 1.15 * sin(uTime * 1.1 + d * 2.0 + aPhase);
    pos.z += lift + sin(uTime * 0.6 + aPhase) * 0.2;

    vFresnel = clamp(1.0 - length(pos.xy) * 0.22, 0.0, 1.0);
    vPulse = 0.5 + 0.5 * sin(uTime * 1.4 + aPhase);

    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_PointSize = (8.0 + abs(lift) * 8.0) * (1.0 / max(1.0, -mv.z * 0.25));
    gl_Position = projectionMatrix * mv;
  }
`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const FRAGMENT_SHADER = `
  precision highp float;
  varying float vFresnel;
  varying float vPulse;

  void main() {
    float r = length(gl_PointCoord - vec2(0.5));
    if (r > 0.5) discard;
    float soft = 1.0 - smoothstep(0.18, 0.5, r);
    vec3 cobalt = vec3(0.145, 0.388, 0.922);
    vec3 slate = vec3(0.078, 0.078, 0.078);
    vec3 col = mix(slate, cobalt, 0.45 + 0.55 * vFresnel);
    float alpha = soft * (0.34 + 0.46 * vFresnel * vPulse);
    gl_FragColor = vec4(col, alpha);
  }
`;

// <----INSERT YOUR CHART DATA----->
export function COMP124_MinimalistLuxuryDataViz({
  className,
  'aria-label': ariaLabel = 'Minimalist Luxury Data Visualisation',
}: COMP124Props) {
  const hostRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [reportOpen, setReportOpen] = useState(false);

  const stateRef = useRef({ px: 0, py: 0, tx: 0, ty: 0, spread: 1.0 });

  useEffect(() => {
    stateRef.current.spread = INDICES[selectedIdx].spread;
  }, [selectedIdx]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = hostRef.current;
    if (!canvas || !host) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    } catch {
      setReady(true);
      return;
    }

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const w0 = Math.max(1, host.clientWidth);
    const h0 = Math.max(1, host.clientHeight);
    const camera = new THREE.PerspectiveCamera(42, w0 / h0, 0.1, 50);
    camera.position.set(0, 0, 5.5);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w0, h0, false);
    renderer.setClearColor(0x000000, 0);

    // Structured kinetic lattice
    const cols = 30;
    const rows = 20;
    const count = cols * rows;
    const positions = new Float32Array(count * 3);
    const phases = new Float32Array(count);
    let ptr = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const idx = r * cols + c;
        positions[ptr++] = (c / (cols - 1) - 0.5) * 6.4;
        positions[ptr++] = (r / (rows - 1) - 0.5) * 4.0;
        positions[ptr++] = 0;
        phases[idx] = (c * 0.35 + r * 0.5);
      }
    }

    // <----3D-DESIGN OF YOUR CHOICE----->
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    // <----3D-DESIGN OF YOUR CHOICE----->
    const mat = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms: {
        uTime: { value: 0 },
        uSpread: { value: 1.0 },
        uPointer: { value: new THREE.Vector2(0, 0) },
      },
      transparent: true,
      depthWrite: false,
    });
    // <----3D-DESIGN OF YOUR CHOICE----->
    const points = new THREE.Points(geo, mat);
    scene.add(points);

    const syncSize = () => {
      const w = Math.max(1, host.clientWidth);
      const h = Math.max(1, host.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(syncSize) : null;
    ro?.observe(host);
    window.addEventListener('resize', syncSize);

    const onPointerMove = (e: PointerEvent) => {
      const rect = host.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      stateRef.current.tx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      stateRef.current.ty = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    };
    host.addEventListener('pointermove', onPointerMove);

    let disposed = false;
    let rafId = 0;
    const start = performance.now();

    const loop = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const t = prefersReduced ? 0.5 : (performance.now() - start) / 1000;
      const s = stateRef.current;
      s.px += (s.tx - s.px) * 0.06;
      s.py += (s.ty - s.py) * 0.06;

      mat.uniforms.uTime.value = t;
      mat.uniforms.uSpread.value += (s.spread - mat.uniforms.uSpread.value) * 0.08;
      mat.uniforms.uPointer.value.set(s.px, s.py);
      points.rotation.y = s.px * 0.31;
      points.rotation.x = -s.py * 0.1;

      renderer.render(scene, camera);
      if (!prefersReduced) {
        rafId = requestAnimationFrame(loop);
      }
    };

    loop();
    setReady(true);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener('resize', syncSize);
      host.removeEventListener('pointermove', onPointerMove);
      geo.dispose();
      mat.dispose();
      renderer.dispose();
    };
  }, []);

  const current = INDICES[selectedIdx];

  return (
    <section
      ref={hostRef}
      className={`relative w-full min-h-[680px] bg-[#fffdf7] text-[#141414] overflow-hidden border border-[#141414]/10 flex flex-col justify-between ${className ?? ''}`}
      aria-label={ariaLabel}
      role="region"
      data-preview-ready={ready ? 'true' : 'false'}
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full block z-0"
        aria-hidden="true"
      />

      {/* Top Edition Header */}
      <div className="relative z-10 px-6 md:px-12 pt-8 flex flex-wrap items-center justify-between gap-4 pointer-events-none">
        <span className="font-mono text-[11px] uppercase tracking-[0.26em] text-[#2563eb] font-semibold">
          MAISON EDITION · KINETIC LATTICE
        </span>
        <div className="flex items-center gap-2 pointer-events-auto" role="group" aria-label="Benchmark selector">
          {INDICES.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSelectedIdx(idx)}
              aria-pressed={selectedIdx === idx}
              className={`px-3.5 py-1 rounded-full text-[11px] font-mono tracking-widest uppercase border transition-all cursor-pointer ${
                selectedIdx === idx
                  ? 'bg-[#2563eb] text-[#fffdf7] border-[#2563eb]'
                  : 'bg-[#fffdf7]/80 text-[#141414]/70 border-[#141414]/15 hover:border-[#2563eb]'
              }`}
            >
              {item.id}
            </button>
          ))}
        </div>
      </div>

      {/* Main Centered Luxury Spread */}
      <div className="relative z-10 mx-auto w-full max-w-6xl px-6 md:px-12 py-10 grid grid-cols-12 gap-8 items-center pointer-events-none">
        <div className="col-span-12 lg:col-span-7">
          <h2
            className="text-[clamp(2.5rem,5vw,4.2rem)] font-serif italic font-bold tracking-tight leading-[1.02] mb-6 text-[#141414]"
            style={{ fontFamily: 'Georgia, "Times New Roman", serif', letterSpacing: '-0.02em' }}
          >
            Minimalist<br />Luxury
          </h2>
          <p className="text-[clamp(1rem,1.15vw,1.15rem)] leading-relaxed max-w-lg mb-8 text-[#141414]/80 italic">
            Generous breathing space, a kinetic WebGL point lattice with fresnel depth, and tactile cobalt accents.
            A quiet, confident data presence.
          </p>

          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => setReportOpen((v) => !v)}
              aria-expanded={reportOpen}
              className="pointer-events-auto inline-flex items-center gap-3 px-7 py-3 bg-[#2563eb] text-[#fffdf7] text-sm font-medium rounded-full shadow-[0_12px_28px_-8px_rgba(37,99,235,0.55)] hover:bg-[#1d4ed8] transition-all cursor-pointer"
            >
              <span>{reportOpen ? 'Close dossier' : 'View report'}</span>
              <span aria-hidden="true">{reportOpen ? '−' : '→'}</span>
            </button>
            <span className="font-mono text-xs text-[#141414]/65 tracking-wider">
              {current.label} · {current.clarity}% CLARITY
            </span>
          </div>

          {reportOpen && (
            <div className="mt-6 p-5 rounded-2xl border border-[#2563eb]/25 bg-[#fffdf7]/70 backdrop-blur-sm max-w-lg pointer-events-auto">
              <div className="flex items-center justify-between text-xs font-mono uppercase tracking-widest text-[#2563eb] mb-2">
                <span>QUARTERLY DOSSIER · {current.label}</span>
                <span>{current.clarity}/100</span>
              </div>
              <p className="text-sm text-[#141414]/80 leading-relaxed">{current.note}</p>
            </div>
          )}
        </div>

        {/* Precision Orbital Signal Instrument */}
        <div className="col-span-12 lg:col-span-5 flex items-center justify-center">
          <button
            type="button"
            onClick={() => setSelectedIdx((prev) => (prev + 1) % INDICES.length)}
            aria-label={`Cycle luxury signal indicator, current ${current.label} ${current.score}`}
            className="pointer-events-auto relative w-64 h-64 rounded-full border border-[#2563eb]/25 bg-[#fffdf7]/65 backdrop-blur-sm flex flex-col items-center justify-center group cursor-pointer hover:border-[#2563eb]/70 transition-all shadow-[0_24px_60px_-20px_rgba(37,99,235,0.22)]"
          >
            <svg viewBox="0 0 200 200" className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden="true">
              <circle cx="100" cy="100" r="88" fill="none" stroke="#2563eb" strokeOpacity="0.14" strokeWidth="1" />
              <circle
                cx="100"
                cy="100"
                r="88"
                fill="none"
                stroke="#2563eb"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeDasharray={`${(current.clarity / 100) * 552} 552`}
                transform="rotate(-90 100 100)"
              />
            </svg>
            <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-[#141414]/60 mb-1">
              {current.label}
            </span>
            <span className="text-5xl font-serif font-bold text-[#2563eb] leading-none tabular-nums group-hover:scale-105 transition-transform">
              {current.score}
            </span>
            <span className="mt-2 font-mono text-[11px] text-[#2563eb]/80 tracking-widest uppercase">
              Tap to cycle →
            </span>
          </button>
        </div>
      </div>

      <div className="relative z-10 px-6 md:px-12 pb-6 flex justify-between items-center font-mono text-[11px] text-[#141414]/55 pointer-events-none">
        <span>COMP-124 · KINETIC POINT LATTICE</span>
        <span>600 NODES · COBALT FRESNEL</span>
      </div>
    </section>
  );
}

export default COMP124_MinimalistLuxuryDataViz;
