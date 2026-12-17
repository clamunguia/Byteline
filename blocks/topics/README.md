# topics

A row of pill links.

## Content model

Any cell or paragraph **without** a link is the label (e.g. "Browse topics"); **every link** becomes a pill. Links can be one per row, one per cell or a list in one cell.

## Variants

| Variant | Look |
| --- | --- |
| *(default)* | 44 px pills; one row that scrolls sideways on phones |
| `tags` | Smaller pills that always wrap. Built by the article template from the `tags` metadata |

## Missing content

No label: the list is named "Topics" for screen readers (`aria-label`).
