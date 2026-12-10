import * as THREE from 'three';
import { useRef, useEffect, useState } from 'react';

export interface COMP122Props {
  className?: string;
  'aria-label'?: string;
}

type DatasetKey = 'revenue' | 'velocity' | 'load';

// <----INSERT YOUR CHART DATA----->
const DATASETS: Record<DatasetKey, { label: string; unit: string; bars: { tag: string; value: number }[] }> = {
  revenue: {
    label: 'QUARTERLY OUTPUT',
    unit: 'K',
    bars: [
      { tag: 'Q1·A', value: 120 },
      { tag: 'Q1·B', value: 340 },
      { tag: 'Q2·A', value: 210 },
      { tag: 'Q2·B', value: 460 },
      { tag: 'Q3·A', value: 290 },
      { tag: 'Q3·B', value: 380 },
      { tag: 'Q4·A', value: 150 },
      { tag: 'Q4·B', value: 410 },
    ],
  },
  velocity: {
    label: 'SPRINT VELOCITY',
    unit: 'pts',
    bars: [
      { tag: 'Q1·A', value: 260 },
      { tag: 'Q1·B', value: 195 },
      { tag: 'Q2·A', value: 420 },
      { tag: 'Q2·B', value: 310 },
      { tag: 'Q3·A', value: 455 },
      { tag: 'Q3·B', value: 270 },
      { tag: 'Q4·A', value: 390 },
      { tag: 'Q4·B', value: 440 },
    ],
  },
  load: {
    label: 'PEAK SYSTEM LOAD',
    unit: 'req',
    bars: [
      { tag: 'Q1·A', value: 310 },
      { tag: 'Q1·B', value: 430 },
      { tag: 'Q2·A', value: 180 },
      { tag: 'Q2·B', value: 245 },
      { tag: 'Q3·A', value: 375 },
      { tag: 'Q3·B', value: 460 },
      { tag: 'Q4·A', value: 295 },
      { tag: 'Q4·B', value: 205 },
    ],
  },
};

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const FRAGMENT_SHADER = `
  precision highp float;
  varying vec2 vUv;
  uniform float uTime;
  uniform vec2 uPointer;
  uniform float uEnergy;

  void main() {
    vec2 p = vUv * vec2(18.0, 11.0);
    float dist = distance(vUv, uPointer);
    float wave = sin(p.x * 0.7 + uTime * 1.2) * cos(p.y * 0.7 - uTime * 0.9);
    float ripple = exp(-dist * 2.2) * 0.65;
    vec2 cell = fract(p) - 0.5;
    float radius = 0.14 + 0.12 * (wave * 0.5 + 0.5) * uEnergy + ripple * 0.18;
    float dotMask = 1.0 - smoothstep(radius - 0.04, radius + 0.02, length(cell));

    vec3 burgundy = vec3(0.545, 0.149, 0.208);
    vec3 ink = vec3(0.102, 0.09, 0.082);
    vec3 col = mix(ink, burgundy, 0.45 + 0.55 * wave);
    gl_FragColor = vec4(col, dotMask * 0.14);
  }
`;

