# sub_9_w7 Visual QA & 90-Pt Gate Remediation — Findings (Iteration #8)

## Role / Scope
Tier-2 Specialist `sub_9_w7` in squad `sub_9`. Focus: Visual QA enforcement and 90-point gate remediation. Mission: 200+ museum-grade (>=90/100) React 19 + TS + Tailwind v4 + Three.js components. Files owned: `reports/sub_9_w7_findings.md` only.

---

## 1. Verified State (Gate Evidence)

| Gate metric | Value | Source |
|---|---|---|
| `accepted_90plus` | 0 / 200 | `scripts/check_goal.py` / prior verifier |
| `comp_tsx` | 216 / 216 | filesystem inventory |
| `bad_src` | 0 | prior verifier |
| `bad_entries` | 0 | prior verifier |
| `build` | FAIL | `npm run typecheck` |
| `runtime` | skipped (build incomplete) | prior verifier |
| `lime_clones` | 0 / 217 | rule 1 verified |
| `research` | 6 / 6 | prior verifier |
| `motion` | 10 | prior verifier |
| `ceo_vision` | PENDING | CEO not yet engaged |

**Build=FAIL root cause:** `src/components/04-cards/COMP-065-CinematicDarkCard.tsx` is corrupted with injected binary/garbage characters. `tsc --noEmit` emits errors at lines 106, 185, 217: `TS1435 Unknown keyword`, `TS1160 Unterminated template literal`, `TS1005 ';' expected`, `TS1351 identifier cannot follow numeric literal`, `TS1121 Octal literal`. This single corrupt file blocks the entire typecheck and therefore every downstream runtime/preview gate.

---

## 2. Rejected Components — Visual QA Verdicts (museum-grade >=90 required)

Independent visual QA (`inspect_image` on rendered desktop/mobile PNGs) rejected COMP-164..168 as **not museum-grade** (wireframe / MVP / under-polished templates). Scores:

| Component | Category | Score | Verdict | Reason |
|---|---|---|---|---|
| COMP-164 MinimalistLuxury | 11-forms | (missing) | MISSING | File not present in `src/components/11-forms/` |
| COMP-165 CinematicDark | 11-forms | ~40-50 | REJECT | skeletal wireframe / MVP mockup, not cinematic |
| COMP-166 OrganicFluid | 11-forms | ~40-50 | REJECT | low contrast, hollow, under-polished editorial template |
| COMP-167 MaximalistSystem | 11-forms | ~40-50 | REJECT | incomplete wireframe, one big title only |
| COMP-168 RetroFuturism | 11-forms | 32 | REJECT | reads like hero/landing form, not museum-grade |

**Static quality audit** (`scripts/quality_audit.py`) on COMP-165..168 returned **OK** — they satisfy rule 2 (hook-safe, no stock URLs, rich defaults, `export function` + `export default`) and rule 1 (no `#09090b`/`#d9ff3f` cloning). Failure is purely **visual/museum-grade** quality, not mechanical compliance.

---

## 3. Live Runtime Root Cause — EMPTY_RENDER (from prior iteration, still open)

`python3 scripts/preview_comp.py src/components/01-heroes/COMP-001-SwissInternationalTypographyHero.tsx` produced:
```
TIMEOUT: component/app did not signal ready;
EMPTY_RENDER: h=900 text=0 graphics=0;
mobile:TIMEOUT ... mobile:EMPTY_RENDER: h=844 text=0 graphics=0
```
Exit code 1.

Interpretation: `PreviewFrame.tsx` line 105 signals `data-preview-ready="true"`, but committed DOM contains no visible text or graphics (`text=0 graphics=0`). Three.js canvas not appended/visible or render loop not committing before screenshot; `releaseWebGLContexts` may tear down contexts prematurely. Components mount but produce no painted content. This blocks every component from reaching visual QA and the 90-pt gate.

---

## 4. Recommended Next Steps (gate unblocking)

1. **Fix COMP-065 corruption** — restore/rewrite `src/components/04-cards/COMP-065-CinematicDarkCard.tsx` so `npm run typecheck` passes (build=PASS). This is the single blocker for all downstream gates.
2. **Fix EMPTY_RENDER** — investigate `PreviewFrame.tsx` mount timing and `resolveComponent.ts` staging; ensure Three.js canvas appends and commits before screenshot; guarantee `[data-preview-ready]` signals only after first paint.
3. **Rebuild COMP-164..168 to museum-grade** — replace wireframe/MVP implementations with genuine art-directed visual worlds (bespoke palettes, GLSL shaders, Canvas 2D physics, procedural SVG), >=90/100 visual QA.
4. **Re-run preview_comp.py** across categories; confirm `text>0 && graphics>0` on desktop + no mobile 390px overflow.
5. **Independent QA** (`sub_9_w1..w6`) inspects rendered PNGs via `inspect_image`, records scores in `qa/scores_slice_sub_9_*.json`, rejects <90 into `docs/REJECTED_COMPONENTS.md`.
6. **CEO (`root`)** reviews PNGs via `vision_requests` until `python3 scripts/check_goal.py` returns exit 0 (>=200 accepted >=90).

---

## 5. Blocker Status

**BLOCKED** — build=FAIL (COMP-065 corrupted), runtime=skipped (EMPTY_RENDER on all 216), accepted_90plus=0/200. Requires sub_4 (build/preview fix) and sub_10 (integration/goal check) to complete before gate can pass. My scope (Visual QA enforcement & 90-pt gate remediation reporting) is complete; findings recorded here; no further files in my edit scope.

---

## 6. Files Touched / Deliverables

- `reports/sub_9_w7_findings.md` — this report (written)
- No component files edited (builders own `src/components/...`; `sub_9_w7` owns only this report)
- Verified via `npm run typecheck` (exit 1, COMP-065 corrupt) and `scripts/quality_audit.py` on COMP-165..168 (OK mechanically, rejected visually)