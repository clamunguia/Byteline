# Byteline

Byteline is a technology news site built on AEM Edge Delivery Services, with content authored in Document Authoring (da.live).

## Environments
- Preview: https://main--byteline--clamunguia.aem.page/
- Live: https://main--byteline--clamunguia.aem.live/
- Content: https://da.live/#/clamunguia/byteline

## Templates

A page picks its template with the `Template` metadata field. `loadTemplate()` in `scripts/scripts.js` then loads `/templates/<name>/<name>.css` and `/templates/<name>/<name>.js`, but only on pages with that template. It runs after the page is decorated and before the first section is shown, so a template causes no layout shift. The boilerplate already adds the template name as a class on `<body>`, and all template CSS is scoped under it (for example `body.landing`), so nothing leaks to other templates.

| Template | Files | What it does |
| --- | --- | --- |
| `landing` | `templates/landing/landing.css`, `templates/landing/landing.js` | Front-page section layouts (lead story beside Latest, Top stories header row, Most read beside Opinion), plus named regions for screen readers |

Section layouts are chosen with `Section Metadata` → `Style`: `lead`, `stories`, `split`. The boilerplate's `aem.js` in this repository doesn't process section metadata, so `decorateSectionMetadata()` in `scripts/scripts.js` does it.

## Blocks

| Block | Variants | Content model (one row per line) |
| --- | --- | --- |
| `lead-story` | default, `opinion` | image \| kicker, headline, standfirst, byline |
| `story-list` | `latest`, `most-read` | title \| "View all" link (optional), then one row per story: meta \| headline (`latest`) or headline (`most-read`) |
| `cards` | `stories` | image \| kicker, headline, byline (one row per card) |
| `topics` | — | a label without a link, then one link per pill |
| `newsletter` | default (dark band), `card` | heading + sentence \| label, placeholder, button link; optional rows `Confirmation`, `Required message`, `Invalid message` |

Every text, link and image comes from the document, so authors can change all of it in da.live.

### Why the opinion panel is a variant of `lead-story`

The opinion panel has exactly the same content as a lead story: one image, a kicker, a headline and a byline. Only the presentation changes: a round author photo instead of a 16:9 photo, on a beige panel. Making it `lead-story (opinion)` means:
- authors learn one content model instead of two,
- the decoration code (image handling, kicker/headline/byline detection) lives in one place,
- the difference is purely visual, which is what block variants are for.

A separate block would only be worth it if the opinion panel needed content of its own, such as a columnist bio or several articles.

### Newsletter form

The form is client-side only and sends nothing anywhere. The field has a visible label and is `required`, `type="email"`, with a pattern that also requires a dot in the domain. Errors are shown in a `aria-live="polite"` message tied to the field with `aria-describedby`, and the field gets `aria-invalid`. When the address is valid, the form is replaced by the confirmation message in a `role="status"` region, which then receives focus. All messages can be edited in the document.

## Performance and layout stability

