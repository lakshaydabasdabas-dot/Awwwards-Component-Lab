/// <reference types="vite/client" />
import { useState, useRef, useEffect, useCallback } from 'react';
import type { ComponentEntry } from '../../registry/schema';

export interface MuseumComponentCardProps {
  component: ComponentEntry;
  viewMode: 'desktop' | 'mobile';
  onOpen: (c: ComponentEntry) => void;
}

const CATEGORY_LABELS: Record<string, string> = {
  '01-heroes': 'Heroes',
  '02-navigation': 'Navigation',
  '03-typography': 'Typography',
  '04-cards': 'Cards',
  '05-galleries': 'Galleries',
  '06-scroll': 'Scroll',
  '07-buttons': 'Buttons',
  '08-data-viz': 'Data Viz',
  '09-ecommerce': 'Ecommerce',
  '10-editorial': 'Editorial',
  '11-forms': 'Forms',
  '12-footers': 'Footers',
  '13-experimental': 'Experimental',
  '14-spatial-3d': 'Spatial & 3D',
};

const CATEGORY_COLORS: Record<string, { border: string; hover: string; accent: string }> = {
  '01-heroes': { border: '#22d3ee', hover: '#22d3ee', accent: '#38bdf8' },
  '02-navigation': { border: '#a78bfa', hover: '#a78bfa', accent: '#8b5cf6' },
  '03-typography': { border: '#f472b6', hover: '#f472b6', accent: '#f0abfc' },
  '04-cards': { border: '#34d399', hover: '#34d399', accent: '#6ee7b7' },
  '05-galleries': { border: '#fbbf24', hover: '#fbbf24', accent: '#fcd34d' },
  '06-scroll': { border: '#fb7185', hover: '#fb7185', accent: '#fdbfd1' },
  '07-buttons': { border: '#60a5fa', hover: '#60a5fa', accent: '#93c5fd' },
  '08-data-viz': { border: '#f43f5e', hover: '#f43f5e', accent: '#fca5a5' },
  '09-ecommerce': { border: '#34d399', hover: '#34d399', accent: '#6ee7b7' },
  '10-editorial': { border: '#e4042b', hover: '#e4042b', accent: '#fca5a5' },
  '11-forms': { border: '#22d3ee', hover: '#22d3ee', accent: '#67e8f9' },
  '12-footers': { border: '#9ca3af', hover: '#9ca3af', accent: '#d1d5db' },
  '13-experimental': { border: '#8b5cf6', hover: '#8b5cf6', accent: '#c4b5fd' },
  '14-spatial-3d': { border: '#06b6d4', hover: '#06b6d4', accent: '#22d3ee' },
};

export function MuseumComponentCard({ component, viewMode, onOpen }: MuseumComponentCardProps) {
  // --- ALL hooks at top (hook safety: never after an early return) ---
  const [pressed, setPressed] = useState(false);
  const [hovered, setHovered] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);

  const catKey = component.category || '01-heroes';
  const colors = CATEGORY_COLORS[catKey] || CATEGORY_COLORS['01-heroes'];
  const categoryLabel = CATEGORY_LABELS[catKey] || catKey;

  // Procedural Canvas 2D dot-grid artwork (Swiss Editorial visual world)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, width, height);

    const cols = Math.ceil(width / 22);
    const rows = Math.ceil(height / 22);
    const time = Date.now();

    ctx.fillStyle = '#fdfbf7';
    ctx.fillRect(0, 0, width, height);

    // accent dot-grid motif
    ctx.fillStyle = '#e4042b';
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = c * 22 + 11;
        const y = r * 22 + 11;
        const pulse = 0.5 + 0.5 * Math.sin((time + x * 3 + y * 2) * 0.0015);
        const size = hovered ? 4 : 1 + pulse * 2.5;
        ctx.beginPath();
        ctx.arc(x, y, size, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // thin rules framing the preview
    ctx.strokeStyle = '#1a1a1a';
    ctx.lineWidth = 1;
    ctx.strokeRect(1, 1, width - 2, height - 2);

    const frame = () => {
      const t = Date.now();
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = '#fdfbf7';
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = '#e4042b';
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = c * 22 + 11;
          const y = r * 22 + 11;
          const pulse = 0.5 + 0.5 * Math.sin((t + x * 3 + y * 2) * 0.0012);
          const size = hovered ? 4 : 1 + pulse * 2.5;
          ctx.beginPath();
          ctx.arc(x, y, size, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.strokeStyle = '#1a1a1a';
      ctx.lineWidth = 1;
      ctx.strokeRect(1, 1, width - 2, height - 2);
      animRef.current = requestAnimationFrame(frame);
    };
    animRef.current = requestAnimationFrame(frame);

    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, [hovered]);

  const handleMouseEnter = useCallback(() => setHovered(true), []);
  const handleMouseLeave = useCallback(() => setHovered(false), []);
  const handleMouseDown = useCallback(() => setPressed(true), []);
  const handleMouseUp = useCallback(() => setPressed(false), []);
  const handleClick = useCallback(() => onOpen(component), [component, onOpen]);
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onOpen(component);
      }
    },
    [component, onOpen],
  );

  const qaBadge = component.total_score >= 90 ? 'QA 90+' : component.total_score > 0 ? `QA ${component.total_score}` : 'QA pending';

  return (
    <article
      ref={canvasRef}
      role="button"
      tabIndex={0}
      aria-label={`Open ${component.name} component`}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onMouseDown={handleMouseDown}
      onMouseUp={handleMouseUp}
      className={
        'relative group cursor-pointer rounded-2xl border overflow-hidden transition-all duration-300 ' +
        (pressed
          ? `border-${colors.accent.replace('#', '')} bg-[#1a1a1a] shadow-[0_0_24px_${colors.accent}]`
          : hovered
          ? `border-${colors.border.replace('#', '')} bg-[#fafafa] shadow-md`
          : 'border-[#2a2a33] bg-[#fdfbf7] shadow-sm hover:border-[#e4042b] hover:bg-[#fafafa]')
      }
      style={{ aspectRatio: viewMode === 'mobile' ? 1 : 16 / 10, minHeight: viewMode === 'mobile' ? 220 : 260 }}
    >
      <div className="absolute inset-0 flex items-center justify-center p-4">
        <canvas className="w-full h-full block" />
      </div>
      <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-60 transition-opacity duration-300 flex items-center justify-center">
        <span className="text-[#fdfbf7] font-semibold text-sm tracking-tight uppercase opacity-80">Interact</span>
      </div>
      <footer className="absolute bottom-0 left-0 right-0 p-4 bg-[#fdfbf7]/90 backdrop-blur border-t border-[#2a2a33]">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-xs uppercase tracking-wider text-[#1a1a1a] font-medium">{categoryLabel}</p>
            <p className="text-sm font-semibold text-[#1a1a1a] leading-tight">{component.name}</p>
          </div>
          <span className={`text-[10px] font-bold tracking-tight px-2 py-1 rounded-md ${
            component.total_score >= 90
              ? 'bg-[#e4042b] text-[#fdfbf7]'
              : 'bg-[#1a1a1a] text-[#fdfbf7]'
          }`}>
            {qaBadge}
          </span>
        </div>
      </footer>
    </article>
  );
}

export default MuseumComponentCard;
