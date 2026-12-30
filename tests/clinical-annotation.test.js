import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL('../public' + path, import.meta.url), 'utf8');
const path = '/research/clinical-note-annotation';
const page = read(path + '.html');
const sample = JSON.parse(read('/datasets/clinical-note-annotation-v1.jsonl'));
const plain = html => html.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();

test('clinical practice case and static review match the synthetic export', () => {
  assert.equal(sample.synthetic, true);
  assert.equal(sample.example_only, true);
  assert.equal(sample.case_id, 'SYN-PT-001');
  assert.equal(sample.release_status, 'hold');
  assert.equal(sample.clinical_adjudication, 'pending');
  assert.equal(sample.model_verdict, 'fail');
  assert.equal(plain(page.match(/<p id="cn-summary">(.+?)<\/p>/)[1]), sample.model_summary);
  for (const [id, line] of Object.entries(sample.source)) {
    assert.ok(page.includes('<li id="line-'+id+'"><span>'+id+'</span>'+line+'</li>'));
  }
  const rows = [...page.matchAll(/<li data-lines="([^"]+)">([\s\S]+?)<\/li>/g)];
  assert.equal(rows.length, 7);
  assert.equal(sample.findings.length, rows.length);
  rows.forEach(([,lines, html], i) => {
    const finding = sample.findings[i];
    assert.equal(i + 1, finding.item);
    assert.deepEqual(lines.split(' '), finding.source_lines);
    assert.equal(html.match(/<strong>(.*?)<\/strong>/)[1], finding.claim_or_gap);
    assert.equal(html.match(/<b>(.*?)<\/b>/)[1].toLowerCase(), finding.verdict);
    assert.equal(html.match(/<span>(.*?)<\/span>/)[1].toLowerCase(), finding.severity);
    assert.ok(html.includes(finding.rationale));
  });
  assert.ok(page.includes(sample.suggested_rewrite));
  assert.doesNotMatch(page, /<textarea|<form|<input(?! type="radio")/i);
  assert.doesNotMatch(read(path+'.js'), /fetch\(|sendBeacon|XMLHttpRequest|localStorage|sessionStorage|innerHTML/);
});

test('clinical guide has a working PDF, index entries and referral paths', () => {
  assert.ok(read('/datasets/clinical-evaluation-guide-v1.pdf').startsWith('%PDF-'));
  assert.ok(page.includes('href="/datasets/clinical-evaluation-guide-v1.pdf" download'));
  assert.ok(page.includes('href="/datasets/clinical-note-annotation-v1.jsonl" download'));
  assert.ok(read('/sitemap-pages.txt').includes('https://acesintelligence.xyz'+path));
  for (const file of ['/research/index','/research/medical-domain-experts-philippines','/services/medical-ai-evaluation','/pilots']) {
    assert.ok(read(file+'.html').includes('href="'+path+'"'),file);
  }
  assert.ok(page.includes('href="/services/medical-ai-evaluation#svc-pilot"'));
  assert.ok(read('/services/medical-ai-evaluation.html').includes('id="svc-pilot"'));
});
