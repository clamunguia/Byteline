import { createResponsivePicture } from './images.js';

/**
 * Wraps loose text nodes and inline elements of a cell in paragraphs, so a cell
 * authored as a single line ("Story image") is handled like one with <p>s.
 * @param {Element} cell
 */
export function normalizeCell(cell) {
  if (!cell) return;
  const blockTags = /^(P|H[1-6]|UL|OL|DIV|PICTURE|TABLE|BLOCKQUOTE|PRE)$/;
  let pending = null;
  [...cell.childNodes].forEach((node) => {
    const isBlock = node.nodeType === 1 && blockTags.test(node.tagName);
    const isEmptyText = node.nodeType === 3 && !node.textContent.trim();
    if (isBlock) {
      pending = null;
      return;
    }
    if (isEmptyText && !pending) {
      node.remove();
      return;
    }
    if (!pending) {
      pending = document.createElement('p');
      node.before(pending);
    }
    pending.append(node);
  });
}

/**
 * Whether a cell holds an image (or only placeholder text standing in for one).
 * @param {Element} cell
 * @returns {boolean}
 */
export function isMediaCell(cell) {
  if (!cell) return false;
  if (cell.querySelector('picture, img')) return true;
  return !cell.querySelector('h1, h2, h3, h4, h5, h6, a') && cell.textContent.trim().length < 40;
}

/**
 * Builds the media element of a story: the authored picture, or a placeholder box
 * showing the cell's text until an author adds an image.
 * The <img> always gets width and height (the authored ones, or the slot's default size)
 * so the browser reserves its space before it loads.
 * @param {Element} cell
 * @param {object} options
 * @param {string} options.className class for the wrapper
 * @param {boolean} [options.eager] load the image eagerly with high priority (LCP image)
 * @param {string} [options.sizes] the slot's `sizes` (how wide the image is shown)
 * @param {number[]} [options.size] fallback [width, height] when the image has none
 * @returns {HTMLElement}
 */
export function buildMedia(cell, {
  className, eager = false, sizes = '100vw', size = [1200, 900],
}) {
  const media = document.createElement('div');
  media.className = className;
  const img = cell?.querySelector('img');
  if (img) {
    const width = img.getAttribute('width') || size[0];
    const height = img.getAttribute('height') || size[1];
    // The LCP image keeps its authored <picture>: loadEager has already given it its
    // srcset and started the download, so building a new one would fetch it twice.
    const authored = eager ? img.closest('picture') : null;
    const picture = authored || createResponsivePicture(img.getAttribute('src'), img.alt, {
      sizes, width: Number(width), height: Number(height),
    });
    const newImg = picture.querySelector('img');
    newImg.width = Number(width);
    newImg.height = Number(height);
    if (eager) {
      newImg.loading = 'eager';
      newImg.fetchPriority = 'high';
    }
    media.append(picture);
  } else {
    media.classList.add('media-placeholder');
    const label = cell?.textContent.trim();
    if (label) {
      media.setAttribute('role', 'img');
      media.setAttribute('aria-label', label);
      media.textContent = label;
    }
  }
  return media;
}

/**
 * Tags the parts of a story's text: eyebrow (before the headline), headline,
 * standfirst and byline (the last paragraph after the headline).
 * @param {Element} body
 * @param {string} prefix block class prefix, e.g. "story"
 */
export function decorateStoryText(body, prefix) {
  normalizeCell(body);
  const heading = body.querySelector('h1, h2, h3, h4, h5, h6');
  const children = [...body.children];
  if (!heading) {
    children.forEach((child) => child.classList.add(`${prefix}-text`));
    return;
  }
  heading.classList.add(`${prefix}-title`);
  const index = children.indexOf(heading);
  children.slice(0, index).forEach((child) => child.classList.add('eyebrow', `${prefix}-eyebrow`));
  const after = children.slice(index + 1).filter((child) => child.tagName === 'P');
  after.forEach((p, i) => {
    if (i === after.length - 1) p.classList.add('byline', `${prefix}-byline`);
    else p.classList.add(`${prefix}-standfirst`);
  });
}
