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
  // stories: on phones, every card after the first is a compact row with a 116 px thumbnail
  const compact = [{ media: '(min-width: 600px)', width: '750' }, { width: '320' }];
  [...block.children].forEach((row, index) => {
    const li = document.createElement('li');
    const cells = [...row.children];
    const mediaCell = cells.length > 1 && isMediaCell(cells[0]) ? cells[0] : null;
    if (mediaCell) {
      li.append(buildMedia(mediaCell, {
        className: 'cards-card-image',
        ...(stories && index > 0 ? { breakpoints: compact } : {}),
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
