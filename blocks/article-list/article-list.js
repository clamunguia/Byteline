import { getMetadata, readBlockConfig } from '../../scripts/aem.js';
import { ARTICLE_INDEX, loadArticles } from '../../scripts/article-index.js';
import { loadStoryCardStyles, renderStoryCard } from '../../scripts/story-card.js';
import { filterArticles } from '../../scripts/utils.js';

/**
 * Article list: the articles of a section (or with a tag) from the query index, newest first,
 * as story cards. Used by the section pages (/ai, /security, /latest…).
 *
 * Authoring (all rows optional, key | value):
 *   Section | AI            (default: the page's "section" metadata; none = every article)
 *   Tag | Data centers
 *   Limit | 12
 *   Empty message | No stories in this section yet.
 *   Index | /query-index.json
 */

const DEFAULTS = {
  index: ARTICLE_INDEX,
  'empty-message': 'No stories here yet. Check back soon, or browse the latest news.',
  'error-message': 'We couldn’t load the stories. Check your connection, then reload the page.',
};

function message(text) {
  const p = document.createElement('p');
  p.className = 'article-list-message';
  p.textContent = text;
  return p;
}

export default async function decorate(block) {
  const config = { ...DEFAULTS, ...readBlockConfig(block) };
  const section = config.section ?? getMetadata('section');
  const limit = Number.parseInt(config.limit, 10) || 0;

  const list = document.createElement('ul');
  list.className = 'article-list-items story-card-grid';
  list.setAttribute('aria-busy', 'true');
  block.replaceChildren(list);

  try {
    const [articles] = await Promise.all([loadArticles(config.index), loadStoryCardStyles()]);
    const matches = filterArticles(articles, { section, tag: config.tag, limit });
    if (matches.length) list.replaceChildren(...matches.map((a) => renderStoryCard(a)));
    else block.replaceChildren(message(config['empty-message']));
  } catch {
    block.replaceChildren(message(config['error-message']));
  } finally {
    list.setAttribute('aria-busy', 'false');
    block.dataset.loaded = 'true';
  }
}
