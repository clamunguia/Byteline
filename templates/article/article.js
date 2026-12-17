import { createResponsivePicture, setResponsiveSources } from '../../scripts/images.js';
import { formatLongDate, readingMinutes } from '../../scripts/utils.js';
import {
  buildBlock,
  decorateBlock,
  decorateIcons,
  getMetadata,
  toClassName,
} from '../../scripts/aem.js';

/**
 * Article template.
 * Runs on pages with the metadata "Template: article", after the page is decorated and before
 * the first section is shown. From metadata it builds everything an author shouldn't type:
 * breadcrumb, kicker, standfirst (description), byline (author, publication-date), reading time,
 * share / copy link / bookmark buttons, topic pills (tags), author box and the highlighted
 * navigation link (section), and the NewsArticle structured data for search engines.
 * It also lays the page out as header + hero, body + sidebar, extras.
 *
 * Document structure the template expects:
 * - body sections: an h1 headline, the hero image (+ an italic caption paragraph), the text
 * - optional sections with the style "related" (e.g. "Keep reading") go after the body
 * - the sidebar is the fragment named in the "sidebar" metadata
 *   (default /fragments/article-sidebar)
 */

const WORDS_PER_MINUTE = 200;
const BOOKMARKS_KEY = 'byteline-bookmarks';

/** Small element helper. */
function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  Object.entries(attrs).forEach(([key, value]) => {
    if (value === undefined || value === null || value === false) return;
    if (key === 'className') node.className = value;
    else node.setAttribute(key, value === true ? '' : value);
  });
  node.append(...children.filter((c) => c !== null && c !== undefined && c !== false));
  return node;
}

/** A section element like the ones decorateSections creates, ready for loadSections. */
function createSection(className, ...wrappers) {
  const section = el('div', { className: `section ${className}` }, ...wrappers);
  section.dataset.sectionStatus = 'initialized';
  section.style.display = 'none';
  return section;
}

/** A decorated block inside its wrapper, so loadSections loads it like an authored one. */
function createBlock(name, rows, variants = []) {
  const block = buildBlock(name, rows);
  variants.forEach((v) => block.classList.add(v));
  const wrapper = el('div', {}, block);
  decorateBlock(block);
  return wrapper;
}

function parseList(value) {
  return (value || '').split(',').map((s) => s.trim()).filter(Boolean);
}

/** "2026-12-15" → <time datetime="2026-12-15">December 15, 2026</time> */
function formatDate(value) {
  const date = formatLongDate(value);
  if (!date) return value ? el('span', {}, value) : null;
  return el('time', { datetime: date.iso }, date.label);
}

/** Reading time from the word count of the article's main content, 200 wpm, rounded up. */
function readingTime(sections) {
  return readingMinutes(sections.map((s) => s.textContent).join(' '), WORDS_PER_MINUTE);
}

/** Removes default-content wrappers and sections left empty after moving content out. */
function removeEmpty(sections) {
  sections.forEach((section) => {
    section.querySelectorAll(':scope > .default-content-wrapper').forEach((w) => {
      if (!w.children.length && !w.textContent.trim()) w.remove();
    });
    if (!section.children.length) section.remove();
  });
}

/**
 * Turns a paragraph holding only a picture, optionally followed by a paragraph that is
 * entirely italic, into <figure> with <figcaption>. Every image gets width and height.
 * @returns {HTMLElement|null} the figure
 */
function buildFigure(picture, { hero = false } = {}) {
  const holder = picture.parentElement;
  const isAlone = holder && holder.tagName === 'P' && holder.textContent.trim() === '';
  const anchor = isAlone ? holder : picture;
  const next = anchor.nextElementSibling;
  const isCaption = next && next.tagName === 'P' && next.children.length === 1
    && next.firstElementChild.tagName === 'EM'
    && next.textContent.trim() === next.firstElementChild.textContent.trim();

  const img = picture.querySelector('img');
  // inline images are shown at the body width; the hero already got its srcset in loadEager
  if (img && !hero) setResponsiveSources(picture, '(min-width: 900px) 640px, calc(100vw - 40px)');
  if (img) {
    if (!img.getAttribute('width')) img.setAttribute('width', hero ? 1600 : 1200);
    if (!img.getAttribute('height')) img.setAttribute('height', hero ? 900 : 800);
    if (hero) {
      img.loading = 'eager';
      img.fetchPriority = 'high';
    } else {
      img.loading = 'lazy';
    }
  }

  const figure = el('figure', { className: hero ? 'article-hero' : 'article-figure' });
  anchor.replaceWith(figure);
  figure.append(picture);
  if (isCaption) {
    figure.append(el('figcaption', {}, ...next.firstElementChild.childNodes));
    next.remove();
  }
  return figure;
}

