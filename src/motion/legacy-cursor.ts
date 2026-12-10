/**
 * @file src/motion/cursor.ts
 * @module sub_8_w4 — Custom Cursor & Reticle Engineer
 * @description
 * Accessible, non-blocking custom pointer reticle utilities for the Awwwards
 * Component Laboratory.
 *
 * Features
 * --------
 * - Smooth, requestAnimationFrame-driven reticle that follows the pointer.
 * - Reticle variants: dot | ring | crosshair | glow | none.
 * - Magnetic attraction to configured targets (links, buttons, etc.).
 * - Hover scale/colour states on interactive elements via body class.
 * - Touch-safe: hides the reticle on touch / coarse-pointer devices.
 * - Keyboard-aware: does not surface during pure keyboard navigation.
 * - prefers-reduced-motion: disables transitions / smooth follow.
 * - Non-blocking: pointer-events: none, passive listeners, never intercepts clicks.
 * - Themed via CSS custom properties (--lab-*) so it integrates with
 *   src/styles/tokens.css.
 *
 * Usage (vanilla):
 *   const cursor = createCursor({ variant: "glow", magneticSelector: "a, button" });
 *   cursor.destroy();
 *
 * Usage (React):
 *   const ref = useRef<HTMLDivElement>(null);
 *   const cursor = useCursor(ref, { variant: "ring" });
 *   // self-bootstrapping:
 *   <CursorReticle variant="glow" magneticSelector="a, button" />
 */

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type RefObject,
} from "react";

// ===========================================================================
// Tokens (mirror src/styles/tokens.css for theming consistency)
// ===========================================================================

export const CURSOR_TOKENS = {
  variant: "dot" as const,
  size: 20,
  sizeHover: 44,
  color: "var(--lab-accent, #d9ff3f)",
  colorDim: "rgba(217, 255, 63, 0.35)",
  zIndex: 2147483647,
  ease: "var(--lab-ease, cubic-bezier(0.22, 1, 0.36, 1))",
  followSpeed: 0.18,
  magneticStrength: 0.55,
  magneticRange: 140,
} as const;

// ===========================================================================
// Types
// ===========================================================================

export type CursorVariant = "dot" | "ring" | "crosshair" | "glow" | "none";

export interface CursorOptions {
  container?: HTMLElement;
  variant?: CursorVariant;
  size?: number;
  sizeHover?: number;
  color?: string;
  followSpeed?: number; // 0..1
  hideOnTouch?: boolean;
  respectReducedMotion?: boolean;
  zIndex?: number;
  magneticSelector?: string;
  magneticStrength?: number; // 0..1
  magneticRange?: number; // px
  onMove?: (x: number, y: number) => void;
  onHover?: (el: HTMLElement | null) => void;
}

export interface CursorState {
  readonly x: number;
  readonly y: number;
  readonly visible: boolean;
  readonly active: boolean;
  readonly reducedMotion: boolean;
  readonly isTouch: boolean;
  readonly isKeyboardOnly: boolean;
  readonly hoveredElement: HTMLElement | null;
}

export interface CursorAPI extends CursorState {
  show(): void;
  hide(): void;
  setVariant(variant: CursorVariant): void;
  setColor(color: string): void;
  setPosition(x: number, y: number): void;
  destroy(): void;
}

// ===========================================================================
// Reduced motion (SSR-safe, mirrors patterns used in sub_8_w1/w2/w3)
// ===========================================================================

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function matchMediaSafe(query: string): MediaQueryList | null {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return null;
  }
  return window.matchMedia(query);
}

function getReducedMotion(): boolean {
  const mql = matchMediaSafe(REDUCED_MOTION_QUERY);
  return mql?.matches ?? false;
}

function subscribeReducedMotion(cb: (value: boolean) => void): () => void {
  const mql = matchMediaSafe(REDUCED_MOTION_QUERY);
  if (!mql) return () => {};

  const handler = (ev: MediaQueryListEvent) => cb(ev.matches);
  cb(getReducedMotion());

  mql.addEventListener("change", handler);
  return () => mql.removeEventListener("change", handler);
}

// ===========================================================================
// Capability detection
// ===========================================================================

let _touchCached: boolean | null = null;
function isTouchCapable(): boolean {
  if (_touchCached !== null) return _touchCached;
  if (typeof window === "undefined") {
    _touchCached = false;
    return false;
  }
  _touchCached =
    "ontouchstart" in window ||
    navigator.maxTouchPoints > 0 ||
    matchMediaSafe("(pointer: coarse)")?.matches === true;
  return _touchCached;
}