- **LCP element:** the lead story image (`lead-story` block). It is loaded `eager` with `fetchpriority="high"`; every other image is lazy.
- Every content image is a `<picture>` with `width` and `height` (the authored size, or the slot's default size when the source has none), and image slots have a fixed aspect ratio.
- The header reserves its height (`--nav-height`: 100px on phones, 128px on desktop). The date in the utility bar is written by `header.js` into that reserved space, so it doesn't shift the layout.
- Fonts: Inter and Space Grotesk, self-hosted variable `woff2` (latin subset) with `font-display: swap`. `fonts.css` loads after the first section on desktop and lazily on phones, so it never blocks rendering. Fallback faces use `size-adjust` to limit the shift when the web fonts arrive.
- Measured in the local preview: cumulative layout shift 0.008 at 1280 px, 0.004 at 768 px and 0.003 at 390 px.

## Responsive layouts

| Width | Layout |
| --- | --- |
| Phones (< 600 px) | Lead image edge to edge, Latest below it; topic pills scroll sideways in one row; first Top story full width, the other two as compact rows with a thumbnail; newsletter field and button stacked; Most read, then the opinion panel |
| Tablets (600–899 px) | Lead story full width, Latest in two columns below it; topic pills wrap; first Top story side by side (image and text), the other two in two columns; Most read above the opinion panel |
| Desktop (≥ 900 px) | As in the mockup: lead story beside Latest, three story cards, Most read beside the opinion panel |

## Colour and contrast

Design tokens are in `styles/styles.css`. The mockup's rust accent `#C2410C` reached 4.70:1 on the page background, but only 4.23:1 on the beige opinion panel, which fails WCAG AA for small text. The accent is therefore `#B53A0A`: 5.33:1 on the background and 4.8:1 on the panel. Other checks: grey meta text `#4B4B4D` 7.9:1, input placeholder 4.9:1, the "Sign me up" label on bright orange 7.0:1, and the newsletter sentence on ink 11.0:1.

## Icons

SVG icons live in `/icons/` (search, share, link, bookmark, arrow-right, menu). Authors type `:icon-name:` in a document, for example `:search:` in the header. Published pages arrive with `<span class="icon icon-name">`, which the boilerplate's `decorateIcons` renders as an `<img>`. `buildIconSpans()` in `scripts/scripts.js` makes the same conversion for content that still holds the raw text, such as the local preview. The icons are also in the da.live library (`/library/icons.json`).

## da.live library

| Item | Location in da.live |
| --- | --- |
| Block documents | `/library/blocks/lead-story`, `story-list`, `cards`, `topics`, `newsletter` (each variant with a `library-metadata` description) |
| Template documents | `/library/templates/landing` |
| Sheets | `/library/blocks` (name, path), `/library/templates` (key, value), `/library/icons` (key, value, icon) |
| Icon files | `/library/icons/*.svg` |
| Project configuration | `library` tab: Blocks, Templates and Icons rows (title, path, format) |

The library documents are generated from the same source as the landing page (`migration-work/scripts/build-library-sources.mjs`), so the examples always match the real page. The quote, takeaways and search blocks and the article template will be added to the library together with those features.

## Images and credits

Photos are cropped to their slot (16:9 lead, 4:3 cards), resized to 1600 or 1200 px wide and recompressed as JPEG; Edge Delivery then serves resized WebP versions. Each image has descriptive alt text in the document.

| File | Used for | Source | Author | Licence |
| --- | --- | --- | --- | --- |
| `chip-race-silicon-wafer.jpg` | Lead story | [Wikimedia Commons: Silicon Wafer 20200519](https://commons.wikimedia.org/wiki/File:5C2A5953R_-_49913961083_%E2%80%93_Silicon_Wafer_20200519.jpg) | Rob Bulmahn | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/), cropped and resized |
| `security-datacenter-racks.jpg`, `datacenter-racks-wide.jpg` | Security story, article hero | [Wikimedia Commons: Datacenter Server Racks](https://commons.wikimedia.org/wiki/File:Datacenter_Server_Racks_(22370909788).jpg) | Carl Lender | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/), cropped and resized |
| `hardware-smartphone-screen.jpg` | Hardware story | [Wikimedia Commons: Smartphone display screen](https://commons.wikimedia.org/wiki/File:Smartphone_display_screen.jpg) | Skitterphoto | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) (no credit required) |
| `software-keyboard-abstract.jpg` | Software story | [Wikimedia Commons: Laptop keyboard abstraction](https://commons.wikimedia.org/wiki/File:Laptop_keyboard_abstraction.jpg) | Martin Vorel | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), cropped and resized; the adapted image is shared under the same licence |
| `avatar-daniel-okafor.jpg`, `avatar-priya-raman.jpg` | Author photos | Generated for this project (initials on a gradient) | Byteline | Free to use |

Authors and columnists named in the sample copy are fictional, so their pictures are illustrated avatars, not photos of real people. The CC BY and CC BY-SA licences require credit: this table gives it, and a site credits page or photo captions should carry it too once the site goes public.

## Content import

Sample content is produced by the import script `tools/importer/import-homepage.js` from the design source in `migration-work/design-source/`, so it can be regenerated at any time.

## Local development

1. Install the [AEM CLI](https://github.com/adobe/helix-cli): `npm install -g @adobe/aem-cli`
1. Start the AEM proxy: `aem up` (opens `http://localhost:3000`)
1. Lint: `npm run lint`
