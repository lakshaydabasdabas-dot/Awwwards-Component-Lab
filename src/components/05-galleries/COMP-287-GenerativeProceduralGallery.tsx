import { useState, useRef, useEffect, useCallback } from 'react';
import * as THREE from 'three';
import { useInteractionMode } from '../../lib/interaction/modeContext';

/* ------------------------------------------------------------------ */
/* COMP-287 · 05-galleries · Generative and procedural visuals        */
/* Visual identity: live Three.js point-cloud particle system that    */
/* procedurally reorganises across glacial cyan & violet fields on    */
/* card hover/focus, with URL-safe procedural SVG artwork thumbnails. */
/* ------------------------------------------------------------------ */

const makeProceduralSvg = (variant: number, accent: string, secondary: string) => {
  const rings = Array.from({ length: 7 }, (_, i) => {
    const r = 24 + i * 24;
    const dash = variant % 2 === 0 ? `${6 + i * 3} ${4 + i}` : 'none';
    const cx = 200 + Math.sin(i * 0.9 + variant) * 18;
    const cy = 220 + Math.cos(i * 0.7 + variant) * 22;
    return `<circle cx='${cx.toFixed(1)}' cy='${cy.toFixed(1)}' r='${r}' fill='none' stroke='${i % 2 === 0 ? accent : secondary}' stroke-opacity='${(0.65 - i * 0.07).toFixed(2)}' stroke-width='${variant === 3 ? 2.2 : 1.4}' stroke-dasharray='${dash}'/>`;
  }).join('');

  const waves = Array.from({ length: 12 }, (_, i) => {
    const y = 70 + i * 30;
    const amp = 16 + ((i + variant) % 4) * 9;
    return `<path d='M 24 ${y} Q 110 ${y - amp} 200 ${y} T 376 ${y}' fill='none' stroke='${i % 3 === 0 ? accent : secondary}' stroke-opacity='0.35' stroke-width='1.2'/>`;
  }).join('');

  const dots = Array.from({ length: 24 }, (_, i) => {
    const angle = (i / 24) * Math.PI * 2 + variant;
    const rad = 55 + (i % 5) * 26;
    const x = 200 + Math.cos(angle) * rad;
    const y = 220 + Math.sin(angle * 1.5) * rad;
    return `<circle cx='${x.toFixed(1)}' cy='${y.toFixed(1)}' r='${(1.5 + (i % 3)).toFixed(1)}' fill='${i % 2 === 0 ? accent : '#e2e8f0'}' fill-opacity='0.75'/>`;
  }).join('');

  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 500' width='400' height='500'><defs><radialGradient id='g${variant}' cx='50%' cy='44%' r='65%'><stop offset='0%' stop-color='${accent}' stop-opacity='0.22'/><stop offset='55%' stop-color='${secondary}' stop-opacity='0.09'/><stop offset='100%' stop-color='#070a12' stop-opacity='1'/></radialGradient></defs><rect width='400' height='500' fill='#070a12'/><rect width='400' height='500' fill='url(#g${variant})'/>${variant % 2 === 0 ? rings + dots : waves + rings}</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
};

export type GPItem = {
  id: string;
  title: string;
  copy: string;
  src: string;
  alt: string;
};

export type GPStatus = 'idle' | 'loading' | 'empty' | 'error';

type GenerativeProceduralGalleryProps = {
  items?: GPItem[];
  status?: GPStatus;
  error?: string;
  onItemSelect?: (item: GPItem) => void;
  reducedMotion?: boolean;
};

