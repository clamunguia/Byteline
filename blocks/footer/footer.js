import { getMetadata } from '../../scripts/aem.js';
import { loadFragment } from '../fragment/fragment.js';

/** Brand section: wordmark link + tagline. */
function decorateBrand(section) {
  section.classList.add('footer-brand');
  const link = section.querySelector('a');
  if (link) link.className = 'brand-logo';
}

/** Links section: one group per heading with the list that follows it. */
function decorateLinks(section) {
  section.classList.add('footer-links');
  const wrapper = section.querySelector('.default-content-wrapper') || section;
  const groups = [];
  let current = null;
  [...wrapper.children].forEach((child) => {
    if (/^H[1-6]$/.test(child.tagName) || !current) {
      current = document.createElement('div');
      current.className = 'footer-group';
      groups.push(current);
    }
    if (/^H[1-6]$/.test(child.tagName)) child.removeAttribute('id');
    current.append(child);
  });
  wrapper.replaceChildren(...groups);
}

/** Legal section: copyright + small links. */
function decorateLegal(section) {
  section.classList.add('footer-legal');
}

/**
 * loads and decorates the footer
 * @param {Element} block The footer block element
 */
export default async function decorate(block) {
  const footerMeta = getMetadata('footer');
  const footerPath = footerMeta ? new URL(footerMeta, window.location).pathname : '/footer';
  const fragment = await loadFragment(footerPath);
  if (!fragment) return;

  const sections = [...fragment.children];
  if (sections.length >= 3) {
    decorateBrand(sections[0]);
    decorateLinks(sections[1]);
    decorateLegal(sections[sections.length - 1]);
  } else if (sections.length === 2) {
    decorateBrand(sections[0]);
    decorateLegal(sections[1]);
  }

  const footer = document.createElement('div');
  footer.className = 'footer-inner';
  footer.append(...sections);
  block.replaceChildren(footer);
}
