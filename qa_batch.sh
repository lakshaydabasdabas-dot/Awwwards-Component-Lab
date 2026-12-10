#!/bin/bash
cd /home/lakshay/Desktop/projects/frontend-design/awwwards-component-lab
mkdir -p qa/previews/desktop qa/previews/mobile
RESULTS_FILE="qa/batch_qa_results.json"
echo "[" > "$RESULTS_FILE"
FIRST=1
for fpath in $(ls src/components/01-heroes/COMP-*.tsx src/components/02-navigation/COMP-*.tsx 2>/dev/null | sort); do
  fid=$(basename "$fpath" .tsx)
  echo "===== AUDITING $fid ====="
  QA_OUT=$(python3 scripts/quality_audit.py "$fpath" 2>&1)
  QA_RC=$?
  QA_OK=0
  if echo "$QA_OUT" | grep -q "^OK"; then QA_OK=1; fi
  echo "[quality_audit] rc=$QA_RC ok=$QA_OK"
  PREV_OUT=$(timeout 110 python3 scripts/preview_comp.py "$fpath" 2>&1)
  PREV_RC=$?
  PREV_OK=0
  if [ $PREV_RC -eq 0 ] && ! echo "$PREV_OUT" | grep -q EMPTY_RENDER && ! echo "$PREV_OUT" | grep -q TIMEOUT; then PREV_OK=1; fi
  D_PNG=$( [ -f "qa/previews/desktop/${fid}-desktop.png" ] && echo true || echo false )
  M_PNG=$( [ -f "qa/previews/mobile/${fid}-mobile.png" ] && echo true || echo false )
  echo "[preview] rc=$PREV_RC ok=$PREV_OK desktop=$D_PNG mobile=$M_PNG"
  if [ $FIRST -eq 1 ]; then FIRST=0; else echo "," >> "$RESULTS_FILE"; fi
  cat >> "$RESULTS_FILE" << JSON
{"id":"$fid","path":"$fpath","qa_pass":$QA_OK,"preview_ok":$PREV_OK,"desktop_png":$D_PNG,"mobile_png":$M_PNG,"qa_out":"$(echo "$QA_OUT" | sed 's/"/\\"/g' | tr '\n' ' ' | cut -c1-300)","prev_out":"$(echo "$PREV_OUT" | sed 's/"/\\"/g' | tr '\n' ' ' | cut -c1-300)"}
JSON
  sleep 1
done
echo "]" >> "$RESULTS_FILE"
echo "===== BATCH DONE ====="
python3 -c "import json; d=json.load(open('$RESULTS_FILE')); print(f'total={len(d)} qa_pass={sum(r[\"qa_pass\"] for r in d)} preview_ok={sum(r[\"preview_ok\"] for r in d)} desktop_png={sum(r[\"desktop_png\"] for r in d)} mobile_png={sum(r[\"mobile_png\"] for r in d)}')"
