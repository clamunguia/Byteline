import {
  loadHeader,
  loadFooter,
  decorateIcons,
  decorateSections,
  decorateBlocks,
  decorateTemplateAndTheme,
  waitForFirstImage,
  loadSection,
  loadSections,
  loadCSS,
  getMetadata,
  readBlockConfig,
  toCamelCase,
  toClassName,
} from './aem.js';
import { setResponsiveSources } from './images.js';

if (window.trustedTypes && window.trustedTypes.createPolicy) {
  const innerTT = window.trustedTypes.createPolicy('tt-inner', {
    createHTML: (s) => s, // avoid stack overflow
  });

  window.trustedTypes.createPolicy('default', {
    createHTML: (input, type, sink) => {
      let processedInput = input;
      if (/srcdoc\s*=/i.test(processedInput)) {
        const doc = new DOMParser().parseFromString(innerTT.createHTML(processedInput), 'text/html');
        doc.querySelectorAll('iframe[srcdoc]').forEach((el) => el.removeAttribute('srcdoc'));
        processedInput = doc.body.innerHTML;
      }
      if (sink.includes('createContextualFragment') || sink.includes('Document write')) {
        const doc = new DOMParser().parseFromString(innerTT.createHTML(processedInput), 'text/html');
        doc.querySelectorAll('script').forEach((el) => el.remove());
        processedInput = doc.body.innerHTML;
      }
      return processedInput;
    },
    createScriptURL: (input) => input,
    createScript: (input) => input,
  });
}

/**
 * load fonts.css and set a session storage flag
 */
async function loadFonts() {
  await loadCSS(`${window.hlx.codeBasePath}/styles/fonts.css`);
  try {
    if (!window.location.hostname.includes('localhost')) sessionStorage.setItem('fonts-loaded', 'true');
  } catch (e) {
    // do nothing
  }
}

/**
 * Builds all synthetic blocks in a container element.
 * @param {Element} main The container element
 */
function buildAutoBlocks(main) {
  try {
    // auto load `*/fragments/*` references
    const fragments = [...main.querySelectorAll('a[href*="/fragments/"]')].filter((f) => !f.closest('.fragment'));
    if (fragments.length > 0) {
      // eslint-disable-next-line import/no-cycle
      import('../blocks/fragment/fragment.js').then(({ loadFragment }) => {
        fragments.forEach(async (fragment) => {
          try {
            const { pathname } = new URL(fragment.href);
            const frag = await loadFragment(pathname);
            fragment.parentElement.replaceWith(...frag.children);
          } catch (error) {
            // eslint-disable-next-line no-console
            console.error('Fragment loading failed', error);
          }
        });
      });
    }
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('Auto Blocking failed', error);
  }
}

/**
 * Decorates formatted links to style them as buttons.
 * @param {HTMLElement} main The main container element
 */
function decorateButtons(main) {
  main.querySelectorAll('p a[href]').forEach((a) => {
    a.title = a.title || a.textContent;
    const p = a.closest('p');
    const text = a.textContent.trim();

    // quick structural checks
    if (a.querySelector('img') || p.textContent.trim() !== text) return;

    // skip URL display links
    try {
      if (new URL(a.href).href === new URL(text, window.location).href) return;
    } catch { /* continue */ }

    // require authored formatting for buttonization
    const strong = a.closest('strong');
    const em = a.closest('em');
    if (!strong && !em) return;

    p.className = 'button-wrapper';
    a.className = 'button';
    if (strong && em) { // high-impact call-to-action
      a.classList.add('accent');
      const outer = strong.contains(em) ? strong : em;
      outer.replaceWith(a);
    } else if (strong) {
      a.classList.add('primary');
      strong.replaceWith(a);
    } else {
      a.classList.add('secondary');
      em.replaceWith(a);
    }
  });
}

/**
 * Applies section metadata blocks to their sections: "Style" values become section
 * classes, other keys become data attributes. The metadata block is then removed.
 * @param {Element} main The main element (after decorateSections)
 */
function decorateSectionMetadata(main) {
  main.querySelectorAll(':scope > .section > div > .section-metadata').forEach((meta) => {
    const section = meta.closest('.section');
    const config = readBlockConfig(meta);
    Object.entries(config).forEach(([key, value]) => {
      if (key === 'style') {
        String(value).split(',').map((s) => toClassName(s.trim())).filter(Boolean)
          .forEach((style) => section.classList.add(style));
      } else {
        section.dataset[toCamelCase(key)] = value;
      }
    });
    const wrapper = meta.parentElement;
    meta.remove();
    if (!wrapper.children.length) wrapper.remove();
  });
}

/**
 * Turns `:icon-name:` text, as authored in documents, into `<span class="icon icon-name">`
 * so decorateIcons can render it. Published Edge Delivery pages already arrive with the
 * spans; this covers content that still holds the raw text (e.g. the local preview).
 * @param {Element} main The container element
 */
