import { loadCSS } from './aem.js';
import { createResponsivePicture } from './images.js';
import { findMatchRanges, formatLongDate, normalize } from './utils.js';

/**
 * A story card for an article from the query index: image, kicker (section · category),
 * linked title, description, author and date. Used by the search and article-list blocks,
 * so both look like the story cards on the landing page.
 */

const IMAGE_SIZES = '(min-width: 1280px) 373px, (min-width: 900px) 30vw, (min-width: 600px) 45vw, 116px';

/** Loads styles/story-card.css; await it in decorate() so cards never show unstyled. */
export function loadStoryCardStyles() {
  return loadCSS(`${window.hlx.codeBasePath}/styles/story-card.css`);
}

/** The text, with the search terms wrapped in <mark> (plain text when there are no terms). */
export function highlight(text, terms = []) {
  const fragment = document.createDocumentFragment();
  if (!text) return fragment;
  let last = 0;
  findMatchRanges(text, terms).forEach(([start, end]) => {
    if (start > last) fragment.append(text.slice(last, start));
    const mark = document.createElement('mark');
    mark.textContent = text.slice(start, end);
    fragment.append(mark);
    last = end;
  });
  if (last < text.length) fragment.append(text.slice(last));
  return fragment;
}

function el(tag, className, ...children) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.append(...children.filter(Boolean));
  return node;
}

/**
 * @param {object} article a prepared article (see prepareArticle)
 * @param {object} [options]
 * @param {string[]} [options.terms] normalized search terms to highlight
 * @param {number} [options.headingLevel] heading level of the title (2 under the page h1)
 * @returns {HTMLLIElement}
 */
export function renderStoryCard(article, { terms = [], headingLevel = 2 } = {}) {
  const mark = (text) => highlight(text, terms);
  const li = el('li', 'story-card');

  if (article.image) {
    li.append(el('div', 'story-card-image', createResponsivePicture(article.image, '', {
      sizes: IMAGE_SIZES, width: 1200, height: 900,
    })));
  }

  const kicker = el('p', 'eyebrow story-card-kicker', mark(article.section));
  if (article.category) kicker.append(' · ', mark(article.category));

  const link = el('a', '', mark(article.title));
  link.href = article.path;
  const title = el(`h${headingLevel}`, 'story-card-title', link);

  const description = article.description
    ? el('p', 'story-card-description', mark(article.description))
    : null;

  const meta = el('p', 'byline story-card-meta');
  const parts = [];
  if (article.author) parts.push(el('span', 'story-card-author', mark(article.author)));
  const date = formatLongDate(article.publicationDate);
  if (date) {
    const time = el('time', '', date.label);
    time.dateTime = date.iso;
    parts.push(time);
  }
  // a tag that matched the search, so the reader sees why the article is a result
  const matchedTags = terms.length
    ? article.tags.filter((tag) => terms.some((term) => normalize(tag).includes(term)))
    : [];
  if (matchedTags.length) {
    const tags = el('span', 'story-card-tags', 'Tagged ');
    matchedTags.forEach((tag, i) => tags.append(i ? ', ' : '', mark(tag)));
    parts.push(tags);
  }
  parts.forEach((part, i) => meta.append(i ? ' · ' : '', part));

  li.append(el('div', 'story-card-body', kicker, title, description, parts.length ? meta : null));
  return li;
}
