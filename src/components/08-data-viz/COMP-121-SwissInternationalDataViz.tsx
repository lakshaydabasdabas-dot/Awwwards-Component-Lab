import * as THREE from 'three';
import { useRef, useEffect, useState } from 'react';

export interface COMP121Props {
  className?: string;
  'aria-label'?: string;
}

interface SwissBand {
  id: string;
  code: string;
  label: string;
  series: Record<'throughput' | 'latency' | 'harmonic', number>;
  unit: string;
  delta: string;
}

// <----INSERT YOUR CHART DATA----->
const BANDS: SwissBand[] = [
  { id: 'm1', code: 'M-01', label: 'SIGNAL DENSITY', series: { throughput: 78, latency: 42, harmonic: 64 }, unit: 'Hz', delta: '+4.2%' },
  { id: 'm2', code: 'M-02', label: 'GRID COHERENCE', series: { throughput: 86, latency: 68, harmonic: 91 }, unit: '%', delta: '+1.8%' },
  { id: 'm3', code: 'M-03', label: 'PHASE VELOCITY', series: { throughput: 94, latency: 53, harmonic: 77 }, unit: 'm/s', delta: '+6.1%' },
  { id: 'm4', code: 'M-04', label: 'MODULAR FLUX', series: { throughput: 102, latency: 89, harmonic: 84 }, unit: 'kB/s', delta: '+9.4%' },
];

type Mode = 'throughput' | 'latency' | 'harmonic';

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const VERTEX_SHADER = `
  varying vec2 vUv;
  varying float vElevation;
  uniform float uTime;
  uniform float uAmplitude;
  uniform float uFrequency;
  uniform vec2 uPointer;

  void main() {
    vUv = uv;
    vec3 pos = position;
    float d = distance(uv, uPointer);
    float ripple = exp(-d * 2.2) * sin(d * 18.0 - uTime * 3.0) * 0.25;
    float wave = sin(pos.x * uFrequency + uTime * 1.1) * cos(pos.y * (uFrequency * 0.85) - uTime * 0.9);
    float elev = wave * uAmplitude + ripple;
    pos.z += elev * 0.65;
    vElevation = elev;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const FRAGMENT_SHADER = `
  precision highp float;
  varying vec2 vUv;
  varying float vElevation;
  uniform float uTime;

  void main() {
    // Swiss grid hairlines + elevation contour bands on translucent canvas
    vec2 gridUv = vUv * vec2(24.0, 14.0);
    vec2 cell = min(fract(gridUv), 1.0 - fract(gridUv));
    float gridLine = 1.0 - smoothstep(0.0, 0.045, min(cell.x, cell.y));

    float contour = abs(fract(vElevation * 4.5) - 0.5);
    float contourLine = 1.0 - smoothstep(0.0, 0.065, contour);

    vec3 ink = vec3(0.067, 0.067, 0.067);
    vec3 vermilion = vec3(1.0, 0.231, 0.0);
    float hot = smoothstep(0.12, 0.75, abs(vElevation));

    vec3 col = mix(ink, vermilion, hot * 0.85);
    float alpha = gridLine * 0.08 + contourLine * (0.13 + hot * 0.24);
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.48));
  }
