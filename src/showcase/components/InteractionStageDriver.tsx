import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { InteractionMode } from '../../registry/schema';
import { InteractionModeContext } from '../../lib/interaction/modeContext';

interface InteractionStageDriverProps {
  mode: InteractionMode;
  category?: string;
  children: React.ReactNode;
}

/**
 * Isolates live interaction input to `cursor` or `scroll`:
 * - `scroll`: blocks passive cursor drift so scroll choreography stays pure.
 * - `cursor`: renders a live 60fps Canvas2D velocity wake, magnetic reticle,
 *   dynamic radial spotlight, and click shockwaves (with toggleable Cursor FX).
 */
export function InteractionStageDriver({ mode, children }: InteractionStageDriverProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const fxCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [cursorFxEnabled, setCursorFxEnabled] = useState(true);

  useLayoutEffect(() => {
    if (mode !== 'scroll') return undefined;

    const guardMove = (e: Event) => {
      const target = e.target as Element | null;
      if (target?.closest?.('[data-interaction-stage="true"]')) {
        e.stopImmediatePropagation();
      }
    };

    window.addEventListener('pointermove', guardMove, true);
    window.addEventListener('mousemove', guardMove, true);
    return () => {
      window.removeEventListener('pointermove', guardMove, true);
      window.removeEventListener('mousemove', guardMove, true);
    };
  }, [mode]);

  useEffect(() => {
    if (mode !== 'cursor' || !cursorFxEnabled) return undefined;
    const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return undefined;

    const stage = stageRef.current;
    const canvas = fxCanvasRef.current;
    if (!stage || !canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let disposed = false;
    let rafId = 0;
    let width = Math.max(1, stage.clientWidth);
    let height = Math.max(1, stage.clientHeight);
    let ptrX = width * 0.5;
    let ptrY = height * 0.45;
    let smoothX = ptrX;
    let smoothY = ptrY;
    let active = false;

    const sparks: Array<{ x: number; y: number; vx: number; vy: number; r: number; life: number; maxLife: number }> = [];
    const ripples: Array<{ x: number; y: number; r: number; alpha: number }> = [];

    const syncSize = () => {
      if (disposed) return;
      width = Math.max(1, stage.clientWidth);
      height = Math.max(1, stage.clientHeight);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    syncSize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(syncSize) : null;
    ro?.observe(stage);

    const onMove = (e: PointerEvent) => {
      const rect = stage.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = e.clientX - rect.left;
      const ny = e.clientY - rect.top;
      const vx = nx - ptrX;
      const vy = ny - ptrY;
      ptrX = nx;
      ptrY = ny;
      active = true;
      const speed = Math.hypot(vx, vy);
      const spawnCount = Math.min(4, Math.max(1, Math.floor(speed / 12)));
      if (speed > 2) {
        for (let i = 0; i < spawnCount; i++) {
          sparks.push({
            x: nx + (Math.random() - 0.5) * 10,
            y: ny + (Math.random() - 0.5) * 10,
            vx: vx * 0.14 + (Math.random() - 0.5) * 1.4,
            vy: vy * 0.14 + (Math.random() - 0.5) * 1.4,
            r: 1.8 + Math.random() * 2.6,
            life: 0,
            maxLife: 20 + Math.random() * 14,
          });
        }
        if (sparks.length > 72) sparks.splice(0, sparks.length - 72);
      }
    };

    const onDown = (e: PointerEvent) => {
      const rect = stage.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      ripples.push({ x: e.clientX - rect.left, y: e.clientY - rect.top, r: 8, alpha: 0.9 });
      if (ripples.length > 8) ripples.shift();
    };

    const onLeave = () => {
      active = false;
    };

    stage.addEventListener('pointermove', onMove, { passive: true });
    stage.addEventListener('pointerdown', onDown, { passive: true });
    stage.addEventListener('pointerleave', onLeave);

    const draw = () => {
      if (disposed) return;
      rafId = requestAnimationFrame(draw);
      ctx.clearRect(0, 0, width, height);

      if (!active) {
        ptrX = width * (0.52 + Math.sin(performance.now() * 0.0012) * 0.14);
        ptrY = height * (0.46 + Math.cos(performance.now() * 0.001) * 0.12);
      }
      const prevX = smoothX;
      const prevY = smoothY;
      smoothX += (ptrX - smoothX) * 0.24;
      smoothY += (ptrY - smoothY) * 0.24;
      const vel = Math.hypot(smoothX - prevX, smoothY - prevY);

      // Ambient kinetic radial aura following cursor
      const grad = ctx.createRadialGradient(smoothX, smoothY, 4, smoothX, smoothY, 170 + vel * 2.5);
      grad.addColorStop(0, 'rgba(217, 255, 63, 0.18)');
      grad.addColorStop(0.45, 'rgba(0, 212, 255, 0.09)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(smoothX, smoothY, 170 + vel * 2.5, 0, Math.PI * 2);
      ctx.fill();

      // Particle velocity trail
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.x += s.vx;
        s.y += s.vy;
        s.vx *= 0.94;
        s.vy *= 0.94;
        s.life += 1;
        const alpha = Math.max(0, 1 - s.life / s.maxLife);
        if (alpha <= 0) {
          sparks.splice(i, 1);
          continue;
        }
        ctx.fillStyle = `rgba(217, 255, 63, ${alpha * 0.72})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r * alpha, 0, Math.PI * 2);
        ctx.fill();
      }

      // Click shockwave ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.r += 7;
        rp.alpha *= 0.91;
        if (rp.alpha < 0.03) {
          ripples.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = `rgba(217, 255, 63, ${rp.alpha})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Precision outer magnetic ring + crosshair
      if (active) {
        const ringR = Math.min(36, 15 + vel * 0.45);
        ctx.strokeStyle = 'rgba(217, 255, 63, 0.75)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(smoothX, smoothY, ringR, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = 'rgba(0, 212, 255, 0.9)';
        ctx.beginPath();
        ctx.arc(ptrX, ptrY, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    };
    rafId = requestAnimationFrame(draw);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      stage.removeEventListener('pointermove', onMove);
      stage.removeEventListener('pointerdown', onDown);
      stage.removeEventListener('pointerleave', onLeave);
    };
  }, [mode, cursorFxEnabled]);

  return (
    <InteractionModeContext.Provider value={mode}>
      <div
        ref={stageRef}
        data-interaction-stage="true"
        data-interaction-mode={mode}
        className="relative w-full min-h-[calc(100vh-5.5rem)] overflow-x-clip"
      >
        {children}

        {mode === 'cursor' && cursorFxEnabled && (
          <canvas
            ref={fxCanvasRef}
            data-testid="cursor-fx-canvas"
            className="pointer-events-none absolute inset-0 z-[78] w-full h-full block"
            aria-hidden="true"
          />
        )}

        <div className="absolute bottom-3 left-4 z-[85] hidden sm:flex items-center gap-2 rounded-full bg-black/80 backdrop-blur-md border border-white/15 px-3 py-1 text-[10px] font-mono tracking-widest uppercase text-[#e5e7eb]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#d9ff3f]" />
          {mode === 'scroll' ? (
            <span className="pointer-events-none">Scroll Specialist · Native scroll</span>
          ) : (
            <button
              type="button"
              onClick={() => setCursorFxEnabled((v) => !v)}
              data-testid="cursor-fx-toggle"
              className="flex items-center gap-1.5 hover:text-[#d9ff3f] transition-colors"
              title="Toggle live stage cursor kinetic aura"
            >
              <span>Cursor Mode · {cursorFxEnabled ? 'FX Amplified' : 'Component Only'}</span>
            </button>
          )}
        </div>
      </div>
    </InteractionModeContext.Provider>
  );
}