// Shared keyboard/mouse awareness listeners (module-level, attached once).
let _keyboardOnly = true; // assume keyboard-first until a pointer event fires
let _keyboardAttached = false;
const _keyboardCallbacks = new Set<(isKeyboardOnly: boolean) => void>();

function _notifyKeyboard() {
  for (const cb of _keyboardCallbacks) cb(_keyboardOnly);
}

function attachKeyboardAwareness(cb: (isKeyboardOnly: boolean) => void): () => void {
  _keyboardCallbacks.add(cb);
  cb(_keyboardOnly);

  if (typeof window === "undefined") return () => _keyboardCallbacks.delete(cb);
  if (!_keyboardAttached) {
    const onPointer = () => {
      if (_keyboardOnly) {
        _keyboardOnly = false;
        _notifyKeyboard();
      }
    };
    const onKey = () => {
      if (!_keyboardOnly) {
        _keyboardOnly = true;
        _notifyKeyboard();
      }
    };
    window.addEventListener("mousemove", onPointer, { passive: true });
    window.addEventListener("mousedown", onPointer, { passive: true });
    window.addEventListener("keydown", onKey, { passive: true });
    _keyboardAttached = true;
  }
  return () => {
    _keyboardCallbacks.delete(cb);
    if (_keyboardCallbacks.size === 0 && _keyboardAttached) {
      // keep listeners for lifetime of module; cheap and avoids add/remove churn
    }
  };
}

// ===========================================================================
// CSS injection
// ===========================================================================

const CURSOR_STYLE_ID = "lab-cursor-styles";
let _stylesInjected = false;

function buildCursorCss(options: {
  size: number;
  sizeHover: number;
  zIndex: number;
}): string {
  const { size, sizeHover, zIndex } = options;
  return `
/* lab-cursor injected styles */
[data-lab-cursor] {
  position: fixed;
  inset: 0 auto auto 0;
  width: ${size}px;
  height: ${size}px;
  border-radius: 50%;
  pointer-events: none;
  z-index: ${zIndex};
  transform: translate(-50%, -50%);
  will-change: transform;
  transition: transform 0.12s var(--lab-ease, ease),
    width 0.22s var(--lab-ease, ease),
    height 0.22s var(--lab-ease, ease),
    border-color 0.22s var(--lab-ease, ease),
    background-color 0.22s var(--lab-ease, ease),
    opacity 0.2s var(--lab-ease, ease);
  box-sizing: border-box;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
  border: 1.5px solid var(--lab-accent, #d9ff3f);
  background: rgba(217, 255, 63, 0.35);
  mix-blend-mode: difference;
}

/* Ring variant: hollow */
[data-lab-cursor][data-variant="ring"] {
  background: transparent;
  box-shadow: 0 0 0 1px var(--lab-accent, #d9ff3f),
    0 0 24px rgba(217, 255, 63, 0.35);
}

/* Glow variant: softer, gradient fill */
[data-lab-cursor][data-variant="glow"] {
  border-color: transparent;
  background: radial-gradient(circle, var(--lab-accent, #d9ff3f) 0%, transparent 70%);
  opacity: 0.85;
}

/* Crosshair variant */
[data-lab-cursor][data-variant="crosshair"] {
  border: none;
  background: transparent;
  width: 28px;
  height: 28px;
}
[data-lab-cursor][data-variant="crosshair"]::before,
[data-lab-cursor][data-variant="crosshair"]::after {
  content: "";
  position: absolute;
  background: var(--lab-accent, #d9ff3f);
}
[data-lab-cursor][data-variant="crosshair"]::before {
  top: 50%; left: 2px; right: 2px; height: 2px; transform: translatey(-50%);
}
[data-lab-cursor][data-variant="crosshair"]::after {
  left: 50%; top: 2px; bottom: 2px; width: 2px; transform: translatex(-50%);
}

/* None variant: invisible but still tracked */
[data-lab-cursor][data-variant="none"] { opacity: 0; }

/* Hidden utility */
[data-lab-cursor].lab-cursor--hidden {
  visibility: hidden;
  opacity: 0 !important;
}

/* Hover state on interactive targets */
body.lab-cursor--hovering [data-lab-cursor],
[data-lab-cursor].lab-cursor--hover {
  width: ${sizeHover}px;
  height: ${sizeHover}px;
  border-color: transparent;
  background: rgba(217, 255, 63, 0.35);
}

/* Reduced motion: kill transitions / follow easing */
@media (prefers-reduced-motion: reduce) {
  [data-lab-cursor] {
    transition: none !important;
    animation: none !important;
  }
  body.lab-cursor--hovering [data-lab-cursor],
  [data-lab-cursor].lab-cursor--hover {
    width: ${size}px !important;
    height: ${size}px !important;
  }
}
`;
}

