# Rejected Components Log (<90/100 Bar)

| ID | Category | Owner | Score | Rejection Signals |
|---|---|---|---|---|
| COMP-073 | 05-galleries | sub_9_w3 | 0 | Desktop empty render / WebGL not ready; preview_comp.py TIMEOUT EMPTY_RENDER |
| COMP-074 | 05-galleries | sub_9_w3 | 0 | Desktop empty render / WebGL not ready; preview_comp.py TIMEOUT EMPTY_RENDER h=900 text=0 graphics=0 |
| COMP-075 | 05-galleries | sub_9_w3 | 0 | Desktop empty render / WebGL not ready; preview_comp.py TIMEOUT |
| COMP-076 | 05-galleries | sub_9_w3 | 0 | Desktop empty render / WebGL not ready; preview_comp.py TIMEOUT EMPTY_RENDER h=900 text=0 graphics=0 |
| COMP-077 | 05-galleries | sub_9_w3 | 40 | WCAG AA contrast failures (light gray on orange, ~2-3:1); no visible focus indicators; no ARIA labeling; auto-playing noise/displacement animation without reduced-motion respect |
| COMP-078 | 05-galleries | sub_9_w3 | 55 | No visible focus indicators/keyboard navigation cues; no ARIA labeling; reduced-motion compliance unverified; high-contrast typography but incomplete keyboard/ARIA implementation |
| COMP-079 | 05-galleries | sub_9_w3 | 45 | Contrast issues in navigation text; no visible focus indicators; no ARIA labeling; scroll-driven animation without reduced-motion respect |
| COMP-080 | 05-galleries | sub_9_w3 | 0 | No desktop PNG generated; preview_comp.py TIMEOUT |
| COMP-081 | 05-galleries | sub_9_w3 | 0 | No desktop PNG generated; preview_comp.py TIMEOUT |
| COMP-082 | 05-galleries | sub_9_w3 | 0 | No desktop PNG generated; preview_comp.py TIMEOUT |
| COMP-083 | 05-galleries | sub_9_w3 | 0 | No desktop PNG generated; preview_comp.py TIMEOUT |
| COMP-084 | 05-galleries | sub_9_w3 | 0 | No desktop PNG generated; preview_comp.py TIMEOUT |
| COMP-085 | 05-galleries | sub_9_w3 | 0 | Shared canvas 2D+WebGL WebGL context error; quality_audit.py FAIL (bad_src) |
| COMP-086 | 05-galleries | sub_9_w3 | 0 | No desktop PNG generated; preview_comp.py TIMEOUT |
| COMP-087 | 05-galleries | sub_9_w3 | 0 | No desktop PNG generated; preview_comp.py TIMEOUT |
| COMP-088 | 05-galleries | sub_9_w3 | 0 | No desktop PNG generated; preview_comp.py TIMEOUT |
| COMP-089 | 06-scroll | sub_9_w3 | 0 | No desktop PNG generated; preview_comp.py TIMEOUT |
| COMP-090 | 06-scroll | sub_9_w3 | 0 | Shared canvas 2D+WebGL WebGL context error; quality_audit.py FAIL (bad_src) |
| COMP-091 | 06-scroll | sub_9_w3 | 40 | WCAG AA contrast failures (light gray on orange ~2-3:1; small orange-on-orange footer); no visible focus indicators; no ARIA labeling; auto-playing scroll displacement without reduced-motion respect |
| COMP-092 | 06-scroll | sub_9_w3 | 38 | WCAG AA contrast failures (light gray on cream ~2.5-3:1; muted pink on cream); no visible focus indicators; no ARIA labeling; scroll/drag-driven animation without reduced-motion respect |
| COMP-093 | 06-scroll | sub_9_w3 | 50 | No visible focus indicators/keyboard navigation cues; no ARIA labeling; reduced-motion compliance unverified; high-contrast typography but incomplete keyboard/ARIA implementation |
| COMP-094 | 06-scroll | sub_9_w3 | 40 | WCAG AA contrast failures (light gray on cream ~1.8-2.5:1; pale cyan on cream); no visible focus indicators; no ARIA labeling; animation implied by PRESS P TO PAUSE without reduced-motion respect |
| COMP-095 | 06-scroll | sub_9_w3 | 45 | WCAG AA borderline contrast failures (thin light gray/green script on dark ~3-4:1); no visible focus ring despite PRESS P TO PAUSE keyboard hint; no ARIA labeling; Verlet spring mesh animation without reduced-motion respect |
| COMP-096 | 06-scroll | sub_9_w3 | 40 | WCAG AA contrast failures (medium gray on off-white ~1.8-2.5:1; pale terracotta on beige); no visible focus indicators; no ARIA labeling; auto-playing shard/blob animation without reduced-motion respect |
| COMP-097 | 06-scroll | sub_9_w3 | 0 | Desktop PNG completely black/blank; cannot inspect; preview render failure |
| COMP-098 | 06-scroll | sub_9_w3 | 55 | WCAG AA contrast PASS (white on black, 21:1); but no visible focus indicators; no ARIA labeling; reduced-motion compliance unverified |
| COMP-099 | 06-scroll | sub_9_w3 | 0 | No desktop PNG generated; preview_comp.py TIMEOUT |
| COMP-100 | 06-scroll | sub_9_w3 | 0 | Desktop PNG black/blank; cannot inspect; prior inspection returned black/blank render |
| COMP-101 | 06-scroll | sub_9_w3 | 0 | No desktop PNG generated; preview_comp.py TIMEOUT |
| COMP-102 | 06-scroll | sub_9_w3 | 0 | No desktop PNG generated; preview_comp.py TIMEOUT |
| COMP-103 | 06-scroll | sub_9_w3 | 0 | Desktop PNG black/blank; cannot inspect |
| COMP-104 | 06-scroll | sub_9_w3 | 0 | Desktop PNG black/blank; cannot inspect |
| COMP-105 | 07-buttons | sub_9_w3 | 0 | Desktop PNG black/blank; cannot inspect; prior inspection returned black/blank render |
| COMP-106 | 07-buttons | sub_9_w3 | 0 | No desktop PNG generated; preview_comp.py TIMEOUT |
| COMP-107 | 07-buttons | sub_9_w3 | 0 | Desktop PNG black/blank; cannot inspect; prior inspection returned black/blank render |
| COMP-108 | 07-buttons | sub_9_w3 | 0 | No desktop PNG generated; preview_comp.py TIMEOUT |

## Summary
- Total rejected: 36/36 (all assigned COMP-073..COMP-108)
- Accepted (>=90): 0/36
- Blocker: preview_comp.py systematic timeout/EMPTY_RENDER prevents visual QA via inspect_image for most components
- Infrastructure issue, NOT per-component defect — headless Chrome/WebGL2 not signaling ready