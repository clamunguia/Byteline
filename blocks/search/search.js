import { readBlockConfig } from '../../scripts/aem.js';
import { loadArticles, ARTICLE_INDEX } from '../../scripts/article-index.js';
import { loadStoryCardStyles, renderStoryCard } from '../../scripts/story-card.js';
import { searchArticles, splitTerms } from '../../scripts/utils.js';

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
 * The index is fetched once (scripts/article-index.js), the first time the reader interacts
 * with the block or it comes near the viewport (or straight away when the page opens with ?q=).
 * Matching and ranking are in scripts/utils.js (searchArticles), results are story cards
 * (scripts/story-card.js).
 */

const DEFAULTS = {
  label: 'Search articles',
  placeholder: 'Search by topic, title or tag',
  index: ARTICLE_INDEX,
  'empty-message': 'No articles match “{query}”.',
  'empty-hint': 'Check the spelling, or try a broader word such as a topic.',
  'error-message': 'We couldn’t load the articles to search.',
};
const DEBOUNCE_MS = 200;

export default async function decorate(block) {
  await loadStoryCardStyles();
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
  results.className = 'search-results story-card-grid';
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

  const currentTerms = () => splitTerms(input.value);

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
    const matches = searchArticles(articles, terms);
    message.hidden = true;
    results.replaceChildren(...matches.map((a) => renderStoryCard(a, { terms })));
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
      articles = await loadArticles(config.index);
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
