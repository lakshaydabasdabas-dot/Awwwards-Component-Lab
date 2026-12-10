/// <reference types="vite/client" />
'use client';

import React, { useEffect, useRef, useState } from 'react';
import { X, Maximize2, Minimize, Code2, Play, Monitor, Smartphone, Image as ImageIcon, Check } from 'lucide-react';
import type { ComponentEntry, InteractionMode } from '../../registry/schema';
import { gradeColor, INTERACTION_CATEGORIES } from '../types';
import { InteractionStageDriver } from './InteractionStageDriver';

import { extractReactComponent, releaseWebGLContexts, resolveModuleLoader, resolveRawSourceLoader } from '../resolveComponent';

class PreviewErrorBoundary extends React.Component<
  { componentId: string; children: React.ReactNode },
  { error: string | null }
> {
  state = { error: null as string | null };

  static getDerivedStateFromError(err: Error) {
    return { error: err?.message || 'Component threw while rendering' };
  }

  componentDidUpdate(prevProps: { componentId: string }) {
    if (prevProps.componentId !== this.props.componentId && this.state.error) {
      this.setState({ error: null });
    }
  }

  render() {
    if (this.state.error) {
      return (
        <div className="p-8 text-center max-w-md mx-auto">
          <p className="text-xs font-mono uppercase tracking-widest text-[#ff6b6b] mb-2">
            Preview fallback
          </p>
          <p className="text-sm text-[#9ca3af] mb-2">
            This component requires custom props or runtime data to mount standalone:
          </p>
          <p className="text-xs font-mono text-[#d1d5db] bg-[#121216] border border-[#2a2a33] rounded-lg p-3">
            {this.state.error}
          </p>
        </div>
      );
    }
    return this.props.children;
  }
}

function LiveComponentCanvas({
  sourcePath,
  interactionMode,
  category,
}: {
  sourcePath: string;
  interactionMode: InteractionMode;
  category: string;
}) {
  const [Loaded, setLoaded] = useState<React.ComponentType<Record<string, unknown>> | null>(null);
  const [loadErr, setLoadErr] = useState<string | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => releaseWebGLContexts(stageRef.current), [sourcePath, Loaded]);

  useEffect(() => {
    let active = true;
    setLoaded(null);
    setLoadErr(null);
    const loader = resolveModuleLoader(sourcePath);
    if (!loader) {
      setLoadErr(`Module not found for ${sourcePath}`);
      return;
    }
    loader()
      .then((mod) => {
        if (!active) return;
        const candidate = extractReactComponent(mod);
        if (candidate) {
          setLoaded(() => candidate);
        } else {
          setLoadErr(`No React component export found in ${sourcePath}`);
        }
      })
      .catch((err: unknown) => {
        if (!active) return;
        const msg = err instanceof Error ? err.message : String(err);
        if (/Failed to fetch dynamically imported module|Importing a module script failed/i.test(msg)) {
          const last = Number(sessionStorage.getItem('awwwards_chunk_reload') || 0);
          if (Date.now() - last > 10000) {
            sessionStorage.setItem('awwwards_chunk_reload', String(Date.now()));
            window.location.reload();
            return;
          }
        }
        setLoadErr(msg);
      });
    return () => {
      active = false;
    };
  }, [sourcePath]);

  if (loadErr) {
    return (
      <div className="p-8 text-center text-sm text-[#9ca3af] font-mono">
        {loadErr}
      </div>
    );
  }
  if (!Loaded) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-[#9ca3af]">
        <Play className="h-6 w-6 animate-pulse mb-3 text-[#d9ff3f]" />
        <p className="text-xs font-mono uppercase tracking-widest">Mounting live component…</p>
      </div>
    );
  }
  return (
    <PreviewErrorBoundary componentId={sourcePath}>
      <div
        ref={stageRef}
        className="relative w-full min-h-[calc(100vh-5.5rem)] overflow-x-clip"
        style={{ transform: 'translateZ(0)' }}
        onClickCapture={(e) => {
          const a = (e.target as HTMLElement | null)?.closest('a');
          const href = a?.getAttribute('href') || '';
          if (href.startsWith('/')) e.preventDefault();
        }}
      >
        <InteractionStageDriver key={interactionMode} mode={interactionMode} category={category}>
          <Loaded />
        </InteractionStageDriver>
      </div>
    </PreviewErrorBoundary>
  );
}

interface ComponentModalProps {
  component: ComponentEntry | null;
  viewMode: 'desktop' | 'mobile';
  isOpen: boolean;
  onClose: () => void;
  onViewModeChange: (mode: 'desktop' | 'mobile') => void;
  onInteractionModeChange?: (mode: InteractionMode) => void;
}

