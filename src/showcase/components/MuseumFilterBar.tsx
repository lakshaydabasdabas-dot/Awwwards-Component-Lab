/// <reference types="vite/client" />
import { useState, useCallback, useMemo } from 'react';
import type { ComponentEntry } from '../../registry/schema';
import type { ShowcaseFilters, ShowcaseViewState } from '../types';

export interface MuseumFilterBarProps {
  filters: ShowcaseFilters;
  onFiltersChange: (f: ShowcaseFilters) => void;
  viewState: ShowcaseViewState;
  onViewChange: (vs: ShowcaseViewState) => void;
  componentCount: number;
  filteredCount: number;
}

const CATEGORY_OPTIONS: { value: string; label: string }[] = [
  { value: '01-heroes', label: 'Heroes' },
  { value: '02-navigation', label: 'Navigation' },
  { value: '03-typography', label: 'Typography' },
  { value: '04-cards', label: 'Cards' },
  { value: '05-galleries', label: 'Galleries' },
  { value: '06-scroll', label: 'Scroll' },
  { value: '07-buttons', label: 'Buttons' },
  { value: '08-data-viz', label: 'Data Viz' },
  { value: '09-ecommerce', label: 'Ecommerce' },
  { value: '10-editorial', label: 'Editorial' },
  { value: '11-forms', label: 'Forms' },
  { value: '12-footers', label: 'Footers' },
  { value: '13-experimental', label: 'Experimental' },
  { value: '14-spatial-3d', label: 'Spatial & 3D' },
];

const VISUAL_STYLE_OPTIONS = [
  'Swiss Editorial',
  'Warm Editorial',
  'Obsidian Indigo GLSL',
  'Botanical Deep Green',
  'Bauhaus Cream/Cobalt',
  'Mineral Stone',
  'Cyber Phosphor',
  'Editorial / Experimental',
];

const INTERACTION_OPTIONS = ['Interactive', 'Scroll-triggered', 'Hover-reactive', 'Click-to-play', 'Procedural', '3D Spatial'];

const STATUS_OPTIONS = [
  { value: 'production-ready', label: 'Production Ready' },
  { value: 'experimental', label: 'Experimental' },
];