function buildIconSpans(main) {
  const pattern = /:([a-z][a-z0-9]*(?:-[a-z0-9]+)*):/g;
  const walker = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) {
    const node = walker.currentNode;
    pattern.lastIndex = 0;
    if (pattern.test(node.nodeValue) && !node.parentElement.closest('pre, code, script, style')) {
      nodes.push(node);
    }
  }
  nodes.forEach((node) => {
    const fragment = document.createDocumentFragment();
    let last = 0;
    node.nodeValue.replace(pattern, (match, name, offset) => {
      if (offset > last) fragment.append(node.nodeValue.slice(last, offset));
      const span = document.createElement('span');
      span.className = `icon icon-${name}`;
      fragment.append(span);
      last = offset + match.length;
      return match;
    });
    if (last < node.nodeValue.length) fragment.append(node.nodeValue.slice(last));
    node.replaceWith(fragment);
  });
}

/**
 * Decorates the main element.
 * @param {Element} main The main element
 */
// eslint-disable-next-line import/prefer-default-export
export function decorateMain(main) {
  buildIconSpans(main);
  decorateIcons(main);
  buildAutoBlocks(main);
  decorateSections(main);
  decorateSectionMetadata(main);
  decorateBlocks(main);
  decorateButtons(main);
}

/**
 * Loads the page template set in the "Template" metadata: /templates/<name>/<name>.css
 * and /templates/<name>/<name>.js. The template's default export, if any, is called with
 * the decorated main element before the first section is shown, so it causes no layout shift.
 * @param {Element} main The main element
 */
async function loadTemplate(main) {
  const template = toClassName(getMetadata('template'));
  if (!template) return;
  const base = `${window.hlx.codeBasePath}/templates/${template}/${template}`;
  try {
    const [mod] = await Promise.all([
      import(`${base}.js`),
      loadCSS(`${base}.css`),
    ]);
    if (mod.default) await mod.default(main);
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error(`failed to load template ${template}`, error);
  }
}

/**
 * How wide the LCP image (the first image) is shown, per template.
 * landing: the lead story, about 60% of the page on desktop, edge to edge on phones.
 * article: the hero, the full content width.
 */
const LCP_SIZES = {
  landing: '(min-width: 1280px) 750px, (min-width: 900px) 60vw, 100vw',
  article: '(min-width: 1280px) 1184px, 100vw',
  default: '100vw',
};

/**
 * Downloads the JS (with its imports) and CSS of the blocks in a section, without running
 * them: they still run in order when the section loads. Used for the first section so its
 * block files load in parallel with the template instead of one after the other.
 * The CSS is awaited, because loadBlock treats a stylesheet already in the page as loaded.
 * @param {Element} section
 */
async function prefetchBlocks(section) {
  if (!section) return;
  const names = [...new Set([...section.querySelectorAll('div.block')].map((b) => b.dataset.blockName))];
  await Promise.all(names.map((name) => {
    const base = `${window.hlx.codeBasePath}/blocks/${name}/${name}`;
    return Promise.all([
      loadCSS(`${base}.css`).catch(() => {}),
      import(`${base}.js`).catch(() => {}),
    ]);
  }));
}

/**
 * Loads everything needed to get to LCP.
 * @param {Element} doc The container element
 */
async function loadEager(doc) {
  document.documentElement.lang = 'en';
  decorateTemplateAndTheme();
  const main = doc.querySelector('main');
  if (main) {
    // start downloading the LCP image (the first image) right away, before blocks load,
    // already with the srcset for its slot, so it is downloaded once and at the right size
    const lcpImage = main.querySelector('img');
    if (lcpImage) {
      const picture = lcpImage.closest('picture');
      if (picture) setResponsiveSources(picture, LCP_SIZES[getMetadata('template')] || LCP_SIZES.default);
      lcpImage.loading = 'eager';
      lcpImage.fetchPriority = 'high';
    }
    decorateMain(main);
    // download the first section's blocks while the template loads, instead of after it
    await Promise.all([loadTemplate(main), prefetchBlocks(main.querySelector('.section'))]);
    document.body.classList.add('appear');
    await loadSection(main.querySelector('.section'), waitForFirstImage);
  }

  try {
    /* if desktop (proxy for fast connection) or fonts already loaded, load fonts.css */
    if (window.innerWidth >= 900 || sessionStorage.getItem('fonts-loaded')) {
      loadFonts();
    }
  } catch (e) {
    // do nothing
  }
}

/**
 * Loads everything that doesn't need to be delayed.
 * @param {Element} doc The container element
 */
async function loadLazy(doc) {
  loadHeader(doc.querySelector('body > header'));

  const main = doc.querySelector('main');
  await loadSections(main);

  const { hash } = window.location;
  const element = hash ? doc.getElementById(hash.substring(1)) : false;
  if (hash && element) element.scrollIntoView();

  loadFooter(doc.querySelector('body > footer'));

  loadFonts();
}

async function loadPage() {
  await loadEager(document);
  await loadLazy(document);
}

loadPage();
