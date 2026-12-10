import * as THREE from 'three';
import { useRef, useEffect, useState } from 'react';

export interface COMP126Props {
  className?: string;
  'aria-label'?: string;
}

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
  uniform float uEnergy;
  uniform vec2 uPointer;

  float metaballField(vec2 uv, vec2 c, float r) {
    float d = length(uv - c);
    return (r * r) / max(0.004, d * d);
  }

  void main() {
    vec2 aspectUv = vec2(vUv.x * 1.4, vUv.y);
    vec2 ptr = vec2(uPointer.x * 1.4, uPointer.y);

    float m = 0.0;
    m += metaballField(aspectUv, vec2(0.45 + sin(uTime * 0.5) * 0.22, 0.52 + cos(uTime * 0.4) * 0.18), 0.16 * uEnergy);
    m += metaballField(aspectUv, vec2(0.92 + cos(uTime * 0.35) * 0.2, 0.48 + sin(uTime * 0.55) * 0.2), 0.19 * uEnergy);
    m += metaballField(aspectUv, vec2(0.7 + sin(uTime * 0.25 + 2.0) * 0.28, 0.36 + cos(uTime * 0.45) * 0.22), 0.14 * uEnergy);
    m += metaballField(aspectUv, ptr, 0.13 * uEnergy);

    float iso = smoothstep(0.95, 1.55, m);
    float ring = smoothstep(0.75, 1.05, m) - smoothstep(1.05, 1.35, m);

    vec3 deep = vec3(0.043, 0.090, 0.071);
    vec3 moss = vec3(0.118, 0.280, 0.195);
    vec3 mint = vec3(0.561, 0.839, 0.580);
    vec3 col = mix(deep, moss, iso * 0.85) + mint * ring * 0.42;

    float alpha = clamp(iso * 0.5 + ring * 0.45, 0.0, 0.72);
    gl_FragColor = vec4(col, alpha);
  }
