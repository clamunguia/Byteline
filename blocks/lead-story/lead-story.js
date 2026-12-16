import { buildMedia, decorateStoryText, isMediaCell } from '../../scripts/story-utils.js';

/**
 * Lead story: one featured article.
 * Row: [image | kicker, headline, standfirst, byline]
 * - kicker: the paragraph(s) before the headline, e.g. "AI · Analysis"
 * - standfirst: paragraphs after the headline; the last one is the byline
 * Variant "opinion": the columnist panel, with a round author photo.
 * The default (lead) variant's image is the page's LCP image: loaded eagerly, high priority.
 * @param {Element} block
 */
export default function decorate(block) {
  const isOpinion = block.classList.contains('opinion');
  const cells = [...block.querySelectorAll(':scope > div > div')];
  const mediaCell = cells.length > 1 && isMediaCell(cells[0]) ? cells[0] : null;
  const textCells = cells.filter((c) => c !== mediaCell);

  const article = document.createElement('article');
  article.className = 'lead-story-inner';

  if (mediaCell) {
    article.append(buildMedia(mediaCell, isOpinion ? {
      className: 'lead-story-media',
      breakpoints: [{ width: '320' }],
      size: [480, 480],
    } : {
      className: 'lead-story-media',
      eager: true,
      breakpoints: [{ media: '(min-width: 600px)', width: '1600' }, { width: '750' }],
      size: [1600, 900],
    }));
  }

  const body = document.createElement('div');
  body.className = 'lead-story-body';
  textCells.forEach((cell) => body.append(...cell.childNodes));
  decorateStoryText(body, 'lead-story');
  article.append(body);

  block.replaceChildren(article);
}
