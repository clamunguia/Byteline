import { getMetadata } from '../../scripts/aem.js';
import { loadFragment } from '../fragment/fragment.js';

const isDesktop = window.matchMedia('(min-width: 900px)');

/**
 * Opens or closes the mobile menu.
 * @param {Element} nav
 * @param {boolean} [force] open (true) or close (false); toggles when omitted
 */
function toggleMenu(nav, force) {
  const button = nav.querySelector('.nav-hamburger button');
  if (!button) return;
  const open = force ?? nav.getAttribute('aria-expanded') !== 'true';
  if (isDesktop.matches) {
    nav.removeAttribute('aria-expanded');
    document.body.style.overflowY = '';
    button.setAttribute('aria-expanded', 'false');
    return;
  }
  nav.setAttribute('aria-expanded', open ? 'true' : 'false');
  button.setAttribute('aria-expanded', open ? 'true' : 'false');
  button.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  document.body.style.overflowY = open ? 'hidden' : '';
}

/** Today's date, e.g. "Tuesday, December 15, 2026". */
function formatToday() {
  return new Date().toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  });
}

/**
 * Sorts the nav fragment's sections into roles. Four sections:
 * utility links, brand, sections, tools. Three sections: brand, sections, tools.
 * @param {Element[]} sections
 */
function assignRoles(sections) {
  const roles = sections.length >= 4
    ? ['utility', 'brand', 'sections', 'tools']
    : ['brand', 'sections', 'tools'];
  return Object.fromEntries(roles.map((role, i) => [role, sections[i]]));
}

function buildUtility(section) {
  const bar = document.createElement('div');
  bar.className = 'nav-utility';
  const inner = document.createElement('div');
  inner.className = 'nav-utility-inner';

  const date = document.createElement('p');
  date.className = 'nav-date';
  date.textContent = formatToday();
  inner.append(date);

  const links = document.createElement('ul');
  links.className = 'nav-utility-links';
  section?.querySelectorAll('a').forEach((a) => {
    const li = document.createElement('li');
    a.className = '';
    li.append(a);
    links.append(li);
  });
  inner.append(links);
  bar.append(inner);
  return bar;
}

function buildBrand(section) {
  const brand = document.createElement('div');
  brand.className = 'nav-brand';
  const link = section?.querySelector('a');
  if (link) {
    link.className = 'brand-logo';
    link.closest('.button-container, .button-wrapper')?.classList.remove('button-container', 'button-wrapper');
    brand.append(link);
  } else if (section) {
    const span = document.createElement('span');
    span.className = 'brand-logo';
    span.textContent = section.textContent.trim();
    brand.append(span);
  }
  return brand;
}

function buildSections(section) {
  const wrapper = document.createElement('div');
  wrapper.className = 'nav-sections';
  wrapper.id = 'nav-sections';
  const list = section?.querySelector('ul');
  if (list) {
    const path = window.location.pathname.replace(/\/$/, '');
    list.querySelectorAll(':scope > li > a').forEach((a) => {
      if (path && new URL(a.href, window.location).pathname.replace(/\/$/, '') === path) {
        a.setAttribute('aria-current', 'page');
      }
    });
    wrapper.append(list);
  }
  return wrapper;
}

function buildTools(section) {
  const tools = document.createElement('div');
  tools.className = 'nav-tools';
  section?.querySelectorAll('a').forEach((a) => {
    const icon = a.querySelector('.icon');
    if (icon) {
      const name = [...icon.classList].find((c) => c.startsWith('icon-'))?.replace('icon-', '') || 'link';
      a.className = `nav-icon-link nav-${name}`;
      a.setAttribute('aria-label', name.charAt(0).toUpperCase() + name.slice(1));
      a.removeAttribute('title');
    }
    tools.append(a);
  });
  return tools;
}

/**
 * loads and decorates the header, mainly the nav
 * @param {Element} block The header block element
 */
export default async function decorate(block) {
  const navMeta = getMetadata('nav');
  const navPath = navMeta ? new URL(navMeta, window.location).pathname : '/nav';
  const fragment = await loadFragment(navPath);
  if (!fragment) return;

  const roles = assignRoles([...fragment.children]);

  const nav = document.createElement('nav');
  nav.id = 'nav';
  nav.setAttribute('aria-label', 'Main');

  const hamburger = document.createElement('div');
  hamburger.className = 'nav-hamburger';
  hamburger.innerHTML = `<button type="button" aria-controls="nav-sections" aria-expanded="false" aria-label="Open navigation">
      <span class="nav-hamburger-icon"></span>
    </button>`;
  hamburger.querySelector('button').addEventListener('click', () => toggleMenu(nav));

  nav.append(
    hamburger,
    buildBrand(roles.brand),
    buildSections(roles.sections),
    buildTools(roles.tools),
  );

  nav.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.getAttribute('aria-expanded') === 'true') {
      toggleMenu(nav, false);
      nav.querySelector('.nav-hamburger button').focus();
    }
  });
  isDesktop.addEventListener('change', () => toggleMenu(nav, false));
  toggleMenu(nav, false);

  const navWrapper = document.createElement('div');
  navWrapper.className = 'nav-wrapper';
  if (roles.utility) navWrapper.append(buildUtility(roles.utility));
  const bar = document.createElement('div');
  bar.className = 'nav-bar';
  bar.append(nav);
  navWrapper.append(bar);

  block.replaceChildren(navWrapper);
}
