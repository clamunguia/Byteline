import { normalizeCell } from '../../scripts/story-utils.js';

const isHeaderRow = (row) => !!row.querySelector('h1, h2') && !row.querySelector('h3, h4, h5, h6');

/**
 * Story list: a titled list of headlines.
 * First row (optional): [title (h2) | "view all" link]
 * Item rows: [meta (e.g. "Security · 12 min ago") | headline] or just [headline]
 * Variants: latest (meta above each headline), most-read (numbered, large rust numbers).
 * @param {Element} block
 */
export default function decorate(block) {
  const rows = [...block.children];
  const ranked = block.classList.contains('most-read');

  const fragment = document.createDocumentFragment();

  if (rows.length && isHeaderRow(rows[0])) {
    const headerRow = rows.shift();
    const header = document.createElement('div');
    header.className = 'story-list-header';
    const title = headerRow.querySelector('h1, h2');
    title.classList.add('story-list-title');
    header.append(title);
    const link = [...headerRow.querySelectorAll('a')].find((a) => !title.contains(a));
    if (link) {
      link.className = 'more-link';
      // "View all" → "View all latest" for screen readers and crawlers
      const hidden = document.createElement('span');
      hidden.className = 'visually-hidden';
      hidden.textContent = ` ${title.textContent.trim().toLowerCase()}`;
      link.append(hidden);
      header.append(link);
    }
    fragment.append(header);
  }

  const list = document.createElement(ranked ? 'ol' : 'ul');
  list.className = 'story-list-items';
  rows.forEach((row) => {
    const cells = [...row.children].filter((c) => c.textContent.trim() || c.querySelector('picture'));
    if (!cells.length) return;
    const li = document.createElement('li');
    const headlineCell = cells.pop();
    normalizeCell(headlineCell);

    if (cells.length) {
      const meta = document.createElement('p');
      meta.className = 'story-list-meta';
      meta.textContent = cells.map((c) => c.textContent.trim()).join(' · ');
      li.append(meta);
    }

    let headline = headlineCell.querySelector('h1, h2, h3, h4, h5, h6');
    if (!headline) {
      headline = document.createElement('h3');
      headline.append(...headlineCell.querySelector('p')?.childNodes || headlineCell.childNodes);
    }
    headline.removeAttribute('id');
    headline.className = 'story-list-headline';
    li.append(headline);
    list.append(li);
  });
  fragment.append(list);

  block.replaceChildren(fragment);
}