// <----INSERT YOUR GALLERY ITEMS----->
const DEMO: GPItem[] = [
  { id: 'gp-01', title: 'Drift', copy: 'Particles converge from noise into a single focused frame.', src: makeProceduralSvg(0, '#38f2d1', '#818cf8'), alt: 'Generative procedural particle drift' },
  { id: 'gp-02', title: 'Node', copy: 'A procedural lattice reconfigures on every interaction.', src: makeProceduralSvg(1, '#60a5fa', '#38f2d1'), alt: 'Generative procedural node lattice' },
  { id: 'gp-03', title: 'Field', copy: 'Perlin-driven motion across a generative field.', src: makeProceduralSvg(2, '#818cf8', '#38bdf8'), alt: 'Generative procedural field' },
  { id: 'gp-04', title: 'Pulse', copy: 'Rhythmic expansion and contraction of procedural geometry.', src: makeProceduralSvg(3, '#38f2d1', '#f472b6'), alt: 'Generative procedural pulse' },
  { id: 'gp-05', title: 'Weave', copy: 'Interlaced procedural strands form a visual tapestry.', src: makeProceduralSvg(4, '#2dd4bf', '#60a5fa'), alt: 'Generative procedural weave' },
  { id: 'gp-06', title: 'Flux', copy: 'Constant generative reconfiguration never repeats.', src: makeProceduralSvg(5, '#a78bfa', '#38f2d1'), alt: 'Generative procedural flux' },
];

const SKELETON_COUNT = 6;
const PARTICLE_COUNT = 1800;

