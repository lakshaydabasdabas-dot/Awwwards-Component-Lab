#!/usr/bin/env python3
"""Merge builder entries (entries/*.json) + independent QA slices (qa/scores_slice_sub_9_*.json)
into src/registry/components.json and qa/scores.json with zero merge conflicts."""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
from quality_audit import audit_component  # noqa: E402


def _compute_interaction_modes(src_path: Path | None, category: str) -> list[str]:
    if not src_path or not src_path.is_file():
        return ["cursor"]
    txt = src_path.read_text(encoding="utf-8", errors="ignore")
    stem = src_path.name
    has_scroll = (category == "06-scroll") or bool(
        re.search(r"useScrollProgress|scrollTop|addEventListener\s*\(\s*['\"]scroll['\"]|window\.scrollY", txt)
    )

    # Pure scroll specialists + footers/forms stay out of Cursor Movement
    non_cursor_cats = {"06-scroll", "11-forms", "12-footers"}
    pure_scroll_prefixes = ("COMP-012-", "COMP-019-", "COMP-079-", "COMP-083-", "COMP-159-")
    is_footer_comp = "Footer" in stem
    has_rich_canvas = bool(re.search(r"THREE\.|<canvas|feTurbulence", txt))
    has_shader_3d = bool(re.search(r"THREE\.|ShaderMaterial|feTurbulence", txt))

    modes: list[str] = []
    if not is_footer_comp and not stem.startswith(pure_scroll_prefixes):
        if category == "07-buttons":
            if has_rich_canvas:
                modes.append("cursor")
        elif category == "08-data-viz":
            if has_shader_3d:
                modes.append("cursor")
        elif category not in non_cursor_cats:
            modes.append("cursor")

    if has_scroll and (category != "04-cards" or stem.startswith("COMP-053-")):
        modes.append("scroll")
    return modes


def _iter_records(obj):
    if isinstance(obj, list):
        for x in obj:
            if isinstance(x, dict):
                yield x
    elif isinstance(obj, dict):
        items = obj.get("components") or obj.get("entries")
        if isinstance(items, list):
            for x in items:
                if isinstance(x, dict):
                    yield x
        elif isinstance(obj.get("scores"), dict):
            for cid, rec in obj["scores"].items():
                if isinstance(rec, dict):
                    yield {"id": cid, **rec}
        elif obj.get("id"):
            yield obj


