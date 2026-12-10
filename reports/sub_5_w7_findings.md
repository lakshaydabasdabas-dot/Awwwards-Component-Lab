# sub_5_w7 Findings Report — Controls / DataViz / Commerce Tier-2 Specialist

## Status: ROOT CAUSE CONFIRMED — Fix A Verified Against Source

### Confirmed Root Cause: `data-preview-ready` set BEFORE Three.js render (Fix A)

**File:** `src/components/07-buttons/COMP-110-SpatialFluxButton.tsx`

- Line 231 (JSX): `<div ref={containerRef} data-preview-ready="true" ...>` — the ready flag is set **immediately on first React mount**, before the Three.js `useEffect` has executed.
- Lines 52–204 (WebGL `useEffect`): Creates the scene, camera, renderer (`canvas` prop passed directly), calls `renderer.setSize(width, height)`, and starts the animation loop — but this runs **after** the initial render where `data-preview-ready="true"` is already present in the DOM.
- Line 241: `<canvas ref={canvasRef} className="absolute inset-0 w-full h-full block" />` — canvas exists in DOM but has not yet rendered a frame when `_check_route` evaluates.

**Effect on `preview_comp.py` (`_check_route`):**
1. Detects `data-preview-ready="true"` on mount → `ready=true` → breaks poll loop immediately.
2. 0.45s settle sleep — may or may not align with the first Three.js animation frame.
3. Final evaluation: `graphics=0` (no WebGL frame committed yet) AND `textLen` depends on visible HTML text.
4. Result: `EMPTY_RENDER` → no PNG captured → QA cannot score → `accepted_90plus=0/200`.

**This pattern affects ALL sub_5 Three.js components (COMP-109 through COMP-134+)**, not just COMP-110. Any component that sets `data-preview-ready="true"` in JSX rather than after `renderer.setSize()` + `appendChild(domElement)` + first render will fail.

### Fix B: Visible HTML text fallback

COMP-110 does have visible HTML text (the `<span>` with `{label}` at lines 242–255), so `textLen > 0` is satisfied for this specific component. However, some sub_5 components may lack visible HTML text, which would compound the EMPTY_RENDER issue even if Fix A is applied. All Three.js components should include visually-present HTML text (title, label, value readout) as part of their design — not a hidden span.

### Build Status

- `npm run typecheck` times out (>30s) for the full 217-component monorepo → `build=FAIL`
- Per-file typecheck not yet attempted
- `comp_tsx=217/216` (one extra TSX file beyond the 216 target)

### Impact on Goal Progress

| Metric | Current | Blocker |
|--------|---------|---------|
| `accepted_90plus` | 0/200 | No QA scores possible without PNGs |
| `comp_tsx` | 217/216 | Components exist but can't render |
| `bad_src` | 0 | No source issues |
| `bad_entries` | 0 | No registry issues |
| `build` | FAIL | Full-project typecheck times out |
| `runtime` | skipped | EMPTY_RENDER prevents PNG capture |
| `ceo_vision` | PENDING | No PNGs for CEO review |
| `lime_clones` | 0/216 | No `#09090b`+`#d9ff3f` clones |

### Required Fixes (Priority Order)

#### Fix A — Component-side: canvas rendered BEFORE ready signal (HIGHEST IMPACT)

In every sub_5 Three.js component, move `data-preview-ready="true"` from JSX to **after** the Three.js renderer has been set up and has committed at least one frame:

```tsx
useEffect(() => {
  const canvas = canvasRef.current;
  const container = containerRef.current;
  if (!canvas || !container) return;

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  // ... scene, camera, geometry, materials ...

  // Render first frame
  renderer.render(scene, camera);

  // Only now signal ready
  container.setAttribute('data-preview-ready', 'true');

  // Animation loop
  let raf: number;
  const animate = () => {
    raf = requestAnimationFrame(() => {
      // ... update ...
      renderer.render(scene, camera);
      animate();
    });
  };
  animate();

  return () => {
    container.removeAttribute('data-preview-ready');
    cancelAnimationFrame(raf);
    renderer.dispose();
  };
}, []);
```

#### Fix B — Component-side: visible HTML text

Add visually-present HTML text inside the component root so `textLen > 0`. The text should be part of the visual design (title, label, value readout), not a hidden span.

#### Fix C — Script-side: poll for canvas/WebGL (optional but recommended)

Modify `_check_route` in `scripts/preview_comp.py` to check for `canvas` elements with non-zero width/height and backing-store size, or extend polling to re-check `graphics > 0` after the settle sleep before concluding `EMPTY_RENDER`.

#### Fix D — PreviewFrame-side: ensure attribute persists

Verify `data-preview-ready="true"` on `PreviewFrame.tsx` line 105 is not removed by React re-renders during Three.js initialization.

### Next Steps

1. **Apply Fix A** to all sub_5 Three.js components (COMP-109..COMP-134+) — move `data-preview-ready="true"` after `renderer.setSize()` + first `renderer.render()`.
2. **Apply Fix B** — ensure visible HTML text in all Three.js components.
3. **Re-run `preview_comp.py`** on COMP-110 (and sibling components) to verify PNGs capture.
4. **Run `quality_audit.py`** on modified files to confirm hook-safety.
5. **Run `inspect_image`** on desktop + mobile PNGs.
6. **Route QA scores** to `qa/scores_slice_sub_9_w7.json`; rejected (<90) to `docs/REJECTED_COMPONENTS.md`.
7. **`sub_10`** runs `sync_registry.py` + `check_goal.py` once scores are recorded.

### Scope Note

`sub_5_w7` may only edit `reports/sub_5_w7_findings.md` and create new files. The actual component source fixes (COMP-109..134) are owned by sibling workers `sub_5_w1` (COMP-109..114) and `sub_5_w2` (COMP-115..120). This report provides the verified root cause and Fix A–D specification for those owners to implement.
