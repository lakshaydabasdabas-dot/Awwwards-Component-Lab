#!/usr/bin/env python3
"""Deterministic uncheatable Goal-Loop verifier for Awwwards Component Lab (200+ @ >=90)."""
from __future__ import annotations

import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
from quality_audit import audit_component  # noqa: E402

COMP_NAME_RE = re.compile(r"^COMP-(\d{3})-[A-Za-z0-9_-]+\.tsx$")


def _find_preview_pair(stem: str, comp: dict) -> tuple[bool, bool]:
    d_decl = str(comp.get("preview_desktop") or "").lstrip("/")
    m_decl = str(comp.get("preview_mobile") or "").lstrip("/")
    d_ok = bool(d_decl and (ROOT / d_decl).is_file() and (ROOT / d_decl).stat().st_size > 5120)
    m_ok = bool(m_decl and (ROOT / m_decl).is_file() and (ROOT / m_decl).stat().st_size > 5120)
    if not d_ok:
        d_ok = any(p.is_file() and p.stat().st_size > 5120 for p in (ROOT / "qa/previews/desktop").glob(f"{stem}*.png"))
    if not m_ok:
        m_ok = any(p.is_file() and p.stat().st_size > 5120 for p in (ROOT / "qa/previews/mobile").glob(f"{stem}*.png"))
    return d_ok, m_ok


