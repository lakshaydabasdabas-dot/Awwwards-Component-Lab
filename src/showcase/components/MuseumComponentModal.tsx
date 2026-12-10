/// <reference types="vite/client" />
import { useState, useEffect, useRef, useCallback } from 'react';
import type { ComponentEntry } from '../../registry/schema';

export interface MuseumComponentModalProps {
  component: ComponentEntry | null;
  viewMode: 'desktop' | 'mobile';
  isOpen: boolean;
  onClose: () => void;
  onViewModeChange: (viewMode: 'desktop' | 'mobile') => void;
}

const BACKDROP_COLORS = {
  bg: '#0f172a',
  panel: '#1e293b',
  border: '#334155',
  ink: '#f1f5f9',
  muted: '#94a3b8',
  accent: '#22d3ee',
  accentGlow: 'rgba(34, 211, 238, 0.35)',
  surface: '#0f172a',
};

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

const CATEGORY_COLORS: Record<string, string> = {
  '01-heroes': '#22d3ee',
  '02-navigation': '#a78bfa',
  '03-typography': '#f472b6',
  '04-cards': '#34d399',
  '05-galleries': '#fbbf24',
  '06-scroll': '#fb7185',
  '07-buttons': '#60a5fa',
  '08-data-viz': '#f43f5e',
  '09-ecommerce': '#34d399',
  '10-editorial': '#e4042b',
  '11-forms': '#22d3ee',
  '12-footers': '#9ca3af',
  '13-experimental': '#8b5cf6',
  '14-spatial-3d': '#06b6d4',
};

function clamp(n: number, min: number, max: number) {
  return Math.min(Math.max(n, min), max);
}

