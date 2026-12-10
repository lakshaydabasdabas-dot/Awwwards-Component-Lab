import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

/**
 * COMP-191 — Architectural Interface: "BlueprintAxis"
 *
 * An architectural blueprint-inspired interface: isometric grid, drafting
 * ruler overlays, layer stack, and interactive SVG section schematics.
 * Keyboard navigates layers; respects prefers-reduced-motion.
 *
 * States: idle / loading / empty / error  |  Keyboard support  |  Responsive
 * |  prefers-reduced-motion
 */
export interface COMP191Props {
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

type ViewMode = 'PLAN' | 'SECTION' | 'ELEVATION';

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
const LAYERS = [
  {
    id: 'foundation',
    code: 'L-01',
    label: 'FOUNDATION',
    desc: 'Load-bearing caisson & raft footing',
    elevation: 'EL -4.20m',
    load: '2,840 kN/m²',
    material: 'Reinforced C40/50 Concrete',
  },
  {
    id: 'frame',
    code: 'L-02',
    label: 'FRAME',
    desc: 'Primary structural diagrid skeleton',
    elevation: 'EL +12.40m',
    load: '1,420 kN/m²',
    material: 'ASTM A992 Structural Steel',
  },
  {
    id: 'skin',
    code: 'L-03',
    label: 'SKIN',
    desc: 'Double-skin curtain wall & louver facade',
    elevation: 'EL +18.00m',
    load: '310 kN/m²',
    material: 'Low-E Laminated Glazing + Anodized Al',
  },
  {
    id: 'services',
    code: 'L-04',
    label: 'SERVICES',
    desc: 'MEP core risers & plenum distribution',
    elevation: 'EL +9.60m',
    load: '185 kN/m²',
    material: 'Insulated Copper + Galvanized Ductwork',
  },
  {
    id: 'interior',
    code: 'L-05',
    label: 'INTERIOR',
    desc: 'Acoustic baffle & modular partition fit-out',
    elevation: 'EL +3.80m',
    load: '95 kN/m²',
    material: 'Micro-perforated Timber + Terrazzo',
  },
];

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
export default function COMP191ArchitecturalInterface({
  className,
  status = 'idle',
  onAction,
}: COMP191Props) {
  const reduced = useReducedMotion();
  const scrollWrapRef = useRef<HTMLDivElement>(null);
  const [selectedLayer, setSelectedLayer] = useState<string | null>(LAYERS[0].id);
  const [viewMode, setViewMode] = useState<ViewMode>('SECTION');
  const [focusIdx, setFocusIdx] = useState(0);
  const [crosshair, setCrosshair] = useState({ x: 50, y: 50 });
  const stageRef = useRef<HTMLDivElement>(null);

  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';
  const scrollProgress = useScrollProgress(scrollWrapRef, isScrollMode);

  useEffect(() => {
    if (!isScrollMode) return;
    const nextIdx = Math.min(LAYERS.length - 1, Math.floor(scrollProgress * LAYERS.length));
    setFocusIdx(nextIdx);
    setSelectedLayer(LAYERS[nextIdx].id);
    setCrosshair({
      x: 18 + scrollProgress * 64,
      y: 16 + (1 - scrollProgress) * 68,
    });
  }, [isScrollMode, scrollProgress]);

  const isLoading = status === 'loading';
  const isEmpty = status === 'empty';
  const isError = status === 'error';

  const activeLayer = LAYERS.find((l) => l.id === selectedLayer) ?? LAYERS[0];

  const handleKey = useCallback(
    (e: React.KeyboardEvent) => {
      const len = LAYERS.length;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        setFocusIdx((i) => {
          const next = (i + 1) % len;
          setSelectedLayer(LAYERS[next].id);
          return next;
        });
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        setFocusIdx((i) => {
          const next = (i - 1 + len) % len;
          setSelectedLayer(LAYERS[next].id);
          return next;
        });
      } else if (e.key === 'Enter') {
        const id = LAYERS[focusIdx].id;
        setSelectedLayer(id);
        onAction?.({ type: 'layer-select', id });
      } else if (e.key === 'Escape') {
        setSelectedLayer(null);
        onAction?.({ type: 'layer-deselect' });
      }
    },
    [focusIdx, onAction]
  );

