/**
 * Quote: a pull quote (based on the Block Collection quote block).
 * Row 1: the quotation. Row 2 (optional): the attribution, e.g. "Name, Title or company".
 * Italic text in the attribution becomes a <cite>.
 * @param {Element} block
 */
export default function decorate(block) {
  const [quotation, attribution] = [...block.children]
    .map((row) => row.firstElementChild)
    .filter(Boolean);

  const figure = document.createElement('figure');
  figure.className = 'quote-figure';

  const blockquote = document.createElement('blockquote');
  blockquote.className = 'quote-quotation';
  if (quotation) blockquote.append(...quotation.childNodes);
  [...blockquote.childNodes].forEach((node) => {
    // wrap loose text so the quotation is always paragraphs
    if (node.nodeType === 3 && node.textContent.trim()) {
      const p = document.createElement('p');
      node.replaceWith(p);
      p.append(node);
    }
  });
  figure.append(blockquote);

  if (attribution && attribution.textContent.trim()) {
    const caption = document.createElement('figcaption');
    caption.className = 'quote-attribution';
    caption.append(...attribution.childNodes);
    caption.querySelectorAll('em').forEach((em) => {
      const cite = document.createElement('cite');
      cite.append(...em.childNodes);
      em.replaceWith(cite);
    });
    caption.querySelectorAll('p').forEach((p) => p.replaceWith(...p.childNodes));
    figure.append(caption);
  }

  block.replaceChildren(figure);
}
