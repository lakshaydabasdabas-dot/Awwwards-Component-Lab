'use client';

import { useState } from 'react';
import { ExternalLink, Code2, Play, Maximize } from 'lucide-react';
import type { ComponentEntry } from '../../registry/schema';
import { gradeColor, gradeLabel, INTERACTION_CATEGORIES } from '../types';

interface ComponentCardProps {
  component: ComponentEntry;
  viewMode: 'desktop' | 'mobile';
  onOpen: (component: ComponentEntry) => void;
}

export function ComponentCard({ component, viewMode, onOpen }: ComponentCardProps) {
  const [isHovered, setIsHovered] = useState(false);

  const previewSrc = viewMode === 'desktop' ? component.preview_desktop : component.preview_mobile;
  const modeLabel = component.interaction_mode
    ? INTERACTION_CATEGORIES[component.interaction_mode]
    : component.interaction_type;

  return (
    <article
      onClick={() => onOpen(component)}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="group relative rounded-2xl border border-[#2a2a33] bg-[#121216] overflow-hidden transition-all hover:border-[#5a5a64] hover:shadow-[0_0_40px_rgba(217,255,63,0.10)] cursor-pointer"
    >
      {/* Preview Media Area */}
      <div className="relative h-64 overflow-hidden bg-[#09090b]">
        {previewSrc ? (
          <img
            src={previewSrc}
            alt={`${component.name} preview`}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            loading="lazy"
            decoding="async"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-[#3a3a44]">
            <div className="w-8 h-8 rounded-full border border-[#2a2a33] flex items-center justify-center mb-3 animate-pulse">
              <Play className="h-3 w-3 text-[#9ca3af]" />
            </div>
            <p className="text-xs font-medium">Live preview</p>
            <p className="text-[10px] text-[#5a5a64] mt-1">{viewMode === 'desktop' ? 'Desktop' : 'Mobile'}</p>
          </div>
        )}

        {/* Status badge */}
        <div className="absolute top-3 left-3 flex items-center gap-1.5 px-2 py-1 rounded-full bg-black/60 backdrop-blur-sm border border-white/10">
          <span className="w-1.5 h-1.5 rounded-full bg-[#00d4ff] animate-pulse" />
          <span className="text-[10px] font-semibold text-[#fafafa] uppercase tracking-wider">
            {component.status === 'production-ready' ? 'Production' : 'Experimental'}
          </span>
        </div>

        {/* View mode indicator */}
        <div className="absolute top-3 right-3 px-2 py-1 rounded-full bg-black/60 backdrop-blur-sm border border-white/10">
          <span className="text-[10px] font-semibold text-[#9ca3af] uppercase tracking-wider">
            {viewMode === 'desktop' ? 'Desktop' : 'Mobile'}
          </span>
        </div>
      </div>

      {/* Content */}
      <div className="p-5">
        <div className="flex items-start justify-between mb-3">
          <div className="flex -space-x-2">
            {[1, 2, 3].map((i) => (
              <div key={i} className="w-6 h-6 rounded-full bg-[#2a2a33] border border-[#121216]"></div>
            ))}
          </div>
        </div>

        <h3 className="text-lg font-semibold tracking-tight text-[#fafafa] group-hover:text-[#d9ff3f] transition-colors mb-1">
          {component.name}
        </h3>
        <div className="flex items-center justify-between gap-2 mb-4">
          <span className="text-xs text-[#9ca3af] font-mono">{component.base_id || component.id}</span>
          <span className="text-[10px] uppercase tracking-wider font-semibold px-2 py-0.5 rounded bg-[#d9ff3f]/10 text-[#d9ff3f] border border-[#d9ff3f]/25">
            {modeLabel}
          </span>
        </div>

        {/* QA Score */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-1">
            <span className="text-[10px] font-bold tracking-wider text-[#5a5a64]">QA Score</span>
            <span className={`font-mono text-sm font-bold ${gradeColor(component.total_score)}`}>
              {component.total_score}
            </span>
          </div>
          <span className={`text-[10px] uppercase tracking-wider font-bold px-2 py-0.5 rounded bg-black/40 ${gradeColor(component.total_score)}`}>
            {gradeLabel(component.total_score)}
          </span>
        </div>

        {component.credit && (
          <p className="text-[11px] font-mono text-[#67e8f9] mb-3 truncate">
            Community · {component.credit}
          </p>
        )}

        {/* Reference badge */}
        {component.verified_award_reference && (
          <div className="flex items-center gap-2 mb-4">
            <span className="flex -space-x-1">
              {[0, 1, 2].map((i) => (
                <div key={i} className="w-5 h-5 rounded border border-[#d9ff3f]/30 bg-[#d9ff3f]/10 flex items-center justify-center z-10">
                  <span className="text-[9px] font-bold text-[#d9ff3f]">A</span>
                </div>
              ))}
            </span>
            <span className="text-[10px] text-[#d9ff3f] font-semibold tracking-wide">
              Verified Award Reference
            </span>
          </div>
        )}

        {/* Action Footer */}
        <div className="border-t border-[#2a2a33] pt-4 flex items-center justify-between opacity-0 group-hover:opacity-100 translate-y-2 group-hover:translate-y-0 transition-all duration-300">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onOpen(component);
            }}
            className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#121216] border border-[#2a2a33] text-[#fafafa] text-xs font-medium hover:bg-[#d9ff3f] hover:text-[#09090b] transition-all"
          >
            <Maximize className="h-3 w-3" /> Live Demo
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onOpen(component);
            }}
            className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#121216] border border-[#2a2a33] text-[#9ca3af] text-xs font-medium hover:text-[#fafafa] transition-all"
          >
            <Code2 className="h-3 w-3" /> Code
          </button>
        </div>
      </div>
    </article>
  );
}
