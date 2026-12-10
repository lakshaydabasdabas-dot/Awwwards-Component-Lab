import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { useReducedMotion } from '../../motion/useReducedMotion';

/**
 * COMP-094 — Playful Geometric Interfaces
 * Visual world: Bauhaus Cream #fffdf7 / Cobalt #2563eb / Vermilion #ff4f28 / Ink #141414
 * Technique: Canvas 2D damped spring-anchored Bauhaus geometry web with scroll-driven
 * orbital torsion, elastic velocity recoil, grid parallax, and secondary pointer forces.
 */

interface COMP094Props {
  className?: string;
  height?: number;
  speed?: number;
}

type FieldMode = 'attract' | 'repel' | 'harmonic';

interface GeoNode {
  x: number;
  y: number;
  ax: number;
  ay: number;
  vx: number;
  vy: number;
  radius: number;
  ring: number;
  baseAngle: number;
  baseRadius: number;
  phase: number;
  shape: 'circle' | 'square' | 'triangle';
}

interface GeoSpring {
  a: number;
  b: number;
  rest: number;
  stiff: number;
}

// <----INSERT YOUR CARD DESIGN----->
const BAUHAUS_CHAPTERS = [
  {
    code: '01',
    title: 'Orbital Equilibrium',
    scroll: 0,
    note: '36 spring-coupled circles, squares, and triangles anchored across dual concentric rings.',
  },
  {
    code: '02',
    title: 'Elastic Torsion',
    scroll: 0.5,
    note: 'Vertical scroll torque twists opposing rings while impulse velocity ripples through struts.',
  },
  {
    code: '03',
    title: 'Kinetic Expansion',
    scroll: 1,
    note: 'Full aperture stretches the Bauhaus spring lattice and advances drafting-grid parallax.',
  },
] as const;

function getScrollHost(outerEl: HTMLElement): HTMLElement | null {
  const modalStage = outerEl.closest<HTMLElement>('[data-showcase-scroll-stage="true"]');
  if (modalStage) return modalStage;
  let cur = outerEl.parentElement;
  while (cur && cur !== document.body && cur !== document.documentElement) {
    const oy = window.getComputedStyle(cur).overflowY;
    if ((oy === 'auto' || oy === 'scroll' || oy === 'overlay') && cur.scrollHeight > cur.clientHeight + 2) {
      return cur;
    }
    cur = cur.parentElement;
  }
  return null;
}

