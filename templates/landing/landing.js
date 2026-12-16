/**
 * Landing template.
 * Runs on pages with the metadata "Template: landing", after the page is decorated and
 * before the first section is shown.
 * - Labels each section that has a heading as a named region, so screen reader users
 *   can jump between "Latest", "Top stories", "Most read" and so on.
 * - Adds the section name to short links like "See more" (hidden text).
 * @param {Element} main The decorated main element
 */
const GENERIC_LINK_TEXT = /^(see more|view all|more|read more)$/i;

/**
 * Gives short links such as "See more" the name of their section, for screen readers and
 * crawlers: "See more <span class="visually-hidden">top stories</span>". The visible text
 * stays as authored.
 * @param {Element} section
 * @param {string} title the section heading
 */
function describeGenericLinks(section, title) {
  section.querySelectorAll('.default-content-wrapper a').forEach((a) => {
    if (!GENERIC_LINK_TEXT.test(a.textContent.trim())) return;
    const hidden = document.createElement('span');
    hidden.className = 'visually-hidden';
    hidden.textContent = ` ${title.toLowerCase()}`;
    a.append(hidden);
  });
}

export default function decorate(main) {
  main.querySelectorAll(':scope > .section').forEach((section, i) => {
    const heading = section.querySelector('h1, h2');
    if (!heading) return;
    if (!heading.id) heading.id = `section-${i + 1}-title`;
    section.setAttribute('role', 'region');
    section.setAttribute('aria-labelledby', heading.id);
    describeGenericLinks(section, heading.textContent.trim());
  });
}
