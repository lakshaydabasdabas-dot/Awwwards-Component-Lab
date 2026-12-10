// GOD-LEVEL COMPONENT - COMP-347 (COMP-154) Playful Geometric Interfaces
// Zero-prop standalone mount. Canvas 2D generative geometric particles, magnetic/repel physics,
// interactive burst mode, spring micro-interactions, prefers-reduced-motion support.

import React, { useRef, useEffect, useState, useCallback } from 'react';

interface PlayfulGeometricProps {
  className?: string;
}

type PhysicsMode = 'attract' | 'repel' | 'orbit';

// <----INSERT YOUR TYPOGRAPHY / COPY----->
const PALETTE = ['#ff5e5b', '#ffbe0b', '#3a86ff', '#06d6a0', '#fb8500'];

// <----INSERT YOUR TYPOGRAPHY / COPY----->
const COMP154PlayfulGeometricGod = ({ className }: PlayfulGeometricProps) => {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const modeRef = useRef<PhysicsMode>('attract');
  const burstFnRef = useRef<((cx?: number, cy?: number) => void) | null>(null);
  const [physicsMode, setPhysicsMode] = useState<PhysicsMode>('attract');
  const [burstCount, setBurstCount] = useState(0);
  const [error, setError] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    modeRef.current = physicsMode;
  }, [physicsMode]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const section = sectionRef.current;
    if (!canvas || !section) return;

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) {
      setError(true);
      return;
    }

    let disposed = false;
    let raf = 0;
    let width = canvas.clientWidth || 800;
    let height = canvas.clientHeight || 680;
    let mouseX = width * 0.6;
    let mouseY = height * 0.45;
    let targetMouseX = mouseX;
    let targetMouseY = mouseY;

    interface Shape {
      x: number;
      y: number;
      vx: number;
      vy: number;
      size: number;
      type: 'circle' | 'square' | 'triangle' | 'ring' | 'pill';
      color: string;
      alpha: number;
      phase: number;
      spin: number;
    }

    const shapeTypes: Shape['type'][] = ['circle', 'square', 'triangle', 'ring', 'pill'];
    const createShape = (cx?: number, cy?: number, burst = false): Shape => {
      const angle = Math.random() * Math.PI * 2;
      const speed = burst ? 2.8 + Math.random() * 4.5 : 0.6 + Math.random() * 1.4;
      return {
        x: cx ?? Math.random() * width,
        y: cy ?? Math.random() * height,
        vx: Math.cos(angle) * (reducedMotion ? 0.25 : speed),
        vy: Math.sin(angle) * (reducedMotion ? 0.25 : speed),
        size: 14 + Math.random() * 44,
        type: shapeTypes[Math.floor(Math.random() * shapeTypes.length)],
        color: PALETTE[Math.floor(Math.random() * PALETTE.length)],
        alpha: 0.4 + Math.random() * 0.45,
        phase: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.03,
      };
    };

    const shapes: Shape[] = [];
    const baseCount = reducedMotion ? 16 : 46;

    const resize = () => {
      if (!canvas || disposed) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth || 800;
      height = canvas.clientHeight || 680;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    for (let i = 0; i < baseCount; i++) {
      shapes.push(createShape());
    }

    burstFnRef.current = (cx?: number, cy?: number) => {
      const originX = cx ?? width * 0.5;
      const originY = cy ?? height * 0.5;
      for (let i = 0; i < 6; i++) {
        if (shapes.length > 72) shapes.shift();
        shapes.push(createShape(originX, originY, true));
      }
      setBurstCount((c) => c + 1);
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = section.getBoundingClientRect();
      targetMouseX = e.clientX - rect.left;
      targetMouseY = e.clientY - rect.top;
    };

    const onCanvasClick = (e: MouseEvent) => {
      const rect = section.getBoundingClientRect();
      burstFnRef.current?.(e.clientX - rect.left, e.clientY - rect.top);
    };

    window.addEventListener('resize', resize);
    section.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('click', onCanvasClick);

    const drawShape = (s: Shape) => {
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.phase);
      ctx.globalAlpha = s.alpha * (0.75 + 0.25 * Math.sin(s.phase * 2));
      ctx.fillStyle = s.color;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 2;

      const half = s.size / 2;
      switch (s.type) {
        case 'circle':
          ctx.beginPath();
          ctx.arc(0, 0, half, 0, Math.PI * 2);
          ctx.globalAlpha *= 0.35;
          ctx.fill();
          ctx.globalAlpha = s.alpha;
          ctx.stroke();
          break;
        case 'ring':
          ctx.beginPath();
          ctx.arc(0, 0, half, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(0, 0, half * 0.42, 0, Math.PI * 2);
          ctx.fill();
          break;
        case 'square':
          ctx.beginPath();
          ctx.rect(-half, -half, s.size, s.size);
          ctx.globalAlpha *= 0.28;
          ctx.fill();
          ctx.globalAlpha = s.alpha;
          ctx.stroke();
          break;
        case 'triangle':
          ctx.beginPath();
          ctx.moveTo(0, -half);
          ctx.lineTo(half, half);
          ctx.lineTo(-half, half);
          ctx.closePath();
          ctx.globalAlpha *= 0.32;
          ctx.fill();
          ctx.globalAlpha = s.alpha;
          ctx.stroke();
          break;
        case 'pill': {
          const r = half * 0.42;
          const bodyHalf = half - r;
          ctx.beginPath();
          ctx.arc(-bodyHalf, 0, r, Math.PI * 0.5, Math.PI * 1.5);
          ctx.lineTo(bodyHalf, -r);
          ctx.arc(bodyHalf, 0, r, -Math.PI * 0.5, Math.PI * 0.5);
          ctx.closePath();
          ctx.globalAlpha *= 0.3;
          ctx.fill();
          ctx.globalAlpha = s.alpha;
          ctx.stroke();
          break;
        }
      }
      ctx.restore();
    };

    const drawFrame = () => {
      ctx.clearRect(0, 0, width, height);

      // Subtle architectural dot grid
      ctx.fillStyle = 'rgba(248, 247, 242, 0.08)';
      for (let gx = 40; gx < width; gx += 72) {
        for (let gy = 40; gy < height; gy += 72) {
          ctx.fillRect(gx, gy, 1.5, 1.5);
        }
      }

      mouseX += (targetMouseX - mouseX) * 0.12;
      mouseY += (targetMouseY - mouseY) * 0.12;
      const mode = modeRef.current;

      for (const s of shapes) {
        if (!reducedMotion) {
          s.x += s.vx;
          s.y += s.vy;
          s.phase += s.spin;

          const dx = mouseX - s.x;
          const dy = mouseY - s.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 2 && dist < 240) {
            const strength = ((240 - dist) / 240) * 0.35;
            if (mode === 'attract') {
              s.vx += (dx / dist) * strength;
              s.vy += (dy / dist) * strength;
            } else if (mode === 'repel') {
              s.vx -= (dx / dist) * strength * 1.3;
              s.vy -= (dy / dist) * strength * 1.3;
            } else {
              s.vx += (-dy / dist) * strength * 0.9;
              s.vy += (dx / dist) * strength * 0.9;
            }
          }

          if (s.x < s.size * 0.5) {
            s.x = s.size * 0.5;
            s.vx = Math.abs(s.vx);
          } else if (s.x > width - s.size * 0.5) {
            s.x = width - s.size * 0.5;
            s.vx = -Math.abs(s.vx);
          }
          if (s.y < s.size * 0.5) {
            s.y = s.size * 0.5;
            s.vy = Math.abs(s.vy);
          } else if (s.y > height - s.size * 0.5) {
            s.y = height - s.size * 0.5;
            s.vy = -Math.abs(s.vy);
          }

          s.vx *= 0.985;
          s.vy *= 0.985;
          if (Math.hypot(s.vx, s.vy) < 0.25) {
            s.vx += (Math.random() - 0.5) * 0.2;
            s.vy += (Math.random() - 0.5) * 0.2;
          }
        }
      }

      // Constellation bonds
      for (let i = 0; i < shapes.length; i++) {
        for (let j = i + 1; j < shapes.length; j++) {
          const a = shapes[i];
          const b = shapes[j];
          const dist = Math.hypot(a.x - b.x, a.y - b.y);
          if (dist < 140) {
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.strokeStyle = `rgba(248, 247, 242, ${0.14 * (1 - dist / 140)})`;
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }
      }

      for (const s of shapes) {
        drawShape(s);
      }
    };

    const loop = () => {
      if (disposed) return;
      drawFrame();
      if (!reducedMotion) {
        raf = requestAnimationFrame(loop);
      }
    };

    loop();

    return () => {
      disposed = true;
      burstFnRef.current = null;
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      section.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('click', onCanvasClick);
    };
  }, [reducedMotion]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLElement>) => {
    if (e.code === 'Space') {
      e.preventDefault();
      burstFnRef.current?.();
    } else if (e.key === '1') {
      setPhysicsMode('attract');
    } else if (e.key === '2') {
      setPhysicsMode('repel');
    } else if (e.key === '3') {
      setPhysicsMode('orbit');
    }
  }, []);

  if (error) {
    return (
      <div className="w-full min-h-[680px] bg-[#0d0f1a] flex items-center justify-center text-[#f8f7f2] p-6">
        <div className="text-center">
          <h2 className="text-2xl font-bold tracking-tight mb-2">Geometric System Unavailable</h2>
          <p className="text-[#f8f7f2]/60 tracking-wide">Canvas 2D context could not be initialized.</p>
          <button
            type="button"
            onClick={() => setError(false)}
            className="mt-4 inline-block px-6 py-2 bg-[#ffbe0b] text-[#0d0f1a] text-sm font-bold uppercase tracking-widest"
          >
            Restart
          </button>
        </div>
      </div>
    );
  }

  return (
    <section
      ref={sectionRef}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      className={`relative w-full min-h-[700px] bg-[#0d0f1a] text-[#f8f7f2] overflow-hidden focus:outline-none ${className || ''}`}
      role="region"
      aria-label="Playful geometric interfaces lookbook"
    >
      <canvas ref={canvasRef} className="absolute inset-0 z-0 w-full h-full block" aria-hidden="true" />

      {/* Editorial overlay */}
      <div className="relative z-10 min-h-[700px] p-8 md:p-14 flex flex-col justify-between pointer-events-none">
        <div className="flex flex-wrap justify-between items-center gap-4">
          <div className="flex items-center gap-3">
            <span className="inline-block w-3 h-3 rounded-full bg-[#ff5e5b]" />
            <span className="text-[11px] font-mono tracking-[0.28em] uppercase text-[#f8f7f2]/80">
              Bauhaus Kinetic Field · 2D Physics
            </span>
          </div>
          <div className="flex items-center gap-3 pointer-events-auto">
            {([
              { id: 'attract', label: 'Magnetic', color: '#3a86ff' },
              { id: 'repel', label: 'Repel', color: '#ff5e5b' },
              { id: 'orbit', label: 'Orbit', color: '#06d6a0' },
            ] as const).map((item) => {
              const active = physicsMode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setPhysicsMode(item.id)}
                  className={`px-3.5 py-1.5 rounded-full text-[11px] font-mono uppercase tracking-[0.16em] border transition-all ${
                    active
                      ? 'text-[#0d0f1a] font-bold border-transparent shadow-lg'
                      : 'bg-[#0d0f1a]/70 text-[#f8f7f2]/80 border-white/20 hover:border-white/50'
                  }`}
                  style={active ? { backgroundColor: item.color } : undefined}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="my-auto py-12">
          <div className="inline-flex items-center gap-3 px-4 py-1.5 rounded-full bg-[#15192b]/85 border border-white/15 mb-6 backdrop-blur-sm">
            <span className="w-2 h-2 rotate-45 bg-[#ffbe0b]" />
            <span className="text-[10px] font-mono uppercase tracking-[0.25em] text-[#ffbe0b]">
              Interactive Vector Playground
            </span>
          </div>
          <h1
            className="text-5xl sm:text-7xl md:text-8xl font-black text-[#f8f7f2] tracking-tighter leading-[0.88] italic mb-6 drop-shadow-[0_6px_28px_rgba(13,15,26,0.9)]"
            style={{ transform: 'skewX(-6deg)' }}
          >
            PLAYFUL
            <br />
            <span className="text-[#ffbe0b]">GEOMETRY</span>
          </h1>
          <p className="text-xs sm:text-sm text-[#f8f7f2]/75 tracking-[0.26em] uppercase font-medium max-w-lg">
            Playful Geometric Interfaces · Lookbook Commerce
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-4 pointer-events-auto">
            <button
              type="button"
              onClick={() => burstFnRef.current?.()}
              className="px-6 py-3 rounded-full bg-[#ff5e5b] text-[#0d0f1a] text-xs font-black uppercase tracking-[0.2em] hover:bg-[#ff7b78] transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffbe0b]"
            >
              Burst Geometry
            </button>
            <span className="text-[11px] font-mono text-[#f8f7f2]/65 uppercase tracking-[0.18em]">
              Click anywhere or press Space · Bursts: {burstCount}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap justify-between items-end gap-6 pt-6 border-t border-white/10">
          <p className="text-xs text-[#f8f7f2]/60 tracking-widest leading-relaxed max-w-md">
            Canvas 2D generative particles · Spring pointer physics · Dynamic constellation bonds
          </p>
          <div className="flex items-center gap-2.5">
            {PALETTE.slice(0, 4).map((hex, i) => (
              <div
                key={hex}
                className="w-7 h-7 rounded-lg border border-white/25"
                style={{
                  backgroundColor: `${hex}28`,
                  borderColor: hex,
                  transform: `rotate(${i * 15}deg)`,
                }}
                aria-hidden="true"
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default COMP154PlayfulGeometricGod;