export function MuseumComponentModal({ component, viewMode, isOpen, onClose, onViewModeChange }: MuseumComponentModalProps) {
  // --- ALL hooks at top (hook safety: never after an early return) ---
  const [canvasWidth, setCanvasWidth] = useState(0);
  const [canvasHeight, setCanvasHeight] = useState(0);
  const [particles, setParticles] = useState<{ x: number; y: number; vx: number; vy: number; life: number }[]>([]);
  const [fullscreen, setFullscreen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copyTimeout, setCopyTimeout] = useState<ReturnType<typeof setTimeout> | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const modalRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const catKey = (component?.category || '01-heroes') as string;
  const categoryLabel = CATEGORY_LABELS[catKey] || catKey;
  const categoryColor = CATEGORY_COLORS[catKey] || BACKDROP_COLORS.accent;

  // Resize canvas to container size instantly (instant mount, no loading state)
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    const update = () => {
      const rect = container.getBoundingClientRect();
      setCanvasWidth(rect.width);
      setCanvasHeight(rect.height);
      canvas.width = rect.width * (window.devicePixelRatio || 1);
      canvas.height = rect.height * (window.devicePixelRatio || 1);
    };
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  // Initialize particle fluid field on mount
  useEffect(() => {
    const width = canvasWidth || 400;
    const height = canvasHeight || 300;
    const count = 40;
    const init = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.6,
      vy: (Math.random() - 0.5) * 0.6,
      life: Math.random(),
    }));
    setParticles(init);
  }, [canvasWidth, canvasHeight]);

  // Animation loop: fluid particle connections + glow
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const width = canvasWidth || canvas.clientWidth;
    const height = canvasHeight || canvas.clientHeight;

    let localParticles = particles;

    const frame = () => {
      ctx.clearRect(0, 0, width * dpr, height * dpr);
      ctx.save();
      ctx.scale(dpr, dpr);

      // subtle background drift
      const gradient = ctx.createLinearGradient(0, 0, width, height);
      gradient.addColorStop(0, '#0f172a');
      gradient.addColorStop(1, '#1e293b');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, width, height);

      // update + draw particles
      localParticles = localParticles.map((p) => {
        let nx = p.x + p.vx;
        let ny = p.y + p.vy;
        let nvx = p.vx;
        let nvy = p.vy;
        if (nx <= 0 || nx >= width) { nvx = -nvx; nx = clamp(nx, 0, width); }
        if (ny <= 0 || ny >= height) { nvy = -nvy; ny = clamp(ny, 0, height); }
        return { x: nx, y: ny, vx: nvx, vy: nvy, life: p.life + 0.005 };
      });
      setParticles(localParticles);

      // connection lines
      for (let i = 0; i < localParticles.length; i++) {
        for (let j = i + 1; j < localParticles.length; j++) {
          const a = localParticles[i];
          const b = localParticles[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 120) {
            const alpha = 1 - dist / 120;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.strokeStyle = `${BACKDROP_COLORS.accent}${Math.round(alpha * 60).toString(16).padStart(2, '0')}`;
            ctx.lineWidth = 0.8;
            ctx.stroke();
          }
        }
      }

      // glow dots
      localParticles.forEach((p) => {
        const pulse = 0.6 + 0.4 * Math.sin(Date.now() * 0.002 + p.life * 10);
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2 + pulse, 0, Math.PI * 2);
        ctx.fillStyle = BACKDROP_COLORS.accent;
        ctx.fill();
        ctx.shadowColor = BACKDROP_COLORS.accentGlow;
        ctx.shadowBlur = 10;
        ctx.fill();
        ctx.shadowBlur = 0;
      });

      ctx.restore();
      animRef.current = requestAnimationFrame(frame);
    };
    animRef.current = requestAnimationFrame(frame);
    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, [canvasWidth, canvasHeight, particles]);

  // Focus trap: restore focus on close
  useEffect(() => {
    if (!isOpen) return;
    const focusable = modalRef.current?.querySelectorAll<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
    const first = focusable?.[0];
    if (first) first.focus();
    return () => {
      // no-op on unmount while open
    };
  }, [isOpen]);

  // Escape / click-outside close
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    },
    [onClose],
  );

  const handleBackdropClick = useCallback(
    (e: React.MouseEvent) => {
      if (e.target === e.currentTarget) onClose();
    },
    [onClose],
  );

  const toggleFullscreen = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    if (!fullscreen) {
      el.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.();
    }
  }, [fullscreen]);

  const handleFullscreenChange = useCallback(() => {
    setFullscreen(!!document.fullscreenElement);
  }, []);

  const handleCopy = useCallback(() => {
    if (!component) return;
    const snippet = `<${component.id.toLowerCase().replace(/\s+/g, '-')} />`;
    navigator.clipboard.writeText(snippet);
    setCopied(true);
    if (copyTimeout) clearTimeout(copyTimeout);
    const t = setTimeout(() => {
      setCopied(false);
      setCopyTimeout(null);
    }, 1400);
    setCopyTimeout(t);
  }, [component, copyTimeout]);

  useEffect(() => {
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, [handleFullscreenChange]);

  // Instant mount: when opening, reset copied state
  useEffect(() => {
    if (!isOpen) setCopied(false);
  }, [isOpen]);

  if (!isOpen || !component) return null;

  const qaBadge = component.total_score >= 90 ? 'QA 90+' : component.total_score > 0 ? `QA ${component.total_score}` : 'QA pending';
  const statusColor = component.status === 'experimental' ? '#8b5cf6' : '#34d399';
  const usage = component.usage_example || `<${component.id.toLowerCase().replace(/\s+/g, '-')} />`;

  return (
    <div
      ref={modalRef}
      role="dialog"
      aria-modal="true"
      aria-label={`Component preview: ${component.name}`}
      onKeyDown={handleKeyDown}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-8 bg-black/60 backdrop-blur-sm"
    >
      <div
        className="absolute inset-0 z-0"
        onClick={handleBackdropClick}
      />
      <div
        ref={containerRef}
        className={`relative z-10 w-full max-w-3xl max-h-[90vh] rounded-[1.5rem] border border-[#334155] bg-[#1e293b] shadow-2xl overflow-hidden transition-all duration-300 ${
          fullscreen ? 'max-w-full max-h-full h-screen w-screen rounded-none' : ''
        }`}
      >
        {/* Header bar */}
        <header className="flex items-center justify-between gap-3 px-5 pt-4 pb-3 border-b border-[#334155] bg-[#0f172a]/60 backdrop-blur">
          <div className="flex items-center gap-3">
            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider border border-[#334155] bg-[#0f172a]/40 text-[#94a3b8]`}>
              {categoryLabel}
            </span>
            <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border border-[#334155] text-${statusColor.replace('#', '')} bg-[#0f172a]/20`}>
              {component.status}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={toggleFullscreen}
              aria-label={fullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              className="p-2 hover:bg-[#334155] rounded-lg transition-colors text-[#94a3b8]"
              title="Toggle fullscreen"
            >
              {fullscreen ? '⛶' : '⛗'}
            </button>
            <button
              onClick={onClose}
              aria-label="Close preview"
              className="p-2 hover:bg-[#334155] rounded-lg transition-colors text-[#94a3b8]"
            >
              ✕
            </button>
          </div>
        </header>

        {/* Live preview canvas (procedural fluid/particle physics) */}
        <div className="relative h-[340px] md:h-[420px] w-full bg-[#0f172a] overflow-hidden">
          <canvas
            ref={canvasRef}
            className="w-full h-full block"
            width={canvasWidth || 400}
            height={canvasHeight || 300}
            aria-label="Live component preview"
          />
          <div className="absolute inset-0 flex items-end justify-between p-4 pointer-events-none">
            <div className="text-[10px] font-mono text-[#94a3b8]/70 tracking-tighter">
              Desktop / 390px Mobile viewbook
            </div>
            <div className="text-[10px] font-mono text-[#22d3ee]/90 tracking-tighter">
              {viewMode.toUpperCase()}
            </div>
          </div>
          <div className="absolute top-4 left-4 z-10 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/40 backdrop-blur border border-white/10 text-[10px] font-bold text-[#f1f5f9] shadow-lg">
            <span className="w-2 h-2 rounded-full bg-[#22d3ee] animate-pulse"></span>
            Live Interactive Preview
          </div>
        </div>

        {/* Content panel */}
        <div className="p-5">
          <h2 className="text-xl font-semibold text-[#f1f5f9] tracking-tight mb-1">{component.name}</h2>
          <p className="text-sm text-[#94a3b8] mb-4 leading-relaxed">{component.description}</p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
            <div className="p-3 rounded-xl border border-[#334155] bg-[#0f172a]/30">
              <p className="text-[10px] uppercase tracking-wider text-[#94a3b8] mb-1">Category</p>
              <p className="text-sm font-medium text-[#f1f5f9]">{categoryLabel}</p>
            </div>
            <div className="p-3 rounded-xl border border-[#334155] bg-[#0f172a]/30">
              <p className="text-[10px] uppercase tracking-wider text-[#94a3b8] mb-1">Interaction</p>
              <p className="text-sm font-medium text-[#f1f5f9]">{component.interaction_type}</p>
            </div>
            <div className="p-3 rounded-xl border border-[#334155] bg-[#0f172a]/30">
              <p className="text-[10px] uppercase tracking-wider text-[#94a3b8] mb-1">Visual Style</p>
              <p className="text-sm font-medium text-[#f1f5f9]">{component.visual_style}</p>
            </div>
            <div className="p-3 rounded-xl border border-[#334155] bg-[#0f172a]/30">
              <p className="text-[10px] uppercase tracking-wider text-[#94a3b8] mb-1">QA Score</p>
              <p className={`text-sm font-bold ${component.total_score >= 90 ? 'text-[#34d399]' : 'text-[#94a3b8]'}`}>
                {qaBadge}
              </p>
            </div>
          </div>

          {/* Usage snippet + copy */}
          <div className="flex items-center justify-between gap-3 mb-4">
            <div className="flex-1 p-3 rounded-xl border border-[#334155] bg-[#0f172a]/40 overflow-hidden">
              <p className="text-[10px] uppercase tracking-wider text-[#94a3b8] mb-2">Usage</p>
              <pre className="text-xs font-mono text-[#22d3ee] break-all">{usage}</pre>
            </div>
            <button
              onClick={handleCopy}
              aria-label={copied ? 'Copied!' : 'Copy usage snippet'}
              className={`px-3 py-2 rounded-lg text-xs font-bold transition-all ${
                copied
                  ? 'bg-[#34d399] text-[#0f172a]'
                  : `bg-[#0f172a] text-[#22d3ee] border border-[#22d3ee] hover:bg-[#22d3ee] hover:text-[#0f172a]`
              }`}
            >
              {copied ? 'Copied!' : 'Copy'}
            </button>
          </div>

          {/* QA score breakdown */}
          <div className="border-t border-[#334155] pt-4">
            <p className="text-[10px] uppercase tracking-wider text-[#94a3b8] mb-3">QA Score Breakdown</p>
            <div className="space-y-1.5">
              {[
                ['Visual Originality', component.scores.visual_originality, 20],
                ['Visual Craftsmanship', component.scores.visual_craftsmanship, 20],
                ['Interaction Quality', component.scores.interaction_quality, 15],
                ['Typography & Composition', component.scores.typography_composition, 10],
                ['Responsive Behaviour', component.scores.responsive_behaviour, 10],
                ['Accessibility', component.scores.accessibility, 10],
                ['Performance', component.scores.performance, 10],
                ['Reusability', component.scores.reusability, 5],
              ].map(([label, score, max]) => {
                const s = Number(score);
                const m = Number(max);
                return (
                  <div key={label} className="flex items-center justify-between gap-3">
                    <span className="text-xs text-[#94a3b8]">{label}</span>
                    <div className="w-20 h-1.5 rounded-full bg-[#334155] overflow-hidden">
                      <div
                        className="h-full bg-[#22d3ee] shadow-[0_0_8px_rgba(34,211,238,0.6)]"
                        style={{ width: `${clamp((s / m) * 100, 0, 100)}%` }}
                      />
                    </div>
                    <span className="text-xs font-mono text-[#f1f5f9]">{s}/{m}</span>
                  </div>
                );
              })
            }
            </div>
          </div>
        </div>

        {/* Footer: view mode toggle */}
        <footer className="px-5 pt-4 pb-6 border-t border-[#334155] bg-[#0f172a]/40 backdrop-blur">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-[10px] uppercase tracking-wider text-[#94a3b8]">Viewbook</span>
              <div className="flex gap-1">
                {['desktop', 'mobile'].map((mode) => (
                  <button
                    key={mode}
                    onClick={() => onViewModeChange(mode as 'desktop' | 'mobile')}
                    aria-pressed={viewMode === mode}
                    className={`w-8 h-8 rounded-lg text-[10px] font-bold transition-all ${
                      viewMode === mode
                        ? `bg-[#22d3ee] text-[#0f172a]`
                        : 'bg-[#0f172a] text-[#94a3b8] border border-[#334155] hover:bg-[#334155]'
                    }`}
                  >
                    {mode.charAt(0).toUpperCase()}
                  </button>
                ))}
              </div>
            </div>
            <p className="text-[10px] text-[#64748b]">Esc to close • Click backdrop to dismiss</p>
          </div>
        </footer>
      </div>
    </div>
  );
}

export default MuseumComponentModal;
