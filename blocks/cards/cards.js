import { buildMedia, decorateStoryText, isMediaCell } from '../../scripts/story-utils.js';

/**
 * Cards: one card per row.
 * Row: [image | body] — the body's eyebrow, headline and byline are tagged
 * for the "stories" variant (eyebrow before the headline, byline last).
 * @param {Element} block
 */
export default function decorate(block) {
  const ul = document.createElement('ul');
  ul.className = 'cards-list';
  const stories = block.classList.contains('stories');
  // stories: three across on desktop, two on tablets; on phones the first card is full width
  // and the others are compact rows with a 116 px thumbnail
  const sizesFor = (index) => {
    if (!stories) return '(min-width: 600px) 50vw, 100vw';
    const phone = index === 0 ? '100vw' : '116px';
    return `(min-width: 1280px) 373px, (min-width: 900px) 30vw, (min-width: 600px) ${index === 0 ? '46vw' : '45vw'}, ${phone}`;
  };
  [...block.children].forEach((row, index) => {
    const li = document.createElement('li');
    const cells = [...row.children];
    const mediaCell = cells.length > 1 && isMediaCell(cells[0]) ? cells[0] : null;
    if (mediaCell) {
      li.append(buildMedia(mediaCell, {
        className: 'cards-card-image',
        sizes: sizesFor(index),
      }));
    }

    const body = document.createElement('div');
    body.className = 'cards-card-body';
    cells.filter((c) => c !== mediaCell).forEach((c) => body.append(...c.childNodes));
    decorateStoryText(body, 'cards-card');
    li.append(body);
    ul.append(li);
  });
  block.replaceChildren(ul);
}
