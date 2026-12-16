/**
 * Topics: a row of pill links.
 * Authoring: any text without a link is the label (e.g. "Browse topics"); every link
 * becomes a pill. Links can be one per row, one per cell or a list in a single cell.
 * @param {Element} block
 */
export default function decorate(block) {
  const links = [...block.querySelectorAll('a')];
  // the label is the first cell or paragraph with text but no link
  const candidates = [...block.querySelectorAll(':scope > div > div, p, h2, h3, h4')];
  const labelText = candidates
    .filter((el) => !el.querySelector('a') && !el.closest('li'))
    .map((el) => [...el.childNodes]
      .filter((n) => n.nodeType === 3 || !['UL', 'OL'].includes(n.tagName))
      .map((n) => n.textContent).join('').trim())
    .find(Boolean);

  const nav = document.createElement('nav');
  nav.className = 'topics-nav';

  const labelId = `topics-label-${Math.random().toString(36).slice(2, 8)}`;
  if (labelText) {
    const label = document.createElement('p');
    label.className = 'topics-label';
    label.id = labelId;
    label.textContent = labelText;
    nav.append(label);
    nav.setAttribute('aria-labelledby', labelId);
  } else {
    nav.setAttribute('aria-label', 'Topics');
  }

  const list = document.createElement('ul');
  list.className = 'topics-list';
  links.forEach((a) => {
    const li = document.createElement('li');
    a.className = 'topics-pill';
    a.removeAttribute('title');
    li.append(a);
    list.append(li);
  });
  nav.append(list);

  block.replaceChildren(nav);
}
