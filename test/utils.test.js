import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  countWords,
  filterArticles,
  findMatchRanges,
  formatLongDate,
  mediaSrcset,
  normalize,
  parseTags,
  prepareArticle,
  readingMinutes,
  searchArticles,
  splitTerms,
} from '../scripts/utils.js';

const ARTICLES = [
  {
    path: '/articles/chip-race-power-budgets',
    title: 'The chip race is quietly shifting from raw speed to power budgets',
    description: 'Data centres are running out of electricity before they run out of floor space.',
    author: 'Priya Raman',
    publicationDate: '2026-12-15',
    section: 'AI',
    category: 'Analysis',
    tags: ['Semiconductors', 'Data centers', 'Energy'],
  },
  {
    path: '/articles/ransomware-backups-hospitals',
    title: 'Ransomware crews now go after the backups first',
    description: 'Attackers have learned that a hospital with working backups doesn’t pay.',
    author: 'Marcus Webb',
    publicationDate: '2026-12-14',
    section: 'Security',
    category: 'Investigation',
    tags: '["Cybersecurity","Healthcare","Data centers"]',
  },
  {
    path: '/articles/seven-years-of-updates',
    title: 'Phone makers promised seven years of updates',
    description: 'We tracked where the chain from chip vendor to handset still breaks.',
    author: 'Lena Hoffmann',
    publicationDate: '2026-12-12',
    section: 'Hardware',
    category: 'Explainer',
    tags: 'Mobile, Policy, Semiconductors',
  },
].map(prepareArticle);

const paths = (list) => list.map((a) => a.path.split('/').pop());

test('normalize ignores case and accents', () => {
  assert.equal(normalize('Café ÉCOLE Sécurity'), 'cafe ecole security');
  assert.equal(normalize(null), '');
});

test('splitTerms returns normalized words', () => {
  assert.deepEqual(splitTerms('  Data   Centers '), ['data', 'centers']);
  assert.deepEqual(splitTerms(''), []);
});

test('findMatchRanges maps matches back to the original text', () => {
  assert.deepEqual(findMatchRanges('Security', ['secur']), [[0, 5]]);
  // accents in the text: "é" is one character in the original
  assert.deepEqual(findMatchRanges('Sécurité', ['securite']), [[0, 8]]);
  // every occurrence, sorted
  assert.deepEqual(findMatchRanges('data and data', ['data']), [[0, 4], [9, 13]]);
  // overlapping terms are merged into one range
  assert.deepEqual(findMatchRanges('datacenter', ['data', 'acent']), [[0, 8]]);
  assert.deepEqual(findMatchRanges('', ['x']), []);
});

test('parseTags reads arrays, JSON strings and comma lists', () => {
  assert.deepEqual(parseTags(['a', 'b']), ['a', 'b']);
  assert.deepEqual(parseTags('["a","b"]'), ['a', 'b']);
  assert.deepEqual(parseTags('a, b ,c'), ['a', 'b', 'c']);
  assert.deepEqual(parseTags(undefined), []);
});

test('searchArticles needs every term and ranks title matches first', () => {
  // "chip" is in the first title (4 points) and the third description (1 point)
  assert.deepEqual(paths(searchArticles(ARTICLES, ['chip'])), ['chip-race-power-budgets', 'seven-years-of-updates']);
  // both words must match: only the two articles tagged "Data centers"
  assert.deepEqual(paths(searchArticles(ARTICLES, splitTerms('data centers'))), ['chip-race-power-budgets', 'ransomware-backups-hospitals']);
  // author and category are searchable too
  assert.deepEqual(paths(searchArticles(ARTICLES, ['webb'])), ['ransomware-backups-hospitals']);
  assert.deepEqual(paths(searchArticles(ARTICLES, ['explainer'])), ['seven-years-of-updates']);
  // nonsense finds nothing
  assert.deepEqual(searchArticles(ARTICLES, ['zxqv']), []);
});

test('searchArticles without terms lists every article, newest first', () => {
  assert.deepEqual(paths(searchArticles(ARTICLES, [])), ['chip-race-power-budgets', 'ransomware-backups-hospitals', 'seven-years-of-updates']);
});

test('filterArticles filters by section and tag, ignoring case, with a limit', () => {
  assert.deepEqual(paths(filterArticles(ARTICLES, { section: 'security' })), ['ransomware-backups-hospitals']);
  assert.deepEqual(paths(filterArticles(ARTICLES, { tag: 'semiconductors' })), ['chip-race-power-budgets', 'seven-years-of-updates']);
  assert.equal(filterArticles(ARTICLES, { limit: 2 }).length, 2);
  assert.equal(filterArticles(ARTICLES, { section: 'Startups' }).length, 0);
});

test('readingMinutes is words ÷ 200, rounded up, at least 1', () => {
  assert.equal(readingMinutes(''), 1);
  assert.equal(readingMinutes('word '.repeat(200)), 1);
  assert.equal(readingMinutes('word '.repeat(201)), 2);
  assert.equal(countWords('Hello, world — 2026 !'), 3); // "—" and "!" alone are not words
});

test('formatLongDate formats YYYY-MM-DD without shifting the day', () => {
  assert.deepEqual(formatLongDate('2026-12-15'), { iso: '2026-12-15', label: 'December 15, 2026' });
  assert.deepEqual(formatLongDate('2026-01-01T00:00:00Z'), { iso: '2026-01-01', label: 'January 1, 2026' });
  assert.equal(formatLongDate('next week'), null);
});

test('mediaSrcset lists every width with optimize=high', () => {
  assert.equal(
    mediaSrcset('/media_1.jpg', 'webply', [320, 750]),
    '/media_1.jpg?width=320&format=webply&optimize=high 320w, /media_1.jpg?width=750&format=webply&optimize=high 750w',
  );
});
