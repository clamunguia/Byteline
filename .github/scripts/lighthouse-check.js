/**
 * Runs Lighthouse (mobile) on each URL and fails when a score is below its budget.
 * Every URL is measured RUNS times and the median is used, because single runs vary.
 * Used by .github/workflows/lighthouse.yaml on pull requests, against the branch preview.
 *
 *   node .github/scripts/lighthouse-check.js <url> [<url> …]
 *
 * SEO is reported but not enforced: *.aem.page and *.aem.live always send `noindex`.
 */
import { execFileSync } from 'node:child_process';
import { appendFileSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const BUDGETS = { performance: 0.9, accessibility: 0.95, 'best-practices': 0.95 };
const CATEGORIES = ['performance', 'accessibility', 'best-practices', 'seo'];
const RUNS = Number(process.env.LIGHTHOUSE_RUNS || 3);

const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
};

const urls = process.argv.slice(2);
if (!urls.length) {
  console.error('usage: node .github/scripts/lighthouse-check.js <url> [<url> …]');
  process.exit(2);
}

const dir = mkdtempSync(join(tmpdir(), 'lighthouse-'));
const rows = [];
let failed = false;

function lighthouse(url, output) {
  execFileSync('npx', [
    '-y', 'lighthouse@12', url,
    '--form-factor=mobile',
    `--only-categories=${CATEGORIES.join(',')}`,
    '--output=json', `--output-path=${output}`,
    '--chrome-flags=--headless=new --no-sandbox',
    '--quiet',
  ], { stdio: 'inherit' });
  return JSON.parse(readFileSync(output, 'utf-8'));
}

urls.forEach((url, i) => {
  const reports = Array.from({ length: RUNS }, (_, run) => lighthouse(url, join(dir, `report-${i}-${run}.json`)));
  const scores = Object.fromEntries(CATEGORIES.map((c) => [c, median(reports.map((r) => r.categories[c]?.score ?? 0))]));
  // LCP and CLS from the run with the median performance score
  const { audits } = reports.find((r) => r.categories.performance?.score === scores.performance);
  const misses = Object.entries(BUDGETS).filter(([c, min]) => scores[c] < min).map(([c]) => c);
  if (misses.length) failed = true;
  rows.push({
    url,
    scores,
    lcp: audits['largest-contentful-paint']?.displayValue,
    cls: audits['cumulative-layout-shift']?.displayValue,
    misses,
  });
});

const pct = (s) => Math.round(s * 100);
const table = [
  '| Page | Performance | Accessibility | Best Practices | SEO | LCP | CLS | Result |',
  '| --- | --- | --- | --- | --- | --- | --- | --- |',
  ...rows.map((r) => `| ${r.url} | ${CATEGORIES.map((c) => pct(r.scores[c])).join(' | ')} | ${r.lcp} | ${r.cls} | ${r.misses.length ? `below budget: ${r.misses.join(', ')}` : 'ok'} |`),
  '',
  `Median of ${RUNS} runs. Budgets: ${Object.entries(BUDGETS).map(([c, min]) => `${c} ≥ ${pct(min)}`).join(', ')}. SEO is not enforced (preview hosts send noindex).`,
].join('\n');

console.log(table);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## Lighthouse (mobile)\n\n${table}\n`);
process.exit(failed ? 1 : 0);