// <----INSERT YOUR CHART DATA----->
export function COMP122_NeoBrutalismDataViz({
  className,
  'aria-label': ariaLabel = 'Neo-brutalism Data Visualisation',
}: COMP122Props) {
  const hostRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const [dataset, setDataset] = useState<DatasetKey>('revenue');
  const [sorted, setSorted] = useState(false);
  const [selectedTag, setSelectedTag] = useState('Q2·B');

  const pointerRef = useRef({ x: 0.65, y: 0.45, tx: 0.65, ty: 0.45, energy: 1.0 });

  useEffect(() => {
    pointerRef.current.energy = sorted ? 1.35 : 1.0;
  }, [sorted, dataset]);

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

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const w0 = Math.max(1, host.clientWidth);
    const h0 = Math.max(1, host.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w0, h0, false);
    renderer.setClearColor(0x000000, 0);

    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const geo = new THREE.PlaneGeometry(2, 2);
    const mat = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms: {
        uTime: { value: 0 },
        uPointer: { value: new THREE.Vector2(0.65, 0.45) },
        uEnergy: { value: 1.0 },
      },
      transparent: true,
      depthWrite: false,
    });
    scene.add(new THREE.Mesh(geo, mat));

    const syncSize = () => {
      const w = Math.max(1, host.clientWidth);
      const h = Math.max(1, host.clientHeight);
      renderer.setSize(w, h, false);
    };
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(syncSize) : null;
    ro?.observe(host);
    window.addEventListener('resize', syncSize);

    const onPointerMove = (e: PointerEvent) => {
      const rect = host.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      pointerRef.current.tx = THREE.MathUtils.clamp((e.clientX - rect.left) / rect.width, 0, 1);
      pointerRef.current.ty = THREE.MathUtils.clamp(1 - (e.clientY - rect.top) / rect.height, 0, 1);
    };
    host.addEventListener('pointermove', onPointerMove);

    let disposed = false;
    let rafId = 0;
    const start = performance.now();

    const loop = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const t = prefersReduced ? 0.4 : (performance.now() - start) / 1000;
      const p = pointerRef.current;
      p.x += (p.tx - p.x) * 0.08;
      p.y += (p.ty - p.y) * 0.08;

      mat.uniforms.uTime.value = t;
      mat.uniforms.uPointer.value.set(p.x, p.y);
      mat.uniforms.uEnergy.value += (p.energy - mat.uniforms.uEnergy.value) * 0.1;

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

  const currentData = DATASETS[dataset];
  const displayBars = sorted
    ? [...currentData.bars].sort((a, b) => b.value - a.value)
    : currentData.bars;
  const activeBar = displayBars.find((b) => b.tag === selectedTag) ?? displayBars[0];
  const maxVal = Math.max(...displayBars.map((b) => b.value));

  return (
    <section
      ref={hostRef}
      className={`relative w-full min-h-[680px] bg-[#f6f1e7] text-[#1a1715] overflow-hidden border-2 border-[#1a1715] flex flex-col justify-between ${className ?? ''}`}
      aria-label={ariaLabel}
      role="region"
      data-preview-ready={ready ? 'true' : 'false'}
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full block z-0"
        aria-hidden="true"
      />

      {/* Top Brutalist Ticker Bar */}
      <div className="relative z-10 border-b-4 border-[#1a1715] bg-[#f6f1e7]/68 backdrop-blur-[2px] px-6 md:px-10 py-3.5 flex flex-wrap items-center justify-between gap-4 pointer-events-none">
        <span className="font-mono text-xs font-black uppercase tracking-widest bg-[#1a1715] text-[#f6f1e7] px-2.5 py-1">
          BRUTAL-VIZ // {currentData.label}
        </span>
        <div className="flex flex-wrap items-center gap-2 pointer-events-auto" role="group" aria-label="Dataset controls">
          {(['revenue', 'velocity', 'load'] as const).map((key) => {
            const active = dataset === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setDataset(key)}
                aria-pressed={active}
                className={`px-3 py-1 text-xs font-black uppercase tracking-wider border-2 border-[#1a1715] cursor-pointer transition-transform ${
                  active
                    ? 'bg-[#8b2635] text-[#f6f1e7] shadow-[3px_3px_0px_#1a1715]'
                    : 'bg-[#f6f1e7] text-[#1a1715] hover:-translate-y-0.5 shadow-[3px_3px_0px_#1a1715]'
                }`}
              >
                {key}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setSorted((s) => !s)}
            aria-pressed={sorted}
            className={`px-3 py-1 text-xs font-black uppercase tracking-wider border-2 border-[#1a1715] cursor-pointer transition-colors ${
              sorted
                ? 'bg-[#1a1715] text-[#f6f1e7]'
                : 'bg-[#f6f1e7] text-[#1a1715] hover:bg-[#1a1715]/10'
            }`}
          >
            {sorted ? 'RANK: DESC' : 'RANK: CHRONO'}
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="relative z-10 mx-auto w-full max-w-6xl px-6 md:px-10 py-10 grid grid-cols-12 gap-8 items-center pointer-events-none">
        <div className="col-span-12 lg:col-span-5">
          <h2
            className="text-[clamp(2.2rem,4vw,3.95rem)] font-[900] tracking-tight leading-[0.95] mb-4"
            style={{ fontFamily: 'Impact, "Arial Narrow Bold", system-ui, sans-serif', letterSpacing: '-0.03em' }}
          >
            NEO-<br />
            BRUTALISM<br />
            <span className="text-[#8b2635]">CHART</span>
          </h2>
          <p className="text-base font-bold text-[#1a1715]/85 max-w-md mb-6 leading-snug">
            Chunky extruded bar fields with hard 3px borders, offset ink shadows, and interactive bar inspection
            over a reactive WebGL halftone matrix.
          </p>

          {/* Selected Bar Inspection Plaque */}
          <div className="p-5 bg-[#f6f1e7]/70 backdrop-blur-[2px] border-[3px] border-[#1a1715] shadow-[6px_6px_0px_#1a1715]">
            <div className="flex items-center justify-between border-b-2 border-[#1a1715] pb-2 mb-3">
              <span className="font-mono text-xs font-black uppercase tracking-widest text-[#8b2635]">
                INSPECTOR · {activeBar.tag}
              </span>
              <span className="font-mono text-xs font-black bg-[#1a1715] text-[#f6f1e7] px-2 py-0.5">
                {Math.round((activeBar.value / maxVal) * 100)}% OF PEAK
              </span>
            </div>
            <div className="flex items-baseline justify-between">
              <span className="text-4xl font-black tabular-nums text-[#1a1715]">
                {activeBar.value}
                <span className="text-lg font-bold text-[#8b2635] ml-1">{currentData.unit}</span>
              </span>
              <span className="font-mono text-xs font-bold uppercase text-[#1a1715]/70">
                CLICK ANY BAR TO LOCK
              </span>
            </div>
          </div>
        </div>

        {/* Interactive Extruded Chart Stage */}
        <div className="col-span-12 lg:col-span-7 flex flex-col">
          <div className="w-full h-[360px] flex items-end gap-2.5 sm:gap-3.5 px-4 sm:px-6 pt-10 pb-5 bg-[#f6f1e7]/68 backdrop-blur-[2px] border-[3px] border-[#1a1715] shadow-[8px_8px_0px_#1a1715] relative pointer-events-auto">
            {/* Horizontal grid reference rules */}
            <div className="absolute inset-x-4 top-10 bottom-5 pointer-events-none flex flex-col justify-between" aria-hidden="true">
              {[0, 1, 2, 3].map((line) => (
                <div key={line} className="w-full border-t border-dashed border-[#1a1715]/20" />
              ))}
            </div>

            {displayBars.map((bar, i) => {
              const pct = Math.max(14, (bar.value / 460) * 100);
              const isSelected = bar.tag === activeBar.tag;
              return (
                <button
                  key={`${bar.tag}-${i}`}
                  type="button"
                  onClick={() => setSelectedTag(bar.tag)}
                  aria-pressed={isSelected}
                  aria-label={`${bar.tag}, value ${bar.value} ${currentData.unit}`}
                  className="flex-1 h-full flex flex-col justify-end items-center group cursor-pointer focus:outline-none"
                >
                  <span
                    className={`mb-1.5 font-mono text-[10px] sm:text-xs font-black tabular-nums px-1 border border-[#1a1715] transition-colors ${
                      isSelected ? 'bg-[#1a1715] text-[#f6f1e7]' : 'bg-[#f6f1e7] text-[#1a1715]'
                    }`}
                  >
                    {bar.value}
                  </span>
                  <div
                    className={`w-full border-[2.5px] border-[#1a1715] transition-all duration-500 ease-out relative ${
                      isSelected
                        ? 'bg-[#1a1715] shadow-[5px_5px_0px_#8b2635] -translate-y-1'
                        : 'bg-[#8b2635] shadow-[4px_4px_0px_#1a1715] group-hover:-translate-y-1'
                    }`}
                    style={{ height: `${pct}%` }}
                  />
                </button>
              );
            })}
          </div>

          <div className="mt-3 grid grid-cols-8 gap-2.5 sm:gap-3.5 px-4 sm:px-6 text-center">
            {displayBars.map((bar, i) => (
              <span
                key={`lbl-${bar.tag}-${i}`}
                className={`font-mono text-[10px] sm:text-xs font-black uppercase ${
                  bar.tag === activeBar.tag ? 'text-[#8b2635] underline decoration-2' : 'text-[#1a1715]/80'
                }`}
              >
                {bar.tag}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="relative z-10 border-t-2 border-[#1a1715] px-6 md:px-10 py-3 flex justify-between items-center font-mono text-[11px] font-bold bg-[#f6f1e7]/68 pointer-events-none">
        <span>COMP-122 · NEO-BRUTALIST METRIC ENGINE</span>
        <span>PEAK: {maxVal} {currentData.unit}</span>
      </div>
    </section>
  );
}

export default COMP122_NeoBrutalismDataViz;
