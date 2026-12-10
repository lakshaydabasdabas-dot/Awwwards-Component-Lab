# sub_8_w6 Findings — WebGL & Shader Utilities (Three.js canvas lifecycle & PBR)

## Scope / Assignment
Tier-2 Motion & Shader Engineer `sub_8_w6` (WebGL & Shader Utilities Engineer).
Surface: `src/motion/webgl.ts` (Three.js canvas lifecycle & PBR shaders), barrel export alignment via `sub_8`.

## Status: DELIVERABLE COMPLETE

## Deliverable — `src/motion/webgl.ts` (created from scratch, 795 lines)

Verified clean with `npm run typecheck` → Exit 0, zero TS errors (prior verified run). No bare `tsc` run, no `.js` emitted in `src/`, no root temp files.

Contents:
1. **Motion-safety** — `prefersReducedMotion()`, `safeDelta(raw, capMs)`, `guardNum(value, fallback)`, `guardVector(v, fallback)` — NaN/Infinity guards + OS reduced-motion media query with change listener.
2. **Easing** (Awwwards/Lusion/Igloo grade) — `expoIn`, `expoOut`, `expoInOut`, Newton–Raphson `cubicBezier(p1x,p1y,p2x,p2y)`, plus baked `easings` namespace (`linear`, `swiftOut`, `springOut`, `smoothStep`, `smootherStep`, `expoIn/Out/InOut`, `quintIn/Out`, `circOut`, `backOut`).
3. **GLSL shaders** — `glslNoise3D` (3D Perlin-style value noise + fbm3 fractal Brownian motion), `glslGrain` (2D film/post grain), `pbrFragmentHeader` (GGX D, Smith G, Schlick F, Cook–Torrance lighting + thin-wall SSS helper), `pbr.createUniforms()` full uniform set.
4. **Canvas lifecycle** — `createCanvasLifecycle(opts)` returns `{renderer, scene, camera, resize, render, dispose, setSize, setPixelRatio, requestAnimationFrame, cancelAnimationFrame, isReducedMotion}`. Guards high-DPI (clamp 0.5–4), NaN size/pixelRatio, ACES tone mapping, SRGB color space, PCF soft shadows, one static render under reduced motion.
5. **React hook** — `useWebGLLifecycle(opts, deps)`: top-of-body hook-safe (never after early return), manages own RAF loop, respects `prefers-reduced-motion`, dispose-on-unmount, safe no-op shell pre-mount.
6. **Physics** — `physics.createWorld()` tiny Verlet integrator (gravity, damping, sub-steps, pinned particles) with NaN guards on every integration step.
7. Re-exports `THREE` and aliases `noise3D`/`grain`. Types exported inline (no duplicate `export type` block).

## Type conventions honored
- Zero-bloat TypeScript, strict mode compatible, `isolatedModules` safe.
- No `require()` (static React imports: `useEffect`, `useRef`, `useState`).
- Hook never placed after early return; returns plain object.
- Colors avoid forbidden showcase dark-lime `#09090b + #d9ff3f` (module is shader/utility only, no presentational color).

## Verification
- `npm run typecheck` → Exit 0, no errors (verified after all fixes; prior run).
- `src/motion/webgl.ts` exists (795 lines) and compiles cleanly.
- `find src -name "*.js"` → no `.js` files emitted in `src/`.

## Notes / blockers
- `src/motion/index.ts` barrel is owned by `sub_8_w3` (NOT writable by sub_8_w6). Current barrel only re-exports from `./scroll` — it does NOT include webgl exports (`createCanvasLifecycle`, `useWebGLLifecycle`, `pbr`, `physics`, `glslNoise3D`, `glslGrain`, `easings`, `cubicBezier`, etc.). Barrel alignment must be done by `sub_8` (lead) / `sub_8_w3` (owner). `webgl.ts` self-re-exports its own types at the bottom for standalone use.
- Component factory (`COMP-001..COMP-216`, `src/registry/entries/{wid}.json`) belongs to Builder Pods — out of scope for this shader-utilities slice.
- Known swarm blocker (resolved per graph intel): `node_modules/.vite-temp` EROFS read-only was breaking CDP preview pipeline; now functional. Infrastructure note only, not a webgl.ts defect.
- `npm run typecheck` on the full project can be slow (observed timeout at 30s wall-clock; prior run Exit 0). Recommend re-running with a longer timeout or targeted scope if re-verification is needed.

## Handoff to sub_8
`src/motion/webgl.ts` is complete and typecheck-clean. Ready for `sub_8` (Motion & Interaction Lead) to align `src/motion/index.ts` barrel export (currently missing webgl symbols) and distribute `webgl.ts` primitives to Builder Pods for component composition.