`;

// <----INSERT YOUR CHART DATA----->
export function COMP121_SwissInternationalDataViz({
  className,
  'aria-label': ariaLabel = 'Swiss International Data Visualisation',
}: COMP121Props) {
  const hostRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const [mode, setMode] = useState<Mode>('throughput');
  const [selectedIdx, setSelectedIdx] = useState<number>(2);

  const stateRef = useRef({ amp: 0.55, freq: 1.8, px: 0.5, py: 0.5, targetPx: 0.5, targetPy: 0.5 });

  useEffect(() => {
    const bandVal = BANDS[selectedIdx].series[mode];
    stateRef.current.amp = 0.28 + (bandVal / 110) * 0.55;
    stateRef.current.freq = mode === 'throughput' ? 1.6 : mode === 'latency' ? 2.4 : 3.1;
  }, [mode, selectedIdx]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = hostRef.current;
    if (!canvas || !host) return;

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
      return;
    }

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const w0 = Math.max(1, host.clientWidth);
    const h0 = Math.max(1, host.clientHeight);
    const camera = new THREE.PerspectiveCamera(42, w0 / h0, 0.1, 50);
    camera.position.set(0, -1.35, 5.2);
    camera.lookAt(0, 0, 0);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w0, h0, false);
    renderer.setClearColor(0x000000, 0);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const geo = new THREE.PlaneGeometry(10, 6.5, 96, 64);
    const mat = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms: {
        uTime: { value: 0 },
        uAmplitude: { value: stateRef.current.amp },
        uFrequency: { value: stateRef.current.freq },
        uPointer: { value: new THREE.Vector2(0.5, 0.5) },
      },
      transparent: true,
      depthWrite: false,
    });
    // <----3D-DESIGN OF YOUR CHOICE----->
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = -0.25;
    scene.add(mesh);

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
      stateRef.current.targetPx = THREE.MathUtils.clamp((e.clientX - rect.left) / rect.width, 0, 1);
      stateRef.current.targetPy = THREE.MathUtils.clamp(1 - (e.clientY - rect.top) / rect.height, 0, 1);
    };
    host.addEventListener('pointermove', onPointerMove);

    let disposed = false;
    let rafId = 0;
    const start = performance.now();

    const loop = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const t = prefersReduced ? 0.5 : (performance.now() - start) / 1000;
      const s = stateRef.current;
      s.px += (s.targetPx - s.px) * 0.18;
      s.py += (s.targetPy - s.py) * 0.18;

      mat.uniforms.uTime.value = t;
      mat.uniforms.uAmplitude.value += (s.amp - mat.uniforms.uAmplitude.value) * 0.08;
      mat.uniforms.uFrequency.value += (s.freq - mat.uniforms.uFrequency.value) * 0.08;
      mat.uniforms.uPointer.value.set(s.px, s.py);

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

  const activeBand = BANDS[selectedIdx];
  const activeValue = activeBand.series[mode];

  return (
    <section
      ref={hostRef}
      className={`relative w-full min-h-[680px] bg-[#f5f3ee] text-[#111111] overflow-hidden border border-[#111111]/15 flex flex-col justify-between ${className ?? ''}`}
      aria-label={ariaLabel}
      role="region"
      data-preview-ready={ready ? 'true' : 'false'}
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full block z-0"
        aria-hidden="true"
      />

      {/* Top Swiss Modular Rule Bar */}
      <div className="relative z-10 border-b border-[#111111]/20 px-6 md:px-10 py-4 flex flex-wrap items-center justify-between gap-4 bg-[#f5f3ee]/65 backdrop-blur-[2px] pointer-events-none">
        <div className="flex items-center gap-3 font-mono text-[11px] font-bold tracking-[0.2em] uppercase">
          <span className="inline-block w-2.5 h-2.5 bg-[#ff3b00]" aria-hidden="true" />
          <span>CH-01 // ZÜRICH TELEMETRY GRID</span>
        </div>
        <div className="flex items-center gap-1.5 pointer-events-auto" role="group" aria-label="Telemetry mode selector">
          {(['throughput', 'latency', 'harmonic'] as const).map((m) => {
            const active = mode === m;
            return (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                aria-pressed={active}
                className={`px-3 py-1.5 text-[11px] font-bold uppercase tracking-widest border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#111111] text-[#f5f3ee] border-[#111111]'
                    : 'bg-transparent text-[#111111] border-[#111111]/30 hover:border-[#ff3b00] hover:text-[#ff3b00]'
                }`}
              >
                {m}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Swiss 12-Column Grid */}
      <div className="relative z-10 mx-auto w-full max-w-6xl px-6 md:px-10 py-10 grid grid-cols-12 gap-8 items-start pointer-events-none">
        <div className="col-span-12 lg:col-span-7">
          <p className="font-mono text-xs uppercase tracking-[0.22em] text-[#ff3b00] font-bold mb-3">
            VOLUMETRIC FIELD // 12-COL SYSTEM
          </p>
          <h2
            className="text-[clamp(2.6rem,5.5vw,4.75rem)] font-black tracking-tight leading-[0.94] mb-6"
            style={{ fontFamily: '"Helvetica Neue", Helvetica, Arial, sans-serif', letterSpacing: '-0.04em' }}
          >
            Swiss<br />
            International<br />
            <span className="text-[#ff3b00]">Data Viz</span>
          </h2>
          <p className="text-[clamp(0.95rem,1.15vw,1.1rem)] leading-relaxed max-w-lg mb-8 text-[#111111]/85 font-medium">
            A modular grid of measurement anchored to Swiss typographic discipline and driven by a live WebGL
            topographic displacement field. Select any telemetry module to modulate surface amplitude.
          </p>

          {/* Proportional Swiss Bar Matrix */}
          <div className="border-t-2 border-b-2 border-[#111111] py-4 px-2 bg-[#f5f3ee]/68 backdrop-blur-[2px] pointer-events-auto">
            <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-widest text-[#111111]/70 mb-3">
              <span>ACTIVE: {activeBand.code} · {activeBand.label}</span>
              <span className="font-bold text-[#ff3b00]">{activeValue} {activeBand.unit} ({activeBand.delta})</span>
            </div>
            <div className="space-y-2.5">
              {BANDS.map((band, idx) => {
                const v = band.series[mode];
                const isSelected = idx === selectedIdx;
                return (
                  <div key={band.id} className="grid grid-cols-12 items-center gap-3">
                    <span className="col-span-2 font-mono text-[11px] font-bold text-[#111111]">
                      {band.code}
                    </span>
                    <div className="col-span-8 h-3 bg-[#111111]/10 relative overflow-hidden">
                      <div
                        className={`h-full transition-all duration-500 ${isSelected ? 'bg-[#ff3b00]' : 'bg-[#111111]'}`}
                        style={{ width: `${Math.min(100, (v / 110) * 100)}%` }}
                      />
                    </div>
                    <span className="col-span-2 text-right font-mono text-xs font-bold tabular-nums">
                      {v}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Interactive 2x2 Swiss Metric Modules */}
        <div className="col-span-12 lg:col-span-5 grid grid-cols-2 gap-4 pointer-events-auto">
          {BANDS.map((band, i) => {
            const val = band.series[mode];
            const selected = i === selectedIdx;
            return (
              <button
                key={band.id}
                type="button"
                onClick={() => setSelectedIdx(i)}
                aria-pressed={selected}
                aria-label={`${band.label}, value ${val} ${band.unit}`}
                className={`text-left p-5 border-2 transition-all duration-200 flex flex-col justify-between min-h-[170px] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff3b00] ${
                  selected
                    ? 'border-[#111111] bg-[#ff3b00] text-[#f5f3ee] shadow-[6px_6px_0px_#111111] -translate-x-0.5 -translate-y-0.5'
                    : 'border-[#111111] bg-[#f5f3ee]/68 backdrop-blur-[2px] text-[#111111] hover:bg-[#ff3b00]/10'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <span className={`text-[11px] font-mono uppercase tracking-widest font-bold ${selected ? 'text-[#f5f3ee]/90' : 'text-[#111111]/70'}`}>
                    {band.code}
                  </span>
                  <span className={`text-[11px] font-mono font-bold ${selected ? 'text-[#f5f3ee]' : 'text-[#ff3b00]'}`}>
                    {band.delta}
                  </span>
                </div>
                <div className="my-4">
                  <div className={`text-4xl font-black leading-none tabular-nums ${selected ? 'text-[#f5f3ee]' : 'text-[#ff3b00]'}`}>
                    {val}
                  </div>
                  <div className={`text-[11px] font-mono uppercase tracking-wider mt-1.5 ${selected ? 'text-[#f5f3ee]/85' : 'text-[#111111]/70'}`}>
                    {band.label}
                  </div>
                </div>
                <div className={`h-[2px] w-full ${selected ? 'bg-[#f5f3ee]/40' : 'bg-[#111111]/15'}`}>
                  <div
                    className={`h-full transition-all duration-500 ${selected ? 'bg-[#f5f3ee]' : 'bg-[#ff3b00]'}`}
                    style={{ width: `${Math.min(100, (val / 110) * 100)}%` }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Footer Coordinate Strip */}
      <div className="relative z-10 border-t border-[#111111]/20 px-6 md:px-10 py-3 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-[#111111]/70 bg-[#f5f3ee]/65 pointer-events-none">
        <span>COMP-121 · SWISS INTERNATIONAL SYSTEM</span>
        <span>MODE: {mode.toUpperCase()} · FOCUS: {activeBand.code}</span>
      </div>
    </section>
  );
}

export default COMP121_SwissInternationalDataViz;
