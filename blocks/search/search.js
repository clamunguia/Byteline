import { readBlockConfig } from '../../scripts/aem.js';
import { createResponsivePicture } from '../../scripts/images.js';

/**
 * Search: a text field and a results list over the query index.
 *
 * Authoring (all rows optional, key | value):
 *   Label | Search articles
 *   Placeholder | Try “chips” or “data centers”
 *   Index | /query-index.json
 *   Empty message | No articles match “{query}”.
 *   Empty hint | Check the spelling, or try a broader word such as a topic.
 *   Error message | We couldn’t load the articles to search.
 *
 * The index is fetched once, the first time the reader interacts with the block or it comes
 * near the viewport (or straight away when the page opens with ?q=), and kept in memory.
 * Matching is client-side on title, description, section, category, author and tags,
 * ignoring case and accents.
 */

const DEFAULTS = {
  label: 'Search articles',
  placeholder: 'Search by topic, title or tag',
  index: '/query-index.json',
  'empty-message': 'No articles match “{query}”.',
  'empty-hint': 'Check the spelling, or try a broader word such as a topic.',
  'error-message': 'We couldn’t load the articles to search.',
};
const DEBOUNCE_MS = 200;
const ARTICLE_PREFIX = '/articles/';
const WEIGHTS = {
  title: 4, tags: 3, author: 3, section: 2, category: 2, description: 1,
};

/** Lower case, no accents: "Café" → "cafe". */
const normalize = (text) => (text || '').normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

