'use client';

import { useEffect, useState, useCallback } from 'react';
import { Search, SlidersHorizontal, X, Menu, List } from 'lucide-react';
import type { InteractionMode } from '../../registry/schema';
import type { ShowcaseFilters, ShowcaseViewState } from '../types';
import { CATEGORIES, INTERACTION_CATEGORIES, VISUAL_STYLES, STATUS_OPTIONS } from '../types';

interface FilterBarProps {
  filters: ShowcaseFilters;
  onFiltersChange: (filters: ShowcaseFilters) => void;
  viewState: ShowcaseViewState;
  onViewChange: (view: ShowcaseViewState) => void;
  modeCounts: Record<InteractionMode, number>;
  filteredCount: number;
}

export function FilterBar({
  filters,
  onFiltersChange,
  viewState,
  onViewChange,
  modeCounts,
  filteredCount,
}: FilterBarProps) {
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const activeFilterCount =
    (filters.category ? 1 : 0) +
    (filters.visualStyle ? 1 : 0) +
    (filters.status ? 1 : 0) +
    (filters.minScore > 0 ? 1 : 0);

  useEffect(() => {
    if (!isFilterOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsFilterOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isFilterOpen]);

  const setFilter = useCallback(
    (key: keyof ShowcaseFilters, value: string | number) => {
      onFiltersChange({ ...filters, [key]: value });
    },
    [filters, onFiltersChange]
  );

  const setMode = useCallback(
    (mode: InteractionMode) => {
      onFiltersChange({ ...filters, interactionMode: mode });
    },
    [filters, onFiltersChange]
  );

  const toggleViewMode = useCallback(() => {
    onViewChange({
      ...viewState,
      viewMode: viewState.viewMode === 'desktop' ? 'mobile' : 'desktop',
    });
  }, [viewState, onViewChange]);

  return (
    <div className="mb-8">
      {/* Search Bar */}
      <div className="relative max-w-2xl mx-auto mb-6">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <Search className="h-4 w-4 text-[#5a5a64]" />
        </div>
        <input
          type="text"
          placeholder="Search components by name, category, style…"
          value={filters.search}
          onChange={(e) => setFilter('search', e.target.value)}
          className="block w-full pl-10 pr-4 py-3 bg-[#121216] border border-[#2a2a33] rounded-xl text-[#fafafa] placeholder-[#5a5a64] focus:outline-none focus:border-[#d9ff3f] focus:ring-1 focus:ring-[#d9ff3f] transition-all"
        />
        {filters.search && (
          <button
            onClick={() => setFilter('search', '')}
            className="absolute inset-y-0 right-0 pr-3 flex items-center text-[#5a5a64] hover:text-[#fafafa] transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* 2 Strict Interaction Categories (Cursor Movement & Scroll) */}
      <div className="flex flex-wrap items-center justify-center gap-2.5 mb-6 px-1" role="tablist" aria-label="Interaction categories">
        {(Object.entries(INTERACTION_CATEGORIES) as [InteractionMode, string][]).map(([mode, label]) => {
          const active = filters.interactionMode === mode;
          return (
            <button
              key={mode}
              role="tab"
              aria-selected={active}
              onClick={() => setMode(mode)}
              className={`shrink-0 px-4 py-2 rounded-full text-xs font-semibold tracking-wide border transition-all flex items-center gap-2 ${
                active
                  ? 'bg-[#d9ff3f] text-[#09090b] border-[#d9ff3f] shadow-[0_0_24px_rgba(217,255,63,0.2)]'
                  : 'bg-[#121216] text-[#9ca3af] border-[#2a2a33] hover:text-[#fafafa] hover:border-[#5a5a64]'
              }`}
            >
              <span>{label}</span>
              <span
                className={`font-mono text-[10px] px-1.5 py-0.5 rounded-full ${
                  active ? 'bg-[#09090b]/15 text-[#09090b]' : 'bg-[#09090b] text-[#9ca3af]'
                }`}
              >
                {modeCounts[mode] ?? 0}
              </span>
            </button>
          );
        })}
      </div>

      {/* Quick Stat Row */}
      <div className="flex items-center justify-between mb-6 px-4">
        <div className="flex items-center gap-2 text-xs tracking-widest uppercase text-[#9ca3af]">
          <List className="h-3 w-3" />
          <span>
            {filteredCount} of {modeCounts[filters.interactionMode] ?? 0} in {INTERACTION_CATEGORIES[filters.interactionMode]}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={toggleViewMode}
            className={`p-2.5 rounded-lg bg-[#121216] border border-[#2a2a33] text-[#fafafa] hover:bg-[#d9ff3f] hover:text-[#09090b] transition-all ${
              viewState.viewMode === 'desktop' ? 'bg-[#d9ff3f] text-[#09090b]' : ''
            }`}
            title={`Switch to ${viewState.viewMode === 'desktop' ? 'mobile' : 'desktop'} preview`}
          >
            {viewState.viewMode === 'desktop' ? (
              <Menu className="h-4 w-4" />
            ) : (
              <List className="h-4 w-4" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setIsFilterOpen(true)}
            data-testid="open-filters-btn"
            aria-expanded={isFilterOpen}
            className={`relative p-2.5 rounded-lg border transition-all ${
              activeFilterCount > 0
                ? 'bg-[#d9ff3f]/15 border-[#d9ff3f]/50 text-[#d9ff3f] hover:bg-[#d9ff3f] hover:text-[#09090b]'
                : 'bg-[#121216] border-[#2a2a33] text-[#fafafa] hover:bg-[#2a2a33]'
            }`}
            title="Open filters"
          >
            <SlidersHorizontal className="h-4 w-4" />
            {activeFilterCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#d9ff3f] text-[#09090b] text-[10px] font-bold flex items-center justify-center">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Filter Panel (slide-over style) */}
      {isFilterOpen && (
        <div
          className="fixed inset-0 z-[110] flex flex-col lg:flex-row"
          role="dialog"
          aria-modal="true"
          aria-label="Component filters"
          data-testid="filters-drawer"
        >
          <div
            className="fixed inset-0 z-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setIsFilterOpen(false)}
          />
          <div className="relative z-10 w-full max-w-md lg:w-[420px] max-h-screen bg-[#09090b] border-r border-[#2a2a33] p-6 shadow-2xl flex flex-col">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold tracking-tight text-[#fafafa]">Filters</h2>
              <button
                type="button"
                onClick={() => setIsFilterOpen(false)}
                className="p-2 text-[#9ca3af] hover:text-[#fafafa] transition-colors"
                aria-label="Close filters"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-6 flex-1 overflow-y-auto pr-1">
              {/* Section Domain (refines active interaction tab) */}
              <FilterSection title="Component Domain" items={Object.entries(CATEGORIES)} value={filters.category} onChange={(v) => setFilter('category', v)} />

              {/* Visual Style */}
              <FilterSection title="Visual Style" items={VISUAL_STYLES.map((s) => [s, s])} value={filters.visualStyle} onChange={(v) => setFilter('visualStyle', v)} />

              {/* Status */}
              <FilterSection title="Status" items={STATUS_OPTIONS.map((s) => [s, s.charAt(0).toUpperCase() + s.slice(1)])} value={filters.status} onChange={(v) => setFilter('status', v)} />

              {/* Min Score */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs tracking-widest uppercase text-[#9ca3af]">Minimum QA Score</label>
                  <span className="text-xs font-mono text-[#d9ff3f]">{filters.minScore}</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="5"
                  value={filters.minScore}
                  onChange={(e) => setFilter('minScore', Number(e.target.value))}
                  className="w-full h-2 bg-[#2a2a33] rounded-lg appearance-none cursor-pointer accent-[#d9ff3f]"
                />
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-[#2a2a33] flex gap-3">
              <button
                type="button"
                onClick={() => {
                  onFiltersChange({
                    ...filters,
                    search: '',
                    category: '',
                    visualStyle: '',
                    status: '',
                    minScore: 0,
                  });
                  setIsFilterOpen(false);
                }}
                data-testid="filters-reset-btn"
                className="flex-1 py-3 rounded-lg bg-transparent border border-[#2a2a33] text-[#9ca3af] hover:text-[#fafafa] hover:border-[#5a5a64] transition-all text-sm font-medium"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => setIsFilterOpen(false)}
                data-testid="filters-apply-btn"
                className="flex-1 py-3 rounded-lg bg-[#d9ff3f] text-[#09090b] font-semibold hover:bg-[#f0ff70] transition-all text-sm"
              >
                Apply ({filteredCount})
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

interface FilterSectionProps {
  title: string;
  items: [string, string][];
  value: string;
  onChange: (value: string) => void;
}

function FilterSection({ title, items, value, onChange }: FilterSectionProps) {
  return (
    <div className="space-y-2">
      <label className="text-xs tracking-widest uppercase text-[#9ca3af]">{title}</label>
      <div className="flex flex-wrap gap-2">
        {items.map(([key, label]) => (
          <button
            key={key}
            onClick={() => onChange(key === value ? '' : key)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all border ${
              key === value
                ? 'bg-[#d9ff3f] text-[#09090b] border-[#d9ff3f]'
                : 'bg-[#121216] border-[#2a2a33] text-[#9ca3af] hover:border-[#5a5a64] hover:text-[#fafafa]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
