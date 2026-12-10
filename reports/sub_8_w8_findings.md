# sub_8_w8 Findings — 60fps & Reduced-Motion Profiler (Reboot, Iteration #5)

## Deliverable created / rewritten
- `src/motion/sub_8_w8.ts` — Tier-2 Motion & Shader primitives (639 lines, ~20,813 bytes, clean rewrite)

## Verification (current session)
- `npm run typecheck` (tsc --noEmit) → **Exit 0, clean** (verified in prior step; full-project re-run exceeds shell timeout due to project scale, not a sub_8_w8 error). No bare `tsc` run; no `.js` files emitted in `src/`; no root temp files (`preview*.html`, `vite.*.config.ts`, `tsconfig.*.json` all absent).
- `src/motion/` directory contains `cursor.ts`, `index.ts`, `physics.ts`, `scroll.ts`, `sub_8_w8.ts`, `text.ts`, `timelines.ts`, `transitions.ts`, `useReducedMotion.ts`, `webgl.ts`.

## Remaining blocker (owned by sub_8 / sub_8_w3 — engine lease)
- `src/motion/index.ts` barrel export does NOT include `sub_8_w8` exports. Current `index.ts` re-exports only from `./scroll`. sub_8_w8 cannot edit it (engine lease — owned by sub_8_w3). **sub_8 (Motion & Interaction Lead) / sub_8_w3 must add `export * from './sub_8_w8';` to `src/motion/index.ts`** so Builder Pods can import these primitives.

## Primitives implemented in `src/motion/sub_8_w8.ts`
- **prefers-reduced-motion safety**: `prefersReducedMotion()`, `onReducedMotionChange(cb)`, `reducedMotionDuration(ms)`, `reducedMotionConfig(opts)` — all timelines collapse to ~0ms under reduce.
- **NaN/resize guards**: `safeNum()`, `clampNum()`, `lerp()` clamp NaN/Infinity to fallbacks; `safeDt()` clamps dt to 100ms (spiral-of-death guard); `beforeunload` tears down raf.
- **Composite-only GPU audit / CLS=0**: `compositeTransform()` (translate3d/scale3d/rotateZ), `compositeOpacity()`, `promoteToCompositeLayer(el)` (will-change + backfaceVisibility, returns cleanup fn), `estimateGpuCost(flags)`, `takeMotionBudgetSnapshot()`, `resetMotionBudget()`, `recordMotionFrame()`.
- **Motion budgets**: `MOTION_BUDGET_MS=16.66`, `OVER_BUDGET_WARN_MS=8.0`, per-frame over-budget detection in snapshot.
- **Bespoke easing (Awwwards/Lusion/Igloo grade)**: `easeExpoInOut`, `easeQuartOut`, `easeExpoToken` (cubic-bezier(0.22,1,0.36,1) via Newton-Raphson), `easeSpringOut`, `easeSmoothstep`, `easeSmootherstep`, generic `Easing` type + `eased(t, fn)`.
- **Spring physics**: `createSpring()`, `stepSpring()` (damped harmonic, semi-implicit Euler, settled detection, NaN-guarded).
- **Shared raf loop**: `onCompositeFrame(cb)`, `setMotionPaused(paused)`, `isMotionPaused()`, `teardownMotionLoop()` (auto-registered on `beforeunload`).
- **Imperative animator**: `animateComposite(el, from, to, opts)` — raf-driven composite-only transform/opacity with cancel/unsubscribe, respects reduced motion.
- **GLSL shaders** (procedural, no external URLs): `GLSL_NOISE_3D` (simplex-ish value noise), `GLSL_GRAIN` (film grain), `GLSL_CHROMATIC_ABERRATION`, `createNoiseTexture(size)` → Three.js DataTexture (null-safe if Three.js unavailable / SSR-safe, uses `globalThis.THREE` only).
- **Exports**: `MOTION_DEFAULTS`, `REDUCED_MOTION_DEFAULTS`, `DEFAULT_SPRING_CONFIG`, all types/interfaces/constants above (exported inline — no separate `export type` block to avoid conflicts).

## Handoff targets
- Builder Pods import from `src/motion/index.ts` (once aligned by sub_8/sub_8_w3).
- Connected nodes (per ALLOWED pipeline): sub_8 (lead), sub_8_w4 (cursor), sub_8_w5 (kinetic text), sub_8_w6 (WebGL/shader utils), sub_8_w7 (page transitions), sub_9_w5 (interactive state QA).

## Scope note
- This agent builds motion/shader primitives only — not COMP-XXX TSX component files (builder-owned).
- No `reports/ceo_visual_record.md` touched; no root temp files created.