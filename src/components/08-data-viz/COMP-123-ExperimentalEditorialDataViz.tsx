import * as THREE from 'three';
import { useRef, useEffect, useState } from 'react';

export interface COMP123Props {
  className?: string;
  'aria-label'?: string;
}

interface Preset {
  name: string;
  flow: number;
  tension: number;
  distort: number;
}

// <----INSERT YOUR CHART DATA----->
const PRESETS: Preset[] = [
  { name: 'SHEAR', flow: 0.84, tension: 0.31, distort: 0.92 },
  { name: 'TECTONIC', flow: 0.45, tension: 0.88, distort: 0.56 },
  { name: 'EROSION', flow: 0.96, tension: 0.62, distort: 0.78 },
];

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
  uniform float uFlow;
  uniform float uTension;
  uniform float uDistort;
  uniform vec2 uPointer;

  void main() {
    vec2 uv = vUv;
    float d = distance(uv, uPointer);
    float warp = sin(uv.x * (4.0 + uTension * 5.0) + uTime * (0.4 + uFlow))
               * cos(uv.y * (3.5 + uDistort * 4.0) - uTime * (0.3 + uFlow * 0.6));
    float field = warp + exp(-d * 3.5) * 0.75 * sin(d * 14.0 - uTime * 2.5);

    // Topographic ink + terracotta mineral bands on transparent backdrop
    float band = abs(fract(field * (1.8 + uDistort * 1.4)) - 0.5);
    float contour = 1.0 - smoothstep(0.0, 0.09, band);
    float wash = smoothstep(-0.35, 0.75, field);

    vec3 mineral = vec3(0.784, 0.353, 0.196);
    vec3 ink = vec3(0.078, 0.078, 0.075);
    vec3 col = mix(mineral, ink, contour * 0.45);
    float alpha = wash * 0.16 + contour * (0.14 + uTension * 0.12);
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.48));
  }