  const handleStageMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / (rect.width || 1)) * 100));
    const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / (rect.height || 1)) * 100));
    setCrosshair({ x, y });
  }, []);

  const activeIndex = LAYERS.findIndex((l) => l.id === selectedLayer);

  return (
    <div
      ref={scrollWrapRef}
      className={isScrollMode ? 'relative min-h-[250vh] w-full overflow-x-clip bg-[#050811]' : 'relative w-full'}
    >
      <section
        id="arch-root"
        tabIndex={0}
        role="region"
        aria-label="Architectural blueprint interface"
        aria-live="polite"
        onKeyDown={handleKey}
        className={`
          ${isScrollMode ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px]' : 'relative min-h-[680px]'}
          w-full rounded-2xl overflow-hidden bg-[#050811]
          border border-[#22d3ee]/25 flex flex-col focus:outline-none focus:ring-2 focus:ring-[#22d3ee]/50
          ${className ?? ''}
        `}
      >
      {/* Blueprint grid background (z-0 so visible above section bg) */}
      <div className="absolute inset-0 z-0 pointer-events-none opacity-65" aria-hidden="true">
        <svg className="w-full h-full" width="100%" height="100%">
          <defs>
            <pattern id="blueprint-grid-minor" width="24" height="24" patternUnits="userSpaceOnUse">
              <path d="M 24 0 L 0 0 0 24" fill="none" stroke="rgba(34,211,238,0.08)" strokeWidth="1" />
            </pattern>
            <pattern id="blueprint-grid-major" width="120" height="120" patternUnits="userSpaceOnUse">
              <rect width="120" height="120" fill="url(#blueprint-grid-minor)" />
              <path d="M 120 0 L 0 0 0 120" fill="none" stroke="rgba(34,211,238,0.18)" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#blueprint-grid-major)" />
        </svg>
      </div>

      {/* Top drafting header in flow (prevents overlap) */}
      <header className="relative z-20 border-b border-[#22d3ee]/25 bg-[#070b16]/90 backdrop-blur-md px-5 md:px-8 py-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-[10px] uppercase tracking-[0.3em] text-[#22d3ee] font-mono mb-1">
            ARCHITECTURAL INTERFACE
          </p>
          <h2 className="text-xl md:text-2xl font-bold tracking-tight text-[#f8fafc]">
            BLUEPRINT AXIS
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="hidden sm:flex items-center gap-2.5 text-[10px] uppercase tracking-wider text-[#67e8f9]/80 font-mono bg-[#0c1424] px-3 py-1.5 rounded border border-[#22d3ee]/20">
            <span>SCALE 1:100</span>
            <span className="text-[#22d3ee]/40">|</span>
            <span>{viewMode} A-A</span>
            <span className="text-[#22d3ee]/40">|</span>
            <span>REV 03</span>
          </div>
          <div className="flex items-center gap-1.5 text-[9px] text-[#22d3ee]/70 font-mono border-l border-[#22d3ee]/25 pl-3">
            <span>X:{Math.round(crosshair.x)}</span>
            <span>Y:{Math.round(crosshair.y)}</span>
          </div>
        </div>
      </header>

      {/* Main drafting workspace */}
      <div className={`relative z-10 flex-1 flex flex-col ${isScrollMode ? 'p-4 md:p-5 gap-3' : 'p-5 md:p-8 gap-6'}`}>
        <div className="flex flex-wrap justify-between items-end gap-4">
          <div>
            <p className="text-[11px] uppercase tracking-widest text-[#22d3ee]/80 font-mono mb-1">
              STRUCTURAL LAYER STACK
            </p>
            <p className="text-sm text-[#cbd5e1]">
              Select a layer to inspect its {viewMode.toLowerCase()} geometry and load metrics.
            </p>
          </div>
          <div className="flex gap-2" role="tablist" aria-label="Projection view mode">
            {(['PLAN', 'SECTION', 'ELEVATION'] as ViewMode[]).map((v) => {
              const active = viewMode === v;
              return (
                <button
                  key={v}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setViewMode(v);
                    onAction?.({ type: 'view-mode', mode: v });
                  }}
                  className={`px-3.5 py-1.5 rounded border text-[10px] font-mono uppercase tracking-wider transition-colors ${
                    active
                      ? 'border-[#22d3ee] bg-[#22d3ee]/20 text-[#f8fafc] shadow-[0_0_16px_rgba(34,211,238,0.25)]'
                      : 'border-[#22d3ee]/30 text-[#94a3b8] hover:bg-[#22d3ee]/10 hover:text-[#f8fafc]'
                  }`}
                >
                  {v}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex-1 grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
          {/* Left: layer stack */}
          <div className="md:col-span-4 flex flex-col gap-2.5">
            {LAYERS.map((layer, idx) => {
              const active = selectedLayer === layer.id;
              const focused = focusIdx === idx;
              return (
                <button
                  key={layer.id}
                  type="button"
                  onClick={() => {
                    setFocusIdx(idx);
                    setSelectedLayer((s) => (s === layer.id ? null : layer.id));
                    onAction?.({ type: 'layer-select', id: layer.id });
                  }}
                  aria-pressed={active}
                  aria-label={`${layer.label}: ${layer.desc}`}
                  className={`
                    text-left p-3.5 rounded-lg border cursor-pointer transition-all duration-200
                    ${active
                      ? 'border-[#22d3ee] bg-[#22d3ee]/15 text-[#f8fafc] shadow-[0_0_24px_rgba(34,211,238,0.18)]'
                      : focused
                      ? 'border-[#22d3ee]/50 bg-[#0f172a]/80 text-[#e2e8f0]'
                      : 'border-[#1e293b] bg-[#0a101d]/85 text-[#cbd5e1] hover:border-[#22d3ee]/45 hover:bg-[#0f172a]/90'}
                  `}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#22d3ee]">
                      {layer.label}
                    </span>
                    <span className="text-[10px] font-mono text-[#67e8f9]/70">{layer.code}</span>
                  </div>
                  <p className="text-xs text-[#94a3b8] mt-1 leading-snug">{layer.desc}</p>
                </button>
              );
            })}
          </div>

          {/* Right: interactive blueprint CAD stage */}
          <div
            ref={stageRef}
            onPointerMove={handleStageMove}
            className="md:col-span-8 min-h-[380px] border border-[#22d3ee]/30 rounded-xl bg-[#04070f]/80 p-5 relative overflow-hidden flex flex-col justify-between"
          >
            {/* Top layer segmentation strip */}
            <div className="absolute top-0 left-0 right-0 h-1.5 flex" aria-hidden="true">
              {LAYERS.map((l) => (
                <div
                  key={l.id}
                  className={`flex-1 h-full transition-colors ${
                    selectedLayer === l.id ? 'bg-[#22d3ee]' : 'bg-[#22d3ee]/20'
                  }`}
                />
              ))}
            </div>

            {/* Live drafting crosshair */}
            <div
              className="absolute inset-0 pointer-events-none"
              aria-hidden="true"
            >
              <div
                className="absolute top-0 bottom-0 w-px bg-[#22d3ee]/20"
                style={{ left: `${crosshair.x}%` }}
              />
              <div
                className="absolute left-0 right-0 h-px bg-[#22d3ee]/20"
                style={{ top: `${crosshair.y}%` }}
              />
            </div>

            {/* Top metadata row inside viewport */}
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono text-[#67e8f9]">
              <span className="px-2 py-0.5 rounded bg-[#22d3ee]/10 border border-[#22d3ee]/30">
                {selectedLayer ? `${activeLayer.code} // ${activeLayer.elevation}` : 'OVERVIEW // ALL AXES'}
              </span>
              <span className="text-[#94a3b8]">
                {selectedLayer ? activeLayer.material : 'Select a layer from stack or use ↑↓ keys'}
              </span>
            </div>

            {/* Architectural SVG Schematic */}
            <div className="relative z-10 flex-1 flex items-center justify-center my-3">
              <svg
                viewBox="0 0 560 250"
                className="w-full max-w-[540px] h-auto"
                role="img"
                aria-label={`${viewMode} architectural drawing for ${selectedLayer ? activeLayer.label : 'all structural layers'}`}
              >
                {/* Structural axis lines */}
                {[90, 210, 350, 470].map((xPos, idx) => (
                  <g key={xPos}>
                    <line
                      x1={xPos}
                      y1={16}
                      x2={xPos}
                      y2={232}
                      stroke="rgba(34,211,238,0.22)"
                      strokeDasharray="4 4"
                      strokeWidth="1"
                    />
                    <circle cx={xPos} cy={14} r="8" fill="#070d1a" stroke="#22d3ee" strokeOpacity="0.6" strokeWidth="1" />
                    <text x={xPos} y={17} textAnchor="middle" fill="#67e8f9" fontSize="8" fontFamily="monospace">
                      {String.fromCharCode(65 + idx)}
                    </text>
                  </g>
                ))}

                {/* Layered architectural elevation/section/plan schematic */}
                {viewMode === 'PLAN' ? (
                  <g>
                    <rect
                      x="105"
                      y="44"
                      width="350"
                      height="164"
                      fill="rgba(34,211,238,0.04)"
                      stroke="#22d3ee"
                      strokeOpacity={selectedLayer === 'skin' || !selectedLayer ? 0.95 : 0.35}
                      strokeWidth={selectedLayer === 'skin' ? 2.5 : 1.2}
                    />
                    <rect
                      x="130"
                      y="64"
                      width="300"
                      height="124"
                      fill="none"
                      stroke="#38bdf8"
                      strokeOpacity={selectedLayer === 'frame' || !selectedLayer ? 0.9 : 0.3}
                      strokeDasharray="6 3"
                      strokeWidth={selectedLayer === 'frame' ? 2.5 : 1.2}
                    />
                    <rect
                      x="220"
                      y="92"
                      width="120"
                      height="68"
                      fill={selectedLayer === 'services' ? 'rgba(34,211,238,0.2)' : 'rgba(34,211,238,0.06)'}
                      stroke="#22d3ee"
                      strokeOpacity={selectedLayer === 'services' ? 1 : 0.4}
                      strokeWidth={selectedLayer === 'services' ? 2 : 1}
                    />
                    <line
                      x1="130"
                      y1="126"
                      x2="430"
                      y2="126"
                      stroke="#cbd5e1"
                      strokeOpacity={selectedLayer === 'interior' ? 0.95 : 0.25}
                      strokeWidth={selectedLayer === 'interior' ? 2 : 1}
                    />
                    <circle
                      cx="280"
                      cy="126"
                      r={selectedLayer === 'foundation' ? 42 : 28}
                      fill="none"
                      stroke="#22d3ee"
                      strokeOpacity={selectedLayer === 'foundation' ? 0.95 : 0.35}
                      strokeWidth="1.5"
                    />
                  </g>
                ) : (
                  <g>
                    {/* 5 stacked structural strata */}
                    {LAYERS.map((layer, i) => {
                      const y = 182 - i * 32;
                      const isSel = selectedLayer === layer.id;
                      const inset = i === 2 ? 12 : i === 0 ? -12 : 0;
                      return (
                        <g key={layer.id}>
                          <rect
                            x={115 - inset}
                            y={y}
                            width={330 + inset * 2}
                            height={24}
                            rx={viewMode === 'ELEVATION' ? 2 : 0}
                            fill={isSel ? 'rgba(34,211,238,0.22)' : 'rgba(15,23,42,0.55)'}
                            stroke={isSel ? '#22d3ee' : '#38bdf8'}
                            strokeOpacity={isSel ? 1 : 0.35}
                            strokeWidth={isSel ? 2 : 1}
                          />
                          {i === 1 && (
                            <path
                              d={`M115 ${y + 24} L170 ${y} L225 ${y + 24} L280 ${y} L335 ${y + 24} L390 ${y} L445 ${y + 24}`}
                              fill="none"
                              stroke="#22d3ee"
                              strokeOpacity={isSel ? 0.95 : 0.35}
                              strokeWidth="1.2"
                            />
                          )}
                          <text
                            x="124"
                            y={y + 15}
                            fill={isSel ? '#f8fafc' : '#94a3b8'}
                            fontSize="9"
                            fontFamily="monospace"
                          >
                            {layer.code} · {layer.label}
                          </text>
                          <text
                            x="436"
                            y={y + 15}
                            textAnchor="end"
                            fill={isSel ? '#67e8f9' : '#64748b'}
                            fontSize="8"
                            fontFamily="monospace"
                          >
                            {layer.elevation}
                          </text>
                        </g>
                      );
                    })}
                  </g>
                )}

                {/* Datum ground baseline */}
                <line x1="60" y1="214" x2="500" y2="214" stroke="#22d3ee" strokeOpacity="0.6" strokeWidth="1.5" />
                {activeIndex >= 0 && (
                  <circle
                    cx="470"
                    cy={viewMode === 'PLAN' ? 126 : 194 - activeIndex * 32}
                    r="5"
                    fill="#22d3ee"
                    className={reduced ? '' : 'animate-pulse'}
                  />
                )}
              </svg>
            </div>

            {/* Bottom info & ruler strip */}
            <div className="relative z-10 flex flex-col gap-3">
              {selectedLayer && (
                <div className="flex flex-wrap items-center justify-between gap-3 bg-[#091122]/90 border border-[#22d3ee]/25 rounded-lg px-4 py-2.5">
                  <div>
                    <h3 className="text-sm font-bold text-[#f8fafc]">{activeLayer.label}</h3>
                    <p className="text-xs text-[#94a3b8]">{activeLayer.desc}</p>
                  </div>
                  <div className="text-right font-mono">
                    <p className="text-[10px] text-[#22d3ee]">DESIGN LOAD</p>
                    <p className="text-xs font-bold text-[#f8fafc]">{activeLayer.load}</p>
                  </div>
                </div>
              )}

              <div className="border-t border-[#22d3ee]/25 pt-2 flex items-center justify-between text-[9px] text-[#67e8f9]/70 font-mono">
                {[0, 25, 50, 75, 100].map((m) => (
                  <span key={m}>{m} cm</span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#050811]/90 backdrop-blur-sm">
          <div className={`w-10 h-10 border-2 border-[#22d3ee] border-t-transparent rounded-full mb-3 ${reduced ? '' : 'animate-spin'}`} />
          <p className="text-[#22d3ee] text-xs uppercase tracking-widest font-mono">Drafting blueprint…</p>
        </div>
      ) : isEmpty ? (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center text-center px-6 bg-[#050811]/90">
          <p className="text-[#cbd5e1] text-xs uppercase tracking-widest font-mono">No layers in stack.</p>
        </div>
      ) : isError ? (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center text-center px-6 bg-[#050811]/90 text-[#ff006e]">
          <p className="text-sm font-bold mb-3">Blueprint render failed</p>
          <button
            type="button"
            onClick={() => onAction?.({ type: 'retry' })}
            className="px-4 py-2 border border-[#ff006e] text-[#ff006e] text-xs font-mono uppercase tracking-wider hover:bg-[#ff006e] hover:text-[#050811] transition-colors"
          >
            Redraft
          </button>
        </div>
      ) : null}
      </section>
    </div>
  );
}

COMP191ArchitecturalInterface.displayName = 'COMP191ArchitecturalInterface';
