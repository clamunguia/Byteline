/**
 * Responsive images for Edge Delivery media.
 *
 * Edge Delivery can render any width of an image (`?width=…&format=…&optimize=…`). Instead of
 * one fixed width per breakpoint, every picture gets a `srcset` with several widths and a
 * `sizes` that describes its slot, so the browser downloads the smallest file that is sharp on
 * the reader's screen. `optimize=high` compresses a little more than the default `medium`
 * with no visible difference (about 9% smaller).
 */

const WIDTHS = [320, 480, 640, 750, 1000, 1400, 2000];

/** Path of a same-origin media URL, or null for images hosted elsewhere. */
function mediaPath(src) {
  if (!src) return null;
  const url = new URL(src, window.location.href);
  return url.origin === window.location.origin ? url.pathname : null;
}

const srcset = (path, format, widths) => widths
  .map((w) => `${path}?width=${w}&format=${format}&optimize=high ${w}w`)
  .join(', ');

/**
 * Gives a picture a WebP source and a fallback, both with a width-based srcset.
 * Call it before the image starts loading (lazy images, or before setting loading=eager),
 * otherwise the browser may download two versions.
 * @param {HTMLPictureElement} picture
 * @param {string} sizes the slot's `sizes`, e.g. "(min-width: 900px) 30vw, 100vw"
 * @param {object} [options]
 * @param {string} [options.src] image URL, when the <img> has none yet
 * @param {number[]} [options.widths] candidate widths
 * @returns {HTMLPictureElement}
 */
export function setResponsiveSources(picture, sizes, { src, widths = WIDTHS } = {}) {
  const img = picture.querySelector('img');
  const path = mediaPath(src || img?.getAttribute('src'));
  if (!img || !path) {
    if (img && src && !img.getAttribute('src')) img.src = src;
    return picture;
  }
  const fallback = /\.png$/i.test(path) ? 'png' : 'jpg';

  const webp = document.createElement('source');
  webp.type = 'image/webp';
  webp.sizes = sizes;
  webp.srcset = srcset(path, 'webply', widths);
  picture.querySelectorAll('source').forEach((s) => s.remove());
  picture.prepend(webp);

  // sizes and srcset before src, so the browser picks from the srcset straight away
  img.sizes = sizes;
  img.srcset = srcset(path, fallback, widths);
  img.src = `${path}?width=750&format=${fallback}&optimize=high`;
  return picture;
}

/**
 * Builds a responsive picture.
 * @param {string} src image URL
 * @param {string} alt alternative text ('' for decorative images)
 * @param {object} options
 * @param {string} options.sizes the slot's `sizes`
 * @param {boolean} [options.eager] load eagerly with high priority (the LCP image)
 * @param {number} [options.width] intrinsic width, so the browser reserves the space
 * @param {number} [options.height] intrinsic height
 * @param {number[]} [options.widths] candidate widths
 * @returns {HTMLPictureElement}
 */
export function createResponsivePicture(src, alt, {
  sizes, eager = false, width, height, widths,
}) {
  const picture = document.createElement('picture');
  const img = document.createElement('img');
  img.alt = alt || '';
  img.loading = eager ? 'eager' : 'lazy';
  if (eager) img.fetchPriority = 'high';
  if (width) img.width = width;
  if (height) img.height = height;
  picture.append(img);
  return setResponsiveSources(picture, sizes, { src, widths });
}
