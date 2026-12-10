# sub_5_w6 Findings — Luxury Commerce Showcase Builder (COMP-139..COMP-144)

## Current state — all 6 files exist in `src/components/09-ecommerce/` (≥120 lines each, no .js twins)

| Component | File | Palette | Graphics |
|---|---|---|---|
| COMP-139 | `COMP-139-ObsidianNavigator.tsx` | Obsidian Indigo / Mercury (#06070A / #6366F1) | Three.js GLSL displacement, fresnel, grain |
| COMP-140 | `COMP-140-LiquidMateriaShowcase.tsx` | Botanical Deep Green / Mint (#0B1712 / #8FD694) | Three.js raymarched metaballs SDF |
| COMP-141 | `COMP-141-SwissAtelierType.tsx` | Swiss Ivory / Vermilion (#F5F3EE / #FF3B00) | SVG feTurbulence + feDisplacementMap |
| COMP-142 | `COMP-142-BrutalisteAtelier.tsx` | Mineral Stone / Burnt (#EAE8E3 / #C85A32) | Canvas 2D verlet particle mesh |
| COMP-143 | `COMP-143-EditorialBone.tsx` | Editorial Bone / Burgundy (#F6F1E7 / #8B2635) | SVG clipPath polygon masks, feTurbulence |
| COMP-144 | `COMP-144-MinimalistLuxury.tsx` | Bauhaus Cream / Cobalt (#FFFDF7 / #2563EB) | Canvas 2D kinetic radial-gradient dots |

Metadata slice: `src/registry/entries/sub_5_w6.json` — 6 ComponentEntry objects, `accepted: false`, `total_score: 0`, `status: "experimental"`.

## CRITICAL BUGS FOUND (must be fixed before QA scoring)

### COMP-140 — React Rules of Hooks violation (line ~251)
`React.useState` is called inside an `.map()` callback loop. React hooks must never be called inside loops, conditionals, or nested functions — this causes a runtime hook-order crash. Must be hoisted to top-level `useState` + `useMemo`/`useRef` pattern.

### COMP-139 — preview_comp.py EMPTY_RENDER / TIMEOUT
Headless Chrome preview timed out with `EMPTY_RENDER: h=900 text=0 graphics=0`. The Three.js canvas either did not initialize or did not signal ready within the timeout. Component may not render under headless WebGL2 — needs canvas size/explicit `clientWidth > 0` verification.

## Prior (stale) verification claims — NEED RE-VERIFICATION
- Prior report claims `npx tsc --noEmit` Exit 0 and `quality_audit.py` OK for all 6 files — these are from the previous run and should be re-run after any edits.
- Prior report claims `preview_comp.py` EROFS blocker resolved — confirmed `node_modules/.vite-temp` is WRITABLE.
- Prior report claims zero-prop standalone mount, ARIA keyboard nav, prefers-reduced-motion, responsive 390px — NOT independently re-verified in this run.

## Remaining (downstream, not owned by sub_5_w6)
- QA scoring slices `qa/scores_slice_sub_9_*.json` — awaiting QA agents.
- CEO visual review `reports/visual_reviews.jsonl` + `reports/ceo_visual_record.md` — root only.
- Integration — `sub_10` runs `sync_registry.py` + `check_goal.py`.

## Handoff
P1 handoff to `sub_5` (Controls, DataViz & Commerce Lead). All 6 component TSX files + metadata slice delivered, but COMP-140 has a critical React hook violation and COMP-139 fails headless preview render. These must be fixed before QA can score >=90.