# newsletter

Newsletter sign-up: a dark full-width band, or a card in the article sidebar.

## Content model

| Row | Cells |
| --- | --- |
| 1 | heading + sentence \| field label, placeholder, button (a link, bold) |
| optional | `Confirmation` \| message shown after signing up |
| optional | `Required message` \| error for an empty field |
| optional | `Invalid message` \| error for an invalid address |

## Variants

| Variant | Look |
| --- | --- |
| *(default)* | Full-width dark band (`box-shadow` + `clip-path`, so the content stays in the page grid) |
| `card` | Compact dark card, form stacked |

## Behaviour

Client-side only, nothing is sent. `required`, `type="email"` and a pattern that needs a dot in the domain. Errors are announced (`aria-live`, `aria-describedby`, `aria-invalid`); on success the form is replaced by the confirmation in a `role="status"` region, which gets focus. Field IDs are unique per instance.

## Missing content

Defaults for the label, button and every message (`DEFAULTS` in the JS).
