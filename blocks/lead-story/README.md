# lead-story

A featured article: the landing page lead, or (variant `opinion`) the columnist panel.

## Content model

| Row | Cells |
| --- | --- |
| 1 | image \| kicker paragraph(s), headline (any heading), standfirst paragraph(s), byline |

- **Kicker:** everything before the headline (e.g. "AI · Analysis").
- **Byline:** the last paragraph after the headline; the paragraphs in between are the standfirst.

## Variants

| Variant | Look |
| --- | --- |
| *(default)* | 16:9 image (edge to edge on phones), large headline. The image is the page's LCP image: loaded eagerly with high priority, and its `srcset` is set by `loadEager()` in `scripts/scripts.js` |
| `opinion` | Round author photo on a beige panel (`sizes`: 112–140 px) |

## Missing content

- No image: only the text is shown. A cell with short text only becomes a beige placeholder box showing that text.
- No standfirst or byline: whatever is there is tagged (see `decorateStoryText` in `scripts/story-utils.js`).

## Files

`lead-story.js` (decoration) · `lead-story.css` · shared helpers in `scripts/story-utils.js` and `scripts/images.js`.
