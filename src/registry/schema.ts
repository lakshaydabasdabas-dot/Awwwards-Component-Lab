export type InteractionMode = 'cursor' | 'scroll';

export interface ComponentScoreBreakdown {
  visual_originality: number; // /20
  visual_craftsmanship: number; // /20
  interaction_quality: number; // /15
  typography_composition: number; // /10
  responsive_behaviour: number; // /10
  accessibility: number; // /10
  performance: number; // /10
  reusability: number; // /5
}

export interface ComponentEntry {
  id: string;
  base_id?: string;
  name: string;
  category: string;
  visual_style: string;
  interaction_type: string;
  interaction_mode?: InteractionMode;
  interaction_modes?: InteractionMode[];
  status: 'production-ready' | 'experimental';
  owner_agent: string;
  source_path: string;
  description: string;
  usage_example: string;
  reference_attribution: string;
  verified_award_reference: boolean;
  preview_desktop?: string;
  preview_mobile?: string;
  total_score: number;
  scores: ComponentScoreBreakdown;
  accepted: boolean;
  verified_by?: string;
  credit?: string;
  credit_url?: string;
  featured_rank?: number;
}