function buildBreadcrumb(section, category) {
  const items = [el('li', {}, el('a', { href: '/' }, 'Home'))];
  if (section) items.push(el('li', {}, el('a', { href: `/${toClassName(section)}` }, section)));
  if (category) items.push(el('li', {}, el('span', {}, category)));
  return el('nav', { className: 'article-breadcrumb', 'aria-label': 'Breadcrumb' }, el('ol', {}, ...items));
}

function readBookmarks() {
  try {
    return JSON.parse(localStorage.getItem(BOOKMARKS_KEY)) || [];
  } catch {
    return [];
  }
}

function writeBookmarks(list) {
  try {
    localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(list));
  } catch {
    // storage unavailable (private mode): the pressed state still works for this visit
  }
}

/** Share, copy link and bookmark buttons, with a status message that takes no layout space. */
function buildActions(title) {
  const status = el('span', { className: 'article-actions-status', role: 'status' });
  let timer;
  const announce = (message) => {
    clearTimeout(timer);
    status.textContent = message;
    status.classList.add('is-visible');
    timer = setTimeout(() => {
      status.classList.remove('is-visible');
      status.textContent = '';
    }, 3000);
  };

  const button = (icon, label) => el(
    'button',
    { type: 'button', className: `article-action article-action-${icon}`, 'aria-label': label },
    el('span', { className: `icon icon-${icon}` }),
  );

  const url = () => window.location.href.split('#')[0];
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url());
      announce('Link copied');
    } catch {
      announce('Couldn’t copy the link');
    }
  };

  const share = button('share', 'Share this article');
  share.addEventListener('click', async () => {
    const data = { title, text: getMetadata('description'), url: url() };
    if (navigator.share && (!navigator.canShare || navigator.canShare(data))) {
      try {
        await navigator.share(data);
      } catch {
        // the reader closed the share sheet
      }
    } else {
      await copyLink();
    }
  });

  const copy = button('link', 'Copy link');
  copy.addEventListener('click', copyLink);

  const path = window.location.pathname;
  const bookmark = button('bookmark', 'Bookmark this article');
  bookmark.setAttribute('aria-pressed', readBookmarks().includes(path) ? 'true' : 'false');
  bookmark.addEventListener('click', () => {
    const pressed = bookmark.getAttribute('aria-pressed') !== 'true';
    bookmark.setAttribute('aria-pressed', pressed ? 'true' : 'false');
    const list = readBookmarks().filter((p) => p !== path);
    if (pressed) list.push(path);
    writeBookmarks(list);
    announce(pressed ? 'Saved to your bookmarks' : 'Removed from your bookmarks');
  });

  const actions = el('div', { className: 'article-actions', role: 'group', 'aria-label': 'Share and save' }, share, copy, bookmark, status);
  decorateIcons(actions);
  return actions;
}

/** A small round author photo as an optimized <picture>, sized for its slot. */
function authorPicture(src, className, size) {
  const picture = createResponsivePicture(src, '', {
    sizes: `${size}px`, width: size, height: size, widths: [96, 160, 320],
  });
  picture.querySelector('img').className = className;
  return picture;
}

function buildByline({
  author, authorImage, date, minutes, title,
}) {
  const photo = authorImage ? authorPicture(authorImage, 'article-byline-photo', 44) : null;
  const meta = el('p', { className: 'article-byline-meta' });
  const dateEl = formatDate(date);
  if (dateEl) meta.append(dateEl, el('span', { 'aria-hidden': 'true' }, ' · '));
  meta.append(`${minutes} min read`);
  const text = el(
    'div',
    { className: 'article-byline-text' },
    author ? el('p', { className: 'article-byline-author' }, author) : null,
    meta,
  );
  return el('div', { className: 'article-byline' }, el('div', { className: 'article-byline-who' }, photo, text), buildActions(title));
}

function buildAuthorBox({ author, authorImage, bio }) {
  if (!author || !bio) return null;
  const id = 'article-author-name';
  return el(
    'section',
    { className: 'article-author', 'aria-labelledby': id },
    authorImage ? authorPicture(authorImage, 'article-author-photo', 80) : null,
    el(
      'div',
      { className: 'article-author-text' },
      el('h2', { id, className: 'article-author-name' }, author),
      el('p', { className: 'article-author-bio' }, bio),
      el('p', {}, el('a', { className: 'more-link', href: `/search?q=${encodeURIComponent(author)}` }, 'More from this author')),
    ),
  );
}

/**
 * schema.org NewsArticle structured data, so search engines can show the article as a news
 * result (headline, image, author, date). Built from the same metadata as the byline.
 */
