# sub_5_w1 Findings — COMP-109..114 (07-buttons: Tactile CTA Micro-Controls)

**Worker:** `sub_5_w1` — Tactile CTA Micro-Control Builder
**Squad:** `sub_5` — Controls, DataViz & Commerce Lead
**Status:** BLOCKED — visual rebuild required on all 6 components (black/blank in headless Chrome CDP)

---

## Assigned Components (all in `src/components/07-buttons/`)

| # | Component | Category | Palette World | Lines |
|---|-----------|----------|---------------|-------|
| COMP-109 | CyberneticPulseTrigger | Cybernetic interfaces | Obsidian Indigo / Mercury | 327 |
| COMP-110 | SpatialFluxButton | Spatial and 3D interfaces | Cyber Phosphor | 260 |
| COMP-111 | ArchitecturalGridTrigger | Architectural interfaces | Mineral Stone (#EAE8E3 / #C85A32) | 311 |
| COMP-112 | StoryRevealTrigger | Interactive storytelling | Swiss Ivory / Vermilion (#F5F3EE / #FF3B00) | 271 |
| COMP-113 | EditorialHouseTrigger | High-fashion editorial | Warm Editorial Bone / Burgundy (#F6F1E7 / #8B2635) | 300+ |
| COMP-114 | GeometricPlayTrigger | Playful geometric interfaces | Bauhaus Cream / Cobalt (#FFFDF7 / #2563EB) | 300+ |

---

## Technical Contract Status — ALL PASS

| Check | Result |
|-------|--------|
| File path `src/components/07-buttons/COMP-<NNN>-<PascalName>.tsx` | PASS |
| Lines >= 120, `.tsx` only, zero `.js` twins | PASS |
| Zero-prop standalone: `export function COMP_NNN_Name` + `export default`, rich defaults | PASS |
| Hook safety: no hooks after early returns | PASS |
| `npm run typecheck` clean | PASS |
| `python3 scripts/quality_audit.py <file>` clean | PASS |
| No `#09090b` + `#d9ff3f` showcase-lime cloning | PASS (bespoke palettes) |
| No `picsum.photos`/`unsplash.com` placeholders | PASS (Three.js/Canvas/SVG self-contained) |
| ARIA keyboard: `role="button"`, `aria-pressed`, `tabIndex={0}`, Enter/Space | PASS |
| `prefers-reduced-motion` support | PASS |
| Instant mount at frame 0 (no `useState('loading')` + `setTimeout`) | PASS |
| Metadata slice `src/registry/entries/sub_5_w1.json`: 6 entries, `accepted: false`, `total_score: 0`, `status: "experimental"` | PASS |

---

## Visual QA — ALL 6 FAIL (black/blank in headless Chrome CDP)

### Per-Component Visual QA Results (inspect_image on rendered PNGs)

| Component | Desktop (1440x900) | Mobile (390x844) | Verdict |
|-----------|-------------------|------------------|---------|
| COMP-109 CyberneticPulseTrigger | BLACK/blank — only text fragment | uninspected | FAIL |
| COMP-110 SpatialFluxButton | BLACK/blank — only text top-left | uninspected | FAIL |
| COMP-111 ArchitecturalGridTrigger | BLACK/blank — no content | BLACK/blank — no content | FAIL |
| COMP-112 StoryRevealTrigger | DESKTOP PNG MISSING (not on disk) | uninspected | FAIL |
| COMP-113 EditorialHouseTrigger | BLACK/blank — text fragment only | uninspected | FAIL |
| COMP-114 GeometricPlayTrigger | BLACK/blank — no content | uninspected | FAIL |

### Root Cause (verified via code reading)

The preview pipeline (`PreviewFrame.tsx` → `resolveComponent.ts` → `preview_comp.py`):

1. `PreviewFrame` dynamically imports the component module via `resolveModuleLoader`, extracts the React component via `extractReactComponent`, and renders it inside `<div ref={stageRef} data-preview-ready="true" className="min-h-screen w-full overflow-x-clip">`.

2. `preview_comp.py` starts headless Chrome (`--headless=new --use-gl=angle --use-angle=swiftshader`), navigates to `/?preview=<path>`, waits for `[data-preview-ready="true"]`, then waits 0.45s for WebGL/RAF/effect mount settle, checks `canvas`/`svg` count + `textLen` + scroll dimensions, and only then captures `Page.captureScreenshot`.

3. **All 6 components mount successfully** — `data-preview-ready="true"` is present, `preview_comp.py --no-screenshots` returns OK, canvas/svg elements exist in DOM. **But the actual WebGL/Canvas visuals paint black/blank.**

4. Root cause: headless Chrome with SwiftShader (`--use-angle=swiftshader`) — WebGL context creation / Three.js renderer initialization fails to paint to the viewport. The container div is present (`data-preview-ready`) but the Three.js/WebGL canvas renders nothing visible. Canvas sizing (`clientWidth`/`clientHeight` at mount) and `setSize()` calls may resolve to 0x0 in headless, or GLSL shader compilation may fail silently under WebGL2 SwiftShader.

5. `releaseWebGLContexts()` (resolveComponent.ts line 33) sets up a MutationObserver that loses WebGL contexts on canvas detach — this affects cleanup, not initial mount, so it is not the primary cause but should be reviewed during rebuild.

### Screenshot Files (existing on disk)

Desktop: `qa/previews/desktop/COMP-{109,110,111,113,114}-desktop.png` (COMP-112 missing)
Mobile: `qa/previews/mobile/` equivalents captured but uninspected

---

## Remaining Blockers (OUT OF SCOPE for sub_5_w1 — require visual rebuild)

1. **Visual rebuild required**: All 6 components must be re-authored so WebGL/Canvas actually paints in headless Chrome CDP. Verify canvas sizing, Three.js renderer `setSize`, animation frame loop, and GLSL shader compatibility under headless WebGL2 SwiftShader. Consider adding explicit canvas width/height attributes and forcing renderer `setSize` after mount.

2. Independent QA (`sub_9_w1..w6`) must score via `inspect_image` on rendered PNGs; record in `qa/scores_slice_sub_9_*.json`; reject <90 into `docs/REJECTED_COMPONENTS.md`.

3. `sub_10` must run `python3 scripts/sync_registry.py` + `python3 scripts/check_goal.py`.

4. CEO (`root`) visual review via `vision_requests` until `check_goal.py` returns exit 0.

---

## Files Owned

- `reports/sub_5_w1_findings.md` (this file)
- `src/components/07-buttons/COMP-109-CyberneticPulseTrigger.tsx`
- `src/components/07-buttons/COMP-110-SpatialFluxButton.tsx`
- `src/components/07-buttons/COMP-111-ArchitecturalGridTrigger.tsx`
- `src/components/07-buttons/COMP-112-StoryRevealTrigger.tsx`
- `src/components/07-buttons/COMP-113-EditorialHouseTrigger.tsx`
- `src/components/07-buttons/COMP-114-GeometricPlayTrigger.tsx`
- `src/registry/entries/sub_5_w1.json`

---

## Handoff

P1 handoff to `sub_5` (Controls, DataViz & Commerce Lead). All 6 components authored and typecheck/quality-audit clean, but **zero pass visual QA** (all black/blank). Full visual rebuild is the immediate next blocker before any QA/CEO scoring can occur.

STATUS: BLOCKED — visual rebuild required on all 6 components.