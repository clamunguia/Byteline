/**
 * Pure helpers: no DOM, no network, no imports. They run in the browser and in Node, so they
 * are covered by the unit tests in /test (`npm test`).
 */

/** Lower case, no accents: "Café" → "cafe". */
export function normalize(text) {
  return String(text ?? '').normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
}

/** The words of a search query, normalized: "Data  Centers" → ["data", "centers"]. */
export function splitTerms(query) {
  return normalize(query).split(/\s+/).filter(Boolean);
}

/**
 * Normalized text plus, for each normalized character, its index in the original text, so a
 * match found in the normalized text can be mapped back to the original (for highlighting).
 * The map has one extra entry for the end of the text.
 */
export function normalizeWithMap(text) {
  let norm = '';
  const map = [];
  let i = 0;
  while (i < text.length) {
    const char = String.fromCodePoint(text.codePointAt(i));
    const normalized = normalize(char);
    for (let k = 0; k < normalized.length; k += 1) {
      norm += normalized[k];
      map.push(i);
    }
    i += char.length;
  }
  map.push(text.length);
  return { norm, map };
}

/**
 * Where the search terms appear in a text, ignoring case and accents.
 * @returns {Array<[number, number]>} [start, end) ranges in the original text, sorted,
 *   without overlaps
 */
export function findMatchRanges(text, terms) {
  if (!text) return [];
  const { norm, map } = normalizeWithMap(text);
  const ranges = [];
  terms.forEach((term) => {
    let from = term ? norm.indexOf(term) : -1;
    while (from !== -1) {
      ranges.push([map[from], map[from + term.length]]);
      from = norm.indexOf(term, from + term.length);
    }
  });
  ranges.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
  const merged = [];
  ranges.forEach(([start, end]) => {
    const last = merged[merged.length - 1];
    if (last && start < last[1]) last[1] = Math.max(last[1], end);
    else merged.push([start, end]);
  });
  return merged;
}

/** Tags from the index: an array, a JSON array string or a comma-separated string. */
export function parseTags(value) {
  if (Array.isArray(value)) return value;
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) return parsed;
  } catch {
    // a comma-separated string
  }
  return String(value).split(',').map((t) => t.trim()).filter(Boolean);
}

/** Fields the search looks at, and how many points a match in each one is worth. */
export const SEARCH_WEIGHTS = {
  title: 4, tags: 3, author: 3, section: 2, category: 2, description: 1,
};

/** An index row with parsed tags and the normalized text of every searchable field. */
export function prepareArticle(row) {
  const tags = parseTags(row.tags);
  return {
    ...row,
    tags,
    search: {
      title: normalize(row.title),
      description: normalize(row.description),
      section: normalize(row.section),
      category: normalize(row.category),
      author: normalize(row.author),
      tags: normalize(tags.join(' | ')),
    },
  };
}

const newestFirst = (a, b) => String(b.publicationDate ?? '').localeCompare(String(a.publicationDate ?? ''));

/** Articles sorted newest first (by publicationDate, YYYY-MM-DD). */
export function sortByDate(articles) {
  return [...articles].sort(newestFirst);
}

/**
 * Articles that match every term, best matches first, then newest. Each field a term appears
 * in adds its weight to the article's score. No terms: every article, newest first.
 * @param {object[]} articles prepared articles (see prepareArticle)
 * @param {string[]} terms normalized terms (see splitTerms)
 */
export function searchArticles(articles, terms, weights = SEARCH_WEIGHTS) {
  if (!terms.length) return sortByDate(articles);
  return articles
    .map((article) => {
      let score = 0;
      const all = terms.every((term) => {
        const fields = Object.keys(weights).filter((f) => article.search[f]?.includes(term));
        fields.forEach((f) => { score += weights[f]; });
        return fields.length > 0;
      });
      return all ? { article, score } : null;
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score || newestFirst(a.article, b.article))
    .map(({ article }) => article);
}

/**
 * Articles in a section and/or with a tag (case and accents ignored), newest first.
 * @param {object[]} articles prepared articles
 * @param {{section?: string, tag?: string, limit?: number}} filters
 */
export function filterArticles(articles, { section, tag, limit } = {}) {
  const wantSection = normalize(section);
  const wantTag = normalize(tag);
  const inSection = (a) => !wantSection || normalize(a.section) === wantSection;
  const hasTag = (a) => !wantTag || a.tags.some((t) => normalize(t) === wantTag);
  const list = sortByDate(articles).filter((a) => inSection(a) && hasTag(a));
  return limit > 0 ? list.slice(0, limit) : list;
}

/** Number of words (runs of characters that contain a letter or a digit). */
export function countWords(text) {
  return String(text ?? '').split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
}

/** Reading time in minutes: words ÷ words-per-minute, rounded up, at least 1. */
export function readingMinutes(text, wordsPerMinute = 200) {
  return Math.max(1, Math.ceil(countWords(text) / wordsPerMinute));
}

/**
 * "2026-12-15" → { iso: "2026-12-15", label: "December 15, 2026" }. The date is read in local
 * time, so it never shifts by a day. Returns null when the value is not a YYYY-MM-DD date.
 */
export function formatLongDate(value, locale = 'en-US') {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value ?? ''));
  if (!match) return null;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return {
    iso: match[0],
    label: date.toLocaleDateString(locale, { year: 'numeric', month: 'long', day: 'numeric' }),
  };
}

/** A width-based srcset for an Edge Delivery media path. */
export function mediaSrcset(path, format, widths) {
  return widths.map((w) => `${path}?width=${w}&format=${format}&optimize=high ${w}w`).join(', ');
}
