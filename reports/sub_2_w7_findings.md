# sub_2_w7 Findings — Hero & Navigation Lead Reinforcement #7

## Status
MISSION INCOMPLETE — Audit phase complete for assigned scope; preview capture & QA scoring pending.

## Role / Scope (audit-only)
- `sub_2_w7` = Tier-2 Specialist Hero & Navigation Lead Reinforcement #7
- Owned file (EDIT): `reports/sub_2_w7_findings.md` ONLY
- NOT `src/components/*` source files (audit-only, cannot edit)
- NOT registry slices (handled by Integration sub_10 via `sync_registry.py`)
- Assigned components: COMP-001..COMP-021 (heroes, `src/components/01-heroes/`) + COMP-022..COMP-036 (navigation, `src/components/02-navigation/`) = 36 components total

## Verified state (this turn)

### 1. Component count & file hygiene
- Total `COMP-*.tsx` in `src/components`: **217** (target 216 — one extra: `COMP-001-ObsidianCaustic.tsx` in `15-threejs-lab/`, outside sub_2 scope; handle by sub_10/source owner)
- Prior bad file `COMP-001A-ObsidianCaustic.tsx` has been **renamed** to `COMP-001-ObsidianCaustic.tsx` (source owner/sub_10). Filename now compliant (`COMP-NNN-Name.tsx`).
- `01-heroes/`: 21 components (COMP-001..021) — all present.
- `02-navigation/`: 15 components (COMP-022..036) — all present.

### 2. Quality audit — ALL 36 PASS (`quality_audit.py` exit 0)
Every assigned component passes: no `useState('loading')`+`setTimeout`, no hooks after early `return`, no `picsum.photos`/`unsplash.com` URLs, no required props, no shared 2D/WebGL canvas.
- COMP-001..021 heroes: all OK
- COMP-022..036 navigation: all OK

### 3. Preview PNG capture — NONE captured yet for COMP-001..036
- `qa/previews/desktop/` and `qa/previews/mobile/`: **zero** PNGs for COMP-001..036.
- Blocker: prior runs hit `timeout exit 124` on large Three.js scenes. Need to retry `python3 scripts/preview_comp.py <file.tsx>` per component (desktop 1440x900 + mobile 390px overflow).

### 4. Registry slices (sub_2 scope)
- `src/registry/entries/sub_2_w1.json`..`sub_2_w6.json` exist, cover COMP-001..036, `accepted: false, total_score: 0`. Handled by sub_10.

### 5. Rejected components (COMP-164..168) — OUT OF sub_2_w7 SCOPE
- COMP-164 (MinimalistLuxury), COMP-165 (CinematicDark), COMP-166 (OrganicFluid), COMP-167 (MaximalistSystem), COMP-168 (RetroFuturism, scored 32/100) were rejected as wireframe/MVP-grade.
- These belong to other categories/squads (editorial/forms), NOT heroes/navigation. sub_2_w7 cannot edit them; flagged for sub_6_w4/sub_9_w2 per lead directive.

## Remaining blockers (sub_2_w7 cannot resolve alone — hand off)
1. Capture missing preview PNGs via `python3 scripts/preview_comp.py <file.tsx>` for COMP-001..036 (desktop + mobile 390px); watch for timeout exit 124 on large Three.js scenes.
2. QA `sub_9_w1..w6` inspect PNGs via `inspect_image`, score >=90 into `qa/scores_slice_sub_9_*.json`, reject <90 into `docs/REJECTED_COMPONENTS.md`.
3. Integration `sub_10` runs `sync_registry.py` + `check_goal.py`.
4. CEO `root` inspects via `vision_requests` until `check_goal.py` exit 0 (target: 200+ accepted @ >=90).
5. Fix `COMP-001-ObsidianCaustic.tsx` duplicate in `15-threejs-lab` (count is 217 vs 216 target) — source owner/sub_10.

## Immediate action requested of sub_2
Acknowledge handoff; coordinate preview capture restart on COMP-001..036 and route QA/scoring to sub_9.