function addStructuredData(meta, headline) {
  if (document.head.querySelector('script[type="application/ld+json"][data-article]')) return;
  const image = getMetadata('og:image');
  const data = {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    headline,
    description: meta.description || undefined,
    image: image ? [new URL(image, window.location.href).href] : undefined,
    datePublished: formatLongDate(meta.date)?.iso,
    dateModified: formatLongDate(meta.date)?.iso,
    author: meta.author ? [{ '@type': 'Person', name: meta.author }] : undefined,
    articleSection: meta.section || undefined,
    keywords: meta.tags.length ? meta.tags.join(', ') : undefined,
    mainEntityOfPage: document.querySelector('link[rel="canonical"]')?.href || window.location.href,
    publisher: {
      '@type': 'Organization',
      name: 'Byteline',
      logo: { '@type': 'ImageObject', url: new URL('/apple-touch-icon.png', window.location.href).href },
    },
  };
  const script = document.createElement('script');
  script.type = 'application/ld+json';
  script.dataset.article = '';
  script.textContent = JSON.stringify(data); // undefined values are left out
  document.head.append(script);
}

/** Marks the header navigation link of the article's section as current (header loads later). */
function highlightNav(section) {
  if (!section) return;
  const slug = toClassName(section);
  const apply = () => {
    const links = document.querySelectorAll('header .nav-sections a');
    if (!links.length) return false;
    links.forEach((a) => {
      const path = new URL(a.href, window.location).pathname.replace(/\/$/, '');
      if (toClassName(a.textContent) === slug || path === `/${slug}`) {
        a.setAttribute('aria-current', 'true');
        a.classList.add('is-current-section');
      }
    });
    return true;
  };
  if (apply()) return;
  const header = document.querySelector('body > header');
  if (!header) return;
  const observer = new MutationObserver(() => {
    if (apply()) observer.disconnect();
  });
  observer.observe(header, { childList: true, subtree: true });
}

/**
 * @param {Element} main The decorated main element
 */
export default function decorate(main) {
  const meta = {
    section: getMetadata('section'),
    category: getMetadata('category'),
    author: getMetadata('author'),
    authorImage: getMetadata('author-image'),
    bio: getMetadata('author-bio'),
    date: getMetadata('publication-date'),
    description: getMetadata('description'),
    // Edge Delivery publishes Tags as article:tag meta tags (getMetadata joins them with commas)
    tags: parseList(getMetadata('tags') || getMetadata('article:tag')),
  };

  const sections = [...main.querySelectorAll(':scope > .section')];
  const firstRelated = sections.findIndex((s) => s.classList.contains('related'));
  const bodySections = firstRelated === -1 ? sections : sections.slice(0, firstRelated);
  const relatedSections = firstRelated === -1 ? [] : sections.slice(firstRelated);

  const minutes = readingTime(bodySections);

  // headline: the authored h1, or the page title
  let h1 = main.querySelector('h1');
  if (!h1) h1 = el('h1', {}, getMetadata('og:title') || document.title);
  h1.classList.add('article-title');

  // hero: the first picture of the body; other pictures become figures
  const pictures = bodySections.flatMap((s) => [...s.querySelectorAll('.default-content-wrapper picture')]);
  const hero = pictures.length ? buildFigure(pictures.shift(), { hero: true }) : null;
  pictures.forEach((picture) => buildFigure(picture));

  const kickerText = [meta.section, meta.category].filter(Boolean).join(' · ');
  const header = el(
    'div',
    { className: 'article-header' },
    buildBreadcrumb(meta.section, meta.category),
    kickerText ? el('p', { className: 'eyebrow article-kicker' }, kickerText) : null,
    h1,
    meta.description ? el('p', { className: 'article-standfirst' }, meta.description) : null,
    buildByline({ ...meta, minutes, title: h1.textContent.trim() }),
  );
  const headerSection = createSection('article-header-section', header, hero ? el('div', { className: 'article-hero-wrapper' }, hero) : null);
  removeEmpty(bodySections);

  const sidebarPath = getMetadata('sidebar') || '/fragments/article-sidebar';
  const sidebar = el(
    'aside',
    { className: 'article-sidebar', 'aria-label': 'More from Byteline' },
    createSection('article-sidebar-section', createBlock('fragment', [[el('a', { href: sidebarPath }, sidebarPath)]])),
  );

  // tags and author box, after the body
  const extras = [];
  if (meta.tags.length) {
    const rows = meta.tags.map((tag) => [el('a', { href: `/search?q=${encodeURIComponent(tag)}` }, tag)]);
    extras.push(createBlock('topics', rows, ['tags']));
  }
  const authorBox = buildAuthorBox(meta);
  if (authorBox) extras.push(el('div', { className: 'article-author-wrapper' }, authorBox));
  const extrasSection = extras.length ? createSection('article-extras', ...extras) : null;

  // body (with the tags and author box at its end) + sidebar
  const body = el('div', { className: 'article-body' }, ...bodySections.filter((s) => s.isConnected), extrasSection);
  const layout = el('div', { className: 'article-layout' }, body, sidebar);

  main.replaceChildren(headerSection, layout, ...relatedSections);
  highlightNav(meta.section);
  addStructuredData(meta, h1.textContent.trim());
}
