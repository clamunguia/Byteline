# cards

One card per row. Based on the boilerplate cards block.

## Content model

| Row | Cells |
| --- | --- |
| each | image \| kicker, headline (h3, linked), byline |

## Variants

| Variant | Look |
| --- | --- |
| *(default)* | Simple grid |
| `stories` | Story cards: three across on desktop, the first card side by side on tablets, compact rows with a 116 px thumbnail on phones. Each image asks for the width of its slot (`sizes`) |

## Missing content

- No image: text only. The byline is optional ("Keep reading" cards have none).

## Notes

The image box is 4:3 and the image is positioned inside it, so the box has its height before the image loads (no layout shift).
