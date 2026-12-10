import React, { useEffect, useRef, useState } from 'react';

export interface COMP134Props {
  className?: string;
  height?: string;
}

/**
 * COMP-134 — Playful Geometric Interfaces
 * World: Bauhaus Cream / Cobalt (#FFFDF7 / #2563EB)
 * Technique: Canvas 2D verlet-cloth physics, magnetic spring choreography,
 * interactive node grab & recoil, geometric nodes, connector springs, gravity toggle.
 * Mounts at frame 0. Zero required props. Mobile 390px safe. Respects reduced-motion.
 */
// <----INSERT YOUR CHART DATA----->
export function COMP_134_PlayfulGeometricInterfaces({
  className = '',
  height = 'min(90vh, 720px)',
}: COMP134Props = {}) {
  const containerRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [zeroG, setZeroG] = useState(false);
  const [ready, setReady] = useState(false);

  const simRef = useRef({
    px: 0,
    py: 0,
    tx: 0,
    ty: 0,
    hasPointer: false,
    dragging: false,
    grabbedIdx: -1,
    zeroG: false,
    impulse: 0,
    resetRequested: false,
  });

  useEffect(() => {
    simRef.current.zeroG = zeroG;
  }, [zeroG]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return undefined;

    // <----INSERT YOUR CHART DATA----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    let prefersReduced = media.matches;
    const onMotionChange = () => {
      prefersReduced = media.matches;
    };
    media.addEventListener('change', onMotionChange);

    let width = Math.max(1, container.clientWidth);
    let heightPx = Math.max(1, container.clientHeight);

    const cols = 10;
    const rows = 7;
    interface ClothNode {
      x: number;
      y: number;
      oldX: number;
      oldY: number;
      homeX: number;
      homeY: number;
      pinned: boolean;
    }
    interface Spring {
      a: number;
      b: number;
      rest: number;
      diag: boolean;
    }

    const nodes: ClothNode[] = [];
    const springs: Spring[] = [];

    const buildCloth = () => {
      nodes.length = 0;
      springs.length = 0;

      const isWide = width >= 720;
      const startX = isWide ? width * 0.34 : width * 0.09;
      const clothW = isWide ? width * 0.58 : width * 0.82;
      const startY = isWide ? Math.max(72, heightPx * 0.14) : Math.max(190, heightPx * 0.32);
      const clothH = Math.max(180, heightPx - startY - 110);

      const spacingX = clothW / (cols - 1);
      const spacingY = Math.max(28, clothH / (rows - 1));
      const diagLen = Math.hypot(spacingX, spacingY);

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const hx = startX + c * spacingX;
          const hy = startY + r * spacingY;
          nodes.push({
            x: hx,
            y: hy,
            oldX: hx - (r > 0 ? Math.sin(c * 0.7 + r) * 1.2 : 0),
            oldY: hy,
            homeX: hx,
            homeY: hy,
            pinned: r === 0,
          });
        }
      }

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const i = r * cols + c;
          if (c < cols - 1) springs.push({ a: i, b: i + 1, rest: spacingX, diag: false });
          if (r < rows - 1) springs.push({ a: i, b: i + cols, rest: spacingY, diag: false });
          if (c < cols - 1 && r < rows - 1) springs.push({ a: i, b: i + cols + 1, rest: diagLen, diag: true });
          if (c > 0 && r < rows - 1) springs.push({ a: i, b: i + cols - 1, rest: diagLen, diag: true });
        }
      }

      if (!simRef.current.hasPointer) {
        simRef.current.px = startX + clothW * 0.5;
        simRef.current.py = startY + clothH * 0.45;
        simRef.current.tx = simRef.current.px;
        simRef.current.ty = simRef.current.py;
      }
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, container.clientWidth);
      heightPx = Math.max(1, container.clientHeight);
      canvas.width = width * dpr;
      canvas.height = heightPx * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildCloth();
    };
    resize();

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(container);
    window.addEventListener('resize', resize);

    const updatePointer = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      simRef.current.tx = e.clientX - rect.left;
      simRef.current.ty = e.clientY - rect.top;
      simRef.current.hasPointer = true;
    };

    const onPointerMove = (e: PointerEvent) => {
      updatePointer(e);
    };
    const onPointerDown = (e: PointerEvent) => {
      if ((e.target as HTMLElement | null)?.closest('button')) return;
      updatePointer(e);
      simRef.current.dragging = true;
      let best = -1;
      let bestDist = 72;
      for (let i = 0; i < nodes.length; i++) {
        if (nodes[i].pinned) continue;
        const d = Math.hypot(nodes[i].x - simRef.current.tx, nodes[i].y - simRef.current.ty);
        if (d < bestDist) {
          bestDist = d;
          best = i;
        }
      }
      simRef.current.grabbedIdx = best;
    };
    const onPointerUp = () => {
      simRef.current.dragging = false;
      simRef.current.grabbedIdx = -1;
    };

    container.addEventListener('pointermove', onPointerMove);
    container.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);

    let disposed = false;
    let rafId = 0;
    const start = performance.now();

    const tick = () => {
      if (disposed) return;
      const t = prefersReduced ? 0.5 : (performance.now() - start) * 0.001;
      const s = simRef.current;

      if (s.resetRequested) {
        s.resetRequested = false;
        buildCloth();
      }

      s.px += (s.tx - s.px) * 0.22;
      s.py += (s.ty - s.py) * 0.22;

      const friction = 0.965;
      const gravity = s.zeroG ? -0.02 : 0.24;

      if (s.impulse > 0.01) {
        for (let i = 0; i < nodes.length; i++) {
          const n = nodes[i];
          if (n.pinned) continue;
          const dx = n.x - s.px;
          const dy = n.y - s.py;
          const dist = Math.hypot(dx, dy) || 1;
          n.oldX -= (dx / dist) * s.impulse * 10;
          n.oldY -= (dy / dist) * s.impulse * 10;
        }
        s.impulse = 0;
      }

      // Verlet integration
      if (!prefersReduced) {
        for (let i = 0; i < nodes.length; i++) {
          const n = nodes[i];
          if (n.pinned) continue;
          const vx = (n.x - n.oldX) * friction;
          const vy = (n.y - n.oldY) * friction + gravity;
          n.oldX = n.x;
          n.oldY = n.y;
          const breeze = Math.sin(t * 1.4 + i * 0.35) * 0.11;
          n.x += vx + breeze;
          n.y += vy;
          if (s.zeroG) {
            n.x += (n.homeX - n.x) * 0.012;
            n.y += (n.homeY - n.y) * 0.012;
          }
        }

        // Direct grab or magnetic pointer interaction
        if (s.dragging && s.grabbedIdx >= 0 && nodes[s.grabbedIdx]) {
          const gn = nodes[s.grabbedIdx];
          gn.x += (s.px - gn.x) * 0.45;
          gn.y += (s.py - gn.y) * 0.45;
        } else if (s.hasPointer) {
          const pull = s.dragging ? 0.55 : 0.22;
          for (const n of nodes) {
            if (n.pinned) continue;
            const dx = s.px - n.x;
            const dy = s.py - n.y;
            const dist = Math.hypot(dx, dy);
            if (dist > 0.5 && dist < 190) {
              const force = ((190 - dist) / 190) * pull;
              n.x += (dx / dist) * force * 1.3;
              n.y += (dy / dist) * force * 1.3;
            }
          }
        }

        // Constraint relaxation (corrected sign pulling nodes toward rest length)
        for (let it = 0; it < 5; it++) {
          for (const sp of springs) {
            const na = nodes[sp.a];
            const nb = nodes[sp.b];
            const dx = nb.x - na.x;
            const dy = nb.y - na.y;
            const dist = Math.hypot(dx, dy);
            if (dist < 0.0001) continue;
            const diff = (dist - sp.rest) / dist;
            const ox = dx * diff * 0.5;
            const oy = dy * diff * 0.5;
            if (!na.pinned) {
              na.x += ox;
              na.y += oy;
            }
            if (!nb.pinned) {
              nb.x -= ox;
              nb.y -= oy;
            }
          }
          for (const n of nodes) {
            if (n.pinned) continue;
            n.x = Math.max(12, Math.min(width - 12, n.x));
            n.y = Math.max(12, Math.min(heightPx - 12, n.y));
          }
        }
      }

      ctx.clearRect(0, 0, width, heightPx);

      // Subtle magnetic pointer halo
      if (s.hasPointer) {
        ctx.strokeStyle = s.dragging ? 'rgba(37, 99, 235, 0.35)' : 'rgba(37, 99, 235, 0.18)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(s.px, s.py, s.dragging ? 34 : 26, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Render connectors (orthogonal primary, diagonal subtle)
      ctx.lineCap = 'round';
      for (const sp of springs) {
        const na = nodes[sp.a];
        const nb = nodes[sp.b];
        const dist = Math.hypot(nb.x - na.x, nb.y - na.y);
        const strain = Math.min(1, Math.abs(dist - sp.rest) / (sp.rest * 0.6 + 1));
        ctx.lineWidth = sp.diag ? 1 : 2;
        ctx.strokeStyle = sp.diag
          ? `rgba(37, 99, 235, ${(0.14 + strain * 0.25).toFixed(2)})`
          : `rgba(37, 99, 235, ${(0.42 + strain * 0.45).toFixed(2)})`;
        ctx.beginPath();
        ctx.moveTo(na.x, na.y);
        ctx.lineTo(nb.x, nb.y);
        ctx.stroke();
      }

      // Render nodes
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const dist = Math.hypot(s.px - n.x, s.py - n.y);
        const near = Math.max(0, 1 - dist / 150);
        const pulse = Math.sin(t * 2.6 + i * 0.4) * 0.5 + 0.5;
        const radius = n.pinned ? 6.5 : 5 + pulse * 2.6 + near * 3.5;

        ctx.fillStyle = n.pinned ? '#141414' : i === s.grabbedIdx ? '#1d4ed8' : '#2563eb';
        ctx.beginPath();
        ctx.arc(n.x, n.y, radius, 0, Math.PI * 2);
        ctx.fill();

        // Bauhaus cream specular pip
        ctx.fillStyle = 'rgba(255, 253, 247, 0.72)';
        ctx.beginPath();
        ctx.arc(n.x - radius * 0.3, n.y - radius * 0.3, radius * 0.3, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!prefersReduced) {
        rafId = requestAnimationFrame(tick);
      }
    };
    tick();
    setReady(true);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      media.removeEventListener('change', onMotionChange);
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <section
      ref={containerRef}
      data-preview-ready={ready ? 'true' : 'false'}
      className={`relative w-full min-h-[680px] overflow-hidden bg-[#fffdf7] text-[#141414] border border-[#2563eb]/20 ${className}`}
      style={{ height }}
      role="region"
      aria-label="Playful geometric verlet-cloth interface"
    >
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block z-0 cursor-grab active:cursor-grabbing" />

      <div className="absolute inset-0 z-10 flex flex-col justify-between p-8 md:p-10 pointer-events-none">
        <div className="flex flex-col items-start max-w-[36ch]">
          <span className="text-xs tracking-[0.2em] uppercase text-[#2563eb]/85 font-bold mb-2">
            Geometric interfaces · verlet-cloth
          </span>
          <h2 className="text-[clamp(2.2rem,1.6rem+2vw,3.6rem)] leading-tight font-mono font-bold tracking-tighter text-[#141414] mb-3">
            Node<span style={{ color: '#2563eb' }}>.</span>Mesh
          </h2>
          <p className="text-[clamp(0.95rem,0.85rem+0.25vw,1.15rem)] leading-relaxed text-[#141414]/75 font-normal">
            A playful geometric interface: a 70-node verlet-cloth network of magnetic nodes and
            cobalt springs. Drag any node to stretch &amp; recoil.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 pointer-events-auto" role="group" aria-label="Physics controls">
            <button
              type="button"
              onClick={() => setZeroG((v) => !v)}
              aria-pressed={zeroG}
              className={`px-3.5 py-1.5 rounded-full text-xs font-mono font-bold uppercase tracking-wider border transition-colors cursor-pointer ${
                zeroG
                  ? 'bg-[#2563eb] text-[#fffdf7] border-[#2563eb]'
                  : 'bg-[#fffdf7]/80 text-[#141414] border-[#141414]/25 hover:border-[#2563eb]'
              }`}
            >
              {zeroG ? 'Zero-G: ON' : 'Gravity: ON'}
            </button>
            <button
              type="button"
              onClick={() => {
                simRef.current.impulse = 1.8;
              }}
              className="px-3.5 py-1.5 rounded-full text-xs font-mono font-bold uppercase tracking-wider border border-[#2563eb]/40 bg-[#fffdf7]/80 text-[#2563eb] hover:bg-[#2563eb] hover:text-[#fffdf7] transition-colors cursor-pointer"
            >
              Pulse wave
            </button>
            <button
              type="button"
              onClick={() => {
                simRef.current.resetRequested = true;
              }}
              className="px-3.5 py-1.5 rounded-full text-xs font-mono font-bold uppercase tracking-wider border border-[#141414]/20 bg-[#fffdf7]/80 text-[#141414]/75 hover:border-[#141414] transition-colors cursor-pointer"
            >
              Reset
            </button>
          </div>

          <div className="inline-flex items-center gap-2 rounded-full bg-[#2563eb] px-3.5 py-1.5 text-xs text-[#fffdf7] font-bold tracking-wide shadow-lg shadow-[#2563eb]/35">
            Drag &amp; recoil
          </div>
        </div>
      </div>
    </section>
  );
}

export default COMP_134_PlayfulGeometricInterfaces;