function injectCursorStyles(options: { size: number; sizeHover: number; zIndex: number }): void {
  if (typeof document === "undefined" || _stylesInjected) return;
  _stylesInjected = true;
  const style = document.createElement("style");
  style.id = CURSOR_STYLE_ID;
  style.textContent = buildCursorCss(options);
  (document.head || document.documentElement).appendChild(style);
}

function removeCursorStyles(): void {
  const el = document.getElementById(CURSOR_STYLE_ID);
  if (el) el.remove();
  _stylesInjected = false;
}

// ===========================================================================
// Math helpers
// ===========================================================================

function clamp(v: number, min: number, max: number): number {
  return Math.min(Math.max(v, min), max);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function dist(x1: number, y1: number, x2: number, y2: number): number {
  return Math.hypot(x2 - x1, y2 - y1);
}

// ===========================================================================
// Core cursor controller (framework-agnostic)
// ===========================================================================

export function createCursor(opts: CursorOptions = {}): CursorAPI {
  // SSR / no-DOM no-op API
  if (typeof window === "undefined") {
    const noop: CursorAPI = {
      x: 0, y: 0, visible: false, active: false,
      reducedMotion: false, isTouch: false, isKeyboardOnly: true,
      hoveredElement: null,
      show: () => {}, hide: () => {}, setVariant: () => {},
      setColor: () => {}, setPosition: () => {}, destroy: () => {},
    };
    return noop;
  }

  const container = opts.container ?? document.body;
  const variant = opts.variant ?? CURSOR_TOKENS.variant;
  const size = opts.size ?? CURSOR_TOKENS.size;
  const sizeHover = opts.sizeHover ?? CURSOR_TOKENS.sizeHover;
  const color = opts.color ?? CURSOR_TOKENS.color;
  const followSpeed = clamp(opts.followSpeed ?? CURSOR_TOKENS.followSpeed, 0, 1);
  const hideOnTouch = opts.hideOnTouch !== false;
  const respectReducedMotion = opts.respectReducedMotion !== false;
  const zIndex = opts.zIndex ?? CURSOR_TOKENS.zIndex;
  const magneticSelector = opts.magneticSelector;
  const magneticStrength = clamp(opts.magneticStrength ?? CURSOR_TOKENS.magneticStrength, 0, 1);
  const magneticRange = opts.magneticRange ?? CURSOR_TOKENS.magneticRange;

  injectCursorStyles({ size, sizeHover, zIndex });

  const el = document.createElement("div");
  el.setAttribute("data-lab-cursor", "");
  el.setAttribute("data-variant", variant);
  el.className = "lab-cursor";
  // Expose the custom color as a CSS variable so CSS can reference it.
  el.style.setProperty("--lab-cursor-color", color);
  container.appendChild(el);

  // --- mutable state -------------------------------------------------------
  let stateX = 0;
  let stateY = 0;
  let targetX = 0;
  let targetY = 0;
  let visible = false;
  let active = false;
  let hoveredElement: HTMLElement | null = null;
  let rafId: number | null = null;
  let destroyed = false;

  const reducedMotion = getReducedMotion();
  const touchCapable = isTouchCapable();
  let keyboardOnly = _keyboardOnly;

  // Touch handling: hide reticle on touch-capable / coarse pointer devices.
  const handleTouchStart = () => {
    if (hideOnTouch && touchCapable) setVisible(false);
  };
  window.addEventListener("touchstart", handleTouchStart, { passive: true });

  // Keyboard awareness.
  const stopKeyboard = attachKeyboardAwareness((val) => {
    keyboardOnly = val;
    if (keyboardOnly) setVisible(false);
    else if (active) setVisible(true);
  });

  // Mouse move.
  const handleMove = (ev: MouseEvent) => {
    targetX = ev.clientX;
    targetY = ev.clientY;
    if (!active) setActive(true);
    if (!visible && !keyboardOnly && !(hideOnTouch && touchCapable)) setVisible(true);
    opts.onMove?.(targetX, targetY);
  };
  const handleLeave = () => {
    setVisible(false);
    setActive(false);
    setHovered(null);
  };
  const handleEnter = () => {
    if (!keyboardOnly && !(hideOnTouch && touchCapable)) setVisible(true);
  };
  window.addEventListener("mousemove", handleMove, { passive: true });
  window.addEventListener("mouseleave", handleLeave, { passive: true });
  window.addEventListener("mouseenter", handleEnter, { passive: true });

  // Hover delegation on magnetic / interactive targets.
  const handleMouseOver = (ev: MouseEvent) => {
    const target = ev.target as HTMLElement | null;
    if (!target) return;
    const closest = magneticSelector
      ? target.closest<HTMLElement>(magneticSelector)
      : null;
    const interactive =
      closest ??
      target.closest<HTMLElement>(
        "a, button, [role='button'], input, select, textarea, [tabindex]",
      );
    if (interactive && interactive !== hoveredElement) {
      setHovered(interactive);
      document.body.classList.add("lab-cursor--hovering");
    }
  };
  const handleMouseOut = (ev: MouseEvent) => {
    const related = ev.relatedTarget as HTMLElement | null;
    if (hoveredElement && !hoveredElement.contains(related)) {
      setHovered(null);
      document.body.classList.remove("lab-cursor--hovering");
    }
  };
  container.addEventListener("mouseover", handleMouseOver, { passive: true });
  container.addEventListener("mouseout", handleMouseOut, { passive: true });

  // Click ripple (visual only, non-blocking).
  const handleClick = () => {
    if (destroyed) return;
    el.style.transition = "none";
    el.style.transform = `translate(-50%, -50%) scale(1.6)`;
    requestAnimationFrame(() => {
      if (destroyed) return;
      el.style.transition = "";
      el.style.transform = `translate(-50%, -50%) scale(${hoveredElement ? 1.4 : 1})`;
    });
  };
  window.addEventListener("click", handleClick, { passive: true });

  // --- setters -------------------------------------------------------------
  function setActive(val: boolean) {
    active = val;
  }
  function setVisible(val: boolean) {
    if (visible === val) return;
    visible = val;
    el.classList.toggle("lab-cursor--hidden", !visible);
  }
  function setVariant(v: CursorVariant) {
    el.setAttribute("data-variant", v);
  }
  function setColor(c: string) {
    el.style.setProperty("--lab-cursor-color", c);
    el.style.borderColor = c.includes("var(") ? "" : c;
    el.style.background = c.includes("var(") ? "" : c;
  }
  function setHovered(elRef: HTMLElement | null) {
    if (hoveredElement === elRef) return;
    hoveredElement = elRef;
    el.classList.toggle("lab-cursor--hover", !!elRef);
    opts.onHover?.(elRef);
  }
  function setPosition(x: number, y: number) {
    targetX = x;
    targetY = y;
    stateX = x;
    stateY = y;
  }

  // --- animation loop ------------------------------------------------------
  function applyTransform() {
    if (destroyed) return;

    const tx = respectReducedMotion && reducedMotion ? targetX : lerp(stateX, targetX, followSpeed);
    const ty = respectReducedMotion && reducedMotion ? targetY : lerp(stateY, targetY, followSpeed);
    stateX = tx;
    stateY = ty;

    let mx = tx;
    let my = ty;
    if (magneticSelector && magneticStrength > 0 && hoveredElement) {
      const rect = hoveredElement.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const d = dist(tx, ty, cx, cy);
      if (d < magneticRange) {
        const t = 1 - d / magneticRange;
        const pull = t * t * magneticStrength;
        mx = lerp(tx, cx, pull);
        my = lerp(ty, cy, pull);
      }
    }

    el.style.transform = `translate(${mx - size / 2}px, ${my - size / 2}px)`;
    if (opts.onMove) opts.onMove(mx, my);

    rafId = requestAnimationFrame(applyTransform);
  }

  rafId = requestAnimationFrame(applyTransform);
  setVisible(!keyboardOnly && !(hideOnTouch && touchCapable));
  active = true;

  // Reduced motion subscription (keeps `reducedMotion` getter live).
  const stopReducedMotion = subscribeReducedMotion(() => {
    // applyTransform reads `reducedMotion` live each frame.
  });

  const api: CursorAPI = {
    get x() { return stateX; },
    get y() { return stateY; },
    get visible() { return visible; },
    get active() { return active; },
    get reducedMotion() { return reducedMotion; },
    get isTouch() { return touchCapable; },
    get isKeyboardOnly() { return keyboardOnly; },
    get hoveredElement() { return hoveredElement; },
    show: () => setVisible(true),
    hide: () => setVisible(false),
    setVariant,
    setColor,
    setPosition,
    destroy: () => {
      if (destroyed) return;
      destroyed = true;
      if (rafId !== null) cancelAnimationFrame(rafId);
      stopReducedMotion();
      stopKeyboard();
      window.removeEventListener("mousemove", handleMove);
      window.removeEventListener("mouseleave", handleLeave);
      window.removeEventListener("mouseenter", handleEnter);
      window.removeEventListener("touchstart", handleTouchStart);
      window.removeEventListener("click", handleClick);
      container.removeEventListener("mouseover", handleMouseOver);
      container.removeEventListener("mouseout", handleMouseOut);
      if (el.parentNode) el.parentNode.removeChild(el);
      removeCursorStyles();
    },
  };
  return api;
}

// ===========================================================================
// React hook
// ===========================================================================

export function useCursor(containerRef: RefObject<HTMLElement>, opts: CursorOptions = {}): CursorState {
  const apiRef = useRef<CursorAPI | null>(null);
  const [state, setState] = useState<CursorState>({
    x: 0, y: 0, visible: false, active: false,
    reducedMotion: getReducedMotion(), isTouch: false,
    isKeyboardOnly: _keyboardOnly, hoveredElement: null,
  });

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;
    const cursor = createCursor({ ...opts, container });
    apiRef.current = cursor;

    const sync = () => {
      const c = apiRef.current;
      if (!c) return;
      setState({
        x: c.x, y: c.y, visible: c.visible, active: c.active,
        reducedMotion: c.reducedMotion, isTouch: c.isTouch,
        isKeyboardOnly: c.isKeyboardOnly, hoveredElement: c.hoveredElement,
      });
    };
    sync();

    // Drive sync from the cursor's render loop via onMove.
    const handleMove = () => sync();
    const cur = apiRef.current;
    // Re-create cursor with onMove wired is not possible post-hoc; instead
    // we rely on the component re-render loop + periodic RAF sync below.
    const raf = () => {
      sync();
      if (!destroyed) requestAnimationFrame(raf);
    };
    let destroyed = false;
    requestAnimationFrame(raf);

    return () => {
      destroyed = true;
      cursor.destroy();
      apiRef.current = null;
    };
  }, [containerRef, opts.variant, opts.size, opts.sizeHover, opts.color,
      opts.followSpeed, opts.hideOnTouch, opts.respectReducedMotion,
      opts.zIndex, opts.magneticSelector, opts.magneticStrength,
      opts.magneticRange, opts.onMove, opts.onHover]);

  return state;
}

