import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useInteractionMode } from '../../lib/interaction/modeContext';

const CANVAS_BG = '#0b1712';
// <----INSERT YOUR GALLERY ITEMS----->
const PALETTE = ['#8fd694', '#bfe3c9', '#5fb07f', '#3c8c64'];

// <----INSERT YOUR TYPOGRAPHY / COPY----->
const SPECIMENS = [
  { id: '01', name: 'MYCELIAL BLOOM', detail: 'Radial spore iso-contour' },
  { id: '02', name: 'CHLORELLA DRIFT', detail: 'Harmonic dual-lobe drift' },
  { id: '03', name: 'CANOPY OSMOSIS', detail: 'Tri-petal filament weave' },
  { id: '04', name: 'SPORE CONFLUENCE', detail: 'High-cohesion cluster' },
  { id: '05', name: 'DEEP RHIZOME', detail: 'Subterranean wave field' },
] as const;

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  targetX: number;
  targetY: number;
  spring: number;
  friction: number;
  phase: number;
}

// <----INSERT YOUR GALLERY ITEMS----->
export function COMP_086_OrganicFluidGallery({
  className = '',
}: { className?: string } = {}): React.ReactElement {
  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';

  const outerRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);
  const pointerRef = useRef({ x: -1000, y: -1000, active: false });
  const modeRef = useRef<'attract' | 'repel'>('attract');
  const burstTriggerRef = useRef<() => void>(() => {});
  const reducedRef = useRef(false);
  const isScrollModeRef = useRef(isScrollMode);
  isScrollModeRef.current = isScrollMode;
  const scrollTargetRef = useRef(0);
  const scrollSmoothRef = useRef(0);
  const scrollVelRef = useRef(0);

  const [fieldMode, setFieldMode] = useState<'attract' | 'repel'>('attract');
  const [reducedMotion, setReducedMotion] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    modeRef.current = fieldMode;
  }, [fieldMode]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mql.matches);
    reducedRef.current = mql.matches;
    const onChange = () => {
      setReducedMotion(mql.matches);
      reducedRef.current = mql.matches;
    };
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  const triggerPulse = useCallback(() => {
    burstTriggerRef.current();
  }, []);

  // Showcase Scroll Mode: track container/window/wheel progress and drive fluid specimen reel
  useEffect(() => {
    if (!isScrollMode) {
      scrollTargetRef.current = 0;
      scrollSmoothRef.current = 0;
      scrollVelRef.current = 0;
      setScrollProgress(0);
      return undefined;
    }

    const outerEl = outerRef.current;
    if (!outerEl || typeof window === 'undefined') return undefined;

    const findScrollAncestor = (el: HTMLElement): HTMLElement | null => {
      const stage = el.closest('[data-showcase-scroll-stage="true"]');
      if (stage instanceof HTMLElement) return stage;
      let parent = el.parentElement;
      while (parent && parent !== document.body && parent !== document.documentElement) {
        const oy = window.getComputedStyle(parent).overflowY;
        if (oy === 'auto' || oy === 'scroll' || oy === 'overlay') return parent;
        parent = parent.parentElement;
      }
      return null;
    };

    const scrollAncestor = findScrollAncestor(outerEl);

    const getMetrics = () => {
      if (scrollAncestor && scrollAncestor.scrollHeight > scrollAncestor.clientHeight + 2) {
        return {
          offset: scrollAncestor.scrollTop,
          max: scrollAncestor.scrollHeight - scrollAncestor.clientHeight,
        };
      }
      const docEl = document.documentElement;
      const docMax = docEl.scrollHeight - window.innerHeight;
      if (docMax > outerEl.offsetHeight * 1.5) {
        const rect = outerEl.getBoundingClientRect();
        const travel = Math.max(1, outerEl.offsetHeight - window.innerHeight);
        return { offset: Math.max(0, Math.min(travel, -rect.top)), max: travel };
      }
      if (docMax > 2) return { offset: window.scrollY, max: docMax };
      return { offset: 0, max: 0 };
    };

    let lastState = -1;
    let lastMappedIdx = -1;
    let sawNativeScroll = false;

    const applyProgress = (raw: number) => {
      const clamped = Math.max(0, Math.min(1, raw));
      const delta = clamped - scrollTargetRef.current;
      scrollTargetRef.current = clamped;
      scrollVelRef.current = Math.max(-1, Math.min(1, scrollVelRef.current + delta * 14));
      if (Math.abs(clamped - lastState) > 0.002 || clamped === 0 || clamped === 1) {
        lastState = clamped;
        setScrollProgress(clamped);
      }
      const nextIdx = Math.min(SPECIMENS.length - 1, Math.max(0, Math.floor(clamped * SPECIMENS.length)));
      if (nextIdx !== lastMappedIdx) {
        lastMappedIdx = nextIdx;
        setActiveIdx(nextIdx);
      }
    };

    const syncFromScroll = () => {
      sawNativeScroll = true;
      const { offset, max } = getMetrics();
      if (max > 0) applyProgress(offset / max);
    };

    let wheelTimer = 0;
    let wheelRaf = 0;
    let pendingDelta = 0;
    const onWheel = (e: WheelEvent) => {
      const before = getMetrics();
      pendingDelta += e.deltaY;
      sawNativeScroll = false;
      if (before.max <= 2) {
        if (wheelRaf) return;
        wheelRaf = requestAnimationFrame(() => {
          wheelRaf = 0;
          const d = pendingDelta;
          pendingDelta = 0;
          applyProgress(scrollTargetRef.current + d * 0.00075);
        });
        return;
      }
      if (wheelTimer) window.clearTimeout(wheelTimer);
      wheelTimer = window.setTimeout(() => {
        wheelTimer = 0;
        const d = pendingDelta;
        pendingDelta = 0;
        const after = getMetrics();
        if (!sawNativeScroll && Math.abs(after.offset - before.offset) < 0.5) {
          applyProgress(scrollTargetRef.current + d * 0.00075);
        }
      }, 60);
    };

    syncFromScroll();
    scrollAncestor?.addEventListener('scroll', syncFromScroll, { passive: true });
    window.addEventListener('scroll', syncFromScroll, { passive: true });
    window.addEventListener('resize', syncFromScroll);
    outerEl.addEventListener('wheel', onWheel, { passive: true });

    return () => {
      if (wheelRaf) cancelAnimationFrame(wheelRaf);
      if (wheelTimer) window.clearTimeout(wheelTimer);
      scrollAncestor?.removeEventListener('scroll', syncFromScroll);
      window.removeEventListener('scroll', syncFromScroll);
      window.removeEventListener('resize', syncFromScroll);
      outerEl.removeEventListener('wheel', onWheel);
    };
  }, [isScrollMode]);

  useEffect(() => {
    const container = stageRef.current;
    const canvas = canvasRef.current;
    if (!canvas || !container) return undefined;

    // <----INSERT YOUR GALLERY ITEMS----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let disposed = false;
    let width = 1;
    let height = 1;
    const PARTICLE_COUNT = 54;
    const particles: Particle[] = [];

    // Offscreen metaball accumulation buffer (zero per-frame gradient allocation!)
    const fieldScale = 0.35;
    const offCanvas = document.createElement('canvas');
    // <----INSERT YOUR GALLERY ITEMS----->
    const offCtx = offCanvas.getContext('2d');

    // Pre-rendered radial glow sprite cached once
    const spriteSize = 128;
    const sprite = document.createElement('canvas');
    sprite.width = spriteSize;
    sprite.height = spriteSize;
    // <----INSERT YOUR GALLERY ITEMS----->
    const sCtx = sprite.getContext('2d');
    if (sCtx) {
      const grad = sCtx.createRadialGradient(
        spriteSize / 2,
        spriteSize / 2,
        0,
        spriteSize / 2,
        spriteSize / 2,
        spriteSize / 2,
      );
      grad.addColorStop(0, 'rgba(255,255,255,1)');
      grad.addColorStop(0.45, 'rgba(255,255,255,0.55)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      sCtx.fillStyle = grad;
      sCtx.fillRect(0, 0, spriteSize, spriteSize);
    }

    const spawnParticles = () => {
      particles.length = 0;
      const cx = width * 0.5;
      const cy = height * 0.5;
      const spreadX = Math.min(width * 0.36, 320);
      const spreadY = Math.min(height * 0.34, 230);

      for (let i = 0; i < PARTICLE_COUNT; i++) {
        const angle = (i / PARTICLE_COUNT) * Math.PI * 2;
        const lobe = 0.62 + 0.38 * Math.sin(i * 1.7);
        const tx = cx + Math.cos(angle) * spreadX * lobe;
        const ty = cy + Math.sin(angle) * spreadY * lobe;
        particles.push({
          x: tx,
          y: ty,
          vx: 0,
          vy: 0,
          radius: 18 + (i % 5) * 7,
          color: PALETTE[i % PALETTE.length],
          targetX: tx,
          targetY: ty,
          spring: 0.035 + (i % 4) * 0.008,
          friction: 0.88,
          phase: i * 0.43,
        });
      }
    };

    const resize = () => {
      if (disposed) return;
      const rect = container.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      offCanvas.width = Math.max(48, Math.floor(width * fieldScale));
      offCanvas.height = Math.max(48, Math.floor(height * fieldScale));

      spawnParticles();
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      pointerRef.current = {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
        active: true,
      };
    };

    const onPointerLeave = () => {
      pointerRef.current.active = false;
    };

    const applyBurst = (px: number, py: number) => {
      for (const p of particles) {
        const dx = p.x - px;
        const dy = p.y - py;
        const dist = Math.hypot(dx, dy) || 1;
        if (dist < 280) {
          const strength = ((280 - dist) / 280) * 14;
          p.vx += (dx / dist) * strength;
          p.vy += (dy / dist) * strength;
        }
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      applyBurst(e.clientX - rect.left, e.clientY - rect.top);
    };

    burstTriggerRef.current = () => {
      applyBurst(width * 0.5, height * 0.5);
    };

    container.addEventListener('pointermove', onPointerMove);
    container.addEventListener('pointerleave', onPointerLeave);
    container.addEventListener('pointerdown', onPointerDown);
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(container);
    window.addEventListener('resize', resize);
    resize();

    let t = 0;

    const drawMetaballField = () => {
      ctx.fillStyle = CANVAS_BG;
      ctx.fillRect(0, 0, width, height);

      if (offCtx && offCanvas.width > 0 && offCanvas.height > 0) {
        const ow = offCanvas.width;
        const oh = offCanvas.height;
        offCtx.clearRect(0, 0, ow, oh);
        offCtx.globalCompositeOperation = 'lighter';

        const sp = isScrollModeRef.current ? scrollSmoothRef.current : 0;
        const sv = isScrollModeRef.current ? scrollVelRef.current : 0;
        const radiusScale = 1 + Math.sin(sp * Math.PI) * 0.14 + Math.min(0.22, Math.abs(sv) * 0.3);

        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          const r = p.radius * 3.1 * fieldScale * radiusScale;
          offCtx.drawImage(sprite, p.x * fieldScale - r, p.y * fieldScale - r, r * 2, r * 2);
        }

        if (pointerRef.current.active) {
          const pr = 95 * fieldScale;
          offCtx.drawImage(
            sprite,
            pointerRef.current.x * fieldScale - pr,
            pointerRef.current.y * fieldScale - pr,
            pr * 2,
            pr * 2,
          );
        }

        offCtx.globalCompositeOperation = 'source-over';
        const img = offCtx.getImageData(0, 0, ow, oh);
        const data = img.data;
        const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

        // Smooth anti-aliased botanical iso-contours without blocky stair-steps
        for (let i = 0; i < data.length; i += 4) {
          const a = data[i + 3];
          if (a <= 76) {
            data[i + 3] = 0;
          } else if (a < 130) {
            const tEdge = clamp01((a - 76) / 18);
            const tMid = clamp01((a - 116) / 14);
            data[i] = Math.round(60 + (143 - 60) * tMid);
            data[i + 1] = Math.round(140 + (214 - 140) * tMid);
            data[i + 2] = Math.round(100 + (148 - 100) * tMid);
            data[i + 3] = Math.round(155 * tEdge + 40 * tMid);
          } else if (a < 190) {
            const tCore = clamp01((a - 176) / 14);
            data[i] = Math.round(143 + (191 - 143) * tCore);
            data[i + 1] = Math.round(214 + (227 - 214) * tCore);
            data[i + 2] = Math.round(148 + (201 - 148) * tCore);
            data[i + 3] = Math.round(195 + 25 * tCore);
          } else {
            // Core luminous mint (#bfe3c9)
            data[i] = 191;
            data[i + 1] = 227;
            data[i + 2] = 201;
            data[i + 3] = 220;
          }
        }
        offCtx.putImageData(img, 0, 0);

        ctx.save();
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(offCanvas, 0, 0, width, height);
        ctx.restore();
      }

      // Overlay delicate Verlet botanical filaments and core nuclei
      const filamentAlpha = isScrollModeRef.current
        ? 0.22 + Math.min(0.32, Math.abs(scrollVelRef.current) * 0.65)
        : 0.22;
      ctx.strokeStyle = `rgba(191, 227, 201, ${filamentAlpha.toFixed(3)})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const next = particles[(i + 1) % particles.length];
        if (Math.hypot(p.x - next.x, p.y - next.y) < 160) {
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(next.x, next.y);
        }
      }
      ctx.stroke();

      for (let i = 0; i < particles.length; i += 2) {
        const p = particles[i];
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.2, 0, Math.PI * 2);
        ctx.fillStyle = '#e8efea';
        ctx.fill();
      }
    };

    const animate = () => {
      if (disposed) return;
      rafRef.current = requestAnimationFrame(animate);

      const scrollActive = isScrollModeRef.current;
      if (scrollActive) {
        if (reducedRef.current) {
          scrollSmoothRef.current = scrollTargetRef.current;
          scrollVelRef.current = 0;
        } else {
          scrollSmoothRef.current += (scrollTargetRef.current - scrollSmoothRef.current) * 0.14;
          scrollVelRef.current *= 0.9;
        }
      } else {
        scrollSmoothRef.current = 0;
        scrollVelRef.current = 0;
      }

      const sp = scrollActive ? scrollSmoothRef.current : 0;
      const sv = scrollActive ? scrollVelRef.current : 0;

      if (!reducedRef.current) {
        t += 0.018;
        const mx = pointerRef.current.x;
        const my = pointerRef.current.y;
        const pActive = pointerRef.current.active;
        const sign = modeRef.current === 'attract' ? 1 : -1;
        const cx = width * 0.5;
        const cy = height * 0.5;
        const spreadX = Math.min(width * 0.36, 320) * (1 + Math.sin(sp * Math.PI) * 0.22);
        const spreadY = Math.min(height * 0.34, 230) * (1 + Math.sin(sp * Math.PI) * 0.16);

        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          const baseAngle = (i / PARTICLE_COUNT) * Math.PI * 2 + sp * Math.PI * 1.4;
          const lobe = 0.62 + 0.38 * Math.sin(i * (1.7 + sp * 3.1));
          const morphX = scrollActive ? cx + Math.cos(baseAngle) * spreadX * lobe : p.targetX;
          const morphY = scrollActive ? cy + Math.sin(baseAngle) * spreadY * lobe : p.targetY;
          const orbitX = morphX + Math.sin(t + p.phase) * 28 - sv * 36;
          const orbitY = morphY + Math.cos(t * 0.85 + p.phase) * 24 + Math.sin(i * 0.5) * sv * 14;

          let fx = (orbitX - p.x) * p.spring;
          let fy = (orbitY - p.y) * p.spring;

          if (pActive) {
            const pdx = mx - p.x;
            const pdy = my - p.y;
            const pdist = Math.hypot(pdx, pdy) || 1;
            if (pdist < 240) {
              const force = ((240 - pdist) / 240) * 1.65 * sign;
              fx += (pdx / pdist) * force;
              fy += (pdy / pdist) * force;
            }
          }

          p.vx = (p.vx + fx) * p.friction;
          p.vy = (p.vy + fy) * p.friction;
          p.x += p.vx;
          p.y += p.vy;
        }
      } else if (scrollActive) {
        const cx = width * 0.5;
        const cy = height * 0.5;
        const spreadX = Math.min(width * 0.36, 320) * (1 + Math.sin(sp * Math.PI) * 0.22);
        const spreadY = Math.min(height * 0.34, 230) * (1 + Math.sin(sp * Math.PI) * 0.16);
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          const baseAngle = (i / PARTICLE_COUNT) * Math.PI * 2 + sp * Math.PI * 1.4;
          const lobe = 0.62 + 0.38 * Math.sin(i * (1.7 + sp * 3.1));
          p.x = cx + Math.cos(baseAngle) * spreadX * lobe;
          p.y = cy + Math.sin(baseAngle) * spreadY * lobe;
        }
      }

      drawMetaballField();
    };

    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafRef.current);
      ro?.disconnect();
      window.removeEventListener('resize', resize);
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerleave', onPointerLeave);
      container.removeEventListener('pointerdown', onPointerDown);
    };
  }, []);

  const activeSpecimen = SPECIMENS[activeIdx] ?? SPECIMENS[0];
  const scrollPct = Math.round(scrollProgress * 100);

  return (
    <section
      ref={outerRef}
      className={`relative w-full bg-[#0b1712] text-[#e8efea] ${
        isScrollMode ? 'min-h-[250vh] overflow-x-clip' : 'min-h-[700px] overflow-hidden'
      } ${className}`}
      role="region"
      aria-label="Organic fluid gallery"
      data-preview-ready="true"
      tabIndex={-1}
    >
      <div
        ref={stageRef}
        className={
          isScrollMode
            ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-x-clip overflow-y-clip flex flex-col justify-between p-6 md:p-10'
            : 'relative w-full min-h-[700px] flex flex-col justify-between p-6 md:p-10'
        }
      >
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block z-0" aria-hidden="true" />

        {/* Top metadata */}
        <div className="relative z-10 pointer-events-none flex flex-wrap items-center justify-between gap-3 text-xs font-mono uppercase tracking-[0.24em] text-[#8fd694]/90">
          <span>[ GALLERY · 086 ]</span>

          {isScrollMode && (
            <div className="flex items-center gap-3 px-3.5 py-1.5 rounded-full bg-[#0b1712]/85 border border-[#8fd694]/30">
              <span className="text-[#8fd694] font-bold">
                SCROLL · {String(scrollPct).padStart(2, '0')}%
              </span>
              <span className="w-20 h-[2px] bg-[#8fd694]/20 overflow-hidden rounded-full">
                <span
                  className="block h-full bg-[#8fd694]"
                  style={{ width: `${scrollPct}%` }}
                />
              </span>
              <span className="text-[#bfe3c9]">
                {activeSpecimen.id}/0{SPECIMENS.length}
              </span>
            </div>
          )}

          <span>{isScrollMode ? activeSpecimen.name : 'BIOLUMINESCENT METABALL FIELD'}</span>
        </div>

        {/* Center Display */}
        <div
          className="relative z-10 pointer-events-none flex flex-col items-center justify-center text-center my-auto px-4"
          style={
            isScrollMode && !reducedMotion
              ? { transform: `translate3d(0, ${(scrollProgress - 0.5) * -16}px, 0)` }
              : undefined
          }
        >
          <div className="rounded-3xl bg-[#0b1712]/72 backdrop-blur-xs border border-[#8fd694]/25 px-7 py-5 md:px-10 md:py-7 shadow-[0_18px_48px_rgba(6,14,10,0.65)]">
            <h2
              className="text-[clamp(2.4rem,5.8vw,4.75rem)] font-black tracking-tight text-[#e8efea] italic leading-none"
              style={{ fontVariationSettings: `'wght' 950` }}
            >
              ORGANIC <span className="text-[#8fd694] not-italic font-light tracking-[0.16em]">FLUID</span>
            </h2>
            <p className="mt-4 text-[#bfe3c9] text-[clamp(0.82rem,1.25vw,1rem)] tracking-[0.18em] max-w-xl uppercase">
              {isScrollMode
                ? `${activeSpecimen.name} • ${activeSpecimen.detail}`
                : 'Metaball iso-contours \u2022 spring tendrils \u2022 click to ripple'}
            </p>
          </div>
        </div>

        {/* Bottom Interactive Field Controls + Scroll Specimen Reel */}
        <div className="relative z-10 flex flex-col gap-3 border-t border-[#8fd694]/20 pt-4">
          {isScrollMode && (
            <div className="w-full overflow-hidden py-1" role="tablist" aria-label="Organic fluid formations">
              <div style={{ transform: `translate3d(${scrollProgress * 100}%, 0, 0)` }} className="w-full">
                <div
                  style={{ transform: `translate3d(${-scrollProgress * 100}%, 0, 0)` }}
                  className="inline-flex min-w-full w-max items-stretch gap-3.5 px-0.5"
                >
                  {SPECIMENS.map((spec, idx) => {
                    const active = idx === activeIdx;
                    return (
                      <button
                        key={spec.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setActiveIdx(idx)}
                        className={`w-[220px] sm:w-[250px] shrink-0 text-left px-4 py-2.5 rounded-xl border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8fd694] ${
                          active
                            ? 'bg-[#3c8c64]/35 border-[#8fd694] text-[#e8efea] shadow-[0_0_24px_rgba(143,214,148,0.22)]'
                            : 'bg-[#0b1712]/80 border-[#8fd694]/20 text-[#bfe3c9]/75 hover:border-[#8fd694]/60'
                        }`}
                      >
                        <div className="font-mono text-[10px] tracking-[0.25em] text-[#8fd694]">
                          SPECIMEN {spec.id}
                        </div>
                        <div className="mt-0.5 text-sm font-bold tracking-wider uppercase">
                          {spec.name}
                        </div>
                        <div className="mt-0.5 text-[11px] text-[#bfe3c9]/75">
                          {spec.detail}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setFieldMode('attract')}
                aria-pressed={fieldMode === 'attract'}
                className={`px-3 py-1.5 rounded text-xs font-mono uppercase tracking-widest border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8fd694] ${
                  fieldMode === 'attract'
                    ? 'bg-[#8fd694] text-[#0b1712] border-[#8fd694] font-bold'
                    : 'bg-[#0b1712]/70 text-[#bfe3c9] border-[#8fd694]/30 hover:border-[#8fd694]'
                }`}
              >
                Attract
              </button>
              <button
                type="button"
                onClick={() => setFieldMode('repel')}
                aria-pressed={fieldMode === 'repel'}
                className={`px-3 py-1.5 rounded text-xs font-mono uppercase tracking-widest border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8fd694] ${
                  fieldMode === 'repel'
                    ? 'bg-[#8fd694] text-[#0b1712] border-[#8fd694] font-bold'
                    : 'bg-[#0b1712]/70 text-[#bfe3c9] border-[#8fd694]/30 hover:border-[#8fd694]'
                }`}
              >
                Repel
              </button>
              <button
                type="button"
                onClick={triggerPulse}
                className="px-3 py-1.5 rounded text-xs font-mono uppercase tracking-widest border border-[#bfe3c9]/40 bg-[#0b1712]/70 text-[#e8efea] hover:border-[#bfe3c9] hover:bg-[#3c8c64]/40 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8fd694]"
              >
                Pulse Burst
              </button>
            </div>

            <span className="font-mono text-[0.72rem] text-[#8fd694]/80 tracking-widest uppercase">
              {reducedMotion ? 'STATIC CONTOUR' : '54 CELLS · ACTIVE FIELD'}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

export default COMP_086_OrganicFluidGallery;
