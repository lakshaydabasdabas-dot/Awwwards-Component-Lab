import * as React from 'react';
import * as THREE from 'three';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

/**
 * COMP-008 RetroFuturismHero
 * Palette: Bauhaus Cream (#FFFDF7) / Cobalt (#2563EB)
 * Techniques: Canvas 2D perspective scanline grid, Three.js retro wireframe terminal,
 * CRT glitch SVG filter, optical editorial typography (clamp).
 * Zero-prop standalone mount — full interactive visuals at frame 0.
 */
export interface COMP_008_RetroFuturismHeroProps {
  heading?: string;
  subheading?: string;
  ctaLabel?: string;
  reducedMotion?: boolean;
}

// <----INSERT YOUR TYPOGRAPHY / COPY----->
const CHANNELS = [
  { id: '01', name: 'Wireframe', spec: '12 helical curves · dual EdgesGeometry beacon' },
  { id: '02', name: 'Scanline', spec: 'Perspective CRT grid · 60Hz phosphor trace' },
  { id: '03', name: 'Telemetry', spec: 'Pointer-coupled vector parallax · 0ms cold start' },
] as const;

// <----INSERT YOUR TYPOGRAPHY / COPY----->
export function COMP_008_RetroFuturismHero({
  heading = 'TERMINAL VISION',
  subheading = 'Retro-futurist interface archaeology: scanlines, wireframes, and phosphorescent cobalt on cream.',
  ctaLabel = 'Boot sequence',
  reducedMotion = false,
}: COMP_008_RetroFuturismHeroProps = {}) {
  const containerRef = React.useRef<HTMLElement>(null);
  const scrollWrapRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const glCanvasRef = React.useRef<HTMLCanvasElement>(null);

  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';
  const scrollProgress = useScrollProgress(scrollWrapRef, isScrollMode);

  const [booted, setBooted] = React.useState(false);
  const [channelIdx, setChannelIdx] = React.useState(0);
  const speedRef = React.useRef(1.0);
  const pointerRef = React.useRef({ x: 0.3, y: 0 });

  React.useEffect(() => {
    if (!isScrollMode) return;
    const nextIdx = Math.min(CHANNELS.length - 1, Math.floor(scrollProgress * CHANNELS.length));
    setChannelIdx(nextIdx);
    const angle = scrollProgress * Math.PI * 2;
    pointerRef.current = {
      x: Math.cos(angle) * 0.85,
      y: Math.sin(angle * 0.75) * 0.65,
    };
  }, [isScrollMode, scrollProgress]);

  const isReducedMotion = React.useMemo(
    () =>
      reducedMotion ||
      (typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches),
    [reducedMotion]
  );

  React.useEffect(() => {
    speedRef.current = (booted ? 1.8 : 1.0) * (1 + channelIdx * 0.2);
  }, [booted, channelIdx]);

  // ---- Canvas 2D perspective scanline grid ----
  React.useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let disposed = false;
    let rafId = 0;
    let width = container.clientWidth || 1280;
    let height = container.clientHeight || 720;

    const resize = () => {
      if (disposed) return;
      const r = container.getBoundingClientRect();
      width = r.width || container.clientWidth || 1280;
      height = r.height || container.clientHeight || 720;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    let gridOffset = 0;
    const draw = (now: number) => {
      if (disposed) return;
      const t = isReducedMotion ? 0 : now * 0.001 * speedRef.current;
      ctx.clearRect(0, 0, width, height);

      const cx = width * (0.65 + pointerRef.current.x * 0.18);
      const horizonY = height * (0.48 + pointerRef.current.y * 0.16);

      // Perspective converging rays
      ctx.strokeStyle = 'rgba(37, 99, 235, 0.14)';
      ctx.lineWidth = 1;
      const colSteps = 16;
      for (let i = -colSteps; i <= colSteps; i++) {
        const bx = cx + i * (width / 10);
        ctx.beginPath();
        ctx.moveTo(cx + i * 24, horizonY);
        ctx.lineTo(bx, height);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(cx + i * 24, horizonY);
        ctx.lineTo(bx, 0);
        ctx.stroke();
      }

      // Scrolling perspective horizontal scanlines
      if (!isReducedMotion) {
        gridOffset = (gridOffset + 0.65 * speedRef.current) % 36;
      }
      for (let y = 0; y < height + 36; y += 36) {
        const yy = (y + gridOffset) % (height + 36);
        ctx.beginPath();
        ctx.moveTo(0, yy);
        ctx.lineTo(width, yy + Math.sin(t + yy * 0.01) * 2.5);
        ctx.stroke();
      }

      // Subtle CRT micro-scanline overlay
      ctx.fillStyle = 'rgba(37, 99, 235, 0.035)';
      for (let y = 0; y < height; y += 6) {
        ctx.fillRect(0, y, width, 1);
      }

      if (!isReducedMotion) {
        rafId = requestAnimationFrame(draw);
      }
    };
    draw(performance.now());

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [isReducedMotion]);

  // ---- Three.js retro wireframe terminal ----
  React.useEffect(() => {
    const container = containerRef.current;
    const glCanvas = glCanvasRef.current;
    if (!container || !glCanvas) return undefined;

    let disposed = false;
    let rafId = 0;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas: glCanvas,
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return undefined;
    }

    const initW = container.clientWidth || 1280;
    const initH = container.clientHeight || 720;

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(48, initW / initH, 0.1, 100);
    camera.position.set(0, 0, 7.2);

    renderer.setSize(initW, initH, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const anchorGroup = new THREE.Group();
    anchorGroup.position.set(initW >= 1024 ? 1.85 : 0.4, 0, 0);
    scene.add(anchorGroup);

    // Helical retro waveform ribbons
    interface WireMeta {
      line: THREE.Line;
      geo: THREE.BufferGeometry;
      baseSpeed: number;
      phase: number;
    }
    // <----3D-DESIGN OF YOUR CHOICE----->
    const wireMat = new THREE.LineBasicMaterial({
      color: 0x2563eb,
      transparent: true,
      opacity: 0.48,
    });
    const wires: WireMeta[] = [];
    const wireCount = 12;

    for (let i = 0; i < wireCount; i++) {
      // <----3D-DESIGN OF YOUR CHOICE----->
      const geo = new THREE.BufferGeometry();
      const verts: number[] = [];
      const segs = 44;
      for (let s = 0; s <= segs; s++) {
        const u = s / segs;
        const x = Math.sin(u * Math.PI * 4 + i * 0.55) * 1.9;
        const y = (u - 0.5) * 4.4;
        const z = Math.cos(u * Math.PI * 2 + i * 0.45) * 1.3;
        verts.push(x, y, z);
      }
      geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
      const line = new THREE.Line(geo, wireMat);
      anchorGroup.add(line);
      wires.push({
        line,
        geo,
        baseSpeed: 0.55 + (i % 4) * 0.25,
        phase: (i / wireCount) * Math.PI * 2,
      });
    }

    // Crisp nested EdgesGeometry retro terminal cubes
    // <----3D-DESIGN OF YOUR CHOICE----->
    const outerBox = new THREE.BoxGeometry(2.1, 2.1, 2.1);
    const outerEdges = new THREE.EdgesGeometry(outerBox);
    const outerMat = new THREE.LineBasicMaterial({
      color: 0x2563eb,
      transparent: true,
      opacity: 0.85,
    });
    const outerCube = new THREE.LineSegments(outerEdges, outerMat);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const innerBox = new THREE.BoxGeometry(1.15, 1.15, 1.15);
    const innerEdges = new THREE.EdgesGeometry(innerBox);
    const innerMat = new THREE.LineBasicMaterial({
      color: 0x1d4ed8,
      transparent: true,
      opacity: 0.7,
    });
    const innerCube = new THREE.LineSegments(innerEdges, innerMat);

    anchorGroup.add(outerCube);
    anchorGroup.add(innerCube);

    const onMove = (e: PointerEvent) => {
      const r = container.getBoundingClientRect();
      if (!r.width || !r.height) return;
      pointerRef.current.x = ((e.clientX - r.left) / r.width - 0.5) * 2;
      pointerRef.current.y = -(((e.clientY - r.top) / r.height) - 0.5) * 2;
    };
    container.addEventListener('pointermove', onMove, { passive: true });

    const onResize = () => {
      if (disposed) return;
      const cw = container.clientWidth || 1;
      const ch = container.clientHeight || 1;
      camera.aspect = cw / ch;
      camera.updateProjectionMatrix();
      renderer.setSize(cw, ch, false);
      anchorGroup.position.x = cw >= 1024 ? 1.85 : 0.4;
    };
    window.addEventListener('resize', onResize);

    const start = performance.now();
    const renderFrame = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const t = isReducedMotion ? 0.35 : (performance.now() - start) * 0.001 * speedRef.current;

      for (const w of wires) {
        const phase = w.phase + t * w.baseSpeed;
        w.line.rotation.y = Math.sin(phase) * 0.45 + pointerRef.current.x * 0.25;
        w.line.rotation.x = Math.cos(phase * 0.7) * 0.22 + pointerRef.current.y * 0.33;
      }

      outerCube.rotation.y = t * 0.48 + pointerRef.current.x * 0.45;
      outerCube.rotation.x = t * 0.32 + pointerRef.current.y * 0.35;
      innerCube.rotation.y = -t * 0.65;
      innerCube.rotation.z = t * 0.42;

      renderer.render(scene, camera);
    };

    const animate = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      renderFrame();
      if (!isReducedMotion) {
        rafId = requestAnimationFrame(animate);
      }
    };
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      container.removeEventListener('pointermove', onMove);
      window.removeEventListener('resize', onResize);
      for (const w of wires) {
        anchorGroup.remove(w.line);
        w.geo.dispose();
      }
      wireMat.dispose();
      outerBox.dispose();
      outerEdges.dispose();
      outerMat.dispose();
      innerBox.dispose();
      innerEdges.dispose();
      innerMat.dispose();
      scene.remove(anchorGroup);
      renderer.dispose();
    };
  }, [isReducedMotion]);

  const activeChannel = CHANNELS[channelIdx];

  return (
    <div
      ref={scrollWrapRef}
      className={isScrollMode ? 'relative min-h-[250vh] w-full overflow-x-clip bg-[#FFFDF7]' : 'relative w-full'}
    >
      <section
        ref={containerRef}
        className={`${
          isScrollMode
            ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px]'
            : 'relative min-h-screen'
        } isolate w-full bg-[#FFFDF7] text-[#1E3A8A] overflow-hidden selection:bg-[#2563EB] selection:text-[#FFFDF7] flex items-center`}
        aria-label="Retro-futurist hero experience"
      >
      {/* Hidden SVG CRT glitch filter */}
      <svg width="0" height="0" className="absolute pointer-events-none" aria-hidden="true">
        <defs>
          <filter id="comp008-crt-glitch" x="-10%" y="-10%" width="120%" height="120%">
            <feTurbulence type="turbulence" baseFrequency="0.015" numOctaves="2" result="noise" seed={3 + channelIdx} />
            <feDisplacementMap
              in="SourceGraphic"
              in2="noise"
              scale={booted ? 5 : 0}
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>
      </svg>

      {/* Canvas 2D perspective scanline grid */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 z-0 block w-full h-full pointer-events-none"
        aria-hidden="true"
      />

      {/* Three.js retro wireframe terminal */}
      <canvas
        ref={glCanvasRef}
        className="absolute inset-0 z-[1] block w-full h-full pointer-events-none"
        aria-hidden="true"
      />

      <div
        className={`relative z-10 w-full mx-auto max-w-[1240px] px-6 lg:px-12 pointer-events-none ${
          isScrollMode ? 'py-8 lg:py-10' : 'py-16 lg:py-24'
        }`}
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 pointer-events-auto bg-[#FFFDF7]/85 backdrop-blur-sm border-2 border-[#2563EB] p-8 sm:p-10 shadow-[10px_10px_0px_#2563EB]">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
              <span className="inline-flex items-center gap-2 px-3 py-1 text-xs font-mono font-bold uppercase tracking-widest bg-[#2563EB] text-[#FFFDF7]">
                <span className="w-2 h-2 bg-[#FFFDF7]" aria-hidden="true" />
                {booted ? 'SYSTEM // BOOTED' : 'SYSTEM // ONLINE'}
              </span>
              <span className="text-xs font-mono font-semibold uppercase tracking-widest text-[#2563EB]">
                CH-{activeChannel.id} · {activeChannel.name}
              </span>
            </div>

            <h1
              className="font-mono font-black tracking-tighter uppercase text-[#0F172A]"
              style={{
                fontSize: 'clamp(2.5rem, 6.2vw, 5.25rem)',
                lineHeight: 0.94,
                letterSpacing: '-0.04em',
                filter: !isReducedMotion && booted ? 'url(#comp008-crt-glitch)' : undefined,
              }}
              aria-label={heading}
            >
              {heading}
            </h1>

            <p
              className="mt-6 text-[#1E3A8A]/90 max-w-xl leading-relaxed font-medium"
              style={{ fontSize: 'clamp(1rem, 1.4vw, 1.2rem)' }}
            >
              {subheading}
            </p>

            {/* Channel switcher */}
            <div className="mt-7 flex flex-wrap gap-2" role="tablist" aria-label="Telemetry display channels">
              {CHANNELS.map((ch, idx) => (
                <button
                  key={ch.id}
                  type="button"
                  role="tab"
                  aria-selected={channelIdx === idx}
                  onClick={() => setChannelIdx(idx)}
                  className={`px-3 py-1.5 text-xs font-mono font-bold uppercase tracking-wider border border-[#2563EB] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] ${
                    channelIdx === idx
                      ? 'bg-[#2563EB] text-[#FFFDF7]'
                      : 'bg-[#FFFDF7] text-[#2563EB] hover:bg-[#2563EB]/10'
                  }`}
                >
                  {ch.id} // {ch.name}
                </button>
              ))}
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-5">
              <button
                type="button"
                onClick={() => setBooted((prev) => !prev)}
                aria-pressed={booted}
                className="inline-flex items-center gap-3 px-8 py-4 border-2 border-[#2563EB] bg-[#2563EB] text-[#FFFDF7] font-mono font-bold text-sm sm:text-base uppercase tracking-wider hover:bg-[#1D4ED8] transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#2563EB]/40"
                aria-label={ctaLabel}
              >
                <span>{booted ? 'Halt sequence' : ctaLabel}</span>
                <span
                  className={`block w-1.5 h-4 bg-[#FFFDF7] ${isReducedMotion ? '' : 'animate-pulse'}`}
                  aria-hidden="true"
                />
              </button>
              <span className="text-xs font-mono text-[#1E3A8A]/85">
                {activeChannel.spec}
              </span>
            </div>
          </div>
        </div>
      </div>
      </section>
    </div>
  );
}

export default COMP_008_RetroFuturismHero;