`;

// <----INSERT YOUR CHART DATA----->
export function COMP126_OrganicFluidDataViz({
  className,
  'aria-label': ariaLabel = 'Organic Fluid Data Visualisation',
}: COMP126Props) {
  const hostRef = useRef<HTMLElement>(null);
  const glCanvasRef = useRef<HTMLCanvasElement>(null);
  const verletCanvasRef = useRef<HTMLCanvasElement>(null);

  const [ready, setReady] = useState(false);
  const [meshScale, setMeshScale] = useState(1.0);
  const [settled, setSettled] = useState(false);
  const [tensionVal, setTensionVal] = useState(0.9);

  const simRef = useRef({
    px: 0.65,
    py: 0.5,
    tx: 0.65,
    ty: 0.5,
    scale: 1.0,
    settled: false,
    pulseImpulse: 0,
  });

  useEffect(() => {
    simRef.current.scale = meshScale;
    simRef.current.settled = settled;
  }, [meshScale, settled]);

  // WebGL Metaball Surface
  useEffect(() => {
    const canvas = glCanvasRef.current;
    const host = hostRef.current;
    if (!canvas || !host) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    } catch {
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
        uEnergy: { value: 1.0 },
        uPointer: { value: new THREE.Vector2(0.65, 0.5) },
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

    let disposed = false;
    let rafId = 0;
    const start = performance.now();

    const loop = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const s = simRef.current;
      s.px += (s.tx - s.px) * 0.08;
      s.py += (s.ty - s.py) * 0.08;

      const t = prefersReduced ? 0.5 : (performance.now() - start) / 1000;
      const targetEnergy = (s.settled ? 0.82 : 1.05) * s.scale;
      mat.uniforms.uTime.value = s.settled ? t * 0.35 : t;
      mat.uniforms.uEnergy.value += (targetEnergy - mat.uniforms.uEnergy.value) * 0.18;
      mat.uniforms.uPointer.value.set(s.px, 1 - s.py);

      renderer.render(scene, camera);
      if (!prefersReduced) {
        rafId = requestAnimationFrame(loop);
      }
    };
    loop();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener('resize', syncSize);
      geo.dispose();
      mat.dispose();
      renderer.dispose();
    };
  }, []);

  // Canvas 2D Verlet Soft-Body Mesh Overlay
  useEffect(() => {
    const canvas = verletCanvasRef.current;
    const host = hostRef.current;
    if (!canvas || !host) return;
    // <----INSERT YOUR CHART DATA----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = Math.max(1, host.clientWidth);
    let height = Math.max(1, host.clientHeight);

    const cols = 14;
    const rows = 8;
    const pts: { x: number; y: number; homeX: number; homeY: number; vx: number; vy: number }[] = [];
    const springs: { a: number; b: number; baseRest: number }[] = [];

    const buildMesh = () => {
      pts.length = 0;
      springs.length = 0;
      const spacingX = (width * 0.72) / (cols - 1);
      const spacingY = (height * 0.62) / (rows - 1);
      const startX = width * 0.14;
      const startY = height * 0.19;

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = startX + c * spacingX;
          const y = startY + r * spacingY;
          pts.push({ x, y, homeX: x, homeY: y, vx: 0, vy: 0 });
        }
      }

      const idx = (c: number, r: number) => r * cols + c;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (c + 1 < cols) springs.push({ a: idx(c, r), b: idx(c + 1, r), baseRest: spacingX });
          if (r + 1 < rows) springs.push({ a: idx(c, r), b: idx(c, r + 1), baseRest: spacingY });
        }
      }
    };

    const syncSize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, host.clientWidth);
      height = Math.max(1, host.clientHeight);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildMesh();
    };

    syncSize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(syncSize) : null;
    ro?.observe(host);
    window.addEventListener('resize', syncSize);

    const onPointerMove = (e: PointerEvent) => {
      const rect = host.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      simRef.current.tx = THREE.MathUtils.clamp((e.clientX - rect.left) / rect.width, 0, 1);
      simRef.current.ty = THREE.MathUtils.clamp((e.clientY - rect.top) / rect.height, 0, 1);
    };
    host.addEventListener('pointermove', onPointerMove);

    let disposed = false;
    let rafId = 0;
    const start = performance.now();

    const stepVerlet = () => {
      if (disposed) return;
      const s = simRef.current;
      const t = (performance.now() - start) / 1000;
      const px = s.px * width;
      const py = s.py * height;
      const damping = s.settled ? 0.8 : 0.91;

      if (s.pulseImpulse > 0.01) {
        const cx = width * 0.5;
        const cy = height * 0.5;
        for (const p of pts) {
          const dx = p.x - cx;
          const dy = p.y - cy;
          const d = Math.hypot(dx, dy) || 1;
          p.vx += (dx / d) * s.pulseImpulse * 2.2;
          p.vy += (dy / d) * s.pulseImpulse * 2.2;
        }
        s.pulseImpulse = 0;
      }

      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        const dx = p.x - px;
        const dy = p.y - py;
        const d = Math.hypot(dx, dy);
        if (d < 150 && d > 0.5 && !prefersReduced) {
          const f = ((150 - d) / 150) * (s.settled ? 0.25 : 0.75);
          p.vx += (dx / d) * f;
          p.vy += (dy / d) * f;
        }
        // Subtle organic breath + anchor spring toward home
        const wave = prefersReduced ? 0 : Math.sin(t * 1.4 + i * 0.35) * (s.settled ? 0.04 : 0.16);
        p.vx += (p.homeX - p.x) * 0.015 + wave;
        p.vy += (p.homeY - p.y) * 0.015 + (prefersReduced ? 0 : Math.cos(t * 1.1 + i * 0.25) * 0.12);
        p.x = THREE.MathUtils.clamp(p.x + p.vx, 12, width - 12);
        p.y = THREE.MathUtils.clamp(p.y + p.vy, 12, height - 12);
        p.vx *= damping;
        p.vy *= damping;
      }

      const restMult = s.scale;
      for (let it = 0; it < 3; it++) {
        for (const sp of springs) {
          const pa = pts[sp.a];
          const pb = pts[sp.b];
          const dx = pb.x - pa.x;
          const dy = pb.y - pa.y;
          const dist = Math.hypot(dx, dy) || 0.001;
          const target = sp.baseRest * restMult;
          const diff = ((dist - target) / dist) * 0.35;
          pa.x += dx * diff;
          pa.y += dy * diff;
          pb.x -= dx * diff;
          pb.y -= dy * diff;
        }
      }

      ctx.clearRect(0, 0, width, height);
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = 'rgba(143, 214, 148, 0.34)';
      ctx.beginPath();
      for (const sp of springs) {
        const pa = pts[sp.a];
        const pb = pts[sp.b];
        ctx.moveTo(pa.x, pa.y);
        ctx.lineTo(pb.x, pb.y);
      }
      ctx.stroke();

      ctx.fillStyle = 'rgba(232, 239, 234, 0.72)';
      for (const p of pts) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!prefersReduced) {
        rafId = requestAnimationFrame(stepVerlet);
      }
    };

    stepVerlet();
    setReady(true);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener('resize', syncSize);
      host.removeEventListener('pointermove', onPointerMove);
    };
  }, []);

  const handleGrowMesh = () => {
    setSettled(false);
    setMeshScale((prev) => (prev >= 1.25 ? 0.92 : +(prev + 0.14).toFixed(2)));
    simRef.current.pulseImpulse = 1.8;
    setTensionVal(1.2);
  };

  const handleSettleFluid = () => {
    setSettled((prev) => !prev);
    setMeshScale(1.0);
    setTensionVal((prev) => (prev === 0.4 ? 0.9 : 0.4));
  };

  return (
    <section
      ref={hostRef}
      className={`relative w-full min-h-[680px] bg-[#0b1712] text-[#e8efea] overflow-hidden border border-[#8fd694]/20 flex flex-col justify-between ${className ?? ''}`}
      aria-label={ariaLabel}
      role="region"
      data-preview-ready={ready ? 'true' : 'false'}
    >
      <canvas
        ref={glCanvasRef}
        className="absolute inset-0 w-full h-full block z-0"
        aria-hidden="true"
      />
      <canvas
        ref={verletCanvasRef}
        className="absolute inset-0 w-full h-full block z-[1]"
        aria-hidden="true"
      />

      <div className="relative z-10 px-6 md:px-12 pt-8 flex justify-between items-center font-mono text-[11px] uppercase tracking-[0.22em] text-[#8fd694] pointer-events-none">
        <span>BIOME 06 // VERLET SOFT-BODY MESH</span>
        <span>SCALE: {meshScale.toFixed(2)}× · {settled ? 'CALM' : 'FLUID'}</span>
      </div>

      <div className="relative z-10 mx-auto w-full max-w-6xl px-6 md:px-12 py-12 grid grid-cols-12 gap-8 items-center pointer-events-none">
        <div className="col-span-12 lg:col-span-7">
          <h2
            className="text-[clamp(2.5rem,5.5vw,4.75rem)] font-[800] tracking-tight leading-[1.0] mb-5 italic text-[#e8efea]"
            style={{ fontFamily: 'Georgia, "Times New Roman", serif', letterSpacing: '-0.02em' }}
          >
            Organic &amp;<br />Fluid
          </h2>
          <p className="text-[clamp(0.95rem,1.15vw,1.15rem)] leading-relaxed max-w-lg mb-8 text-[#e8efea]/80">
            A 112-node Verlet spring lattice floating over a continuous WebGL metaball field. Move your pointer
            to part the soft-body mesh, or pulse tension across the botanical field.
          </p>
          <div className="flex gap-4 flex-wrap pointer-events-auto">
            <button
              type="button"
              onClick={handleGrowMesh}
              className="px-7 py-3 border border-[#8fd694]/60 text-[#e8efea] text-sm font-medium rounded-full hover:bg-[#8fd694]/15 transition-colors cursor-pointer"
            >
              Grow mesh ({meshScale.toFixed(2)}×)
            </button>
            <button
              type="button"
              onClick={handleSettleFluid}
              aria-pressed={settled}
              className={`px-7 py-3 text-sm font-semibold rounded-full transition-colors cursor-pointer ${
                settled
                  ? 'bg-[#e8efea] text-[#0b1712]'
                  : 'bg-[#8fd694] text-[#0b1712] hover:bg-[#7fb884]'
              }`}
            >
              {settled ? 'Release fluid' : 'Settle fluid'}
            </button>
          </div>
        </div>

        <div className="col-span-12 lg:col-span-5 flex items-center justify-center p-4">
          <button
            type="button"
            onClick={() => setTensionVal((v) => (v === 0.9 ? 1.4 : v === 1.4 ? 0.6 : 0.9))}
            aria-label={`Cycle organic signal node tension, current ${tensionVal.toFixed(1)}`}
            className="pointer-events-auto w-52 h-52 rounded-full border-2 border-[#8fd694]/45 bg-[#0b1712]/65 flex flex-col items-center justify-center relative overflow-hidden backdrop-blur-sm group cursor-pointer hover:border-[#8fd694] transition-colors shadow-[0_0_50px_-10px_rgba(143,214,148,0.3)]"
          >
            <div className="absolute inset-0 bg-[#8fd694]/15 blur-xl group-hover:scale-110 transition-transform duration-500" />
            <span className="relative z-10 font-mono text-[10px] uppercase tracking-[0.24em] text-[#e8efea]/70 mb-1">
              TENSION
            </span>
            <span className="relative z-10 text-4xl font-bold text-[#8fd694] leading-none tabular-nums">
              {tensionVal.toFixed(1)}
            </span>
            <span className="relative z-10 mt-2 font-mono text-[10px] text-[#8fd694]/75 uppercase tracking-widest">
              112 NODES LIVE
            </span>
          </button>
        </div>
      </div>

      <div className="relative z-10 px-6 md:px-12 pb-6 flex justify-between items-center font-mono text-[11px] text-[#e8efea]/55 pointer-events-none">
        <span>COMP-126 · VERLET + METABALL FIELD</span>
        <span>POINTER REPULSION ENABLED</span>
      </div>
    </section>
  );
}

export default COMP126_OrganicFluidDataViz;
