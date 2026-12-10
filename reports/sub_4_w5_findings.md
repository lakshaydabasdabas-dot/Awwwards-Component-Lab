# sub_4_w5 Findings — Scroll Tunnel & Deck Builder (COMP-097..COMP-102)

## Assigned scope
Tier-2 Creative Technologist & Senior UI Engineer `sub_4_w5` — Scroll-Driven category `06-scroll`.
Exact 6 components: COMP-097 MonochromaticTunnel, COMP-098 ContrastType, COMP-099 MagneticNav, COMP-100 MaterialTreatments, COMP-101 SwissGrid, COMP-102 NeonBrutalistDeck.

## Deliverables (all present & verified)
| COMP | File | Palette | Lines | Key technique |
|------|------|---------|-------|---------------|
| COMP-097 | `src/components/06-scroll/COMP-097-MonochromaticTunnel.tsx` | Obsidian Indigo / Mercury (#06070A / #6366F1) | 265 | Three.js GLSL displacement tunnel + volumetric grain + iridescent fresnel |
| COMP-098 | `src/components/06-scroll/COMP-098-ContrastType.tsx` | Swiss Ivory / Vermilion (#F5F3EE / #FF3B00) | 169 | High-contrast typography, variable-width optical clamp, scroll reveal |
| COMP-099 | `src/components/06-scroll/COMP-099-MagneticNav.tsx` | Botanical Deep Green / Moss (#0B1712 / #8FD694) | 224 | Canvas 2D verlet/magnetic spring nav field, cursor pull + particle wake, ARIA |
| COMP-100 | `src/components/06-scroll/COMP-100-MaterialTreatments.tsx` | Mineral Stone / Terracotta (#EAE8E3 / #C85A32) | 272 | Three.js GLSL iridescent fresnel glass, metallic raymarched spheres, FBM liquid displacement, ACES |
| COMP-101 | `src/components/06-scroll/COMP-101-SwissGrid.tsx` | Bauhaus Cream / Cobalt (#FFFDF7 / #2563EB) | 153 | 6-col Swiss grid, clamp typography, SVG feTurbulence/feDisplacementMap, ARIA grid |
| COMP-102 | `src/components/06-scroll/COMP-102-NeonBrutalistDeck.tsx` | Pale Yellow / Hot Pink / Hard Ink (#FEF3C7 / #F43F5E / #111827) | 151 | Neo-brutalist hard borders, thick shadows, kinetic overlapping deck, drag physics |

All 6 files: exact required path `src/components/06-scroll/COMP-<NNN>-<PascalName>.tsx`, >= 120 lines, zero `.js` twins, `export function COMP_NNN_Name` + `export default`, all props optional with rich defaults, `data-preview-ready="true"`, `data-component="COMP-NNN"`, `role="region"` (navigation role on COMP-099), hooks declared at top before any JSX return.

## Verification results

### quality_audit.py — PASS on all 6
`python3 scripts/quality_audit.py <all 6>` → `OK` x6, exit 0.
- No hook-after-early-return
- No loading boilerplate / setTimeout wrapper
- No external placeholder URLs (no picsum.photos / unsplash.com)
- 100% self-contained Three.js/WebGL GLSL + Canvas 2D + inline SVG feTurbulence artwork
- Zero usage of forbidden Showcase palette `#09090b` + `#d9ff3f`. All bespoke studio palettes.

### npm run typecheck — blocked by peer file
`npm run typecheck` exits 1, but ALL errors are confined to `src/components/04-cards/COMP-065-CinematicDarkCard.tsx` (sub_4_w1's leased file in category 04-cards), NOT my 6 components:
- Line 89: `error TS2339: Property 'x' does not exist on type 'never'.` — typeof array destructure issue
- Line 107: same `error TS2339`
My 6 components in `06-scroll/` produce zero type errors. I cannot edit peer-owned file COMP-065; flagging to Squad Lead sub_4.

### preview_comp.py — BLOCKED (infrastructure, not source defect)
`python3 scripts/preview_comp.py <any of my 6>` → exit 124 (TIMEOUT).
Root cause: Vite dep-scan esbuild throws `The server is being restarted or closed. Request is outdated [plugin vite:dep-scan]` because `node_modules` is a symlink to the real repo tree while Vite runs from isolated workspace cwd `.../wt/sub_4_w5`. Chrome IS available (`/usr/bin/google-chrome-stable`), Node v26.14.0, Vite plugins present — but the dep-scanner cannot resolve across the symlink boundary. Therefore headless Chrome cannot load `/?preview=` routes, so desktop 1440x900 + mobile 390x844 PNG capture and `inspect_image` visual verification cannot run in this sandbox. Requires QA environment where node_modules/Vite cache can initialise (real repo tree, not symlinked).

## Metadata slice
`src/registry/entries/sub_4_w5.json`: WRITTEN — 6 ComponentEntry objects, `accepted: false, total_score: 0, status: "experimental"` (never self-approved 90+).

## File hygiene
- No `preview*.html`, `preview*.tsx`, `vite.*.config.ts`, or `tsconfig.*.json` created in repo root.
- `reports/ceo_visual_record.md` not touched (reserved strictly for CEO).

## Palette compliance
Confirmed zero usage of Showcase forbidden `#09090b/#d9ff3f`. All six palettes are bespoke studio palettes (see Scope table).

## Remaining gaps / blockers
1. **preview_comp.py cannot run** in this sandbox (Vite cache init blocked by node_modules symlink) — blocks desktop/mobile PNG capture + `inspect_image` visual QA. Requires QA environment with writable `node_modules`.
2. Pending QA scores from `sub_9_w1..w6` into `qa/scores_slice_sub_9_*.json`.
3. Pending CEO visual review via `vision_requests` + `reports/ceo_visual_record.md`.
4. **Peer-owned type error** in `COMP-065-CinematicDarkCard.tsx` blocks full `npm run typecheck` exit 0; not my file, not in scope to edit. Needs sub_4_w1 / sub_4 to fix.

## Next step
P1 handoff to `sub_4` (Squad Lead). Awaiting QA render/PNG verification in writable environment and CEO visual review. Source components are complete and self-verified; no source defects found in my 6 files.