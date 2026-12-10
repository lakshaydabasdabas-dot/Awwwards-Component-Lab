import React, { useCallback, useEffect, useState } from 'react';

/**
 * COMP-359 (COMP-189) — Cybernetic Interface: "NeuralLink"
 *
 * A HUD-style cybernetic interface with aspect-locked SVG neural topology,
 * unclipped node labels, interactive pathway diagnostics, and keyboard navigation.
 *
 * States: idle / loading / empty / error
 * Zero-prop standalone mountable.
 */
export interface COMP189Props {
  className?: string;
  status?: 'idle' | 'loading' | 'empty' | 'error';
  onAction?: (detail: Record<string, unknown>) => void;
}

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const h = () => setReduced(mq.matches);
    mq.addEventListener('change', h);
    return () => mq.removeEventListener('change', h);
  }, []);
  return reduced;
}

// <----INSERT YOUR CHART DATA----->
const NODES = [
  { id: 'n1', label: 'CORE', x: 185, y: 78, type: 'core', latency: '4.2 ms', bandwidth: '4.8 GB/s' },
  { id: 'n2', label: 'SENSOR', x: 300, y: 142, type: 'input', latency: '7.8 ms', bandwidth: '2.1 GB/s' },
  { id: 'n3', label: 'GATE', x: 85, y: 158, type: 'process', latency: '5.1 ms', bandwidth: '3.6 GB/s' },
  { id: 'n4', label: 'MEM', x: 325, y: 214, type: 'storage', latency: '2.9 ms', bandwidth: '8.4 GB/s' },
  { id: 'n5', label: 'LINK', x: 64, y: 218, type: 'output', latency: '9.4 ms', bandwidth: '1.9 GB/s' },
  { id: 'n6', label: 'SYNC', x: 332, y: 84, type: 'process', latency: '6.0 ms', bandwidth: '3.2 GB/s' },
];

