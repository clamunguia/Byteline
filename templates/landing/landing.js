/**
 * Landing template.
 * Runs on pages with the metadata "Template: landing", after the page is decorated and
 * before the first section is shown.
 * - Labels each section that has a heading as a named region, so screen reader users
 *   can jump between "Latest", "Top stories", "Most read" and so on.
 * @param {Element} main The decorated main element
 */
export default function decorate(main) {
  main.querySelectorAll(':scope > .section').forEach((section, i) => {
    const heading = section.querySelector('h1, h2');
    if (!heading) return;
    if (!heading.id) heading.id = `section-${i + 1}-title`;
    section.setAttribute('role', 'region');
    section.setAttribute('aria-labelledby', heading.id);
  });
}