def main() -> int:
    # Index disk COMP-NNN-*.tsx files once so missing/aliased source_path resolves cleanly
    disk_by_id: dict[str, str] = {}
    for tf in sorted((ROOT / "src/components").rglob("COMP-*.tsx")):
        m = __import__("re").match(r"^(COMP-\d{3})\b", tf.stem)
        if m:
            disk_by_id[m.group(1)] = str(tf.relative_to(ROOT))

    # 1. Load builder component metadata (self-scores are ignored for final acceptance!)
    by_id: dict[str, dict] = {}
    for ef in sorted((ROOT / "src/registry/entries").glob("*.json")):
        try:
            data = json.loads(ef.read_text(encoding="utf-8"))
            for rec in _iter_records(data):
                cid = str(rec.get("id") or "").strip()
                if not cid:
                    continue
                clean = dict(rec)
                sp = str(clean.get("source_path") or clean.get("file") or clean.get("path") or disk_by_id.get(cid) or "").lstrip("./")
                if not sp or not (ROOT / sp).is_file():
                    sp = disk_by_id.get(cid, sp)
                clean["source_path"] = sp
                clean.setdefault("owner_agent", str(clean.get("owner") or ""))
                clean.setdefault("visual_style", str(clean.get("palette") or "Editorial"))
                clean.setdefault("interaction_type", str(clean.get("tech") or "Interactive"))
                clean.setdefault("description", str(clean.get("tech") or clean.get("palette") or clean.get("name") or cid))
                clean["accepted"] = False
                clean["total_score"] = 0
                clean["status"] = "experimental"
                clean.pop("verified_by", None)
                by_id[cid] = clean
        except Exception as exc:
            print(f"WARN skipping malformed {ef.name}: {exc}")

    # 2. Overlay ONLY independent QA slices from sub_9_* (qa/scores_slice_sub_9_*.json)
    qa_map: dict[str, dict] = {}
    for qf in sorted((ROOT / "qa").glob("scores_slice_sub_9_*.json")):
        qa_owner = qf.stem.replace("scores_slice_", "")
        try:
            data = json.loads(qf.read_text(encoding="utf-8"))
            for rec in _iter_records(data):
                cid = str(rec.get("id") or "").strip()
                if not cid:
                    continue
                scores = rec.get("scores") or {}
                total = float(rec.get("total_score") or sum(float(scores.get(k) or 0) for k in scores))
                vb = str(rec.get("verified_by") or qa_owner)
                if not vb.startswith("sub_9"):
                    vb = qa_owner
                qa_map[cid] = {
                    "scores": scores,
                    "total_score": round(total, 1),
                    "accepted": bool(rec.get("accepted")) and total >= 90,
                    "verified_by": vb,
                    "status": rec.get("status") or ("production-ready" if total >= 90 else "experimental"),
                }
        except Exception as exc:
            print(f"WARN skipping malformed {qf.name}: {exc}")

    # 3. Synthesize final central components & rejected arrays
    components: list[dict] = []
    rejected: list[dict] = []
    scores_out: dict[str, float] = {}
    for cid in sorted(by_id):
        comp = dict(by_id[cid])
        sp = str(comp.get("source_path") or "").lstrip("./")
        src_path = ROOT / sp if sp else None
        comp["interaction_modes"] = _compute_interaction_modes(src_path, str(comp.get("category") or ""))
        stem = src_path.stem if src_path else cid
        d_png = next((ROOT / "qa/previews/desktop").glob(f"{stem}*.png"), None)
        m_png = next((ROOT / "qa/previews/mobile").glob(f"{stem}*.png"), None)
        if d_png:
            comp["preview_desktop"] = "/" + str(d_png.relative_to(ROOT))
        if m_png:
            comp["preview_mobile"] = "/" + str(m_png.relative_to(ROOT))

        qv = qa_map.get(cid)
        audit_errs = audit_component(src_path) if src_path else ["missing source_path"]
        previews_ok = bool(d_png and d_png.stat().st_size > 5120 and m_png and m_png.stat().st_size > 5120)
        if qv and qv["accepted"] and qv["total_score"] >= 90 and not audit_errs and previews_ok:
            comp.update({
                "scores": qv["scores"],
                "total_score": qv["total_score"],
                "accepted": True,
                "verified_by": qv["verified_by"],
                "status": "production-ready",
            })
            scores_out[cid] = qv["total_score"]
        else:
            sc = qv["total_score"] if qv else 0
            if qv:
                comp["scores"] = qv["scores"]
                comp["total_score"] = sc
                comp["verified_by"] = qv["verified_by"]
                scores_out[cid] = sc
            comp["accepted"] = False
            comp["status"] = "experimental"
            if qv and not qv["accepted"]:
                rejected.append({"id": cid, "total_score": sc, "owner_agent": comp.get("owner_agent", ""), "reason": "QA score < 90 or audit failure"})
        components.append(comp)

    reg_payload = {
        "meta": {"target_components": 216, "min_acceptance_score": 90, "swarm_preset": "awwwards-frontend-lab-60"},
        "components": components,
        "rejected": rejected,
    }
    (ROOT / "src/registry/components.json").write_text(json.dumps(reg_payload, indent=2) + "\n", encoding="utf-8")
    (ROOT / "qa/scores.json").write_text(json.dumps({"min_acceptance": 90, "scores": scores_out}, indent=2) + "\n", encoding="utf-8")
    acc = sum(1 for c in components if c.get("accepted"))
    print(f"SYNCED components={len(components)} accepted_90plus={acc} rejected={len(rejected)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