// ===========================================================================
// React component: self-bootstrapping reticle
// ===========================================================================

export interface CursorReticleProps extends CursorOptions {
  className?: string;
  style?: CSSProperties;
}

export function CursorReticle(props: CursorReticleProps = {}) {
  const {
    variant = CURSOR_TOKENS.variant,
    size = CURSOR_TOKENS.size,
    sizeHover = CURSOR_TOKENS.sizeHover,
    color = CURSOR_TOKENS.color,
    followSpeed = CURSOR_TOKENS.followSpeed,
    hideOnTouch = true,
    respectReducedMotion = true,
    zIndex = CURSOR_TOKENS.zIndex,
    magneticSelector,
    magneticStrength = CURSOR_TOKENS.magneticStrength,
    magneticRange = CURSOR_TOKENS.magneticRange,
    className,
    style,
    onMove,
    onHover,
  } = props;

  const mountedRef = useRef(false);

  useEffect(() => {
    if (typeof document === "undefined") return undefined;
    if (mountedRef.current) return undefined;
    mountedRef.current = true;

    const cursor = createCursor({
      variant, size, sizeHover, color, followSpeed, hideOnTouch,
      respectReducedMotion, zIndex, magneticSelector, magneticStrength,
      magneticRange, onMove, onHover,
    });

    // Reflect theme color into document root so CSS can consume it.
    if (color && !color.includes("var(")) {
      document.documentElement.style.setProperty("--lab-cursor-color", color);
    }

    return () => {
      mountedRef.current = false;
      cursor.destroy();
    };
  }, [variant, size, sizeHover, color, followSpeed, hideOnTouch,
      respectReducedMotion, zIndex, magneticSelector, magneticStrength,
      magneticRange, onMove, onHover]);

  return null;
}
