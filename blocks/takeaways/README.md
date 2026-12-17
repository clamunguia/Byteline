# takeaways

A boxed list of key points.

## Content model

A title ("Key takeaways") then a bulleted list, in one cell or in two rows.

## Missing content

- A plain-text title becomes an h2; a heading keeps its level.
- No title: "Key takeaways".
- No list: the first paragraph becomes the title, and each paragraph after it becomes a list item. Authors who want a list should use a bulleted list.

The box is a `<section>` labelled by its title.

## Styling

Text sizes are relative to the surrounding text, not fixed pixels. Inside an article the box therefore matches the body text (17 px on phones, 18 px on desktop), and the title is 1.25 times that size. The spacing between items is set between items only, so the title sits a single 12 px gap above the first item.
