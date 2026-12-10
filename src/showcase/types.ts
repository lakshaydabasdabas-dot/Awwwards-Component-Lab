import type { ComponentEntry, ComponentScoreBreakdown, InteractionMode } from '../registry/schema';

export const INTERACTION_CATEGORIES: Record<InteractionMode, string> = {
  cursor: 'Cursor Movement',
  scroll: 'Scroll',
};

export interface ShowcaseFilters {
  interactionMode: InteractionMode;
  search: string;
  category: string;
  visualStyle: string;
  status: string;
  minScore: number;
}

export interface ShowcaseViewState {
  viewMode: 'desktop' | 'mobile';
  selectedComponent: ComponentEntry | null;
  isModalOpen: boolean;
}

export interface QAScoreDisplay {
  total: number;
  breakdown: ComponentScoreBreakdown;
}

export type CategoryKey = keyof typeof CATEGORIES;

export const CATEGORIES = {
  '01-heroes': 'Hero Sections',
  '02-navigation': 'Navigation Systems',
  '03-typography': 'Typography & Kinetic Text',
  '04-cards': 'Cards & Content Containers',
  '05-galleries': 'Image & Gallery',
  '06-scroll': 'Scroll & Parallax',
  '07-buttons': 'Buttons & Interactions',
  '08-data-viz': 'Data Visualization',
  '09-ecommerce': 'E-commerce',
  '10-editorial': 'Editorial Layouts',
  '11-forms': 'Forms & Inputs',
  '12-footers': 'Footers',
  '13-experimental': 'Experimental',
  '14-spatial-3d': 'Spatial & 3D',
} as const;

export const VISUAL_STYLES = [
  'Swiss',
  'Editorial',
  'Brutalist',
  'Minimalist',
  'Maximalist',
  'Retro-Futurism',
  'Cybernetic',
  'Spatial 3D',
  'Organic',
  'Cinematic',
  'Liquid',
  'Monochrome',
] as const;

export const INTERACTION_TYPES = [
  'Hover Reveal',
  'Scroll-Triggered',
  'Drag & Drop',
  'Click Transition',
  'Magnetic',
  'Parallax',
  'Morphing',
  'Staggered',
  'Gestural',
  'Audio-Reactive',
] as const;

export const STATUS_OPTIONS = [
  'production-ready',
  'experimental',
] as const;

export function computeTotalScore(scores: ComponentScoreBreakdown): number {
  return (
    scores.visual_originality +
    scores.visual_craftsmanship +
    scores.interaction_quality +
    scores.typography_composition +
    scores.responsive_behaviour +
    scores.accessibility +
    scores.performance +
    scores.reusability
  );
}

export function gradeLabel(score: number): string {
  if (score >= 96) return 'Exceptional';
  if (score >= 93) return 'Excellent';
  if (score >= 90) return 'Approved';
  return 'Below Bar';
}

export function gradeColor(score: number): string {
  if (score >= 96) return 'text-[#d9ff3f]';
  if (score >= 93) return 'text-[#00ff9f]';
  if (score >= 90) return 'text-[#00d4ff]';
  return 'text-[#ff6b6b]';
}
