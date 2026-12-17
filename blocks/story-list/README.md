# story-list

A titled list of headlines.

## Content model

| Row | Cells |
| --- | --- |
| 1 (optional) | title (h2) \| "View all" link |
| 2… | meta (e.g. "Security · 12 min ago") \| headline (h3, linked) — or just the headline |

The first row is the header only if it has an h1/h2 and no h3 (`isHeaderRow`).

## Variants

| Variant | Look |
| --- | --- |
| `latest` | Meta line above each headline; two columns on tablets |
| `most-read` | Numbered with large rust numbers (CSS counter). In the article sidebar, `article.css` makes the numbers and headlines smaller |

## Missing content

- No header row: every row is a story.
- A headline without a heading: it is wrapped in an h3.
- The "View all" link gets hidden text with the list title ("View all latest") for screen readers.
