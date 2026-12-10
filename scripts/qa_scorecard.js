#!/usr/bin/env node
/**
 * QA Scorecard — Independent 90-pt + Anti-Slop Gatekeeper (`sub_9`)
 * Usage: node scripts/qa_scorecard.js <entry.json>
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const MIN_ACCEPTANCE = 90;

const CRITERIA = [
  { key: 'visual_originality', max: 20, label: 'Visual originality' },
  { key: 'visual_craftsmanship', max: 20, label: 'Visual craftsmanship' },
  { key: 'interaction_quality', max: 15, label: 'Interaction quality' },
  { key: 'typography_composition', max: 10, label: 'Typography/composition' },
  { key: 'responsive_behaviour', max: 10, label: 'Responsive behaviour' },
  { key: 'accessibility', max: 10, label: 'Accessibility' },
  { key: 'performance', max: 10, label: 'Performance' },
  { key: 'reusability', max: 5, label: 'Reusability' },
];

function score(entry) {
  const scores = {};
  let total = 0;
  for (const c of CRITERIA) {
    const v = Math.min(c.max, Math.max(0, Number(entry.scores?.[c.key]) || 0));
    scores[c.key] = v;
    total += v;
  }
  return { scores, total };
}

function previewExists(p) {
  if (!p) return false;
  try {
    const clean = String(p).replace(/^\/+/, '');
    return fs.statSync(clean).size > 5120;
  } catch {
    return false;
  }
}

function rejectionSignals(entry) {
  const signals = [];
  const s = entry.scores || {};
  if ((Number(s.accessibility) || 0) < 9) signals.push('Weak accessibility (<9/10)');
  if ((Number(s.responsive_behaviour) || 0) < 8) signals.push('Weak responsive behaviour (<8/10)');
  if ((Number(s.visual_originality) || 0) < 16) signals.push('Low visual originality (<16/20)');
  if ((Number(s.visual_craftsmanship) || 0) < 16) signals.push('Low craftsmanship (<16/20)');
  if (!entry.verified_award_reference) signals.push('Missing verified_award_reference');
  if (!entry.reference_attribution) signals.push('Missing reference_attribution');
  if (!entry.source_path || !fs.existsSync(entry.source_path)) signals.push(`Missing source_path (${entry.source_path})`);
  if (!String(entry.verified_by || '').startsWith('sub_9')) signals.push('Must be verified_by a QA reviewer (sub_9_*)');

  const stem = entry.source_path ? path.basename(entry.source_path, '.tsx') : '';
  const dShot = entry.preview_desktop || `qa/previews/desktop/${stem}-desktop.png`;
  const mShot = entry.preview_mobile || `qa/previews/mobile/${stem}-mobile.png`;
  if (!previewExists(dShot)) signals.push(`Missing/tiny desktop PNG preview (${dShot})`);
  if (!previewExists(mShot)) signals.push(`Missing/tiny mobile PNG preview (${mShot})`);

  if (entry.source_path && fs.existsSync(entry.source_path)) {
    try {
      execFileSync('python3', ['scripts/quality_audit.py', entry.source_path], { stdio: 'pipe' });
    } catch (err) {
      const out = (err.stdout?.toString() || err.stderr?.toString() || 'Static quality_audit failed').trim();
      signals.push(out);
    }
  }
  return signals;
}

function main() {
  const entryPath = process.argv[2];
  if (!entryPath) {
    console.error('Usage: node scripts/qa_scorecard.js <entry.json>');
    process.exit(2);
  }
  const raw = JSON.parse(fs.readFileSync(entryPath, 'utf8'));
  const entries = Array.isArray(raw) ? raw : Array.isArray(raw.components) ? raw.components : [raw];
  let allOk = true;
  for (const entry of entries) {
    const { scores, total } = score(entry);
    const signals = rejectionSignals(entry);
    const accepted = total >= MIN_ACCEPTANCE && signals.length === 0;
    if (!accepted) {
      allOk = false;
      const row = `| ${entry.id || '?'} | ${entry.category || '?'} | ${entry.owner_agent || '?'} | ${total} | ${signals.join('; ')} |\n`;
      if (fs.existsSync('docs')) fs.appendFileSync('docs/REJECTED_COMPONENTS.md', row);
    }
    console.log(JSON.stringify({ id: entry.id, total_score: total, accepted, rejection_signals: signals }, null, 2));
  }
  process.exit(allOk ? 0 : 1);
}

main();
