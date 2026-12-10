import type {
  ComponentEntry,
  ComponentScoreBreakdown,
} from './schema';
import registry from './components.json';

/**
 * Central Registry — `sub_10_w1` (Central Registry Architect)
 *
 * Single source of truth for all Awwwards Component Lab components.
 *
 * Publishing rule (hard gate): only components approved >=90/100 by QA
 * (`sub_9`) may appear in `components` with `accepted: true`. Components
 * below the bar, or still awaiting QA, must NOT be published here.
 *
 * This barrel re-exports the typed registry data plus query helpers so the
 * Showcase app (`src/showcase/App.tsx`) and other consumers can read it
 * safely without importing the raw JSON directly.
 */

export type { ComponentEntry, ComponentScoreBreakdown };

export interface RegistryMeta {
  target_components: number;
  min_acceptance_score: number;
}

export interface RegistryPayload {
  meta: RegistryMeta;
  components: ComponentEntry[];
  rejected: ComponentEntry[];
}

/** Raw registry payload (typed). */
export const registryPayload: RegistryPayload = registry as unknown as RegistryPayload;

/** The QA-accepted component list (accepted && total_score >= min_acceptance_score). */
export const acceptedComponents: ComponentEntry[] = (
  registryPayload.components.filter(
    (c) => c.accepted && c.total_score >= registryPayload.meta.min_acceptance_score
  )
);

/** All components regardless of acceptance status. */
export const allComponents: ComponentEntry[] = registryPayload.components;

/** All rejected components (logged by QA in docs/REJECTED_COMPONENTS.md). */
export const rejectedComponents: ComponentEntry[] = registryPayload.rejected;

/** Registry meta (targets & acceptance bar). */
export const registryMeta: RegistryMeta = registryPayload.meta;

/**
 * Return the number of QA-accepted components currently published.
 */
export function acceptedCount(): number {
  return acceptedComponents.length;
}

/**
 * Return the total number of components registered (accepted + unaccepted).
 */
export function totalCount(): number {
  return allComponents.length;
}

/**
 * Look up a single accepted component by its unique ID.
 */
export function getComponentById(id: string): ComponentEntry | undefined {
  return acceptedComponents.find((c) => c.id === id);
}

/**
 * Return accepted components filtered by category (e.g. '01-heroes').
 */
export function getComponentsByCategory(category: string): ComponentEntry[] {
  return acceptedComponents.filter((c) => c.category === category);
}

/**
 * Return the distinct categories present among accepted components.
 */
export function getCategories(): string[] {
  return [...new Set(acceptedComponents.map((c) => c.category))].sort();
}

/**
 * Return accepted components filtered by status.
 */
export function getComponentsByStatus(
  status: ComponentEntry['status']
): ComponentEntry[] {
  return acceptedComponents.filter((c) => c.status === status);
}

/**
 * Return accepted components owned by a given agent (e.g. 'sub_2_w1').
 */
export function getComponentsByOwner(owner_agent: string): ComponentEntry[] {
  return acceptedComponents.filter((c) => c.owner_agent === owner_agent);
}

/**
 * Default export: the accepted component list (convenient for Showcase).
 */
export default acceptedComponents;
