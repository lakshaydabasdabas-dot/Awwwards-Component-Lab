import React, { useRef, useEffect, useState } from 'react';

/**
 * COMP-179-ExperimentalNavFooter
 * Tier-2 Creative Technologist • sub_6_w6 • Form Matrix & Step Flow Builder
 *
 * Experimental navigation footer. Editorial Bone/Burgundy studio world
 * (#F6F1E7 / #8B2635). Canvas 2D magnetic spring nav nodes staged in a
 * dedicated unobstructed field between the masthead and footer bar, with
 * spring physics, click selection, and full ARIA keyboard navigation.
 * Mounts interactive at frame 0 — zero WebGL, zero external assets.
 *
 * Palette:
 *   bg:      #F6F1E7 (Editorial Bone)
 *   ink:     #1A1715
 *   accent:  #8B2635 (Burgundy)
 */

interface COMP179Props {
  className?: string;
  headline?: string;
  deck?: string;
  reducedMotion?: boolean;
}

interface NavNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetX: number;
  targetY: number;
  label: string;
  radius: number;
  active: boolean;
}

// <----INSERT YOUR NAV LINKS----->
const NAV_ITEMS = ['Studio', 'Archive', 'Contact', 'Specimen', 'Lab', 'Press'] as const;

// <----INSERT YOUR FOOTER CONTENT----->
export function COMP179ExperimentalNavFooter({
  className = '',
  headline = 'Experimental Navigation',
  deck = 'Magnetic spring nav nodes that spring toward cursor',
  reducedMotion = false,
}: COMP179Props): React.ReactElement | null {
  const footerRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);
  const pulseRef = useRef<number>(0);

  const [selectedNode, setSelectedNode] = useState<string>('Studio');
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);
  const selectedRef = useRef(selectedNode);
  selectedRef.current = selectedNode;

  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const reduced = reducedMotion || prefersReduced;

  useEffect(() => {
    const canvas = canvasRef.current;
    const footer = footerRef.current;
    const stage = stageRef.current;
    if (!canvas || !footer || !stage || typeof window === 'undefined') return undefined;

    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let disposed = false;
    let width = 0;
    let height = 0;
    const mouse = { x: -1000, y: -1000, down: false };

    const nodes: NavNode[] = NAV_ITEMS.map((label) => ({
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      targetX: 0,
      targetY: 0,
      label,
      radius: 26,
      active: false,
    }));

    const layoutNodes = () => {
      const footerRect = footer.getBoundingClientRect();
      const stageRect = stage.getBoundingClientRect();
      const stageTop = stageRect.top - footerRect.top;
      const stageH = Math.max(160, stageRect.height);
      const compact = width < 640;

      nodes.forEach((node, i) => {
        if (compact) {
          const col = i % 3;
          const row = Math.floor(i / 3);
          node.targetX = width * (0.22 + col * 0.28);
          node.targetY = stageTop + stageH * (row === 0 ? 0.34 : 0.72);
          node.radius = 21;
        } else {
          const frac = (i + 0.75) / (nodes.length + 0.5);
          const arcOffset = Math.sin((i / (nodes.length - 1)) * Math.PI) * -18;
          node.targetX = width * (0.08 + frac * 0.84);
          node.targetY = stageTop + stageH * 0.54 + arcOffset;
          node.radius = 27;
        }
        if (node.x === 0 && node.y === 0) {
          node.x = node.targetX;
          node.y = node.targetY;
        }
      });
    };

    const resize = () => {
      if (disposed) return;
      const rect = footer.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      layoutNodes();
    };

    resize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(footer);
    ro?.observe(stage);
    window.addEventListener('resize', resize);

    const handleMove = (event: PointerEvent) => {
      const rect = footer.getBoundingClientRect();
      mouse.x = event.clientX - rect.left;
      mouse.y = event.clientY - rect.top;
    };
    const handleLeave = () => {
      mouse.x = -1000;
      mouse.y = -1000;
      mouse.down = false;
    };
    const handleDown = (event: PointerEvent) => {
      const rect = footer.getBoundingClientRect();
      const cx = event.clientX - rect.left;
      const cy = event.clientY - rect.top;
      mouse.x = cx;
      mouse.y = cy;
      mouse.down = true;
      for (const n of nodes) {
        if (Math.hypot(n.x - cx, n.y - cy) <= n.radius * 1.45) {
          setSelectedNode(n.label);
          n.vy -= 5;
          break;
        }
      }
    };
    const handleUp = () => {
      mouse.down = false;
    };

    footer.addEventListener('pointermove', handleMove);
    footer.addEventListener('pointerleave', handleLeave);
    canvas.addEventListener('pointerdown', handleDown);
    window.addEventListener('pointerup', handleUp);

    let time = 0;
    const animate = () => {
      if (disposed) return;
      if (!reduced) time += 0.02;
      if (pulseRef.current > 0) {
        for (const n of nodes) {
          n.vy += (Math.random() - 0.5) * 6;
          n.vx += (Math.random() - 0.5) * 6;
        }
        pulseRef.current = 0;
      }

      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = '#f6f1e7';
      ctx.fillRect(0, 0, width, height);

      // Subtle editorial hairline guide across the stage
      if (nodes.length > 1) {
        ctx.strokeStyle = 'rgba(139, 38, 53, 0.16)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        nodes.forEach((n, idx) => {
          if (idx === 0) ctx.moveTo(n.x, n.y);
          else ctx.lineTo(n.x, n.y);
        });
        ctx.stroke();
      }

      for (let i = 0; i < nodes.length; i++) {
        const node = nodes[i];
        const dx = mouse.x >= 0 ? mouse.x - node.x : 0;
        const dy = mouse.y >= 0 ? mouse.y - node.y : 0;
        const dist = mouse.x >= 0 ? Math.hypot(dx, dy) : 9999;
        const magnetic = Math.max(0, 200 - dist) / 200;

        if (!reduced) {
          const idleY = Math.sin(time + i * 0.8) * 5;
          node.vx += (node.targetX - node.x) * 0.12 + dx * magnetic * 0.085;
          node.vy += (node.targetY + idleY - node.y) * 0.12 + dy * magnetic * 0.085;
          node.vx *= 0.82;
          node.vy *= 0.82;
          node.x += node.vx;
          node.y += node.vy;
        } else {
          node.x = node.targetX;
          node.y = node.targetY;
        }

        node.active = dist < 72 || selectedRef.current === node.label;
        const isSelected = selectedRef.current === node.label;
        const r = node.radius * (node.active ? 1.14 : 1);

        // Soft outer ring (layered fill, zero per-frame gradient allocation)
        ctx.beginPath();
        ctx.arc(node.x, node.y, r * 1.48, 0, Math.PI * 2);
        ctx.fillStyle = isSelected ? 'rgba(139, 38, 53, 0.2)' : 'rgba(139, 38, 53, 0.1)';
        ctx.fill();

        if (node.active) {
          ctx.beginPath();
          ctx.arc(node.x, node.y, r * 1.65, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(139, 38, 53, 0.45)';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }

        // Main Burgundy node disc
        ctx.beginPath();
        ctx.arc(node.x, node.y, r, 0, Math.PI * 2);
        ctx.fillStyle = isSelected ? '#6d1a27' : '#8b2635';
        ctx.fill();

        // Editorial Bone core
        ctx.beginPath();
        ctx.arc(node.x, node.y, r * 0.34, 0, Math.PI * 2);
        ctx.fillStyle = '#f6f1e7';
        ctx.fill();

        // Crisp node label cleanly above node
        ctx.fillStyle = isSelected ? '#8b2635' : '#1a1715';
        ctx.font = '700 11px ui-monospace, SFMono-Regular, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText(node.label.toUpperCase(), node.x, node.y - r - 12);
      }

      if (!reduced) {
        rafRef.current = requestAnimationFrame(animate);
      }
    };

    animate();

    return () => {
      disposed = true;
      ro?.disconnect();
      footer.removeEventListener('pointermove', handleMove);
      footer.removeEventListener('pointerleave', handleLeave);
      canvas.removeEventListener('pointerdown', handleDown);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('resize', resize);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [reduced]);

  return (
    <footer
      ref={footerRef}
      className={`
        relative w-full min-h-[760px] flex flex-col justify-between overflow-hidden bg-[#f6f1e7] text-[#1a1715]
        ${className}
      `}
      aria-label="Footer — experimental navigation"
    >
      {/* Canvas 2D magnetic nav */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full block z-0 pointer-events-auto"
        aria-hidden="true"
        style={{ touchAction: 'none' }}
      />

      {/* Overlay content — three clear bands so canvas nodes never collide with text */}
      <div className="relative z-10 pointer-events-none flex-1 flex flex-col justify-between w-full mx-auto max-w-[1380px] px-6 py-14 md:px-10 md:py-16 lg:px-14">
        {/* Band 1: Header + Interactive Card */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          <div className="pointer-events-auto lg:col-span-7 min-w-0">
            <span className="inline-block rounded-sm bg-[#8b2635] px-4 py-1.5 text-[#f6f1e7] text-xs font-bold tracking-[0.16em] uppercase mb-4 border border-[#1a1715]">
              Category 12 • Footers
            </span>
            <h2 className="text-[clamp(2.25rem,5.2vw,4.5rem)] font-black tracking-[-0.035em] leading-[0.88] mb-4 italic text-[#1a1715]">
              {headline}
            </h2>
            <p className="text-[clamp(1rem,1.4vw,1.2rem)] leading-relaxed text-[#1a1715]/85 max-w-[44ch]">
              {deck}
            </p>
            <div className="mt-6 h-[3px] w-32 bg-[#8b2635] rounded-sm" aria-hidden="true" />
          </div>

          <div className="pointer-events-auto lg:col-span-5 min-w-0">
            <div className="rounded-sm border border-[#1a1715]/25 bg-[#f6f1e7]/92 p-7 backdrop-blur-md shadow-[0_20px_50px_-14px_rgba(139,38,53,0.18)]">
              <div className="flex items-center justify-between gap-2 mb-2">
                <h3 className="text-lg font-bold tracking-tight uppercase text-[#1a1715]">
                  Nav Nodes
                </h3>
                <span className="text-xs font-mono font-bold uppercase text-[#8b2635]">
                  Active: {selectedNode}
                </span>
              </div>
              <p className="text-[#1a1715]/80 leading-relaxed text-sm mb-5">
                Move across the stage below to attract the Burgundy spring nodes,
                or select a destination via keyboard below.
              </p>
              <div className="flex gap-3 flex-wrap">
                <button
                  type="button"
                  onClick={() => setDrawerOpen((v) => !v)}
                  aria-expanded={drawerOpen}
                  className="inline-flex items-center gap-2 rounded bg-[#1a1715] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-[#f6f1e7] transition-colors hover:bg-[#8b2635] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8b2635]"
                >
                  {drawerOpen ? 'Hide Index' : 'Open Nav'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    pulseRef.current = 1;
                  }}
                  className="inline-flex items-center gap-2 rounded border border-[#1a1715] bg-transparent px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-[#1a1715] transition-colors hover:bg-[#1a1715] hover:text-[#f6f1e7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1a1715]"
                >
                  Pulse Nodes
                </button>
              </div>
              {drawerOpen && (
                <div className="mt-4 pt-3 border-t border-[#1a1715]/15 flex flex-wrap gap-2">
                  {NAV_ITEMS.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setSelectedNode(item)}
                      className={[
                        'px-2.5 py-1 rounded text-[11px] font-mono font-bold uppercase transition-colors',
                        selectedNode === item
                          ? 'bg-[#8b2635] text-[#f6f1e7]'
                          : 'bg-[#ebe3d3] text-[#1a1715] hover:bg-[#8b2635]/20',
                      ].join(' ')}
                    >
                      {item}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Band 2: Unobstructed interactive magnetic spring node stage */}
        <div
          ref={stageRef}
          className="w-full min-h-[220px] sm:min-h-[250px] my-4 pointer-events-none"
          aria-hidden="true"
        />

        {/* Band 3: Bottom divider + ARIA keyboard nav synced with canvas nodes */}
        <div className="pointer-events-auto border-t border-[#1a1715]/25 pt-7 flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="text-sm text-[#1a1715]/80 leading-relaxed max-w-[45ch]">
            © 2026 Editorial Bone Studio. Experimental navigation systems.
          </div>
          <nav className="flex flex-wrap gap-5 text-sm font-semibold" aria-label="Magnetic node destinations">
            {NAV_ITEMS.map((label) => (
              <a
                key={label}
                href={`#${label.toLowerCase()}`}
                onClick={(e) => {
                  e.preventDefault();
                  setSelectedNode(label);
                }}
                aria-current={selectedNode === label ? 'page' : undefined}
                className={[
                  'transition-colors focus-visible:outline-none focus-visible:underline focus-visible:underline-offset-4',
                  selectedNode === label
                    ? 'text-[#8b2635] underline underline-offset-4'
                    : 'text-[#1a1715]/80 hover:text-[#8b2635]',
                ].join(' ')}
              >
                {label}
              </a>
            ))}
          </nav>
        </div>
      </div>

      {reduced && (
        <div className="absolute bottom-4 right-4 z-20 text-xs text-[#1a1715] bg-[#f6f1e7]/90 px-3 py-1.5 rounded border border-[#8b2635]/30">
          Reduced motion active
        </div>
      )}
    </footer>
  );
}

export default COMP179ExperimentalNavFooter;