`;

// <----INSERT YOUR CHART DATA----->
export function COMP123_ExperimentalEditorialDataViz({
  className,
  'aria-label': ariaLabel = 'Experimental Editorial Data Visualisation',
}: COMP123Props) {
  const hostRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const [presetIdx, setPresetIdx] = useState(0);
  const [flow, setFlow] = useState(0.84);
  const [tension, setTension] = useState(0.31);
  const [distort, setDistort] = useState(0.92);

  const paramsRef = useRef({ flow: 0.84, tension: 0.31, distort: 0.92, px: 0.55, py: 0.5, tx: 0.55, ty: 0.5 });

  useEffect(() => {
    paramsRef.current.flow = flow;
    paramsRef.current.tension = tension;
    paramsRef.current.distort = distort;
  }, [flow, tension, distort]);

  const applyPreset = (idx: number) => {
    const p = PRESETS[idx];
    setPresetIdx(idx);
    setFlow(p.flow);
    setTension(p.tension);
    setDistort(p.distort);
  };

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
        uFlow: { value: flow },
        uTension: { value: tension },
        uDistort: { value: distort },
        uPointer: { value: new THREE.Vector2(0.55, 0.5) },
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
      paramsRef.current.tx = THREE.MathUtils.clamp((e.clientX - rect.left) / rect.width, 0, 1);
      paramsRef.current.ty = THREE.MathUtils.clamp(1 - (e.clientY - rect.top) / rect.height, 0, 1);
    };
    host.addEventListener('pointermove', onPointerMove);

    let disposed = false;
    let rafId = 0;
    const start = performance.now();

    const loop = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const t = prefersReduced ? 0.5 : (performance.now() - start) / 1000;
      const p = paramsRef.current;
      p.px += (p.tx - p.px) * 0.08;
      p.py += (p.ty - p.py) * 0.08;

      mat.uniforms.uTime.value = t;
      mat.uniforms.uFlow.value += (p.flow - mat.uniforms.uFlow.value) * 0.1;
      mat.uniforms.uTension.value += (p.tension - mat.uniforms.uTension.value) * 0.1;
      mat.uniforms.uDistort.value += (p.distort - mat.uniforms.uDistort.value) * 0.1;
      mat.uniforms.uPointer.value.set(p.px, p.py);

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

  const turbulenceFreq = (0.008 + flow * 0.022).toFixed(3);
  const displacementScale = Math.round(6 + distort * 24);

  const controls = [
    { key: 'FLOW', val: flow, setter: setFlow, accent: '#c85a32' },
    { key: 'TENSION', val: tension, setter: setTension, accent: '#141413' },
    { key: 'DISTORT', val: distort, setter: setDistort, accent: '#c85a32' },
  ];

  return (
    <section
      ref={hostRef}
      className={`relative w-full min-h-[680px] bg-[#eae8e3] text-[#141413] overflow-hidden border border-[#141413]/20 flex flex-col justify-between ${className ?? ''}`}
      aria-label={ariaLabel}
      role="region"
      data-preview-ready={ready ? 'true' : 'false'}
    >
      {/* Inline SVG Displacement Filter applied to live editorial curve stage */}
      <svg width="0" height="0" className="absolute pointer-events-none" aria-hidden="true">
        <defs>
          <filter id="comp123-displace" x="-20%" y="-20%" width="140%" height="140%">
            <feTurbulence type="turbulence" baseFrequency={turbulenceFreq} numOctaves={3} result="noise" seed={7} />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale={displacementScale} xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>
      </svg>

      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full block z-0"
        aria-hidden="true"
      />

      {/* Top Editorial Folios */}
      <div className="relative z-10 border-b border-[#141413]/20 px-6 md:px-10 py-4 flex flex-wrap items-center justify-between gap-4 bg-[#eae8e3]/68 backdrop-blur-[2px] pointer-events-none">
        <span className="font-mono text-[11px] font-black uppercase tracking-[0.22em] text-[#c85a32]">
          FOLIO III // MINERAL DISPLACEMENT LAB
        </span>
        <div className="flex items-center gap-2 pointer-events-auto" role="group" aria-label="Surface presets">
          {PRESETS.map((p, idx) => (
            <button
              key={p.name}
              type="button"
              onClick={() => applyPreset(idx)}
              aria-pressed={presetIdx === idx}
              className={`px-3 py-1 text-[11px] font-mono font-bold uppercase tracking-widest border border-[#141413] cursor-pointer transition-colors ${
                presetIdx === idx
                  ? 'bg-[#141413] text-[#eae8e3]'
                  : 'bg-[#eae8e3] text-[#141413] hover:bg-[#c85a32] hover:text-[#eae8e3]'
              }`}
            >
              {p.name}
            </button>
          ))}
        </div>
      </div>

      {/* Main Editorial Spread */}
      <div className="relative z-10 mx-auto w-full max-w-6xl px-6 md:px-10 py-10 grid grid-cols-12 gap-8 items-center pointer-events-none">
        <div className="col-span-12 lg:col-span-7">
          <h2
            className="text-[clamp(2.5rem,5.4vw,4.6rem)] font-black tracking-tighter leading-[0.95] mb-5 italic text-[#141413]"
            style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
          >
            EXPERIMENTAL<br />
            <span className="text-[#c85a32] not-italic">EDITORIAL</span>
          </h2>
          <p className="text-base md:text-lg font-medium text-[#141413]/85 max-w-xl leading-relaxed mb-6">
            Inline SVG{' '}
            <code className="bg-[#141413] text-[#eae8e3] px-1.5 py-0.5 rounded text-xs font-mono">feTurbulence</code> +{' '}
            <code className="bg-[#141413] text-[#eae8e3] px-1.5 py-0.5 rounded text-xs font-mono">feDisplacementMap</code>{' '}
            warps the mineral waveform in real time over a live WebGL contour field.
          </p>

          {/* Live SVG Displaced Data Ribbon */}
          <div className="border-2 border-[#141413] bg-[#eae8e3]/68 backdrop-blur-[2px] p-4 shadow-[5px_5px_0px_#141413]">
            <div className="flex justify-between font-mono text-[10px] uppercase tracking-widest text-[#141413]/70 mb-2">
              <span>SVG FILTER KERNEL: BASE={turbulenceFreq}</span>
              <span>DISPLACE SCALE={displacementScale}PX</span>
            </div>
            <svg viewBox="0 0 600 120" className="w-full h-28 overflow-visible" aria-hidden="true">
              <g filter="url(#comp123-displace)">
                {[0, 1, 2, 3].map((row) => (
                  <path
                    key={row}
                    d={`M 10 ${24 + row * 22} Q 160 ${10 + row * 12}, 300 ${26 + row * 20} T 590 ${24 + row * 22}`}
                    fill="none"
                    stroke={row % 2 === 0 ? '#c85a32' : '#141413'}
                    strokeWidth={3.5 - row * 0.5}
                  />
                ))}
              </g>
            </svg>
          </div>
        </div>

        {/* Interactive Parameter Sliders / Cards */}
        <div className="col-span-12 lg:col-span-5 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-4 pointer-events-auto">
          {controls.map((item) => (
            <div
              key={item.key}
              className="p-4 border-2 border-[#141413] bg-[#eae8e3]/70 backdrop-blur-[2px] shadow-[4px_4px_0px_#141413] relative"
            >
              <div className="absolute top-0 left-0 w-1.5 h-full" style={{ backgroundColor: item.accent }} />
              <div className="pl-2 flex items-center justify-between mb-2">
                <label
                  htmlFor={`comp123-${item.key}`}
                  className="text-xs uppercase tracking-widest font-black text-[#141413]"
                >
                  {item.key}
                </label>
                <span className="text-xl font-black font-mono tabular-nums text-[#c85a32]">
                  {item.val.toFixed(2)}
                </span>
              </div>
              <div className="pl-2">
                <input
                  id={`comp123-${item.key}`}
                  type="range"
                  min={0.1}
                  max={1.0}
                  step={0.01}
                  value={item.val}
                  onChange={(e) => item.setter(parseFloat(e.target.value))}
                  className="w-full accent-[#c85a32] cursor-pointer"
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="relative z-10 border-t border-[#141413]/20 px-6 md:px-10 py-3 flex justify-between items-center font-mono text-[11px] text-[#141413]/70 bg-[#eae8e3]/68 pointer-events-none">
        <span>COMP-123 · SVG TURBULENCE × WEBGL FIELD</span>
        <span>PRESET: {PRESETS[presetIdx].name}</span>
      </div>
    </section>
  );
}

export default COMP123_ExperimentalEditorialDataViz;