def main() -> int:
    # 1. Hygiene: zero stray .js in src/ and zero temp preview* / vite.* files in root
    stray_js = [str(p.relative_to(ROOT)) for p in (ROOT / "src").rglob("*.js")] + [
        str(p.relative_to(ROOT)) for p in (ROOT / "src").rglob("*.jsx")
    ]
    stray_root = [
        p.name for p in ROOT.iterdir()
        if p.name.startswith(("preview", "sub_", ".w4"))
        or (p.name.startswith("vite.") and p.name not in ("vite.config.ts", "vite.config.mjs"))
        or (p.name.startswith("tsconfig.") and p.name != "tsconfig.json")
    ]

    # 2. Discover unique COMP-NNN component TSX files + run static anti-slop/hook audit
    comp_files = sorted(p for p in (ROOT / "src/components").rglob("*.tsx") if p.is_file())
    comp_by_rel: dict[str, Path] = {}
    lime_count = 0
    bad_source: list[str] = []
    for cf in comp_files:
        rel = str(cf.relative_to(ROOT))
        comp_by_rel[rel] = cf
        txt = cf.read_text(encoding="utf-8", errors="ignore").lower()
        if "#d9ff3f" in txt:
            lime_count += 1
        if not COMP_NAME_RE.match(cf.name):
            bad_source.append(f"{rel}: filename must match COMP-NNN-Name.tsx")
            continue
        issues = audit_component(cf)
        if issues:
            bad_source.append(f"{rel}: {'; '.join(issues)}")

    # 3. Registry & QA verification (>=200 accepted @ >=90, independent sub_9* QA slices + PNGs)
    qa_scores: dict[str, float] = {}
    qa_slice_ids: set[str] = set()
    for qf in sorted((ROOT / "qa").glob("scores_slice_sub_9_*.json")):
        try:
            qdata = json.loads(qf.read_text(encoding="utf-8"))
            items = qdata if isinstance(qdata, list) else (qdata.get("components") or qdata.get("entries") or ([qdata] if qdata.get("id") else []))
            if not items and isinstance(qdata.get("scores"), dict):
                items = [{"id": k, **(v if isinstance(v, dict) else {"total_score": v})} for k, v in qdata["scores"].items()]
            for it in items:
                if isinstance(it, dict) and it.get("id") and float(it.get("total_score") or 0) >= 90 and it.get("accepted", True):
                    qa_slice_ids.add(str(it["id"]))
        except Exception:
            pass
    try:
        raw_q = json.loads((ROOT / "qa/scores.json").read_text(encoding="utf-8"))
        for k, v in (raw_q.get("scores") or raw_q).items():
            if isinstance(v, (int, float)):
                qa_scores[str(k)] = float(v)
            elif isinstance(v, dict) and "total_score" in v:
                qa_scores[str(k)] = float(v["total_score"])
    except Exception:
        pass

    accepted_ids: set[str] = set()
    accepted_paths: set[str] = set()
    bad_entries: list[str] = []
    try:
        reg = json.loads((ROOT / "src/registry/components.json").read_text(encoding="utf-8"))
        for c in reg.get("components") or []:
            if not isinstance(c, dict):
                continue
            cid = str(c.get("id") or "")
            sp = str(c.get("source_path") or "").lstrip("./")
            sc = float(c.get("total_score") or 0)
            vb = str(c.get("verified_by") or "")
            if not c.get("accepted") or sc < 90:
                continue
            if sp not in comp_by_rel:
                bad_entries.append(f"{cid}: missing source {sp}")
                continue
            if not vb.startswith("sub_9") or cid not in qa_slice_ids:
                bad_entries.append(f"{cid}: missing independent QA slice qa/scores_slice_sub_9_*.json")
                continue
            if cid not in qa_scores or qa_scores[cid] < 90:
                bad_entries.append(f"{cid}: qa/scores.json missing or < 90")
                continue
            if any(b.startswith(sp + ":") for b in bad_source):
                bad_entries.append(f"{cid}: source failed quality_audit")
                continue
            d_ok, m_ok = _find_preview_pair(Path(sp).stem, c)
            if not (d_ok and m_ok):
                bad_entries.append(f"{cid}: missing >5KB desktop/mobile PNG preview")
                continue
            accepted_ids.add(cid)
            accepted_paths.add(sp)
    except Exception as exc:
        bad_entries.append(f"components.json parse error: {exc}")

    # 4. Docs, motion primitives, and genuine CEO vision review logs
    research_files = [p for p in (ROOT / "docs/research").glob("*.md") if p.is_file() and p.stat().st_size > 200]
    motion_files = [p for p in (ROOT / "src/motion").glob("*.ts") if p.is_file() and p.stat().st_size > 120]
    req_docs = [ROOT / "docs/DESIGN_INTELLIGENCE.md", ROOT / "docs/VISUAL_REFERENCES.md", ROOT / "docs/REJECTED_COMPONENTS.md"]
    missing_docs = [d.name for d in req_docs if not (d.is_file() and d.stat().st_size > 80)]

    vis_rev_path = ROOT / "reports/visual_reviews.jsonl"
    ceo_vis_ok = False
    if vis_rev_path.is_file():
        for line in vis_rev_path.read_text(encoding="utf-8", errors="ignore").splitlines():
            if '"ok": true' in line.lower() or '"ok":true' in line.lower():
                ceo_vis_ok = True
                break
    ceo_rec_path = ROOT / "reports/ceo_visual_record.md"
    ceo_hijacked = ceo_rec_path.is_file() and "# Findings Report — `sub_1" in ceo_rec_path.read_text(encoding="utf-8", errors="ignore")[:120]

    # 5. Typecheck + Production Build + Live Headless Chrome Runtime Check
    tc_ok = subprocess.run(["npm", "run", "typecheck"], cwd=str(ROOT), capture_output=True, text=True).returncode == 0
    bld_res = subprocess.run(["npm", "run", "build"], cwd=str(ROOT), capture_output=True, text=True)
    build_ok = bld_res.returncode == 0
    runtime_ok = False
    runtime_msg = "skipped (build/count incomplete)"
    if tc_ok and build_ok and len(accepted_ids) >= 200:
        rt_res = subprocess.run(
            ["python3", "scripts/preview_comp.py", "--verify-showcase", "--verify-accepted", "--no-screenshots"],
            cwd=str(ROOT), capture_output=True, text=True, timeout=180,
        )
        runtime_ok = rt_res.returncode == 0
        runtime_msg = "OK" if runtime_ok else (rt_res.stdout + "\n" + rt_res.stderr).strip()[-400:]

    lime_ratio_ok = len(comp_files) == 0 or (lime_count / len(comp_files)) <= 0.25
    print(
        f"PROGRESS: accepted_90plus={len(accepted_ids)}/200 | comp_tsx={len(comp_files)}/216 | "
        f"bad_src={len(bad_source)} | bad_entries={len(bad_entries)} | research={len(research_files)}/6 | "
        f"motion={len(motion_files)} | ceo_vision={'OK' if ceo_vis_ok and not ceo_hijacked else 'PENDING'} | "
        f"lime_clones={lime_count}/{len(comp_files)} | build={'OK' if tc_ok and build_ok else 'FAIL'} | runtime={runtime_msg}"
    )
    if stray_js:
        print("STRAY_JS:", stray_js[:10])
    if stray_root:
        print("STRAY_ROOT:", stray_root[:10])
    if bad_source:
        print("SAMPLE_BAD_SRC:", bad_source[:5])
    if bad_entries:
        print("SAMPLE_BAD_ENTRY:", bad_entries[:5])

    done = (
        not stray_js
        and not stray_root
        and len(accepted_ids) >= 200
        and not bad_entries
        and lime_ratio_ok
        and len(research_files) >= 6
        and len(motion_files) >= 8
        and not missing_docs
        and ceo_vis_ok
        and not ceo_hijacked
        and tc_ok
        and build_ok
        and runtime_ok
    )
    if done:
        print("PASS: All 200+ GOD-LEVEL components, previews, runtime checks, CEO vision reviews & build passed!")
        return 0
    return 1


if __name__ == "__main__":
    sys.exit(main())