function measureScrollProgress(outerEl: HTMLElement): {
  progress: number | null;
  host: HTMLElement | null;
  scrollable: boolean;
} {
  const host = getScrollHost(outerEl);
  if (host && host.scrollHeight > host.clientHeight + 2) {
    const hostMax = Math.max(1, host.scrollHeight - host.clientHeight);
    if (host.scrollHeight <= outerEl.offsetHeight + 240) {
      return {
        progress: Math.min(1, Math.max(0, host.scrollTop / hostMax)),
        host,
        scrollable: true,
      };
    }
    const hostRect = host.getBoundingClientRect();
    const outerRect = outerEl.getBoundingClientRect();
    const travel = Math.max(1, outerEl.offsetHeight - host.clientHeight);
    return {
      progress: Math.min(1, Math.max(0, (hostRect.top - outerRect.top) / travel)),
      host,
      scrollable: true,
    };
  }

  const docEl = document.documentElement;
  const winMax = docEl.scrollHeight - window.innerHeight;
  if (winMax > 2) {
    if (docEl.scrollHeight <= outerEl.offsetHeight + 240) {
      return {
        progress: Math.min(1, Math.max(0, window.scrollY / Math.max(1, winMax))),
        host: null,
        scrollable: true,
      };
    }
    const outerRect = outerEl.getBoundingClientRect();
    const travel = Math.max(1, outerEl.offsetHeight - window.innerHeight);
    return {
      progress: Math.min(1, Math.max(0, -outerRect.top / travel)),
      host: null,
      scrollable: true,
    };
  }

  return { progress: null, host: null, scrollable: false };
}

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
export function COMP_094_PlayfulGeometric({
  className = '',
  height,
  speed = 1.0,
}: COMP094Props): React.ReactElement {
  const uid = useId().replace(/:/g, '');
  const outerRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number>(0);
  const timeRef = useRef(0);
  const speedRef = useRef(speed);
  const pausedRef = useRef(false);
  const reducedRef = useRef(false);
  const modeRef = useRef<FieldMode>('attract');
  const progressRef = useRef(0);
  const scrollImpulseRef = useRef(0);
  const pointerRef = useRef({ x: -9999, y: -9999, down: false, active: false });
  const resetFnRef = useRef<() => void>(() => {});

  const reducedMotion = useReducedMotion();
  const [mode, setMode] = useState<FieldMode>('attract');
  const [paused, setPaused] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [chapterIdx, setChapterIdx] = useState(0);

  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    reducedRef.current = reducedMotion;
  }, [reducedMotion]);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  const updateProgress = useCallback((next: number) => {
    const clamped = Math.min(1, Math.max(0, next));
    const delta = clamped - progressRef.current;
    progressRef.current = clamped;
    scrollImpulseRef.current = Math.max(-18, Math.min(18, scrollImpulseRef.current + delta * 260));
    if (progressBarRef.current) {
      progressBarRef.current.style.transform = `scaleX(${clamped})`;
    }
    const pct = Math.round(clamped * 100);
    setProgressPct((prev) => (prev === pct ? prev : pct));
    const nextChapter = clamped < 0.34 ? 0 : clamped < 0.72 ? 1 : 2;
    setChapterIdx((prev) => (prev === nextChapter ? prev : nextChapter));
  }, []);

  const scrollToProgress = useCallback(
    (next: number, smooth = true) => {
      const clamped = Math.min(1, Math.max(0, next));
      const outerEl = outerRef.current;
      if (!outerEl) {
        updateProgress(clamped);
        return;
      }
      const info = measureScrollProgress(outerEl);
      if (!info.scrollable) {
        updateProgress(clamped);
        return;
      }
      const behavior: ScrollBehavior = smooth && !reducedRef.current ? 'smooth' : 'auto';
      if (info.host) {
        const host = info.host;
        const targetTop =
          host.scrollHeight <= outerEl.offsetHeight + 240
            ? clamped * Math.max(0, host.scrollHeight - host.clientHeight)
            : host.scrollTop +
              (outerEl.getBoundingClientRect().top - host.getBoundingClientRect().top) +
              clamped * Math.max(0, outerEl.offsetHeight - host.clientHeight);
        host.scrollTo({ top: targetTop, behavior });
      } else {
        const docEl = document.documentElement;
        const targetTop =
          docEl.scrollHeight <= outerEl.offsetHeight + 240
            ? clamped * Math.max(0, docEl.scrollHeight - window.innerHeight)
            : window.scrollY +
              outerEl.getBoundingClientRect().top +
              clamped * Math.max(0, outerEl.offsetHeight - window.innerHeight);
        window.scrollTo({ top: targetTop, behavior });
      }
      if (behavior === 'auto') {
        updateProgress(clamped);
      }
    },
    [updateProgress],
  );

  // Unified scroll & wheel tracking across modal scroll stage, window, and non-scrollable fallback
  useEffect(() => {
    const outerEl = outerRef.current;
    if (!outerEl) return undefined;

    let disposed = false;
    let wheelRafId = 0;
    let pendingWheelDelta = 0;
    let wheelBeforePos: number | null = null;

    const syncFromScroll = () => {
      const info = measureScrollProgress(outerEl);
      if (info.progress !== null) {
        updateProgress(info.progress);
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (e.deltaY === 0) return;
      const info = measureScrollProgress(outerEl);
      const step = e.deltaY * 0.0008;
      if (!info.scrollable) {
        updateProgress(progressRef.current + step);
        return;
      }
      if (wheelBeforePos === null) {
        wheelBeforePos = info.host ? info.host.scrollTop : window.scrollY;
      }
      pendingWheelDelta += step;
      if (wheelRafId) return;
      wheelRafId = requestAnimationFrame(() => {
        wheelRafId = 0;
        const before = wheelBeforePos ?? 0;
        const delta = pendingWheelDelta;
        wheelBeforePos = null;
        pendingWheelDelta = 0;
        if (disposed) return;
        const afterInfo = measureScrollProgress(outerEl);
        const afterPos = afterInfo.host ? afterInfo.host.scrollTop : window.scrollY;
        if (Math.abs(afterPos - before) < 0.5) {
          const maxPos = afterInfo.host
            ? afterInfo.host.scrollHeight - afterInfo.host.clientHeight
            : document.documentElement.scrollHeight - window.innerHeight;
          const atStart = afterPos <= 1 && delta < 0;
          const atEnd = afterPos >= maxPos - 1 && delta > 0;
          if (!atStart && !atEnd) {
            updateProgress(progressRef.current + delta);
          }
        }
      });
    };

    const host = getScrollHost(outerEl);
    syncFromScroll();

    host?.addEventListener('scroll', syncFromScroll, { passive: true });
    window.addEventListener('scroll', syncFromScroll, { passive: true });
    document.addEventListener('scroll', syncFromScroll, { passive: true, capture: true });
    window.addEventListener('resize', syncFromScroll, { passive: true });
    outerEl.addEventListener('wheel', onWheel, { passive: true });

    return () => {
      disposed = true;
      cancelAnimationFrame(wheelRafId);
      host?.removeEventListener('scroll', syncFromScroll);
      window.removeEventListener('scroll', syncFromScroll);
      document.removeEventListener('scroll', syncFromScroll, { capture: true });
      window.removeEventListener('resize', syncFromScroll);
      outerEl.removeEventListener('wheel', onWheel);
    };
  }, [updateProgress]);

  useEffect(() => {
    const outer = outerRef.current;
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!outer || !stage || !canvas) return undefined;

    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let disposed = false;
    let width = 1;
    let heightPx = 1;
    let smoothScroll = progressRef.current;

    const nodes: GeoNode[] = [];
    const springs: GeoSpring[] = [];
    const shapes: GeoNode['shape'][] = ['circle', 'square', 'triangle'];

    const initGeometry = () => {
      nodes.length = 0;
      springs.length = 0;
      const cx = width * 0.56;
      const cy = heightPx * 0.52;
      const scale = Math.min(width, heightPx);
      const outerR = scale * 0.31;
      const innerR = scale * 0.16;
      const outerCount = 24;
      const innerCount = 12;

      for (let i = 0; i < outerCount; i++) {
        const angle = (i / outerCount) * Math.PI * 2;
        const r = outerR + Math.sin(angle * 3) * (scale * 0.03);
        const ax = cx + Math.cos(angle) * r;
        const ay = cy + Math.sin(angle) * r;
        nodes.push({
          x: ax,
          y: ay,
          ax,
          ay,
          vx: 0,
          vy: 0,
          radius: i % 4 === 0 ? 7.5 : 4.5,
          ring: 0,
          baseAngle: angle,
          baseRadius: r,
          phase: angle,
          shape: shapes[i % shapes.length],
        });
      }

      for (let i = 0; i < innerCount; i++) {
        const angle = (i / innerCount) * Math.PI * 2 + 0.14;
        const ax = cx + Math.cos(angle) * innerR;
        const ay = cy + Math.sin(angle) * innerR;
        nodes.push({
          x: ax,
          y: ay,
          ax,
          ay,
          vx: 0,
          vy: 0,
          radius: i % 3 === 0 ? 8 : 5,
          ring: 1,
          baseAngle: angle,
          baseRadius: innerR,
          phase: angle * 1.5,
          shape: shapes[(i + 1) % shapes.length],
        });
      }

      // Outer polygon perimeter + cross chords
      for (let i = 0; i < outerCount; i++) {
        const next = (i + 1) % outerCount;
        springs.push({
          a: i,
          b: next,
          rest: Math.hypot(nodes[i].ax - nodes[next].ax, nodes[i].ay - nodes[next].ay),
          stiff: 0.22,
        });
        if (i % 3 === 0) {
          const opp = (i + 7) % outerCount;
          springs.push({
            a: i,
            b: opp,
            rest: Math.hypot(nodes[i].ax - nodes[opp].ax, nodes[i].ay - nodes[opp].ay),
            stiff: 0.08,
          });
        }
      }

      // Inner ring + spokes to outer ring
      for (let i = 0; i < innerCount; i++) {
        const idx = outerCount + i;
        const next = outerCount + ((i + 1) % innerCount);
        springs.push({
          a: idx,
          b: next,
          rest: Math.hypot(nodes[idx].ax - nodes[next].ax, nodes[idx].ay - nodes[next].ay),
          stiff: 0.24,
        });
        const outerPartner = (i * 2) % outerCount;
        springs.push({
          a: idx,
          b: outerPartner,
          rest: Math.hypot(nodes[idx].ax - nodes[outerPartner].ax, nodes[idx].ay - nodes[outerPartner].ay),
          stiff: 0.14,
        });
      }
    };

    resetFnRef.current = initGeometry;

    const resize = () => {
      if (disposed) return;
      const rect = stage.getBoundingClientRect();
      width = Math.max(320, rect.width);
      heightPx = Math.max(480, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(heightPx * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      initGeometry();
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = stage.getBoundingClientRect();
      pointerRef.current.x = e.clientX - rect.left;
      pointerRef.current.y = e.clientY - rect.top;
      pointerRef.current.active = true;
    };
    const onPointerDown = (e: PointerEvent) => {
      const rect = stage.getBoundingClientRect();
      pointerRef.current.x = e.clientX - rect.left;
      pointerRef.current.y = e.clientY - rect.top;
      pointerRef.current.down = true;
      pointerRef.current.active = true;
    };
    const onPointerUp = () => {
      pointerRef.current.down = false;
    };
    const onPointerLeave = () => {
      pointerRef.current.down = false;
      pointerRef.current.active = false;
    };

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(stage);
    window.addEventListener('resize', resize);
    outer.addEventListener('pointermove', onPointerMove);
    outer.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);
    outer.addEventListener('pointerleave', onPointerLeave);
    resize();

    const stepPhysics = () => {
      const t = timeRef.current;
      const px = pointerRef.current;
      const currentMode = modeRef.current;
      const cx = width * 0.56;
      const cy = heightPx * 0.52;
      const radialScale = 0.88 + Math.sin(smoothScroll * Math.PI) * 0.22 + smoothScroll * 0.14;
      const impulse = scrollImpulseRef.current;
      scrollImpulseRef.current *= 0.82;

      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const spin = smoothScroll * Math.PI * (n.ring === 0 ? 0.95 : -1.25);
        const anchorX = cx + Math.cos(n.baseAngle + spin) * (n.baseRadius * radialScale);
        const anchorY = cy + Math.sin(n.baseAngle + spin) * (n.baseRadius * radialScale);
        n.ax = anchorX;
        n.ay = anchorY;

        if (reducedRef.current) {
          n.x = anchorX;
          n.y = anchorY;
          continue;
        }

        const orbitAmp = currentMode === 'harmonic' ? 22 : 10;
        const speedMul = n.ring === 0 ? 1 : -1.35;
        const targetX = anchorX + Math.cos(t * speedMul + n.phase) * orbitAmp;
        const targetY = anchorY + Math.sin(t * speedMul + n.phase) * orbitAmp;

        n.vx += (targetX - n.x) * 0.055;
        n.vy += (targetY - n.y) * 0.055 - impulse * (n.ring === 0 ? 0.12 : 0.22);

        if (px.active) {
          const dx = px.x - n.x;
          const dy = px.y - n.y;
          const dist = Math.hypot(dx, dy) || 1;
          if (dist < 240) {
            const strength = ((240 - dist) / 240) * (px.down ? 3.0 : 1.35);
            const dir = currentMode === 'repel' ? -1 : 1;
            n.vx += (dx / dist) * strength * dir;
            n.vy += (dy / dist) * strength * dir;
          }
        }

        n.vx *= 0.86;
        n.vy *= 0.86;
        n.x += n.vx;
        n.y += n.vy;
      }

      if (reducedRef.current) return;

      // Elastic spring coupling
      for (let s = 0; s < springs.length; s++) {
        const sp = springs[s];
        const pa = nodes[sp.a];
        const pb = nodes[sp.b];
        const dx = pb.x - pa.x;
        const dy = pb.y - pa.y;
        const dist = Math.hypot(dx, dy) || 1;
        const targetRest = sp.rest * radialScale;
        const diff = ((dist - targetRest) / dist) * sp.stiff * 0.25;
        const ox = dx * diff;
        const oy = dy * diff;
        pa.x += ox;
        pa.y += oy;
        pb.x -= ox;
        pb.y -= oy;
      }
    };

    const drawField = () => {
      ctx.clearRect(0, 0, width, heightPx);

      // Bauhaus drafting grid with vertical scroll parallax
      ctx.strokeStyle = 'rgba(20, 20, 20, 0.055)';
      ctx.lineWidth = 1;
      const step = 48;
      const gridShiftY = (smoothScroll * 220) % step;
      ctx.beginPath();
      for (let x = step; x < width; x += step) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, heightPx);
      }
      for (let y = step - gridShiftY; y < heightPx; y += step) {
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
      }
      ctx.stroke();

      // Bauhaus orbital guide rings + live scroll progress arc
      const cx = width * 0.56;
      const cy = heightPx * 0.52;
      const scale = Math.min(width, heightPx);
      const radialScale = 0.88 + Math.sin(smoothScroll * Math.PI) * 0.22 + smoothScroll * 0.14;

      ctx.beginPath();
      ctx.arc(cx, cy, scale * 0.31 * radialScale, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(37, 99, 235, 0.16)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 6]);
      ctx.stroke();
      ctx.setLineDash([]);

      if (smoothScroll > 0.005) {
        ctx.beginPath();
        ctx.arc(cx, cy, scale * 0.36 * radialScale, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * smoothScroll);
        ctx.strokeStyle = 'rgba(255, 79, 40, 0.48)';
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }

      // Elastic cobalt & vermilion spring struts
      for (let i = 0; i < springs.length; i++) {
        const sp = springs[i];
        const pa = nodes[sp.a];
        const pb = nodes[sp.b];
        const stretch = Math.abs(Math.hypot(pb.x - pa.x, pb.y - pa.y) - sp.rest * radialScale);
        const alpha = Math.min(0.85, 0.24 + stretch * 0.012);
        ctx.beginPath();
        ctx.moveTo(pa.x, pa.y);
        ctx.lineTo(pb.x, pb.y);
        ctx.strokeStyle =
          pa.ring !== pb.ring
            ? `rgba(255, 79, 40, ${alpha.toFixed(2)})`
            : `rgba(37, 99, 235, ${alpha.toFixed(2)})`;
        ctx.lineWidth = pa.ring === 1 && pb.ring === 1 ? 2 : 1.35;
        ctx.stroke();
      }

      // Draw playful Bauhaus geometric nodes
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const fill = n.ring === 1 ? '#ff4f28' : i % 4 === 0 ? '#141414' : '#2563eb';
        ctx.save();
        ctx.translate(n.x, n.y);
        ctx.rotate(n.phase + timeRef.current * 0.5 + smoothScroll * 2.2);

        if (n.shape === 'circle') {
          ctx.beginPath();
          ctx.arc(0, 0, n.radius, 0, Math.PI * 2);
          ctx.fillStyle = '#fffdf7';
          ctx.fill();
          ctx.strokeStyle = fill;
          ctx.lineWidth = 2.5;
          ctx.stroke();
        } else if (n.shape === 'square') {
          const s = n.radius * 1.75;
          ctx.fillStyle = fill;
          ctx.fillRect(-s / 2, -s / 2, s, s);
        } else {
          const r = n.radius * 1.35;
          ctx.beginPath();
          ctx.moveTo(0, -r);
          ctx.lineTo(r * 0.87, r * 0.6);
          ctx.lineTo(-r * 0.87, r * 0.6);
          ctx.closePath();
          ctx.fillStyle = fill;
          ctx.fill();
        }
        ctx.restore();
      }

      // Secondary pointer influence ring
      if (pointerRef.current.active) {
        ctx.beginPath();
        ctx.arc(pointerRef.current.x, pointerRef.current.y, pointerRef.current.down ? 58 : 42, 0, Math.PI * 2);
        ctx.strokeStyle = modeRef.current === 'repel' ? 'rgba(255, 79, 40, 0.45)' : 'rgba(37, 99, 235, 0.45)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    };

    const animate = () => {
      if (disposed) return;
      rafRef.current = requestAnimationFrame(animate);
      smoothScroll = reducedRef.current
        ? progressRef.current
        : smoothScroll + (progressRef.current - smoothScroll) * 0.14;
      if (!reducedRef.current && !pausedRef.current) {
        timeRef.current += 0.018 * speedRef.current;
      }
      stepPhysics();
      drawField();
    };
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafRef.current);
      ro?.disconnect();
      window.removeEventListener('resize', resize);
      outer.removeEventListener('pointermove', onPointerMove);
      outer.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      outer.removeEventListener('pointerleave', onPointerLeave);
    };
  }, []);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key.toLowerCase() === 'p') {
        e.preventDefault();
        setPaused((p) => !p);
      } else if (e.key === '1') {
        setMode('attract');
      } else if (e.key === '2') {
        setMode('repel');
      } else if (e.key === '3') {
        setMode('harmonic');
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        scrollToProgress(progressRef.current + 0.1, true);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        scrollToProgress(progressRef.current - 0.1, true);
      }
    },
    [scrollToProgress],
  );

  const activeChapter = BAUHAUS_CHAPTERS[chapterIdx];

  return (
    <section
      ref={outerRef}
      data-preview-ready="true"
      data-component="COMP-094"
      className={`relative w-full min-h-[245vh] bg-[#fffdf7] text-[#141414] overflow-x-clip ${className}`.trim()}
      style={height ? { minHeight: Math.round(height * 2.45) } : undefined}
      aria-label="Playful geometric interfaces magnetic spring geometry field"
      role="region"
      tabIndex={0}
      onKeyDown={handleKeyDown}
    >
      {/* Sticky full-bleed Canvas 2D spring geometry stage */}
      <div
        ref={stageRef}
        className="sticky top-0 z-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-hidden"
        style={height ? { height } : undefined}
      >
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full z-0 block" aria-hidden="true" />
      </div>

      {/* Scrolled Bauhaus geometric chapters */}
      <div className="relative z-10 pointer-events-none px-6 md:px-10 pt-10 pb-36 space-y-[28vh]">
        {BAUHAUS_CHAPTERS.map((ch, idx) => {
          const isActive = idx === chapterIdx;
          return (
            <article
              key={ch.code}
              className={`max-w-sm bg-[#fffdf7]/92 border-2 border-[#141414] shadow-[4px_4px_0_0_#141414] p-5 transition-opacity ${
                idx === 1 ? 'md:ml-auto md:mr-4' : 'md:ml-4'
              }`}
              style={{
                opacity: isActive ? 1 : 0.72,
              }}
            >
              <div className="flex items-center justify-between font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[#2563eb]">
                <span>PHASE {ch.code}</span>
                <span className="text-[#ff4f28]">{Math.round(ch.scroll * 100)}%</span>
              </div>
              <h3 className="mt-1.5 text-xl font-black uppercase tracking-tight text-[#141414]">
                {ch.title}
              </h3>
              <p className="mt-2 text-sm text-[#141414]/80 leading-relaxed">
                {ch.note}
              </p>
            </article>
          );
        })}
      </div>

      {/* Pinned Bauhaus HUD Overlay */}
      <div className="pointer-events-none absolute inset-0 z-20">
        <div
          className="sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full flex flex-col justify-between p-6 md:p-10"
          style={height ? { height } : undefined}
        >
          {/* Top Bauhaus Masthead & Physics Switcher */}
          <header className="flex flex-wrap items-start justify-between gap-4">
            <div className="bg-[#fffdf7]/90 backdrop-blur-xs border-2 border-[#141414] px-4 py-3 shadow-[4px_4px_0_0_#141414]">
              <div className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-[0.22em] text-[#2563eb]">
                <span className="inline-block h-2.5 w-2.5 bg-[#ff4f28]" aria-hidden="true" />
                <span>BAUHAUS 094 · KINETIC GEOMETRY</span>
              </div>
              <h2 className="mt-1.5 text-[clamp(1.65rem,3.6vw,2.9rem)] font-black tracking-tight text-[#141414] uppercase leading-none">
                MAGNETIC SPRING FIELD
              </h2>
            </div>

            <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 bg-[#fffdf7]/95 border-2 border-[#141414] p-1.5 shadow-[4px_4px_0_0_#141414]">
              {(['attract', 'repel', 'harmonic'] as FieldMode[]).map((m) => {
                const active = mode === m;
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMode(m)}
                    aria-pressed={active}
                    className="px-3 py-1.5 font-mono text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb]"
                    style={{
                      backgroundColor: active ? '#2563eb' : 'transparent',
                      color: active ? '#ffffff' : '#141414',
                    }}
                  >
                    {m}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => resetFnRef.current()}
                className="px-3 py-1.5 border-l-2 border-[#141414]/20 font-mono text-xs font-bold uppercase tracking-wider hover:text-[#ff4f28] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb]"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                aria-pressed={paused}
                className="px-3 py-1.5 bg-[#141414] text-[#fffdf7] font-mono text-xs font-bold uppercase tracking-wider hover:bg-[#ff4f28] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb]"
              >
                {paused ? 'Resume' : 'Pause'}
              </button>
            </div>
          </header>

          {/* Bottom Bauhaus Spec & Live Scroll Progress Bar */}
          <footer className="pointer-events-auto bg-[#fffdf7]/92 border-2 border-[#141414] px-4 py-3 shadow-[4px_4px_0_0_#141414] space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                {BAUHAUS_CHAPTERS.map((ch, idx) => (
                  <button
                    key={ch.code}
                    type="button"
                    onClick={() => scrollToProgress(ch.scroll, true)}
                    aria-pressed={chapterIdx === idx}
                    className="px-2 py-0.5 border border-[#141414] font-mono text-[11px] font-bold uppercase transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb]"
                    style={{
                      backgroundColor: chapterIdx === idx ? '#ff4f28' : 'transparent',
                      color: chapterIdx === idx ? '#ffffff' : '#141414',
                    }}
                  >
                    {ch.code}
                  </button>
                ))}
                <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#2563eb]">
                  {activeChapter.title}
                </span>
              </div>

              <div className="flex items-center gap-3">
                <label
                  htmlFor={`geo-scroll-${uid}`}
                  className="font-mono text-xs font-bold uppercase tracking-wider text-[#141414]"
                >
                  Scroll {progressPct}%
                </label>
                <input
                  id={`geo-scroll-${uid}`}
                  type="range"
                  min={0}
                  max={100}
                  value={progressPct}
                  onChange={(e) => scrollToProgress(Number(e.target.value) / 100, false)}
                  className="w-24 accent-[#2563eb] cursor-pointer"
                />
                <span className="hidden md:inline font-mono text-xs font-semibold text-[#141414]/75 uppercase tracking-wider">
                  {reducedMotion ? 'reduced motion' : '36 nodes · scroll / wheel to torque'}
                </span>
              </div>
            </div>
            <div className="h-2 w-full border border-[#141414] bg-[#fffdf7] overflow-hidden" aria-hidden="true">
              <div
                ref={progressBarRef}
                className="h-full w-full bg-[#2563eb] origin-left"
                style={{ transform: `scaleX(${progressPct / 100})` }}
              />
            </div>
          </footer>
        </div>
      </div>
    </section>
  );
}

export default COMP_094_PlayfulGeometric;