export function MuseumFilterBar({ filters, onFiltersChange, viewState, onViewChange, componentCount, filteredCount }: MuseumFilterBarProps) {
  // --- ALL hooks at top (hook safety: never after an early return) ---
  const [searchFocused, setSearchFocused] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState<{ [key: string]: boolean }>({});

  const activeFilterCount = useMemo(() => {
    let n = 0;
    if (filters.search.trim()) n++;
    if (filters.category) n++;
    if (filters.visualStyle) n++;
    if (filters.status) n++;
    if (filters.minScore > 0) n++;
    return n;
  }, [filters]);

  const handleSearchChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      onFiltersChange({ ...filters, search: e.target.value });
    },
    [filters, onFiltersChange],
  );

  const handleSearchFocus = useCallback(() => setSearchFocused(true), []);
  const handleSearchBlur = useCallback(() => setSearchFocused(false), []);

  const handleClearSearch = useCallback(() => {
    onFiltersChange({ ...filters, search: '' });
  }, [filters, onFiltersChange]);

  const handleFilterChange = useCallback(
    (key: keyof ShowcaseFilters, value: string) => {
      onFiltersChange({ ...filters, [key]: value });
    },
    [filters, onFiltersChange],
  );

  const handleMinScoreChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      onFiltersChange({ ...filters, minScore: Number(e.target.value) || 0 });
    },
    [filters, onFiltersChange],
  );

  const handleClearAll = useCallback(() => {
    onFiltersChange({ ...filters, search: '', category: '', visualStyle: '', status: '', minScore: 0 });
  }, [filters, onFiltersChange]);

  const toggleDropdown = useCallback((key: string) => {
    setDropdownOpen((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const closeDropdown = useCallback(() => setDropdownOpen({}), []);

  const handleViewModeChange = useCallback(
    (mode: 'desktop' | 'mobile') => {
      onViewChange({ ...viewState, viewMode: mode });
      closeDropdown();
    },
    [viewState, onViewChange, closeDropdown],
  );

  const handleStatusChange = useCallback(
    (e: React.ChangeEvent<HTMLSelectElement>) => {
      handleFilterChange('status', e.target.value);
    },
    [handleFilterChange],
  );

  const handleCategoryChange = useCallback(
    (e: React.ChangeEvent<HTMLSelectElement>) => {
      handleFilterChange('category', e.target.value);
    },
    [handleFilterChange],
  );

  const handleInteractionChange = useCallback(
    (e: React.ChangeEvent<HTMLSelectElement>) => {
      onFiltersChange({ ...filters, interactionMode: e.target.value as ShowcaseFilters['interactionMode'] });
    },
    [filters, onFiltersChange],
  );

  const handleVisualStyleChange = useCallback(
    (e: React.ChangeEvent<HTMLSelectElement>) => {
      handleFilterChange('visualStyle', e.target.value);
    },
    [handleFilterChange],
  );

  const isDesktop = viewState.viewMode === 'desktop';
  const matchRate = componentCount > 0 ? Math.round((filteredCount / componentCount) * 100) : 0;

  return (
    <section
      className="mb-8 border border-[#2a2a33] bg-[#faf5ef] rounded-2xl p-6 md:p-8 shadow-sm"
    >
      <svg
        className="absolute inset-0 w-full h-full -z-10 pointer-events-none opacity-30"
        preserveAspectRatio="none"
      >
        <defs>
          <filter id="turbulence" x="-10%" y="-10%" width="120%" height="120%">
            <feTurbulence type="fractalNoise" baseFrequency="0.015" numOctaves="3" result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="18" xChannelSelector="R" yChannelSelector="G" />
          </filter>
          <linearGradient id="boneGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#faf5ef" />
            <stop offset="100%" stopColor="#efe5d9" />
          </linearGradient>
        </defs>
        <rect width="100%" height="100%" fill="url(#boneGrad)" filter="url(#turbulence)" />
        <circle cx="20%" cy="20%" r="140" fill="#7f1d1d" opacity="0.06" />
        <circle cx="80%" cy="75%" r="110" fill="#7f1d1d" opacity="0.04" />
        <circle cx="50%" cy="50%" r="90" fill="#292524" opacity="0.03" />
      </svg>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5">
        <div className="flex items-center gap-3">
          <span className="text-[10px] uppercase tracking-wider font-bold text-[#7f1d1d]">Filter</span>
          <span className="text-sm font-semibold text-[#292524]">{filteredCount} of {componentCount} components</span>
          {activeFilterCount > 0 && (
            <span className={`text-xs font-bold rounded-full px-2 py-0.5 ${
              activeFilterCount >= 3 ? 'bg-[#e4042b] text-[#faf5ef]' : 'bg-[#7f1d1d] text-[#faf5ef]'
            }`}>
              {activeFilterCount} active
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => handleViewModeChange('desktop')}
            aria-pressed={isDesktop}
            className={`w-9 h-9 rounded-lg text-xs font-bold transition-all ${
              isDesktop ? 'bg-[#7f1d1d] text-[#faf5ef]' : 'bg-[#fff7f0] text-[#292524] border border-[#d6c3b2] hover:bg-[#7f1d1d] hover:text-[#faf5ef]'
            }`}
          >
            D
          </button>
          <button
            onClick={() => handleViewModeChange('mobile')}
            aria-pressed={!isDesktop}
            className={`w-9 h-9 rounded-lg text-xs font-bold transition-all ${
              !isDesktop ? 'bg-[#7f1d1d] text-[#faf5ef]' : 'bg-[#fff7f0] text-[#292524] border border-[#d6c3b2] hover:bg-[#7f1d1d] hover:text-[#faf5ef]'
            }`}
          >
            M
          </button>
        </div>
      </div>

      {/* Search row */}
      <div className="relative mb-6">
        <label className="block text-[10px] uppercase tracking-wider font-bold text-[#7f1d1d] mb-2">Search components</label>
        <div className="relative">
          <input
            value={filters.search}
            onChange={handleSearchChange}
            onFocus={handleSearchFocus}
            onBlur={handleSearchBlur}
            placeholder="Search by name, category, style…"
            className={`w-full pl-10 pr-4 py-3 rounded-xl border transition-all focus:outline-none ${
              searchFocused
                ? 'border-[#7f1d1d] bg-[#fff7f0] focus:ring-2 focus:ring-[#7f1d1d]/30'
                : 'border-[#d6c3b2] bg-[#fafbf6] focus:border-[#7f1d1d]'
            } text-[#292524] text-sm`}
            aria-label="Search components"
          />
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#7f1d1d]/60">🔍</span>
          {filters.search.trim() && (
            <button
              onClick={handleClearSearch}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#7f1d1d]/50 hover:text-[#7f1d1d] transition-colors"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* Filter chips row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 mb-6">
        <div className="relative group">
          <label className="block text-[10px] uppercase tracking-wider font-bold text-[#7f1d1d] mb-2">Category</label>
          <select
            value={filters.category}
            onChange={handleCategoryChange}
            className="w-full pl-3 pr-10 py-3 rounded-xl border border-[#d6c3b2] bg-[#fafbf6] text-[#292524] text-sm focus:outline-none focus:border-[#7f1d1d] appearance-none cursor-pointer"
          >
            <option value="">All categories</option>
            {CATEGORY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[#7f1d1d]/50 pointer-events-none">▾</span>
        </div>
        <div className="relative group">
          <label className="block text-[10px] uppercase tracking-wider font-bold text-[#7f1d1d] mb-2">Visual Style</label>
          <select
            value={filters.visualStyle}
            onChange={handleVisualStyleChange}
            className="w-full pl-3 pr-10 py-3 rounded-xl border border-[#d6c3b2] bg-[#fafbf6] text-[#292524] text-sm focus:outline-none focus:border-[#7f1d1d] appearance-none cursor-pointer"
          >
            <option value="">All styles</option>
            {VISUAL_STYLE_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[#7f1d1d]/50 pointer-events-none">▾</span>
        </div>
        <div className="relative group">
          <label className="block text-[10px] uppercase tracking-wider font-bold text-[#7f1d1d] mb-2">Interaction</label>
          <select
            value={filters.interactionMode}
            onChange={handleInteractionChange}
            className="w-full pl-3 pr-10 py-3 rounded-xl border border-[#d6c3b2] bg-[#fafbf6] text-[#292524] text-sm focus:outline-none focus:border-[#7f1d1d] appearance-none cursor-pointer"
          >
            <option value="cursor">Cursor Movement</option>
            <option value="scroll">Scroll</option>
          </select>
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[#7f1d1d]/50 pointer-events-none">▾</span>
        </div>
        <div className="relative group">
          <label className="block text-[10px] uppercase tracking-wider font-bold text-[#7f1d1d] mb-2">Status</label>
          <select
            value={filters.status}
            onChange={handleStatusChange}
            className="w-full pl-3 pr-10 py-3 rounded-xl border border-[#d6c3b2] bg-[#fafbf6] text-[#292524] text-sm focus:outline-none focus:border-[#7f1d1d] appearance-none cursor-pointer"
          >
            <option value="">All statuses</option>
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[#7f1d1d]/50 pointer-events-none">▾</span>
        </div>
        <div className="relative group">
          <label className="block text-[10px] uppercase tracking-wider font-bold text-[#7f1d1d] mb-2">Min QA Score</label>
          <div className="flex items-center gap-2">
            <input
              type="range"
              min="0"
              max="100"
              step="10"
              value={filters.minScore}
              onChange={handleMinScoreChange}
              className="flex-1 h-1 bg-[#d6c3b2] rounded-lg appearance-none cursor-pointer accent-[#7f1d1d]"
            />
            <span className="text-xs font-bold text-[#7f1d1d] min-w-[28px] text-right">{filters.minScore}</span>
          </div>
        </div>
        <div className="lg:col-span-3 flex items-end">
          <button
            onClick={handleClearAll}
            disabled={activeFilterCount === 0}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
              activeFilterCount === 0
                ? 'bg-transparent text-[#9a8a78] border border-[#b8a896] hover:bg-[#efe8e0]'
                : 'bg-[#7f1d1d] text-[#faf5ef] border border-transparent hover:bg-[#641515]'
            }`}
          >
            {activeFilterCount === 0 ? 'No filters' : 'Clear All Filters'}
          </button>
        </div>
      </div>

      <div className="text-[10px] uppercase tracking-wider text-[#9a8a78] font-bold">
        Showing {matchRate}% of the laboratory catalog • {viewState.viewMode.charAt(0).toUpperCase() + viewState.viewMode.slice(1)} viewbook mode
      </div>
    </section>
  );
}

export default MuseumFilterBar;
