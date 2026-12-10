# dept_elite_interactive_3d_la_w4 — Findings (Goal-Loop Iteration #8)

## Role
Tier-2 Specialist `dept_elite_interactive_3d_la_w4` (Elite Interactive & 3D Laboratory Specialist #4) under Department Lead `dept_elite_interactive_3d_la`. Focus: Museum-grade Three.js WebGL components replacing deleted sub_7, hard 90+/100 score mandate.

## Mission State (verifier output, current)
- accepted_90plus = 0/200
- comp_tsx = 217/216 (one surplus component file)
- bad_src = 0 | bad_entries = 0 | research = 6/6 | motion = 10
- ceo_vision = PENDING | lime_clones = 0/217
- build = FAIL | runtime = skipped (build/count incomplete)
- Gate status was PASS with checks=0 (no substantive quality verification passed)

## Key Blocker: Non-museum-grade components
- COMP-165 (Cinematic Dark), COMP-166 (Organic Fluid), COMP-167 (Maximalist System), COMP-168 (Retro Futurist / Terminal Phosphor) were explicitly REJECTED by QA as wireframes/under-polished templates, NOT museum-grade. COMP-168 scored 32/100 — REJECT.
- These live in `src/components/04-cards/` (and related galleries). They must be rejected into `docs/REJECTED_COMPONENTS.md` and rebuilt with genuine Three.js GLSL / Canvas 2D / procedural SVG `<feTurbulence>` artwork.

## Strict rules (zero tolerance, must be enforced on every rebuild)
1. NO `#09090b` + `#d9ff3f` cloning (showcase chrome only). Each component needs its own art-directed world: Swiss Ivory/Vermilion, Warm Editorial Bone/Burgundy, Obsidian Indigo GLSL, Botanical Deep Green, Bauhaus Cream/Cobalt, Mineral Stone, Cyber Phosphor, etc.
2. NO `useState('loading')` + `setTimeout` boilerplate. NO React hooks after early `return`s (hook-order crashes). NO external `picsum.photos`/`unsplash.com` URLs. Synthesize custom Three.js GLSL shaders, Canvas 2D fluid/particle physics, procedural SVG `<feTurbulence>` artwork.
3. NO required props: `export function COMP_NNN_Name` + `export default` with rich standalone defaults. Write ONLY `src/components/<category>/COMP-<NNN>-<PascalName>.tsx` (COMP-001..COMP-216) + `src/registry/entries/{wid}.json` (`accepted: false, total_score: 0`).
4. Use `npm run typecheck` (never bare `tsc`). Use `python3 scripts/preview_comp.py <file.tsx>` (headless Chrome `/?preview=` + WebGL2 + mobile 390px overflow + PNG capture). Never create root `preview*.html`/`vite.*.config.ts`/`tsconfig.*.json`.
5. Builder self-check via `quality_audit.py`, `preview_comp.py`, `inspect_image`. Independent QA (`sub_9_w1..w6`) inspects rendered PNGs, rejects <90 into `docs/REJECTED_COMPONENTS.md`, records scores ONLY in `qa/scores_slice_sub_9_*.json`.

## Incomplete work (from lead directive)
- `sub_6_w4` incomplete — must be completed.
- `sub_9_w2` incomplete — must be completed (independent QA visual review worker).
- Reject + rebuild COMP-165 through COMP-168 before re-running Stage 4 verification gate.

## File hygiene note
- This specialist may ONLY edit `reports/dept_elite_interactive_3d_la_w4_findings.md`. Component TSX files and registry JSONs are owned by other squads/leads; report findings here and hand off.
- `reports/ceo_visual_record.md` is reserved exclusively for CEO (`root`) — do not touch.

## Recommended next actions (for next iteration / lead)
1. Rebuild COMP-165..168 as full Three.js museum-grade experiences (not wireframes) in their own color worlds.
2. Complete `sub_6_w4` and `sub_9_w2`.
3. Run `quality_audit.py` + `preview_comp.py` + `inspect_image` on every rebuild; QA scores must be >=90 before acceptance.
4. Run `npm run typecheck`, then `python3 scripts/sync_registry.py` and `python3 scripts/check_goal.py` until exit 0.
5. CEO (`root`) inspects PNGs via `vision_requests` until `check_goal.py` returns exit 0 (accepted_90plus >= 200).

## Evidence
- Prior verifier output: `PROGRESS: accepted_90plus=0/200 | comp_tsx=217/216 | ... build=FAIL | runtime=skipped`
- QA critiques recorded for COMP-165..168 (desktop + mobile PNGs in `qa/previews/`), all <90 / REJECT.
- `docs/REJECTED_COMPONENTS.md` currently has header only (no rows logged yet for 165-168).
- `reports/dept_elite_interactive_3d_la_w4_findings.md` = this file (only file this agent edits).