// <----INSERT YOUR GALLERY ITEMS----->
export function GenerativeProceduralGallery({
  items: itemsProp,
  status = 'idle',
  error,
  onItemSelect,
  reducedMotion = false,
}: GenerativeProceduralGalleryProps) {
  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';

  const items = itemsProp ?? DEMO;
  const [focusIdx, setFocusIdx] = useState(0);
  const [detail, setDetail] = useState<GPItem | null>(null);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [maxTrackX, setMaxTrackX] = useState(0);
  const scrollOuterRef = useRef<HTMLElement>(null);
  const sectionRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reelViewportRef = useRef<HTMLDivElement>(null);
  const reelStripRef = useRef<HTMLDivElement>(null);
  const focusIdxRef = useRef(0);
  focusIdxRef.current = focusIdx;
  const isScrollModeRef = useRef(isScrollMode);
  isScrollModeRef.current = isScrollMode;
  const scrollProgressRef = useRef(0);
  const scrollVelocityRef = useRef(0);

  const rm =
    reducedMotion ||
    (typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const trans = rm ? 'none' : 'all 450ms cubic-bezier(0.22, 1, 0.36, 1)';

  // Keyboard nav
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (detail && e.key === 'Escape') {
        setDetail(null);
        return;
      }
      if (!detail && items.length > 0) {
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
          e.preventDefault();
          setFocusIdx((i) => (i + 1) % items.length);
        } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
          e.preventDefault();
          setFocusIdx((i) => (i - 1 + items.length) % items.length);
        } else if (e.key === 'Enter') {
          setDetail(items[focusIdx]);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [items, focusIdx, detail]);

  const openItem = useCallback(
    (it: GPItem) => {
      setDetail(it);
      onItemSelect?.(it);
    },
    [onItemSelect]
  );
  const closeDetail = useCallback(() => setDetail(null), []);

  // Scroll choreography listener when Showcase Scroll mode is active
  useEffect(() => {
    if (!isScrollMode || status !== 'idle' || items.length === 0) {
      scrollProgressRef.current = 0;
      scrollVelocityRef.current = 0;
      setScrollProgress(0);
      setMaxTrackX(0);
      return;
    }

    const outer = scrollOuterRef.current;
    if (!outer) return;

    const findScroller = (el: HTMLElement): HTMLElement | null => {
      const stage = el.closest<HTMLElement>('[data-showcase-scroll-stage="true"]');
      if (stage) return stage;
      let cur = el.parentElement;
      while (cur && cur !== document.body && cur !== document.documentElement) {
        const oy = window.getComputedStyle(cur).overflowY;
        if ((oy === 'auto' || oy === 'scroll') && cur.scrollHeight > cur.clientHeight + 1) {
          return cur;
        }
        cur = cur.parentElement;
      }
      return null;
    };

    const scroller = findScroller(outer);
    let disposed = false;
    let rafPending = 0;
    let idleTimer = 0;
    let lastRaw = -1;
    let lastTime = performance.now();

    const readProgress = () => {
      if (scroller) {
        const max = scroller.scrollHeight - scroller.clientHeight;
        if (max > 1) {
          return { progress: Math.min(1, Math.max(0, scroller.scrollTop / max)), hasRange: true };
        }
        return { progress: scrollProgressRef.current, hasRange: false };
      }
      const rect = outer.getBoundingClientRect();
      const travel = outer.offsetHeight - window.innerHeight;
      if (travel > 1) {
        return { progress: Math.min(1, Math.max(0, -rect.top / travel)), hasRange: true };
      }
      const docMax = document.documentElement.scrollHeight - window.innerHeight;
      if (docMax > 1) {
        return { progress: Math.min(1, Math.max(0, window.scrollY / docMax)), hasRange: true };
      }
      return { progress: scrollProgressRef.current, hasRange: false };
    };

    const applyProgress = (next: number, now: number, force = false) => {
      const clamped = Math.min(1, Math.max(0, next));
      if (!force && Math.abs(clamped - lastRaw) < 1e-5) return;
      const dt = Math.max(8, now - lastTime);
      const vel = lastRaw < 0 ? 0 : (clamped - lastRaw) / (dt / 16);
      lastRaw = clamped;
      lastTime = now;

      scrollProgressRef.current = clamped;
      scrollVelocityRef.current = Math.max(-0.25, Math.min(0.25, vel));

      window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(() => {
        scrollVelocityRef.current = 0;
      }, 140);

      if (!rafPending) {
        rafPending = requestAnimationFrame(() => {
          rafPending = 0;
          if (disposed) return;
          const p = scrollProgressRef.current;
          setScrollProgress((prev) => (Math.abs(prev - p) > 0.001 ? p : prev));
          const nextIdx = Math.min(items.length - 1, Math.round(p * (items.length - 1)));
          setFocusIdx((prev) => (prev === nextIdx ? prev : nextIdx));
        });
      }
    };

    const onScroll = () => {
      const { progress, hasRange } = readProgress();
      if (hasRange) applyProgress(progress, performance.now());
    };

    const onWheel = (e: WheelEvent) => {
      const { hasRange } = readProgress();
      if (!hasRange && Math.abs(e.deltaY) > 0.1) {
        applyProgress(scrollProgressRef.current + e.deltaY * 0.00075, performance.now());
      }
    };

    const measureTrack = () => {
      const vp = reelViewportRef.current;
      const strip = reelStripRef.current;
      if (vp && strip) {
        setMaxTrackX(Math.max(0, strip.scrollWidth - vp.clientWidth));
      }
    };

    measureTrack();
    const initial = readProgress();
    applyProgress(initial.hasRange ? initial.progress : 0, performance.now(), true);

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measureTrack) : null;
    if (reelViewportRef.current) ro?.observe(reelViewportRef.current);
    if (reelStripRef.current) ro?.observe(reelStripRef.current);

    scroller?.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    window.addEventListener('resize', measureTrack, { passive: true });
    outer.addEventListener('wheel', onWheel, { passive: true });

    return () => {
      disposed = true;
      cancelAnimationFrame(rafPending);
      window.clearTimeout(idleTimer);
      ro?.disconnect();
      scroller?.removeEventListener('scroll', onScroll);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      window.removeEventListener('resize', measureTrack);
      outer.removeEventListener('wheel', onWheel);
    };
  }, [isScrollMode, status, items.length]);

  // Three.js procedural point cloud
  useEffect(() => {
    if (rm || status !== 'idle' || items.length === 0) return;
    const canvas = canvasRef.current;
    const section = sectionRef.current;
    if (!canvas || !section) return;

    const w0 = Math.max(canvas.clientWidth, section.clientWidth, 320);
    const h0 = Math.max(canvas.clientHeight, section.clientHeight, 480);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(55, w0 / h0, 0.1, 140);
    camera.position.z = 42;

    const renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w0, h0, false);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(PARTICLE_COUNT * 3);
    const colors = new Float32Array(PARTICLE_COUNT * 3);
    const targets = new Float32Array(PARTICLE_COUNT * 3);
    const speeds = new Float32Array(PARTICLE_COUNT);

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const i3 = i * 3;
      const theta = (i / PARTICLE_COUNT) * Math.PI * 16;
      const radius = 8 + (i % 40) * 0.85;
      positions[i3] = Math.cos(theta) * radius + (Math.random() - 0.5) * 14;
      positions[i3 + 1] = Math.sin(theta) * radius * 0.72 + (Math.random() - 0.5) * 14;
      positions[i3 + 2] = (Math.random() - 0.5) * 32;
      targets[i3] = positions[i3];
      targets[i3 + 1] = positions[i3 + 1];
      targets[i3 + 2] = positions[i3 + 2];

      const mix = i / PARTICLE_COUNT;
      colors[i3] = 0.22 + mix * 0.35;
      colors[i3 + 1] = 0.88 - mix * 0.25;
      colors[i3 + 2] = 0.85 + mix * 0.15;
      speeds[i] = 0.55 + Math.random() * 1.1;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    // <----3D-DESIGN OF YOUR CHOICE----->
    const mat = new THREE.PointsMaterial({
      size: 0.38,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      sizeAttenuation: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    // <----3D-DESIGN OF YOUR CHOICE----->
    const points = new THREE.Points(geo, mat);
    scene.add(points);

    let mouseX = 0;
    let mouseY = 0;
    const onMove = (e: MouseEvent) => {
      const rect = section.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      mouseX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      mouseY = -((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };
    section.addEventListener('mousemove', onMove);

    let disposed = false;
    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      const t = clock.getElapsedTime();
      const modeOffset = focusIdxRef.current * 0.65;
      const sp = scrollProgressRef.current;
      const sv = scrollVelocityRef.current;
      scrollVelocityRef.current *= 0.88;
      const scrollPhase = isScrollModeRef.current ? sp * Math.PI * 2 : 0;
      const velBoost = isScrollModeRef.current ? Math.min(2.6, Math.abs(sv) * 26) : 0;
      const pos = geo.attributes.position as THREE.BufferAttribute;

      for (let i = 0; i < PARTICLE_COUNT; i++) {
        const i3 = i * 3;
        const s = speeds[i];
        const nx = Math.sin(t * s + i * 0.04 + modeOffset + scrollPhase) * (3.8 + velBoost * 1.4);
        const ny = Math.cos(t * s * 1.2 + i * 0.03 - modeOffset - scrollPhase * 0.7) * (3.8 + velBoost * 1.1);
        const nz = Math.sin(t * 0.9 + i * 0.11 + modeOffset + scrollPhase * 1.3) * (2.4 + velBoost * 2.0);
        pos.setXYZ(
          i,
          targets[i3] + nx + (isScrollModeRef.current ? (sp - 0.5) * -14 : mouseX * 6),
          targets[i3 + 1] + ny + (isScrollModeRef.current ? Math.sin(sp * Math.PI * 2) * 5 : mouseY * 6),
          targets[i3 + 2] + nz
        );
      }
      pos.needsUpdate = true;
      points.rotation.y = t * 0.08 + modeOffset * 0.25 + scrollPhase * 0.5;
      points.rotation.x = Math.sin(t * 0.15 + scrollPhase * 0.35) * 0.14;
      points.rotation.z = isScrollModeRef.current ? (sp - 0.5) * 0.35 : 0;
      camera.position.z = isScrollModeRef.current ? 42 - Math.sin(sp * Math.PI) * 11 - velBoost * 2.2 : 42;
      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };
    rafId = requestAnimationFrame(animate);

    const onResize = () => {
      if (disposed) return;
      const w = Math.max(section.clientWidth, 1);
      const h = Math.max(section.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    ro?.observe(section);
    window.addEventListener('resize', onResize);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      section.removeEventListener('mousemove', onMove);
      window.removeEventListener('resize', onResize);
      geo.dispose();
      mat.dispose();
      renderer.dispose();
    };
  }, [rm, status, items.length]);

  const hasItems = items && items.length > 0;
  const isLoading = status === 'loading';
  const isEmpty = status === 'empty' || !hasItems;
  const isError = status === 'error';

  if (isLoading) {
    return (
      <section className="min-h-[70vh] bg-[#070a10] text-[#f1f5f9] flex flex-col items-center justify-center gap-6 p-8 md:p-16">
        <p className="text-xs tracking-[0.3em] uppercase text-[#38f2d1]">Procedural engine initialising</p>
        <h2 className="text-3xl md:text-5xl font-semibold tracking-tight mb-6">Generative &amp; Procedural</h2>
        <div className="flex flex-col gap-3 w-full max-w-xl">
          {[...Array(SKELETON_COUNT)].map((_, i) => (
            <div key={i} className="h-20 rounded-xl bg-[#0e1420] border border-[#1e293b] relative overflow-hidden animate-pulse" />
          ))}
        </div>
        <p className="text-[#94a3b8] text-sm tracking-wide">Generating procedural visuals&hellip;</p>
      </section>
    );
  }

  if (isEmpty) {
    return (
      <section className="min-h-[70vh] bg-[#070a10] text-[#f1f5f9] flex flex-col items-center justify-center p-8 md:p-24 text-center">
        <h2 className="text-3xl md:text-5xl font-semibold tracking-tight">No generative output</h2>
        <p className="mt-3 text-[#94a3b8] max-w-sm leading-relaxed">The procedural engine produced no visuals this cycle.</p>
        {error && (
          <button
            type="button"
            onClick={closeDetail}
            className="mt-6 inline-flex items-center gap-2 rounded border border-[#38f2d1]/40 bg-[#38f2d1]/10 px-5 py-2 text-[#38f2d1] text-sm font-medium tracking-wider transition-colors hover:bg-[#38f2d1]/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38f2d1]"
          >
            <span>Restart engine</span>
          </button>
        )}
      </section>
    );
  }

  if (isError) {
    return (
      <section className="min-h-[70vh] bg-[#070a10] text-[#f1f5f9] flex flex-col items-center justify-center p-8 md:p-24 text-center">
        <h2 className="text-3xl md:text-5xl font-semibold tracking-tight">Engine fault</h2>
        <p className="mt-3 text-[#94a3b8] max-w-sm leading-relaxed">{error ?? 'The generative visualiser could not initialise.'}</p>
        <button
          type="button"
          onClick={closeDetail}
          className="mt-6 inline-flex items-center gap-2 rounded border border-[#38f2d1]/40 bg-[#38f2d1]/10 px-5 py-2 text-[#38f2d1] text-sm font-medium tracking-wider transition-colors hover:bg-[#38f2d1]/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38f2d1]"
        >
          <span>Reboot system</span>
        </button>
      </section>
    );
  }

  const scrollPct = Math.round(scrollProgress * 100);

  return (
    <section
      ref={scrollOuterRef}
      className={
        isScrollMode
          ? 'relative min-h-[250vh] w-full overflow-x-clip bg-[#070a10] text-[#f1f5f9]'
          : 'relative min-h-[85vh] bg-[#070a10] text-[#f1f5f9] overflow-hidden'
      }
    >
      <div
        ref={sectionRef}
        className={
          isScrollMode
            ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-x-clip flex flex-col justify-between p-5 sm:p-8'
            : 'relative min-h-[85vh] w-full p-6 md:p-10 overflow-hidden'
        }
      >
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full z-0 block opacity-85"
          aria-hidden="true"
        />

        <header className={isScrollMode ? 'max-w-6xl w-full mx-auto relative z-10' : 'max-w-6xl mx-auto mb-10 md:mb-14 relative z-10'}>
          {isScrollMode && (
            <div className="mb-3 flex flex-col gap-1.5">
              <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.24em] text-[#38f2d1]">
                <span>SCROLL · {String(scrollPct).padStart(2, '0')}%</span>
                <span>SPECIMEN 0{focusIdx + 1} / 0{items.length}</span>
              </div>
              <div className="h-[2px] w-full bg-[#38f2d1]/20 overflow-hidden" aria-hidden="true">
                <div className="h-full bg-[#38f2d1]" style={{ width: `${scrollPct}%` }} />
              </div>
            </div>
          )}

          <div className="inline-flex items-center gap-2 rounded border border-[#38f2d1]/30 bg-[#0d1624]/80 px-3 py-1 text-[10px] md:text-xs tracking-[0.35em] uppercase text-[#38f2d1] mb-3 font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-[#38f2d1] animate-pulse" aria-hidden="true" />
            GENERATIVE PROCEDURAL
          </div>
          <h1 className={isScrollMode ? 'text-3xl md:text-5xl font-semibold tracking-tight mb-2 text-[#f8fafc]' : 'text-4xl md:text-6xl font-semibold tracking-tight mb-3 text-[#f8fafc]'}>
            Noise to Signal
          </h1>
          <p className="text-[#94a3b8] text-sm md:text-base max-w-lg leading-relaxed">
            {isScrollMode
              ? 'Scroll to scrub procedural plates and fly through the live Three.js particle field.'
              : 'Live Three.js particle system. Every hover reconfigures the field procedurally.'}
          </p>
        </header>

        {detail && (
          <div
            className="fixed inset-0 z-50 bg-[#05070d]/92 backdrop-blur-md flex flex-col items-center justify-center p-6 md:p-12"
            role="dialog"
            aria-modal="true"
            aria-label={detail.title}
          >
            <button
              type="button"
              onClick={closeDetail}
              className="absolute top-6 right-6 z-10 w-10 h-10 rounded-full border border-[#ffffff]/20 bg-[#0c1220] text-[#f8fafc] hover:border-[#38f2d1] hover:text-[#38f2d1] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38f2d1]"
              aria-label="Close detail"
            >
              &times;
            </button>
            <div className="relative w-full max-w-[520px] aspect-[4/5] overflow-hidden rounded-3xl border border-[#38f2d1]/25 shadow-2xl bg-[#0b101b]">
              <img src={detail.src} alt={detail.alt} className="w-full h-full object-cover" style={{ transition: trans }} />
              <div className="absolute inset-0 bg-gradient-to-t from-[#05070d]/95 via-[#05070d]/25 to-transparent" />
              <div className="absolute bottom-0 left-0 w-full p-8 md:p-10">
                <span className="inline-block mb-2 text-[10px] tracking-[0.4em] uppercase text-[#38f2d1] font-medium">
                  Procedural output
                </span>
                <h2 className="text-3xl md:text-5xl font-semibold tracking-tight mb-3 text-[#f8fafc]">{detail.title}</h2>
                <p className="text-[#cbd5e1] text-sm md:text-base leading-relaxed">{detail.copy}</p>
              </div>
            </div>
            <p className="mt-5 text-xs tracking-widest text-[#94a3b8] uppercase">
              ↑↓ to browse · Enter to open · Esc to close
            </p>
          </div>
        )}

        {isScrollMode ? (
          <div ref={reelViewportRef} className="max-w-6xl w-full mx-auto overflow-hidden py-3 relative z-10 my-auto">
            <div
              ref={reelStripRef}
              className="flex items-center gap-6 md:gap-8 w-max px-2 sm:px-4 will-change-transform"
              style={{
                transform: `translate3d(${-scrollProgress * maxTrackX}px, 0, 0)`,
                transition: rm ? 'none' : 'transform 60ms linear',
              }}
            >
              {items.map((it, i) => {
                const isFocused = focusIdx === i;
                const scrollCursor = scrollProgress * Math.max(0, items.length - 1);
                const dist = i - scrollCursor;
                const cardScale = rm ? (isFocused ? 1.03 : 0.96) : 1.04 - Math.min(0.14, Math.abs(dist) * 0.055);
                const cardLift = rm ? 0 : Math.min(16, Math.abs(dist) * 6);
                return (
                  <article
                    key={it.id}
                    onMouseEnter={() => setFocusIdx(i)}
                    style={{
                      transform: `translate3d(0, ${cardLift}px, 0) scale(${cardScale})`,
                      transition: rm ? 'none' : 'border-color 250ms ease, box-shadow 250ms ease',
                    }}
                    className={`relative shrink-0 w-[230px] sm:w-[260px] md:w-[285px] overflow-hidden rounded-3xl border bg-[#0b101b]/75 backdrop-blur-sm aspect-[4/5] group ${
                      isFocused
                        ? 'border-[#38f2d1]/75 ring-1 ring-[#38f2d1]/60 shadow-[0_0_32px_rgba(56,242,209,0.22)]'
                        : 'border-[#ffffff]/10 hover:border-[#818cf8]/50'
                    }`}
                  >
                    <div className="relative w-full h-full">
                      <img
                        src={it.src}
                        alt={it.alt}
                        className="w-full h-full object-cover opacity-90 group-hover:opacity-100"
                        style={{
                          transition: trans,
                          transform: isFocused && !detail ? 'scale(1.03)' : 'scale(1)',
                        }}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#060911]/95 via-[#060911]/35 to-transparent" />
                      <div className="absolute bottom-0 left-0 w-full p-5">
                        <span className="inline-block mb-1.5 text-[10px] tracking-[0.35em] uppercase text-[#38f2d1] font-medium">
                          Generative · 0{i + 1}
                        </span>
                        <h3 className="text-xl md:text-2xl font-semibold tracking-tight text-[#f8fafc]">{it.title}</h3>
                        <p className="mt-1.5 text-[#cbd5e1]/80 text-xs leading-relaxed">{it.copy}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => openItem(it)}
                      onFocus={() => setFocusIdx(i)}
                      className="absolute inset-0 z-20 w-full h-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#38f2d1]"
                      aria-label={`Open ${it.title}`}
                    />
                  </article>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="max-w-6xl mx-auto grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 md:gap-8 relative z-10">
            {items.map((it, i) => {
              const isFocused = focusIdx === i;
              return (
                <article
                  key={it.id}
                  onMouseEnter={() => setFocusIdx(i)}
                  className={`relative overflow-hidden rounded-3xl border bg-[#0b101b]/75 backdrop-blur-sm aspect-[4/5] group transition-all duration-300 ${
                    isFocused
                      ? 'border-[#38f2d1]/75 ring-1 ring-[#38f2d1]/60 shadow-[0_0_32px_rgba(56,242,209,0.16)]'
                      : 'border-[#ffffff]/10 hover:border-[#818cf8]/50'
                  }`}
                >
                  <div className="relative w-full h-full">
                    <img
                      src={it.src}
                      alt={it.alt}
                      className="w-full h-full object-cover opacity-90 group-hover:opacity-100"
                      style={{
                        transition: trans,
                        transform: isFocused && !detail ? 'scale(1.03)' : 'scale(1)',
                      }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#060911]/95 via-[#060911]/35 to-transparent" />
                    <div className="absolute bottom-0 left-0 w-full p-5 md:p-7">
                      <span className="inline-block mb-1.5 text-[10px] tracking-[0.35em] uppercase text-[#38f2d1] font-medium">
                        Generative · 0{i + 1}
                      </span>
                      <h3 className="text-xl md:text-2xl font-semibold tracking-tight text-[#f8fafc]">{it.title}</h3>
                      <p className="mt-1.5 text-[#cbd5e1]/80 text-xs leading-relaxed">{it.copy}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => openItem(it)}
                    onFocus={() => setFocusIdx(i)}
                    className="absolute inset-0 z-20 w-full h-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#38f2d1]"
                    aria-label={`Open ${it.title}`}
                  />
                </article>
              );
            })}
          </div>
        )}

        <div className={isScrollMode ? 'max-w-6xl w-full mx-auto text-center relative z-10' : 'mt-12 md:mt-16 max-w-6xl mx-auto text-center relative z-10'}>
          <p className="text-xs tracking-[0.25em] text-[#94a3b8]/75 uppercase">
            Three.js · procedural particles · {isScrollMode ? 'scroll-reactive depth' : 'live generative field'}
          </p>
        </div>
      </div>
    </section>
  );
}

export default GenerativeProceduralGallery;
