/* global WebImporter */

/**
 * Byteline import: turns the design source pages (migration-work/design-source/byteline.design)
 * into Edge Delivery documents.
 *
 * Source conventions
 * - <main> holds one <section> per document section; data-section-style becomes Section Metadata.
 * - [data-block="Name (variant)"] becomes a block table; each [data-row] child is a row and
 *   each child of a row is a cell. Everything else is copied as default content.
 * - <meta name="eds:<key>" content="..."> becomes page Metadata (with <title> and description).
 * - [data-document="/path"] outside <main> is written as an extra document (e.g. /nav, /footer)
 *   built from its <section> children the same way.
 * - [data-library-description] on a block adds a library-metadata block after it (da.live library).
 */

const table = (document, name, rows) => WebImporter.DOMUtils.createTable(
  [[name], ...rows],
  document,
);

const clone = (node) => node.cloneNode(true);

/** A block cell: the source cell's child nodes (images keep their src, alt, width and height). */
function buildCell(document, cell) {
  const div = document.createElement('div');
  [...cell.childNodes].forEach((n) => div.append(clone(n)));
  return div;
}

function buildBlock(document, el) {
  const rows = [...el.querySelectorAll(':scope > [data-row]')].map((row) => [...row.children].map((cell) => buildCell(document, cell)));
  const out = [table(document, el.dataset.block, rows)];
  if (el.dataset.libraryDescription) {
    out.push(table(document, 'Library Metadata', [['description', el.dataset.libraryDescription]]));
  }
  return out;
}

function buildSection(document, section) {
  const nodes = [];
  [...section.children].forEach((child) => {
    if (child.dataset.block) nodes.push(...buildBlock(document, child));
    else nodes.push(clone(child));
  });
  if (section.dataset.sectionStyle) {
    nodes.push(table(document, 'Section Metadata', [['style', section.dataset.sectionStyle]]));
  }
  return nodes;
}

/** Builds a document root from a container of <section>s. */
function buildDocument(document, container) {
  const root = document.createElement('main');
  container.querySelectorAll(':scope > section').forEach((section, i) => {
    if (i > 0) root.append(document.createElement('hr'));
    buildSection(document, section).forEach((n) => root.append(n));
  });
  return root;
}

function buildMetadata(document) {
  const rows = [];
  const title = document.querySelector('title')?.textContent.trim();
  const description = document.querySelector('meta[name="description"]')?.getAttribute('content');
  if (title) rows.push(['Title', title]);
  if (description) rows.push(['Description', description]);
  document.querySelectorAll('meta[name^="eds:"]').forEach((meta) => {
    const key = meta.getAttribute('name').slice(4);
    const label = key.charAt(0).toUpperCase() + key.slice(1);
    const content = meta.getAttribute('content');
    // image fields (image, author-image) are real images, so Edge Delivery publishes them
    if (/(^|-)image$/.test(key)) {
      const img = document.createElement('img');
      img.src = content;
      img.alt = meta.dataset.alt || '';
      rows.push([label, img]);
    } else {
      rows.push([label, content]);
    }
  });
  return rows.length ? table(document, 'Metadata', rows) : null;
}

export default {
  transform: ({ document, url }) => {
    const main = buildDocument(document, document.querySelector('main'));
    // fragments (<body data-fragment>) have no page metadata
    const metadata = document.body.hasAttribute('data-fragment') ? null : buildMetadata(document);
    if (metadata) main.append(metadata);

    const { pathname } = new URL(url);
    const pagePath = pathname.replace(/\.html$/, '').replace(/\/$/, '/index') || '/index';
    const results = [{ element: main, path: pagePath }];

    document.querySelectorAll('body > [data-document]').forEach((container) => {
      results.push({
        element: buildDocument(document, container),
        path: container.dataset.document,
      });
    });
    return results;
  },
};
