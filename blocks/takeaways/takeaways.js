let counter = 0;

/**
 * Takeaways: a boxed list of key points.
 * Authoring: a title ("Key takeaways") then a list, in one cell or in two rows.
 * A plain-text title becomes an h2; a title authored as a heading keeps its level.
 * Several paragraphs without a list are turned into list items.
 * @param {Element} block
 */
export default function decorate(block) {
  counter += 1;
  const cells = [...block.querySelectorAll(':scope > div > div')];
  const nodes = cells.flatMap((cell) => [...cell.childNodes]);

  let title = null;
  let list = null;
  const extra = [];
  nodes.forEach((node) => {
    if (node.nodeType === 3 && !node.textContent.trim()) return;
    if (!list && node.nodeType === 1 && /^(UL|OL)$/.test(node.tagName)) {
      list = node;
    } else if (!title && !list) {
      title = node;
    } else if (node.nodeType === 1 && /^(UL|OL)$/.test(node.tagName)) {
      list.append(...node.children);
    } else {
      extra.push(node);
    }
  });

  if (!list) {
    list = document.createElement('ul');
    extra.splice(0).forEach((node) => {
      const li = document.createElement('li');
      li.append(...(node.nodeType === 1 ? node.childNodes : [node]));
      list.append(li);
    });
  }

  let heading = title;
  if (!title || title.nodeType !== 1 || !/^H[2-6]$/.test(title.tagName)) {
    heading = document.createElement('h2');
    heading.textContent = title ? title.textContent.trim() : 'Key takeaways';
  }
  heading.id = heading.id || `takeaways-${counter}`;
  heading.className = 'takeaways-title';
  list.className = 'takeaways-list';

  const box = document.createElement('section');
  box.className = 'takeaways-box';
  box.setAttribute('aria-labelledby', heading.id);
  box.append(heading, list, ...extra);
  block.replaceChildren(box);
}