/** Normalized text plus, for each normalized character, its index in the original text. */
function normalizeWithMap(text) {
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

/** The text with every occurrence of the search terms wrapped in <mark>. */
function highlight(text, terms) {
  const fragment = document.createDocumentFragment();
  if (!text) return fragment;
  const { norm, map } = normalizeWithMap(text);
  const ranges = [];
  terms.forEach((term) => {
    let from = norm.indexOf(term);
    while (term && from !== -1) {
      ranges.push([map[from], map[from + term.length]]);
      from = norm.indexOf(term, from + term.length);
    }
  });
  ranges.sort((a, b) => a[0] - b[0]);
  let last = 0;
  ranges.forEach(([start, end]) => {
    if (start < last) return; // overlaps the previous mark
    if (start > last) fragment.append(text.slice(last, start));
    const mark = document.createElement('mark');
    mark.textContent = text.slice(start, end);
    fragment.append(mark);
    last = end;
  });
  if (last < text.length) fragment.append(text.slice(last));
  return fragment;
}

function parseTags(value) {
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

function prepare(row) {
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

/** One shared copy of the index per page, fetched on first use. */
const indexCache = new Map();
function loadIndex(url) {
  if (!indexCache.has(url)) {
    const promise = fetch(url)
      .then((resp) => {
        if (!resp.ok) throw new Error(`index request failed: ${resp.status}`);
        return resp.json();
      })
      .then((json) => (json.data || [])
        .filter((row) => row.path && row.path.startsWith(ARTICLE_PREFIX) && row.title)
        .map(prepare))
      .catch((error) => {
        indexCache.delete(url); // allow a retry
        throw error;
      });
    indexCache.set(url, promise);
  }
  return indexCache.get(url);
}

/** Articles matching every term, best matches first, then newest. */
function search(articles, terms) {
  if (!terms.length) {
    const newest = (a, b) => String(b.publicationDate).localeCompare(String(a.publicationDate));
    return [...articles].sort(newest);
  }
  return articles
    .map((article) => {
      let score = 0;
      const all = terms.every((term) => {
        const fields = Object.keys(WEIGHTS).filter((f) => article.search[f].includes(term));
        fields.forEach((f) => { score += WEIGHTS[f]; });
        return fields.length > 0;
      });
      return all ? { article, score } : null;
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score
      || String(b.article.publicationDate).localeCompare(String(a.article.publicationDate)))
    .map(({ article }) => article);
}

function formatDate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value || '');
  const time = document.createElement('time');
  if (!match) {
    time.textContent = value || '';
    return time;
  }
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  [time.dateTime] = match;
  time.textContent = date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  return time;
}

function renderResult(article, terms) {
  const li = document.createElement('li');
  li.className = 'search-result';

  if (article.image) {
    const media = document.createElement('div');
    media.className = 'search-result-image';
    media.append(createResponsivePicture(article.image, '', {
      sizes: '(min-width: 1280px) 373px, (min-width: 900px) 30vw, (min-width: 600px) 45vw, 116px',
      width: 1200,
      height: 900,
    }));
    li.append(media);
  }

  const body = document.createElement('div');
  body.className = 'search-result-body';

  const kicker = document.createElement('p');
  kicker.className = 'eyebrow search-result-kicker';
  kicker.append(highlight(article.section, terms));
  if (article.category) {
    kicker.append(' · ');
    kicker.append(highlight(article.category, terms));
  }

  const title = document.createElement('h2');
  title.className = 'search-result-title';
  const link = document.createElement('a');
  link.href = article.path;
  link.append(highlight(article.title, terms));
  title.append(link);

  const description = document.createElement('p');
  description.className = 'search-result-description';
  description.append(highlight(article.description, terms));

  const meta = document.createElement('p');
  meta.className = 'byline search-result-meta';
  const metaParts = [];
  if (article.author) {
    const author = document.createElement('span');
    author.className = 'search-result-author';
    author.append(highlight(article.author, terms));
    metaParts.push(author);
  }
  if (article.publicationDate) metaParts.push(formatDate(article.publicationDate));
  metaParts.forEach((part, i) => {
    if (i) meta.append(' · ');
    meta.append(part);
  });
  const matchedTags = terms.length
    ? article.tags.filter((tag) => terms.some((term) => normalize(tag).includes(term)))
    : [];
  if (matchedTags.length) {
    const tags = document.createElement('span');
    tags.className = 'search-result-tags';
    tags.append(metaParts.length ? ' · Tagged ' : 'Tagged ');
    matchedTags.forEach((tag, i) => {
      if (i) tags.append(', ');
      tags.append(highlight(tag, terms));
    });
    meta.append(tags);
  }

  body.append(kicker, title, description, meta);
  li.append(body);
  return li;
}

export default function decorate(block) {
  const config = { ...DEFAULTS, ...readBlockConfig(block) };
  const id = `search-${Math.random().toString(36).slice(2, 8)}`;

  // landmark + form
  const landmark = document.createElement('div');
  landmark.className = 'search-landmark';
  landmark.setAttribute('role', 'search');

  const form = document.createElement('form');
  form.className = 'search-form';
  form.action = window.location.pathname;
  form.setAttribute('novalidate', '');

  const label = document.createElement('label');
  label.htmlFor = `${id}-input`;
  label.className = 'search-label';
  label.textContent = config.label;

  const field = document.createElement('div');
  field.className = 'search-field';
  const input = document.createElement('input');
  input.type = 'search';
  input.id = `${id}-input`;
  input.name = 'q';
  input.placeholder = config.placeholder;
  input.autocomplete = 'off';
  input.spellcheck = false;
  input.setAttribute('enterkeyhint', 'search');
  input.setAttribute('aria-describedby', `${id}-status`);
  input.setAttribute('aria-controls', `${id}-results`);

  const submit = document.createElement('button');
  submit.type = 'submit';
  submit.className = 'search-submit';
  submit.setAttribute('aria-label', 'Search');
  const icon = document.createElement('span');
  icon.className = 'icon icon-search';
  const iconImg = document.createElement('img');
  iconImg.src = `${window.hlx.codeBasePath}/icons/search.svg`;
  iconImg.alt = '';
  iconImg.width = 20;
  iconImg.height = 20;
  icon.append(iconImg);
  submit.append(icon);
  field.append(input, submit);
  form.append(label, field);

  // status (announced) + results
  const status = document.createElement('p');
  status.className = 'search-status';
  status.id = `${id}-status`;
  status.setAttribute('aria-live', 'polite');

  const message = document.createElement('div');
  message.className = 'search-message';
  message.hidden = true;

  const results = document.createElement('ul');
  results.className = 'search-results';
  results.id = `${id}-results`;
  results.setAttribute('aria-label', 'Search results');

  landmark.append(form, status, message, results);
  block.replaceChildren(landmark);

  let articles = null;
  let state = 'idle';

  const setState = (next) => {
    state = next;
    block.dataset.state = next;
    results.setAttribute('aria-busy', next === 'loading' ? 'true' : 'false');
  };

  const currentTerms = () => normalize(input.value).split(/\s+/).filter(Boolean);

  const showMessage = (title, hint, action) => {
    message.replaceChildren();
    const strong = document.createElement('p');
    strong.className = 'search-message-title';
    strong.textContent = title;
    message.append(strong);
    if (hint) {
      const p = document.createElement('p');
      p.className = 'search-message-hint';
      p.textContent = hint;
      message.append(p);
    }
    if (action) message.append(action);
    message.hidden = false;
  };

  const updateUrl = () => {
    const url = new URL(window.location.href);
    const q = input.value.trim();
    if (q) url.searchParams.set('q', q);
    else url.searchParams.delete('q');
    if (url.href !== window.location.href) window.history.replaceState(window.history.state, '', url);
  };

  const render = () => {
    if (!articles) return;
    const query = input.value.trim();
    const terms = currentTerms();
    const matches = search(articles, terms);
    message.hidden = true;
    results.replaceChildren(...matches.map((a) => renderResult(a, terms)));
    if (!terms.length) {
      setState('idle');
      status.textContent = `Showing all ${articles.length} articles. Type a word to search.`;
    } else if (!matches.length) {
      setState('empty');
      status.textContent = `No results for “${query}”.`;
      showMessage(config['empty-message'].replace('{query}', query), config['empty-hint']);
    } else {
      setState('results');
      status.textContent = `${matches.length} ${matches.length === 1 ? 'result' : 'results'} for “${query}”.`;
    }
  };

  const ensureIndex = async () => {
    if (articles) return true;
    if (state === 'loading') return false;
    setState('loading');
    status.textContent = 'Loading articles…';
    message.hidden = true;
    try {
      articles = await loadIndex(config.index);
      render();
      return true;
    } catch {
      setState('error');
      status.textContent = config['error-message'];
      const retry = document.createElement('button');
      retry.type = 'button';
      retry.className = 'button secondary search-retry';
      retry.textContent = 'Try again';
      retry.addEventListener('click', async () => {
        if (await ensureIndex()) input.focus();
      });
      showMessage(config['error-message'], 'Check your connection, then try again.', retry);
      return false;
    }
  };

  let timer;
  input.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(async () => {
      updateUrl();
      if (await ensureIndex()) render();
    }, DEBOUNCE_MS);
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearTimeout(timer);
    updateUrl();
    if (await ensureIndex()) render();
  });

  // fetch the index on first interaction, or when the block is about to be seen
  const start = () => ensureIndex();
  ['focusin', 'pointerenter', 'touchstart'].forEach((type) => block.addEventListener(type, start, { once: true, passive: true }));
  const observer = new IntersectionObserver((entries) => {
    if (entries.some((entry) => entry.isIntersecting)) {
      observer.disconnect();
      start();
    }
  }, { rootMargin: '200px' });
  observer.observe(block);

  // a shared link: /search?q=chips
  const initial = new URLSearchParams(window.location.search).get('q');
  if (initial) {
    input.value = initial;
    start();
  } else {
    status.textContent = 'Type a word to search all articles.';
  }
}