// <----INSERT YOUR NAV LINKS----->
const LINKS: Array<[string, string]> = [
  ['n1', 'n2'],
  ['n1', 'n6'],
  ['n2', 'n4'],
  ['n3', 'n1'],
  ['n3', 'n5'],
  ['n4', 'n6'],
  ['n5', 'n1'],
];

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
const TELEMETRY = [
  { label: 'NEURAL LOAD', value: '64%', unit: '' },
  { label: 'SYNC RATE', value: '92', unit: 'Hz' },
  { label: 'LATENCY', value: '8', unit: 'ms' },
  { label: 'PACKETS', value: '12.4k', unit: '/s' },
];

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
export default function COMP189CyberneticInterface({
  className,
  status = 'idle',
  onAction,
}: COMP189Props) {
  const reduced = useReducedMotion();
  const [activeNode, setActiveNode] = useState<string | null>('n1');
  const [focusIdx, setFocusIdx] = useState(0);

  const handleKey = useCallback(
    (e: React.KeyboardEvent) => {
      const len = NODES.length;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        const next = (focusIdx + 1) % len;
        setFocusIdx(next);
        setActiveNode(NODES[next].id);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        const prev = (focusIdx - 1 + len) % len;
        setFocusIdx(prev);
        setActiveNode(NODES[prev].id);
      } else if (e.key === 'Enter') {
        const id = NODES[focusIdx].id;
        setActiveNode((a) => (a === id ? null : id));
        onAction?.({ type: 'node-activate', id });
      } else if (e.key === 'Escape') {
        setActiveNode(null);
        onAction?.({ type: 'node-deactivate' });
      }
    },
    [focusIdx, onAction]
  );

  const isLoading = status === 'loading';
  const isEmpty = status === 'empty';
  const isError = status === 'error';

  const selectedMeta = activeNode ? NODES.find((n) => n.id === activeNode) ?? null : null;
  const connectedCount = activeNode
    ? LINKS.filter(([a, b]) => a === activeNode || b === activeNode).length
    : 0;

  const handleStageCursorMove = (e: React.PointerEvent<HTMLElement>) => {
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    el.style.backgroundImage = `radial-gradient(540px circle at ${(nx * 100).toFixed(1)}% ${(ny * 100).toFixed(1)}%, rgba(217, 255, 63, 0.16), rgba(0, 212, 255, 0.08) 45%, transparent 75%)`;
    const rx = ((0.5 - ny) * 8).toFixed(2);
    const ry = ((nx - 0.5) * 10).toFixed(2);
    const tx = ((nx - 0.5) * 20).toFixed(1);
    const ty = ((ny - 0.5) * 16).toFixed(1);
    el.querySelectorAll<HTMLElement>(':scope > div, :scope > header, :scope > ul').forEach((child) => {
      if (getComputedStyle(child).position === 'fixed') return;
      child.style.transform = `perspective(1200px) rotateX(${rx}deg) rotateY(${ry}deg) translate3d(${tx}px, ${ty}px, 0)`;
      child.style.transition = 'transform 120ms ease-out';
    });
  };
  const handleStageCursorLeave = (e: React.PointerEvent<HTMLElement>) => {
    const el = e.currentTarget;
    el.style.backgroundImage = '';
    el.querySelectorAll<HTMLElement>(':scope > div, :scope > header, :scope > ul').forEach((child) => {
      child.style.transform = '';
      child.style.transition = 'transform 360ms ease-out';
    });
  };
  return (
    <section
      onPointerMove={handleStageCursorMove}
      onPointerLeave={handleStageCursorLeave}
      tabIndex={0}
      role="region"
      aria-label="Cybernetic neural interface HUD"
      aria-live="polite"
      onKeyDown={handleKey}
      className={`
        relative w-full min-h-[680px] rounded-2xl border border-[#00f3ff]/30
        bg-[#050508] text-[#00f3ff] shadow-[0_0_40px_rgba(0,243,255,0.12)]
        overflow-hidden focus:outline-none
        ${className ?? ''}
      `}
    >
      {/* Corner brackets */}
      <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
        <div className="absolute top-0 left-0 w-16 h-16 border-t-2 border-l-2 border-[#00f3ff]/45" />
        <div className="absolute top-0 right-0 w-16 h-16 border-t-2 border-r-2 border-[#00f3ff]/45" />
        <div className="absolute bottom-0 left-0 w-16 h-16 border-b-2 border-l-2 border-[#00f3ff]/45" />
        <div className="absolute bottom-0 right-0 w-16 h-16 border-b-2 border-r-2 border-[#00f3ff]/45" />
      </div>

      <div className="relative z-10 p-6 md:p-10 flex flex-col gap-6">
        <header className="flex justify-between items-start gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-[#00f3ff]/75 font-mono mb-1">
              NEURAL INTERFACE v1.9
            </p>
            <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-[#e0fbff]">CYBERNETIC HUD</h2>
          </div>
          <div className="flex items-center gap-2 px-3 py-1.5 rounded border border-[#00f3ff]/40 bg-[#00f3ff]/8">
            <span
              className={`w-2 h-2 rounded-full bg-[#00f3ff] ${reduced ? '' : 'animate-pulse'}`}
              aria-hidden="true"
            />
            <span className="text-[10px] uppercase tracking-wider font-bold">ONLINE</span>
          </div>
        </header>

        {/* Telemetry row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {TELEMETRY.map((t) => (
            <div key={t.label} className="p-4 rounded-lg border border-[#00f3ff]/20 bg-[#0a1016]/80">
              <p className="text-[10px] uppercase tracking-widest text-[#67e8f9]/70 font-mono mb-1">{t.label}</p>
              <p className="text-xl font-mono font-bold text-[#e0fbff]">
                {t.value}
                <span className="text-xs text-[#00f3ff]/70 ml-0.5">{t.unit}</span>
              </p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
          {/* Network visualization with proper aspect ratio & unclipped labels */}
          <div className="lg:col-span-2 relative border border-[#00f3ff]/25 rounded-xl bg-[#070b10] p-5 flex flex-col justify-between">
            <svg
              className="w-full h-[300px]"
              viewBox="0 0 420 260"
              preserveAspectRatio="xMidYMid meet"
              role="img"
              aria-label="Neural mesh node diagram"
            >
              <defs>
                <marker id="hud-arrow" markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto">
                  <path d="M0,0 L0,6 L6,3 z" fill="#00f3ff" />
                </marker>
                <filter id="hud-glow" x="-40%" y="-40%" width="180%" height="180%">
                  <feGaussianBlur stdDeviation="2.5" result="coloredBlur" />
                  <feMerge>
                    <feMergeNode in="coloredBlur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {/* Subtle grid */}
              <g stroke="#00f3ff" strokeOpacity="0.06" strokeWidth="1">
                <line x1="0" y1="65" x2="420" y2="65" />
                <line x1="0" y1="130" x2="420" y2="130" />
                <line x1="0" y1="195" x2="420" y2="195" />
                <line x1="105" y1="0" x2="105" y2="260" />
                <line x1="210" y1="0" x2="210" y2="260" />
                <line x1="315" y1="0" x2="315" y2="260" />
              </g>

              {LINKS.map(([a, b], i) => {
                const na = NODES.find((n) => n.id === a)!;
                const nb = NODES.find((n) => n.id === b)!;
                const active = activeNode === a || activeNode === b;
                return (
                  <line
                    key={i}
                    x1={na.x}
                    y1={na.y}
                    x2={nb.x}
                    y2={nb.y}
                    stroke="#00f3ff"
                    strokeOpacity={active ? 0.92 : 0.25}
                    strokeWidth={active ? 2.2 : 1.2}
                    markerEnd="url(#hud-arrow)"
                    style={{
                      filter: active ? 'url(#hud-glow)' : 'none',
                      transition: reduced ? 'none' : 'all 0.25s ease',
                    }}
                  />
                );
              })}

              {NODES.map((node, idx) => {
                const active = activeNode === node.id;
                const focused = focusIdx === idx;
                return (
                  <g
                    key={node.id}
                    role="button"
                    tabIndex={0}
                    aria-label={`Activate ${node.label} node`}
                    onClick={() => {
                      setFocusIdx(idx);
                      setActiveNode((a) => (a === node.id ? null : node.id));
                      onAction?.({ type: 'node-activate', id: node.id });
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setFocusIdx(idx);
                        setActiveNode((a) => (a === node.id ? null : node.id));
                        onAction?.({ type: 'node-activate', id: node.id });
                      }
                    }}
                    className="cursor-pointer focus:outline-none"
                  >
                    {(active || focused) && (
                      <circle
                        cx={node.x}
                        cy={node.y}
                        r={16}
                        fill="none"
                        stroke="#00f3ff"
                        strokeWidth="1.2"
                        strokeOpacity={0.55}
                      />
                    )}
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r={active ? 10 : 7.5}
                      fill={active ? '#00f3ff' : '#0b3b44'}
                      stroke="#00f3ff"
                      strokeWidth="1.8"
                      style={{
                        filter: active ? 'url(#hud-glow)' : 'none',
                        transition: reduced ? 'none' : 'all 0.25s ease',
                      }}
                    />
                    <text
                      x={node.x + 14}
                      y={node.y - 11}
                      fill={active ? '#e0fbff' : '#67e8f9'}
                      fontSize="12"
                      fontFamily="monospace"
                      fontWeight="bold"
                      letterSpacing="1.2"
                      pointerEvents="none"
                    >
                      {node.label}
                    </text>
                  </g>
                );
              })}
            </svg>
            <p className="mt-2 text-[10px] uppercase tracking-widest text-[#67e8f9]/70 font-mono">
              Click any node or use Arrow keys to inspect neural pathways
            </p>
          </div>

          {/* Detail panel */}
          <div className="border border-[#00f3ff]/25 rounded-xl bg-[#070b10] p-6 flex flex-col justify-between">
            <div>
              <p className="text-[11px] uppercase tracking-widest text-[#67e8f9]/75 font-mono mb-4">
                NODE STATUS
              </p>
              {selectedMeta ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xl font-bold font-mono text-[#e0fbff]">{selectedMeta.label}</h3>
                    <span className="text-[10px] font-mono uppercase px-2 py-0.5 border border-[#00f3ff]/40 text-[#00f3ff]">
                      {selectedMeta.type}
                    </span>
                  </div>
                  <p className="text-xs text-[#a5f3fc]/80 leading-relaxed">
                    Neural pathway active. Signal integrity nominal across {connectedCount} linked route
                    {connectedCount === 1 ? '' : 's'}.
                  </p>
                  <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[#00f3ff]/15 font-mono">
                    <div>
                      <p className="text-[10px] text-[#67e8f9]/60">LATENCY</p>
                      <p className="text-sm font-bold text-[#e0fbff]">{selectedMeta.latency}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-[#67e8f9]/60">THROUGHPUT</p>
                      <p className="text-sm font-bold text-[#e0fbff]">{selectedMeta.bandwidth}</p>
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-[10px] font-mono text-[#67e8f9]/70 mb-1">
                      <span>SIGNAL LOCK</span>
                      <span>94%</span>
                    </div>
                    <div className="h-1.5 w-full bg-[#00f3ff]/15 rounded-full overflow-hidden">
                      <div className="h-full bg-[#00f3ff] w-[94%]" />
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-[#67e8f9]/70 italic">Select a node to inspect live pathway telemetry.</p>
              )}
            </div>

            <div className="pt-4 mt-6 border-t border-[#00f3ff]/15 flex flex-wrap gap-1.5">
              {NODES.map((n, idx) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => {
                    setFocusIdx(idx);
                    setActiveNode(n.id);
                    onAction?.({ type: 'node-activate', id: n.id });
                  }}
                  className={`px-2.5 py-1 text-[10px] font-mono border transition-colors ${
                    activeNode === n.id
                      ? 'border-[#00f3ff] bg-[#00f3ff] text-[#050508] font-bold'
                      : 'border-[#00f3ff]/25 text-[#67e8f9]/80 hover:border-[#00f3ff]/60'
                  }`}
                >
                  {n.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#050508]/90 backdrop-blur-sm text-[#00f3ff]">
          <div className="w-10 h-10 border-4 border-[#00f3ff] border-t-transparent rounded-full animate-[spin_1s_linear_infinite] mb-3" />
          <p className="text-xs uppercase tracking-widest font-mono">Initializing neural link…</p>
        </div>
      ) : isEmpty ? (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#050508]/90 text-center px-6">
          <p className="text-[#00f3ff]/70 text-sm font-mono">No neural data detected.</p>
        </div>
      ) : isError ? (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#050508]/90 text-center px-6 text-[#ff006e]">
          <p className="text-sm font-bold mb-3">Link failure</p>
          <button
            type="button"
            onClick={() => onAction?.({ type: 'retry' })}
            className="px-4 py-2 border border-[#ff006e] text-[#ff006e] text-xs font-mono uppercase tracking-wider hover:bg-[#ff006e] hover:text-[#050508] transition-colors"
          >
            Re-establish link
          </button>
        </div>
      ) : null}
    </section>
  );
}

COMP189CyberneticInterface.displayName = 'COMP189CyberneticInterface';
