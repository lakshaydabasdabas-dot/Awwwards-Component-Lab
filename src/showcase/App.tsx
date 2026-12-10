/// <reference types="vite/client" />
import { useEffect, useMemo, useState } from 'react';
import { Coffee, ExternalLink, Sparkles, Terminal } from 'lucide-react';
import registry from '../registry/components.json';
import type { ComponentEntry, InteractionMode } from '../registry/schema';
import { INTERACTION_CATEGORIES, type ShowcaseFilters, type ShowcaseViewState } from './types';
import { FilterBar } from './components/FilterBar';
import { ComponentCard } from './components/ComponentCard';
import { ComponentModal } from './components/ComponentModal';
import { BuyCoffeeModal } from './components/BuyCoffeeModal';
import { ApiModal } from './components/ApiModal';
import { ShareModal } from './components/ShareModal';
import { GITHUB_REPO_URL } from './communityConfig';

const TSX_GLOB = import.meta.glob('../components/**/*.tsx');

const SKIP_BASENAMES = new Set([
  'preview.tsx',
  'nav-types.ts',
  'gallery-types.ts',
  'useReducedMotion.ts',
  'useScrollProgress.ts',
]);

function normalizeEntry(raw: Partial<ComponentEntry>, fallbackPath = ''): ComponentEntry {
  const extra = raw as Record<string, unknown>;
  const rawSp = raw.source_path || extra.file || extra.path || fallbackPath || '';
  const sp = String(rawSp).replace(/^.*\/src\//, 'src/').replace(/^\.\//, '');
  const parts = sp.split('/');
  const inferredCat = parts.find((p) => /^\d{2}-/.test(p)) || '01-heroes';
  const baseName = (parts[parts.length - 1] || raw.name || 'Component').replace(/\.tsx$/, '');
  const emptyScores = {
    visual_originality: 0,
    visual_craftsmanship: 0,
    interaction_quality: 0,
    typography_composition: 0,
    responsive_behaviour: 0,
    accessibility: 0,
    performance: 0,
    reusability: 0,
  };
  const s = raw.scores || emptyScores;
  return {
    id: String(raw.id || baseName),
    name: String(raw.name || baseName),
    category: String(raw.category || inferredCat),
    visual_style: String(raw.visual_style || 'Editorial / Experimental'),
    interaction_type: String(raw.interaction_type || 'Interactive'),
    interaction_mode: raw.interaction_mode,
    interaction_modes: Array.isArray(raw.interaction_modes) ? raw.interaction_modes : undefined,
    status: raw.status === 'experimental' ? 'experimental' : 'production-ready',
    owner_agent: String(raw.owner_agent || 'swarm'),
    source_path: sp,
    description: String(raw.description || `Original UI component from ${inferredCat}`),
    usage_example: String(raw.usage_example || ''),
    reference_attribution: String(raw.reference_attribution || ''),
    verified_award_reference: Boolean(raw.verified_award_reference),
    preview_desktop: raw.preview_desktop || undefined,
    preview_mobile: raw.preview_mobile || undefined,
    total_score: typeof raw.total_score === 'number' ? raw.total_score : 0,
    scores: s,
    accepted: Boolean(raw.accepted) && (typeof raw.total_score === 'number' ? raw.total_score >= 90 : false),
    credit: raw.credit || undefined,
    credit_url: raw.credit_url || undefined,
    featured_rank: typeof extra.featured_rank === 'number' ? extra.featured_rank : undefined,
  };
}

function buildCatalog(): ComponentEntry[] {
  const byPath = new Map<string, ComponentEntry>();
  const addRaw = (item: unknown) => {
    if (!item || typeof item !== 'object') return;
    const rec = item as Partial<ComponentEntry> & { components?: unknown[]; entries?: unknown[] };
    if (Array.isArray(rec.components)) {
      rec.components.forEach(addRaw);
      return;
    }
    if (Array.isArray(rec.entries)) {
      rec.entries.forEach(addRaw);
      return;
    }
    const norm = normalizeEntry(rec);
    const key = norm.source_path || norm.id;
    if (key) byPath.set(key, norm);
  };

  if (Array.isArray(registry.components)) {
    registry.components.forEach(addRaw);
  }

  Object.keys(TSX_GLOB).forEach((globKey) => {
    const rel = globKey.replace(/^\.\.\//, 'src/');
    const file = rel.split('/').pop() || '';
    if (SKIP_BASENAMES.has(file) || file.endsWith('.d.ts')) return;
    if (!byPath.has(rel)) {
      byPath.set(
        rel,
        normalizeEntry(
          {
            status: 'experimental',
            total_score: 0,
            accepted: false,
            scores: {
              visual_originality: 0,
              visual_craftsmanship: 0,
              interaction_quality: 0,
              typography_composition: 0,
              responsive_behaviour: 0,
              accessibility: 0,
              performance: 0,
              reusability: 0,
            },
          },
          rel,
        ),
      );
    }
  });

  return [...byPath.values()]
    .sort((a, b) => (b.featured_rank ?? 0) - (a.featured_rank ?? 0) || a.category.localeCompare(b.category) || a.id.localeCompare(b.id))
    .flatMap((base) => {
      const modes: InteractionMode[] =
        Array.isArray(base.interaction_modes)
          ? base.interaction_modes
          : ['cursor'];
      return modes.map((mode) => ({
        ...base,
        id: `${base.id}:${mode}`,
        base_id: base.id,
        interaction_mode: mode,
        interaction_modes: modes,
        interaction_type: INTERACTION_CATEGORIES[mode],
      }));
    });
}

const DEFAULT_FILTERS: ShowcaseFilters = {
  interactionMode: 'scroll',
  search: '',
  category: '',
  visualStyle: '',
  status: '',
  minScore: 0,
};

export function ShowcaseApp() {
  const catalog = useMemo(() => buildCatalog(), []);
  const [filters, setFilters] = useState<ShowcaseFilters>(DEFAULT_FILTERS);
  const [viewState, setViewState] = useState<ShowcaseViewState>({
    viewMode: 'desktop',
    selectedComponent: null,
    isModalOpen: false,
  });
  const [coffeeOpen, setCoffeeOpen] = useState(false);
  const [apiOpen, setApiOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setCoffeeOpen(true), 600);
    return () => window.clearTimeout(timer);
  }, []);

  const dismissCoffee = () => setCoffeeOpen(false);

  const modeCounts = useMemo(() => {
    const counts: Record<InteractionMode, number> = { cursor: 0, scroll: 0 };
    for (const c of catalog) {
      const m = c.interaction_mode ?? 'cursor';
      counts[m] += 1;
    }
    return counts;
  }, [catalog]);

  const approvedInModeCount = useMemo(
    () =>
      catalog.filter(
        (c) => (c.interaction_mode ?? 'cursor') === filters.interactionMode && c.accepted && c.total_score >= 90,
      ).length,
    [catalog, filters.interactionMode],
  );

  const filtered = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    return catalog.filter((c) => {
      if ((c.interaction_mode ?? 'cursor') !== filters.interactionMode) return false;
      if (filters.minScore > 0 && c.total_score < filters.minScore) return false;
      if (filters.category && c.category !== filters.category) return false;
      if (filters.status && c.status !== filters.status) return false;
      if (filters.visualStyle) {
        const hay = `${c.visual_style} ${c.name} ${c.description}`.toLowerCase();
        const needle = filters.visualStyle.toLowerCase();
        const aliases: Record<string, string[]> = {
          brutalist: ['brutal', 'neo-brutal'],
          'retro-futurism': ['retro', 'futuris'],
          'spatial 3d': ['spatial', '3d'],
          monochrome: ['mono'],
          liquid: ['liquid', 'glass', 'metallic'],
        };
        const keys = aliases[needle] ?? [needle];
        if (!keys.some((k) => hay.includes(k))) {
          return false;
        }
      }
      if (q) {
        const hay = `${c.id} ${c.base_id || ''} ${c.name} ${c.category} ${c.visual_style} ${c.interaction_type} ${c.owner_agent}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [catalog, filters]);

  const handleModalModeSwitch = (nextMode: InteractionMode) => {
    setViewState((vs) => {
      if (!vs.selectedComponent) return vs;
      const baseId = vs.selectedComponent.base_id || vs.selectedComponent.id;
      const match = catalog.find(
        (c) => (c.base_id || c.id) === baseId && c.interaction_mode === nextMode,
      );
      return match ? { ...vs, selectedComponent: match } : vs;
    });
  };

  return (
    <main className="min-h-screen bg-[#09090b] text-[#fafafa] px-6 md:px-10 py-12 max-w-[1440px] mx-auto">
      <header className="mb-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-[#2a2a33] pb-8">
        <div>
          <p className="text-xs tracking-[0.24em] uppercase text-[#d9ff3f]">
            60-Agent Design Laboratory · Live Interactive Gallery
          </p>
          <h1 className="text-4xl md:text-6xl font-semibold tracking-tight mt-3">
            Awwwards Component Lab
          </h1>
          <p className="mt-3 text-[#9ca3af] max-w-2xl">
            Explore interactive components across 2 interaction modes — Scroll and Cursor Movement. Switch tabs below to inspect each mode.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {GITHUB_REPO_URL && (
            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="github-repo-link"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-[#fafafa] text-[#09090b] border border-[#fafafa] hover:bg-[#e4e4e7] shadow-[0_0_20px_rgba(255,255,255,0.14)] transition-all"
            >
              <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 fill-current shrink-0" aria-hidden="true">
                <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
              </svg>
              GitHub <ExternalLink className="h-3 w-3 opacity-75" />
            </a>
          )}
          <button
            type="button"
            onClick={() => setApiOpen(true)}
            data-testid="open-api-btn"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-[#2a2a33] bg-[#121216] text-[#67e8f9] hover:border-[#67e8f9]/50 transition-all"
          >
            <Terminal className="h-3.5 w-3.5" />
            API
          </button>
          <button
            type="button"
            onClick={() => setShareOpen(true)}
            data-testid="open-share-btn"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-[#2a2a33] bg-[#121216] text-[#fafafa] hover:border-[#d9ff3f]/50 transition-all"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#d9ff3f]" />
            Share Idea
          </button>
          <button
            type="button"
            onClick={() => setCoffeeOpen(true)}
            data-testid="open-coffee-btn"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-[#d9ff3f]/40 bg-[#d9ff3f]/10 text-[#d9ff3f] hover:bg-[#d9ff3f] hover:text-[#09090b] transition-all"
          >
            <Coffee className="h-3.5 w-3.5" />
            Buy Me a Coffee
          </button>
          <button
            onClick={() => setFilters((f) => ({ ...f, minScore: f.minScore >= 90 ? 0 : 90 }))}
            aria-pressed={filters.minScore >= 90}
            className={`px-4 py-2 rounded-xl text-xs font-semibold border transition-all ${
              filters.minScore >= 90
                ? 'bg-[#00d4ff] text-[#09090b] border-[#00d4ff]'
                : 'bg-[#121216] text-[#9ca3af] border-[#2a2a33] hover:text-[#fafafa]'
            }`}
          >
            QA 90+ Only ({approvedInModeCount})
          </button>
        </div>
      </header>

      <FilterBar
        filters={filters}
        onFiltersChange={setFilters}
        viewState={viewState}
        onViewChange={setViewState}
        modeCounts={modeCounts}
        filteredCount={filtered.length}
      />

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#2a2a33] bg-[#121216] p-12 text-center">
          <p className="text-[#fafafa] font-medium mb-2">No components match current filters</p>
          <button
            onClick={() => setFilters({ ...DEFAULT_FILTERS, interactionMode: filters.interactionMode })}
            className="mt-2 px-4 py-2 rounded-lg bg-[#d9ff3f] text-[#09090b] text-xs font-semibold"
          >
            Reset Sub-Filters
          </button>
        </div>
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filtered.map((component) => (
            <ComponentCard
              key={component.id}
              component={component}
              viewMode={viewState.viewMode}
              onOpen={(c) =>
                setViewState((vs) => ({ ...vs, selectedComponent: c, isModalOpen: true }))
              }
            />
          ))}
        </section>
      )}

      <ComponentModal
        component={viewState.selectedComponent}
        viewMode={viewState.viewMode}
        isOpen={viewState.isModalOpen}
        onClose={() => setViewState((vs) => ({ ...vs, isModalOpen: false }))}
        onViewModeChange={(viewMode) => setViewState((vs) => ({ ...vs, viewMode }))}
        onInteractionModeChange={handleModalModeSwitch}
      />

      <BuyCoffeeModal isOpen={coffeeOpen} onDismiss={dismissCoffee} />
      <ApiModal isOpen={apiOpen} onClose={() => setApiOpen(false)} />
      <ShareModal isOpen={shareOpen} onClose={() => setShareOpen(false)} />
    </main>
  );
}