export function ComponentModal({
  component,
  viewMode,
  isOpen,
  onClose,
  onViewModeChange,
  onInteractionModeChange,
}: ComponentModalProps) {
  const modalRef = useRef<HTMLDivElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [previewKind, setPreviewKind] = useState<'live' | 'screenshot'>('live');
  const [copied, setCopied] = useState(false);
  const [sourceOpen, setSourceOpen] = useState(false);
  const [sourceText, setSourceText] = useState<string | null>(null);
  const [sourceLoading, setSourceLoading] = useState(false);
  const [sourceError, setSourceError] = useState<string | null>(null);
  const [sourceCopied, setSourceCopied] = useState(false);
  const sourceOpenRef = useRef(false);
  sourceOpenRef.current = sourceOpen;

  useEffect(() => {
    setSourceOpen(false);
    setSourceText(null);
    setSourceLoading(false);
    setSourceError(null);
    setSourceCopied(false);
  }, [component?.id, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    document.body.style.overflow = 'hidden';
    setPreviewKind('live');
    setCopied(false);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (sourceOpenRef.current) setSourceOpen(false);
        else onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
      if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    };
  }, [isOpen, onClose, component?.id]);

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  if (!isOpen || !component) return null;

  const previewSrc = viewMode === 'desktop' ? component.preview_desktop : component.preview_mobile;
  const usageSnippet =
    component.usage_example ||
    `import { ${component.name.replace(/\s+/g, '')} } from './${component.source_path.replace(/^src\//, '').replace(/\.tsx$/, '')}';\n\n<${component.name.replace(/\s+/g, '')} />`;

  const toggleFullscreen = () => {
    if (!modalRef.current) return;
    if (!document.fullscreenElement) {
      modalRef.current.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  const handleCopy = () => {
    navigator.clipboard?.writeText(usageSnippet).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }).catch(() => {});
  };

  const handleOpenSource = async () => {
    setSourceOpen(true);
    if (sourceText !== null) return;
    const loader = resolveRawSourceLoader(component.source_path);
    if (!loader) {
      setSourceError(`Source file not found: ${component.source_path}`);
      return;
    }
    setSourceLoading(true);
    setSourceError(null);
    try {
      const raw = await loader();
      setSourceText(typeof raw === 'string' ? raw : String(raw));
    } catch (err) {
      setSourceError(err instanceof Error ? err.message : 'Failed to load component source.');
    } finally {
      setSourceLoading(false);
    }
  };

  const handleCopyFullSource = () => {
    if (!sourceText) return;
    navigator.clipboard?.writeText(sourceText).then(() => {
      setSourceCopied(true);
      setTimeout(() => setSourceCopied(false), 1800);
    }).catch(() => {});
  };

  return (
    <div
      ref={modalRef}
      className="fixed inset-0 z-[100] bg-[#09090b]/95 backdrop-blur-xl flex flex-col"
      role="dialog"
      aria-modal="true"
      aria-label={`Component preview: ${component.name}`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-[#2a2a33] bg-[#09090b]/80 backdrop-blur-md shrink-0 z-10">
        <div className="flex items-center gap-4">
          <span className="text-[11px] font-mono px-2.5 py-1 rounded bg-[#d9ff3f]/10 text-[#d9ff3f] border border-[#d9ff3f]/30">
            {component.base_id || component.id}
          </span>
          <div>
            <p className="text-[10px] tracking-widest uppercase text-[#9ca3af]">
              {CATEGORY_LABELS[component.category] || component.category} · {INTERACTION_CATEGORIES[component.interaction_mode ?? 'cursor']}
            </p>
            <h2 className="text-xl md:text-2xl font-bold tracking-tight text-[#fafafa]">{component.name}</h2>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onInteractionModeChange && (
            <div className="hidden md:flex items-center gap-1 mr-2 bg-[#121216] border border-[#2a2a33] rounded-lg p-1" role="group" aria-label="Switch interaction mode">
              {(['cursor', 'scroll'] as InteractionMode[]).map((m) => {
                const supported = !component.interaction_modes || component.interaction_modes.includes(m);
                const active = (component.interaction_mode ?? 'cursor') === m;
                return (
                  <button
                    key={m}
                    disabled={!supported}
                    onClick={() => onInteractionModeChange(m)}
                    title={supported ? `Run in ${INTERACTION_CATEGORIES[m]} mode` : `${INTERACTION_CATEGORIES[m]} not applicable to this component`}
                    className={`px-2.5 py-1 rounded text-[11px] font-medium transition-all ${
                      active
                        ? 'bg-[#d9ff3f] text-[#09090b] font-semibold'
                        : supported
                          ? 'text-[#9ca3af] hover:text-[#fafafa]'
                          : 'text-[#3f3f46] cursor-not-allowed line-through'
                    }`}
                  >
                    {m === 'cursor' ? 'Cursor' : 'Scroll'}
                  </button>
                );
              })}
            </div>
          )}
          {previewSrc && (
            <button
              onClick={() => setPreviewKind((k) => (k === 'live' ? 'screenshot' : 'live'))}
              className="px-3 py-2 rounded-lg bg-[#121216] border border-[#2a2a33] text-xs font-medium text-[#fafafa] hover:bg-[#2a2a33] transition-all flex items-center gap-1.5"
              title="Toggle live component vs static screenshot"
            >
              {previewKind === 'live' ? <ImageIcon className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {previewKind === 'live' ? 'Screenshot' : 'Live React'}
            </button>
          )}
          <button
            onClick={() => onViewModeChange(viewMode === 'desktop' ? 'mobile' : 'desktop')}
            className="px-3 py-2 rounded-lg bg-[#121216] border border-[#2a2a33] text-xs font-medium text-[#fafafa] hover:bg-[#2a2a33] transition-all flex items-center gap-1.5"
            title={`Switch to ${viewMode === 'desktop' ? 'mobile (390px)' : 'desktop'} viewport`}
          >
            {viewMode === 'desktop' ? <Smartphone className="h-3.5 w-3.5" /> : <Monitor className="h-3.5 w-3.5" />}
            {viewMode === 'desktop' ? 'Mobile 390px' : 'Desktop'}
          </button>
          <button onClick={toggleFullscreen} className="p-2.5 rounded-lg bg-[#121216] border border-[#2a2a33] text-[#fafafa] hover:bg-[#2a2a33] transition-all" title="Toggle fullscreen">
            {isFullscreen ? <Minimize className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>
          <button onClick={onClose} className="p-2.5 rounded-lg bg-[#121216] border border-[#2a2a33] text-[#fafafa] hover:bg-[#ff6b6b] hover:border-[#ff6b6b] transition-all" title="Close">
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden flex-col lg:flex-row">
        {/* Preview Panel */}
        <div
          data-showcase-scroll-stage="true"
          onScroll={() => window.dispatchEvent(new Event('scroll'))}
          className="flex-1 h-full bg-[#050507] overflow-auto flex justify-center"
        >
          <div className={`w-full min-h-full transition-all duration-300 ${viewMode === 'mobile' ? 'max-w-[390px] border-x border-[#2a2a33] bg-[#09090b] shadow-2xl' : ''}`}>
            {previewKind === 'screenshot' && previewSrc ? (
              <img src={previewSrc} alt={`${component.name} preview`} className="w-full h-auto object-contain" />
            ) : (
              <LiveComponentCanvas
                key={component.source_path}
                sourcePath={component.source_path}
                interactionMode={component.interaction_mode ?? 'cursor'}
                category={component.category}
              />
            )}
          </div>
        </div>

        {/* Details Panel */}
        <div className="w-full lg:w-96 border-t lg:border-t-0 lg:border-l border-[#2a2a33] bg-[#121216] overflow-y-auto flex flex-col shrink-0">
          {/* Open-Source Trigger Above Marks */}
          <div className="px-6 py-4 border-b border-[#2a2a33] bg-[#16161c] flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[10px] font-bold tracking-widest uppercase text-[#9ca3af]">Open Source</div>
              <div className="text-xs font-mono text-[#d1d5db] truncate" title={component.source_path}>
                {component.source_path.split('/').pop()}
              </div>
            </div>
            <button
              type="button"
              onClick={handleOpenSource}
              data-testid="source-code-button"
              className="shrink-0 inline-flex items-center gap-1.5 rounded-lg bg-[#d9ff3f] px-3 py-1.5 text-xs font-bold text-[#09090b] hover:bg-[#e8ff80] transition-colors shadow-sm"
              title="View and copy complete component TSX source code"
            >
              <Code2 className="h-3.5 w-3.5" />
              Source Code
            </button>
          </div>

          {/* QA Scores */}
          <div className="p-6 border-b border-[#2a2a33]">
            <h3 className="text-xs font-bold tracking-widest uppercase text-[#9ca3af] mb-4">QA Assessment</h3>
            <div className="space-y-3">
              <QAScoreRow label="Visual Originality" score={component.scores.visual_originality} max={20} />
              <QAScoreRow label="Visual Craftsmanship" score={component.scores.visual_craftsmanship} max={20} />
              <QAScoreRow label="Interaction Quality" score={component.scores.interaction_quality} max={15} />
              <QAScoreRow label="Typography / Composition" score={component.scores.typography_composition} max={10} />
              <QAScoreRow label="Responsive Behaviour" score={component.scores.responsive_behaviour} max={10} />
              <QAScoreRow label="Accessibility" score={component.scores.accessibility} max={10} />
              <QAScoreRow label="Performance" score={component.scores.performance} max={10} />
              <QAScoreRow label="Reusability" score={component.scores.reusability} max={5} />
              <div className="pt-4 border-t border-[#2a2a33] flex items-center justify-between">
                <span className="text-xs font-bold tracking-widest uppercase text-[#9ca3af]">Total Score</span>
                <span className={`font-mono text-lg font-bold ${gradeColor(component.total_score)}`}>
                  {component.total_score} / 100
                </span>
              </div>
            </div>
          </div>

          {/* Metadata */}
          <div className="p-6 space-y-5 flex-1">
            <div>
              <h4 className="text-xs font-bold tracking-widest uppercase text-[#9ca3af] mb-2">Description</h4>
              <p className="text-sm text-[#d1d5db] leading-relaxed">{component.description}</p>
            </div>

            <div>
              <h4 className="text-xs font-bold tracking-widest uppercase text-[#9ca3af] mb-2">Metadata</h4>
              <div className="space-y-2 text-sm text-[#d1d5db]">
                <div className="flex justify-between gap-2">
                  <span className="text-[#9ca3af]">Category</span>
                  <span className="text-right">{component.category}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#9ca3af]">Visual Style</span>
                  <span className="text-right">{component.visual_style}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#9ca3af]">Interaction</span>
                  <span className="text-right">{component.interaction_type}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#9ca3af]">Source</span>
                  <span className="text-right font-mono text-xs truncate max-w-[200px]" title={component.source_path}>{component.source_path}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#9ca3af]">Owner</span>
                  <span>{component.owner_agent}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#9ca3af]">AI JSON API</span>
                  <a
                    href={`/api/r/${component.base_id || component.id}.json`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono text-xs text-[#67e8f9] hover:underline truncate max-w-[200px]"
                  >
                    /api/r/{component.base_id || component.id}.json
                  </a>
                </div>
                {component.credit && (
                  <div className="flex justify-between gap-2">
                    <span className="text-[#9ca3af]">Contributor</span>
                    {component.credit_url ? (
                      <a
                        href={component.credit_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-mono text-[#d9ff3f] hover:underline"
                      >
                        {component.credit}
                      </a>
                    ) : (
                      <span className="text-xs font-mono text-[#d9ff3f]">{component.credit}</span>
                    )}
                  </div>
                )}
              </div>
            </div>

            {component.reference_attribution && (
              <div className="border border-[#d9ff3f]/30 bg-[#d9ff3f]/10 rounded-xl p-4">
                <h4 className="text-xs font-bold tracking-widest uppercase text-[#d9ff3f] mb-2">Reference Attribution</h4>
                <p className="text-sm text-[#fafafa]">{component.reference_attribution}</p>
                {component.verified_award_reference && (
                  <p className="text-xs text-[#d9ff3f] mt-1 font-semibold">✓ Verified award reference</p>
                )}
              </div>
            )}
          </div>

          {/* Usage Code */}
          <div className="p-6 border-t border-[#2a2a33]">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-xs font-bold tracking-widest uppercase text-[#9ca3af]">Usage Code</h4>
              <button
                onClick={handleCopy}
                className="text-xs text-[#d9ff3f] hover:text-[#f0ff70] transition-colors flex items-center gap-1"
                title="Copy code"
              >
                {copied ? <Check className="h-3 w-3" /> : <Code2 className="h-3 w-3" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
            <pre className="overflow-x-auto bg-[#09090b] rounded-lg p-4 text-xs text-[#9ca3af] font-mono leading-relaxed">
              {usageSnippet}
            </pre>
          </div>
        </div>

        {sourceOpen && (
          <div
            data-testid="source-code-viewer"
            className="absolute inset-0 z-30 bg-[#09090b]/98 backdrop-blur-md flex flex-col"
            role="region"
            aria-label={`Source code for ${component.name}`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-3.5 border-b border-[#2a2a33] bg-[#121216]">
              <div className="flex items-center gap-3 min-w-0">
                <Code2 className="h-4 w-4 text-[#d9ff3f] shrink-0" />
                <div className="min-w-0">
                  <div className="text-sm font-bold text-[#f5f5f5] truncate">
                    {component.id} — {component.source_path}
                  </div>
                  {sourceText && (() => {
                    const slotMatches = sourceText.match(/<----(?:3D-DESIGN OF YOUR CHOICE|INSERT YOUR [A-Z0-9 /]+)----->/g) || [];
                    const count3D = slotMatches.filter((m) => m.includes('3D-DESIGN')).length;
                    const countOther = slotMatches.length - count3D;
                    return (
                      <div className="text-[11px] font-mono text-[#9ca3af] flex flex-wrap items-center gap-3">
                        <span>{sourceText.split('\n').length} lines</span>
                        {count3D > 0 && (
                          <span className="text-[#67e8f9]">{count3D} × 3D Design Slots</span>
                        )}
                        {countOther > 0 && (
                          <span className="text-[#d9ff3f]">{countOther} × Card / Input Customization Slots</span>
                        )}
                      </div>
                    );
                  })()}
                </div>
              </div>
              <div className="flex items-center gap-2">
                {sourceText && (
                  <button
                    type="button"
                    onClick={handleCopyFullSource}
                    data-testid="copy-full-source-button"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#d9ff3f] px-3 py-1.5 text-xs font-bold text-[#09090b] hover:bg-[#e8ff80] transition-colors"
                  >
                    {sourceCopied ? <Check className="h-3.5 w-3.5" /> : <Code2 className="h-3.5 w-3.5" />}
                    {sourceCopied ? 'Copied Full Code' : 'Copy Full Code'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSourceOpen(false)}
                  data-testid="close-source-button"
                  className="inline-flex items-center gap-1 rounded-lg border border-[#2a2a33] bg-[#18181f] px-3 py-1.5 text-xs font-medium text-[#d1d5db] hover:text-[#f5f5f5] hover:border-[#4b5563] transition-colors"
                >
                  <X className="h-3.5 w-3.5" />
                  Back
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto p-4 md:p-6 font-mono text-xs leading-relaxed">
              {sourceLoading && (
                <div className="text-[#9ca3af] p-6">Loading source code…</div>
              )}
              {sourceError && (
                <div className="text-[#ff6b6b] bg-[#1f1215] border border-[#ff6b6b]/30 rounded-lg p-4">
                  {sourceError}
                </div>
              )}
              {sourceText !== null && !sourceLoading && !sourceError && (
                <div className="rounded-xl border border-[#2a2a33] bg-[#0d0d12] overflow-x-auto">
                  {sourceText.split('\n').map((line, idx) => {
                    const isSlotMarker = /<----(?:3D-DESIGN OF YOUR CHOICE|INSERT YOUR [A-Z0-9 /]+)----->/.test(line);
                    const is3D = line.includes('3D-DESIGN OF YOUR CHOICE');
                    return (
                      <div
                        key={idx}
                        className={
                          isSlotMarker
                            ? is3D
                              ? 'flex bg-[#00d4ff]/15 text-[#67e8f9] border-l-2 border-[#00d4ff] font-semibold px-3 py-0.5'
                              : 'flex bg-[#d9ff3f]/12 text-[#d9ff3f] border-l-2 border-[#d9ff3f] font-semibold px-3 py-0.5'
                            : 'flex text-[#d1d5db] hover:bg-[#16161d] px-3'
                        }
                      >
                        <span className="select-none w-12 shrink-0 text-right pr-4 text-[#6b7280]">
                          {idx + 1}
                        </span>
                        <span className="whitespace-pre">{line || ' '}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

interface QAScoreRowProps {
  label: string;
  score: number;
  max: number;
}

function QAScoreRow({ label, score, max }: QAScoreRowProps) {
  const pct = Math.min(100, Math.max(0, (score / max) * 100));
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between mb-0.5">
        <span className="text-xs text-[#d1d5db]">{label}</span>
        <span className="text-[10px] font-mono font-bold text-[#9ca3af]">{score}/{max}</span>
      </div>
      <div className="w-full h-1.5 bg-[#2a2a33] rounded-full overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-[#d9ff3f] to-[#00d4ff] transition-all duration-700"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

const CATEGORY_LABELS: Record<string, string> = {
  '01-heroes': 'Hero Sections',
  '02-navigation': 'Navigation Systems',
  '03-typography': 'Typography',
  '04-cards': 'Cards & Containers',
  '05-galleries': 'Galleries',
  '06-scroll': 'Scroll & Parallax',
  '07-buttons': 'Buttons',
  '08-data-viz': 'Data Visualization',
  '09-ecommerce': 'E-commerce',
  '10-editorial': 'Editorial',
  '11-forms': 'Forms & Inputs',
  '12-footers': 'Footers',
  '13-experimental': 'Experimental',
  '14-spatial-3d': 'Spatial & 3D',
};
