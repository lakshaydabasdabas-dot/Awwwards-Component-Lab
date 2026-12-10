/// <reference types="vite/client" />
import type React from 'react';

export const COMPONENT_MODULES = import.meta.glob('../components/**/*.tsx') as Record<
  string,
  () => Promise<Record<string, unknown>>
>;

export const COMPONENT_RAW_MODULES = import.meta.glob('../components/**/*.tsx', {
  query: '?raw',
  import: 'default',
}) as Record<string, () => Promise<string>>;

function lookupBySourcePath<T>(modules: Record<string, T>, sourcePath: string): T | undefined {
  const clean = sourcePath
    .replace(/^.*\/src\/components\//, '')
    .replace(/^src\/components\//, '')
    .replace(/^components\//, '');
  const exactKey = `../components/${clean}`;
  if (modules[exactKey]) return modules[exactKey];
  const base = clean.split('/').pop();
  if (!base) return undefined;
  const match = Object.keys(modules).find((k) => k.endsWith(`/${base}`));
  return match ? modules[match] : undefined;
}

export function resolveModuleLoader(sourcePath: string) {
  return lookupBySourcePath(COMPONENT_MODULES, sourcePath);
}

export function resolveRawSourceLoader(sourcePath: string) {
  return lookupBySourcePath(COMPONENT_RAW_MODULES, sourcePath);
}

export function extractReactComponent(
  mod: Record<string, unknown>,
): React.ComponentType<Record<string, unknown>> | null {
  const candidate =
    mod.default ??
    Object.entries(mod).find(([name, val]) => /^[A-Z]/.test(name) && typeof val === 'function')?.[1];
  return typeof candidate === 'function'
    ? (candidate as React.ComponentType<Record<string, unknown>>)
    : null;
}

export function releaseWebGLContexts(container: HTMLElement | null): () => void {
  if (!container) return () => {};
  const seen = new Set<HTMLCanvasElement>(container.querySelectorAll('canvas'));
  const collect = (node: Node) => {
    if (node instanceof HTMLCanvasElement) seen.add(node);
    else if (node instanceof Element) node.querySelectorAll('canvas').forEach((c) => seen.add(c));
  };
  const mo = new MutationObserver((muts) => muts.forEach((m) => m.addedNodes.forEach(collect)));
  mo.observe(container, { childList: true, subtree: true });

  return () => {
    mo.takeRecords().forEach((m) => m.addedNodes.forEach(collect));
    mo.disconnect();
    container.querySelectorAll('canvas').forEach((c) => seen.add(c));
    if (seen.size === 0) return;
    // Defer past React StrictMode double-effect cleanup: only lose contexts once truly detached.
    queueMicrotask(() => {
      seen.forEach((canvas) => {
        if (canvas.isConnected) return;
        try {
          const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
          gl?.getExtension('WEBGL_lose_context')?.loseContext();
        } catch {
          // ignore 2D canvases or already-lost contexts
        }
      });
    });
  };
}
