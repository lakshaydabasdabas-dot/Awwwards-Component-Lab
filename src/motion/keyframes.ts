/* Shared keyframe-injection helper for sub_5_w1 components.
 *
 * Injects a <style> block once per document so self-contained components can
 * define their own @keyframes without relying on a global stylesheet. Safe to
 * call from multiple components; each call uses a unique `id` and is idempotent.
 */
export function injectKeyframes(id: string, css: string) {
  if (typeof document === 'undefined') return;
  if (document.getElementById(id)) return;
  const style = document.createElement('style');
  style.id = id;
  style.textContent = css;
  document.head.appendChild(style);
}
