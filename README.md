# Byteline

Byteline is a technology news site built on AEM Edge Delivery Services, with content authored in Document Authoring (da.live).

## Hand-in

- Repository (public): https://github.com/clamunguia/Byteline
- Content: https://da.live/#/clamunguia/byteline
- Started from `adobe/aem-boilerplate` commit [`22e581f009dc264dd8eb76a2873a46834de8a1d1`](https://github.com/adobe/aem-boilerplate/commit/22e581f009dc264dd8eb76a2873a46834de8a1d1) (see [Setup](#setup))

| Page | Preview | Live |
| --- | --- | --- |
| Landing | https://main--byteline--clamunguia.aem.page/ | https://main--byteline--clamunguia.aem.live/ |
| Article 1 | https://main--byteline--clamunguia.aem.page/articles/chip-race-power-budgets | https://main--byteline--clamunguia.aem.live/articles/chip-race-power-budgets |
| Article 2 | https://main--byteline--clamunguia.aem.page/articles/ransomware-backups-hospitals | https://main--byteline--clamunguia.aem.live/articles/ransomware-backups-hospitals |
| Article 3 | https://main--byteline--clamunguia.aem.page/articles/seven-years-of-updates | https://main--byteline--clamunguia.aem.live/articles/seven-years-of-updates |
| Search | https://main--byteline--clamunguia.aem.page/search | https://main--byteline--clamunguia.aem.live/search |
| Section pages | https://main--byteline--clamunguia.aem.page/ai (also `/security`, `/hardware`, `/software`, `/startups`, `/opinion`, `/latest`) | https://main--byteline--clamunguia.aem.live/ai |

### PageSpeed Insights (mobile, live site, December 17, 2026)

| Page | Performance | Accessibility | Best Practices | SEO | LCP | CLS | TBT |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Landing | 100 | 100 | 100 | 69 | 1.1 s | 0.017 | 0 ms |
| Article | 100 | 100 | 100 | 69 | 1.1 s | 0 | 0 ms |

Screenshots: [`docs/pagespeed/landing-mobile.png`](docs/pagespeed/landing-mobile.png) and [`docs/pagespeed/article-mobile.png`](docs/pagespeed/article-mobile.png).

Every SEO audit passes except "Page is blocked from indexing", which on its own takes the SEO score to 69. Edge Delivery sends `x-robots-tag: noindex, nofollow` on every `*.aem.page` and `*.aem.live` host, so these test domains never compete with a site's production domain in search results. It goes away once a production domain is configured; it is not set by this code.

### Constraints followed

- Vanilla JavaScript and CSS only: no frameworks, no build step, no runtime libraries (`package.json` has dev dependencies for linting only).
- Built from the two reference mockups (landing page and article page) only; tablet and phone layouts are my own.
- Images are free-to-use photos from Wikimedia Commons or generated for the project, credited below.

### Where to find each part of this README

| Topic | Section |
| --- | --- |
| Live and preview URLs, boilerplate commit | [Hand-in](#hand-in), [Setup](#setup) |
| How templates are loaded | [Templates](#templates), [Article template](#article-template) |
| How the index and search work | [Search](#search) |
| AI usage log | [AI usage log](#ai-usage-log) |
| Image sources and licences | [Images and credits](#images-and-credits), [Article photos](#article-photos) |
| Known issues and next steps | [Known issues](#known-issues), [With another day](#with-another-day) |
| Tests, CI, docs for the team | [Quality and team workflow](#quality-and-team-workflow) |

## Templates

A page picks its template with the `Template` metadata field. `loadTemplate()` in `scripts/scripts.js` then loads `/templates/<name>/<name>.css` and `/templates/<name>/<name>.js`, but only on pages with that template. It runs after the page is decorated and before the first section is shown, so a template causes no layout shift. The boilerplate already adds the template name as a class on `<body>`, and all template CSS is scoped under it (for example `body.landing`), so nothing leaks to other templates.

| Template | Files | What it does |
| --- | --- | --- |
| `landing` | `templates/landing/landing.css`, `templates/landing/landing.js` | Front-page section layouts (lead story beside Latest, Top stories header row, Most read beside Opinion), plus named regions for screen readers |
| `article` | `templates/article/article.css`, `templates/article/article.js` | Article header, hero, body + sidebar layout, tags, author box and the highlighted navigation link, all built from metadata (see below) |

Section layouts are chosen with `Section Metadata` → `Style`: `lead`, `stories`, `split`. The boilerplate's `aem.js` in this repository doesn't process section metadata, so `decorateSectionMetadata()` in `scripts/scripts.js` does it.

## Blocks

| Block | Variants | Content model (one row per line) |
| --- | --- | --- |
| `lead-story` | default, `opinion` | image \| kicker, headline, standfirst, byline |
| `story-list` | `latest`, `most-read` | title \| "View all" link (optional), then one row per story: meta \| headline (`latest`) or headline (`most-read`) |
| `cards` | `stories` | image \| kicker, headline, byline (one row per card) |
| `topics` | — | a label without a link, then one link per pill |
| `newsletter` | default (dark band), `card` | heading + sentence \| label, placeholder, button link; optional rows `Confirmation`, `Required message`, `Invalid message` |
| `quote` | — | the quotation, then (optional) the attribution "Name, title or company". Based on the Block Collection quote block |
| `takeaways` | — | the title ("Key takeaways"), then a bulleted list |
| `search` | — | optional key \| value rows: `Label`, `Placeholder`, `Index`, `Empty message` (`{query}` is replaced), `Empty hint`, `Error message` |
| `article-list` | — | optional key \| value rows: `Section` (default: the page's `section` metadata), `Tag`, `Limit`, `Empty message`, `Index`. Lists matching articles from the index as story cards |

Each block folder has a `README.md` with its content model, variants and what happens when content is missing (the `.md` files are not published).

Every text, link and image comes from the document, so authors can change all of it in da.live.

### Why the opinion panel is a variant of `lead-story`

The opinion panel has exactly the same content as a lead story: one image, a kicker, a headline and a byline. Only the presentation changes: a round author photo instead of a 16:9 photo, on a beige panel. Making it `lead-story (opinion)` means:
- authors learn one content model instead of two,
- the decoration code (image handling, kicker/headline/byline detection) lives in one place,
- the difference is purely visual, which is what block variants are for.

A separate block would only be worth it if the opinion panel needed content of its own, such as a columnist bio or several articles.

## Article template

An article is a normal document with `Template: article`. The author writes the headline (h1), the hero image with an italic caption line ("… Credit: …"), and the body: paragraphs, h2/h3 headings, `Quote`, inline images with italic captions and `Takeaways`. A final section with the style `related` holds "Keep reading" (`Cards (stories)`). Everything else comes from metadata, and `article.js` builds it before the page is shown:

| Built by the template | From |
| --- | --- |
| Breadcrumb "Home / Section / Category" | `section` (links to `/<section>`), `category` |
| Kicker "Section · Category" | `section`, `category` |
| Standfirst | `description` |
| Byline: name, photo, date, reading time | `author`, `author-image`, `publication-date` (formatted as "December 15, 2026"); reading time = words in the article body ÷ 200, rounded up |
| Share, copy link and bookmark buttons | — (see below) |
| Topic pills | `tags` (comma-separated; Edge Delivery publishes them as `article:tag`). Each pill links to `/search?q=<tag>` |
| Author box (photo, name, bio, "More from this author") | `author`, `author-image`, `author-bio` |
| Highlighted navigation link | `section`, matched to the header link with the same name or path |
| Sidebar | the fragment in `sidebar` metadata, by default `/fragments/article-sidebar` (newsletter card + Most read), so it is authored once for all articles |
| NewsArticle structured data (JSON-LD) | all of the above plus `og:image`, so search engines can show the article as a news result |

**Bulk metadata.** The `/metadata` sheet in da.live sets `Template: article` and the sidebar for every `/articles/**` page, so a new article works even if the author forgets the metadata (page metadata still wins). It also marks `/library/**` and `/fragments/**` as `noindex`.

The hero image is loaded eagerly with high priority (the LCP element on articles); other images are lazy and keep fixed aspect ratios, so nothing shifts. Article pages hide the header's utility bar, as in the article mockup, and reserve the smaller header height.

**Buttons.** Real `<button>`s with accessible names ("Share this article", "Copy link", "Bookmark this article"), 44 × 44 px, usable with Tab, Enter and Space. Share uses the Web Share API where the browser has it and copies the link otherwise. Copy link uses the Clipboard API. Bookmark toggles `aria-pressed` and remembers the state in `localStorage`. Confirmations ("Link copied", "Saved to your bookmarks") appear in a `role="status"` bubble that is absolutely positioned, so it causes no layout shift.

**Readable layout.** Body text is 17–18 px with a line height of 1.7 and a measure of `58ch`, about 64–68 characters per line (measured in the preview). Headlines and the pull quote use `text-wrap: balance`, body text `text-wrap: pretty`. The sidebar sits beside the body from 900 px up and moves below it on tablets and phones.

### Reusing Part 1 blocks on articles

| Block | Where | What had to change |
| --- | --- | --- |
| `newsletter` | dark band (landing), `card` (article sidebar) | Added the `card` variant: the full-width band trick (`box-shadow` + `clip-path`) is switched off, the form stacks, and the sizes are smaller. Field IDs are generated per instance, so two forms on one page never clash, and the heading level is taken from the document (h2 in both places). |
| `story-list (most-read)` | landing column, article sidebar | No block change: the header row and "View all" link were already optional. The smaller numbers and headlines for the narrow sidebar are set by `article.css` (`body.article .article-sidebar …`), so the landing keeps its large rust numbers on every screen size. |
| `cards (stories)` | Top stories, Keep reading | The bylines were already optional, so "Keep reading" cards show only a kicker and a headline. |
| `topics` | Browse topics, article tags | Added the `tags` variant (smaller pills that always wrap). The article template builds the block from the `tags` metadata, with the same code path as an authored block. |
| `header` | all pages | Added the style for the highlighted section link; the article template sets it once the header has loaded. |

## Section pages

`/ai`, `/security`, `/hardware`, `/software`, `/startups`, `/opinion` and `/latest` are short documents: an h1, an intro sentence and an `Article List` block with the section name (`/latest` has none, so it lists everything). The block reads the same index as search, so a new article appears in its section as soon as it is published. The header link of the current section is highlighted (`aria-current="page"`). Sections without articles yet show a friendly empty message.

## Search

**Index.** The query index is set in the site configuration (this project does not use `helix-query.yaml`). The definition is kept in `tools/index/query.yaml` and applied with `POST https://admin.hlx.page/config/clamunguia/sites/byteline/content/query.yaml`. It indexes `/articles/**` into `/query-index.json` with `title`, `description`, `image`, `author`, `publicationDate`, `section`, `category`, `tags` (an array, from the `article:tag` meta tags), `template` and `lastModified`. Pages are added when they are published.

**Block.** `blocks/search` uses no external library and loads only on pages that contain it, so it adds nothing to other pages.
- The index is fetched once, the first time the reader focuses, points at or touches the block, or when the block comes within 200 px of the viewport, or straight away when the page opens with `?q=`. It is then kept in memory.
- Matching runs in the browser on title, description, section, category, author and tags. Case and accents are ignored ("sécurity" finds "Security"). Every word must match. Each field a word appears in adds points (title 4, tags 3, author 3, section 2, category 2, description 1); the most points rank first, then the newest articles.
- Input is debounced by 200 ms. Matched words are highlighted with `<mark>`, shown with a tint and an underline so the highlight doesn't rely on colour alone.
- Each result uses the story-card look: image, kicker (section · category), title link (h2 under the page's h1), description, author and date, and any matching tags.
- The URL follows the search (`history.replaceState`), so `/search?q=chips` can be shared and opens with the search already run.
- States: a spinner and "Loading articles…", an empty state ("No articles match …" with a hint), and an error state with a "Try again" button.

**Accessibility.** The field has a visible `<label>`, and the form sits in a `role="search"` landmark. The number of results is announced in an `aria-live="polite"` status that is also tied to the field. Everything works with the keyboard: type, press Enter, then Tab to the results.

**Header.** The round search button in the header is authored as `:search:` linking to `/search`.

**Shared code.** Fetching the index (`scripts/article-index.js`), the matching and ranking (`scripts/utils.js`) and the result cards (`scripts/story-card.js`, `styles/story-card.css`) are shared with the `article-list` block.

**Sitemap.** A second index in `tools/index/query.yaml` (`sitemap`: every public page except the library, fragments, nav, footer and metadata) feeds `/sitemap.xml` through `tools/index/sitemap.yaml`, applied to the site configuration.

## Newsletter form

The form is client-side only and sends nothing anywhere. The field has a visible label and is `required`, `type="email"`, with a pattern that also requires a dot in the domain. Errors are shown in a `aria-live="polite"` message tied to the field with `aria-describedby`, and the field gets `aria-invalid`. When the address is valid, the form is replaced by the confirmation message in a `role="status"` region, which then receives focus. All messages can be edited in the document.

## Performance and layout stability

- **LCP element:** the lead story image (`lead-story` block) on the landing page, the hero on articles. `loadEager()` marks the first image of the page `eager` with `fetchpriority="high"` before any block loads, so its download starts immediately, and the block reuses that authored `<picture>` instead of building a new one (no second download). Every other image is lazy.
- The first section's block files (JS with its imports, and CSS) are downloaded in parallel with the template; this cut the longest request chain PageSpeed reports from 971 ms to 673 ms (`prefetchBlocks()` in `scripts/scripts.js`) instead of after it. They still run in order, after the template. Header, footer and fonts load after the LCP on purpose, so they don't compete with the lead image.
- Image sizes follow their slot: `scripts/images.js` gives every picture a WebP and a fallback `srcset` with several widths (320–2000 px) plus a `sizes` that describes where it is shown, so the browser downloads the smallest file that is sharp on the reader's screen (for example 320 px for the 116 px phone thumbnails, 480 px for desktop story cards, 96 px for the byline photo). All renditions use `optimize=high`, about 9 % smaller than the default with no visible difference.
- The lead photo used to be a silicon wafer: its fine circuitry barely compressed (114 KB in WebP at 750 px), and softening or cropping it either looked blurry or saved little. It was replaced by a photo with large smooth areas (power pylons at sunset, which also suits the story): 26 KB at the same size.
- No third-party requests: everything (code, fonts, images, index) comes from the site's own domain. The boilerplate's placeholder consent scripts and the empty `lazy-styles.css` were removed, so no request is made for nothing.
- Not fixed on purpose: Lighthouse suggests minifying JavaScript (about 3 KiB). That needs a build step, which this project does not use.
- Every content image is a `<picture>` with `width` and `height` (the authored size, or the slot's default size when the source has none), and image slots have a fixed aspect ratio.
- The header reserves its exact height (`--nav-height`: 101 px on phones, 129 px on desktop; 66 / 88 px on articles, which have no utility bar). The date in the utility bar is written by `header.js` into that reserved space, so it doesn't shift the layout.
- Fonts: Inter and Space Grotesk, self-hosted variable `woff2` (latin subset) with `font-display: swap`. `fonts.css` loads after the first section on desktop and lazily on phones, so it never blocks rendering. The fallback faces are Arial resized with `size-adjust`, `ascent-override` and `descent-override`, measured against Arimo (Arial-compatible metrics), so the swap barely moves text. The Inter values match the ones published by Next.js.
- Measured in the local preview: cumulative layout shift under 0.04 on the landing page and all three articles, at 1280, 768 and 390 px.

## Responsive layouts

| Width | Layout |
| --- | --- |
| Phones (< 600 px) | Lead image edge to edge, Latest below it; topic pills scroll sideways in one row; first Top story full width, the other two as compact rows with a thumbnail; newsletter field and button stacked; Most read, then the opinion panel |
| Tablets (600–899 px) | Lead story full width, Latest in two columns below it; topic pills wrap; first Top story side by side (image and text), the other two in two columns; Most read above the opinion panel |
| Desktop (≥ 900 px) | As in the mockup: lead story beside Latest, three story cards, Most read beside the opinion panel |

## Accessibility checks

- Contrast: WCAG AA everywhere (see below); Lighthouse's contrast audit passes on both templates.
- Focus: every link, button and field shows a visible focus ring (`:focus-visible`), checked by tabbing through the landing page, an article and search.
- Alt text: every content image has descriptive alt text; decorative images next to a name or title (author photos, search thumbnails, icons inside labelled buttons) use `alt=""`.
- Touch targets: every link and button is at least 24 × 24 px (WCAG 2.2, 2.5.8), including the utility bar, breadcrumb, "View all"/"See more" and footer links; buttons and pills are 44 px.

## Colour and contrast

Design tokens are in `styles/styles.css`. The mockup's rust accent `#C2410C` reached 4.70:1 on the page background, but only 4.23:1 on the beige opinion panel, which fails WCAG AA for small text. The accent is therefore `#B53A0A`: 5.33:1 on the background and 4.8:1 on the panel. Other checks: grey meta text `#4B4B4D` 7.9:1, input placeholder 4.9:1, the "Sign me up" label on bright orange 7.0:1, and the newsletter sentence on ink 11.0:1.

## Icons

SVG icons live in `/icons/` (search, share, link, bookmark, arrow-right, menu). Authors type `:icon-name:` in a document, for example `:search:` in the header. Published pages arrive with `<span class="icon icon-name">`, which the boilerplate's `decorateIcons` renders as an `<img>`. `buildIconSpans()` in `scripts/scripts.js` makes the same conversion for content that still holds the raw text, such as the local preview. The icons are also in the da.live library (`/library/icons.json`).

## da.live library

| Item | Location in da.live |
| --- | --- |
| Block documents | `/library/blocks/lead-story`, `story-list`, `cards`, `topics`, `newsletter`, `quote`, `takeaways`, `search`, `article-list` (each variant with a `library-metadata` description) |
| Template documents | `/library/templates/landing`, `/library/templates/article` |
| Sheets | `/library/blocks` (name, path), `/library/templates` (key, value), `/library/icons` (key, value, icon) |
| Icon files | `/library/icons/*.svg` |
| Project configuration | `library` tab: Blocks, Templates and Icons rows (title, path, format) |

The library documents reuse the real blocks from the landing page and the first article, so the examples match what readers see.

## Images and credits

Photos are cropped to their slot (16:9 lead, 4:3 cards), resized to 1600 or 1200 px wide and recompressed as JPEG; Edge Delivery then serves resized WebP versions. Each image has descriptive alt text in the document.

| File | Used for | Source | Author | Licence |
| --- | --- | --- | --- | --- |
| `chip-race-power-pylons.jpg` | Lead story (landing), chip article hero and its "Keep reading" cards | [Wikimedia Commons: 500 kV sunset](https://commons.wikimedia.org/wiki/File:500_kV_sunset.jpg) | Uni Taz | Public domain (no credit required; credited anyway), cropped to 16:9 and resized |
| `chip-race-silicon-wafer.jpg` | Inline image in the phone article | [Wikimedia Commons: Silicon Wafer 20200519](https://commons.wikimedia.org/wiki/File:5C2A5953R_-_49913961083_%E2%80%93_Silicon_Wafer_20200519.jpg) | Rob Bulmahn | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/), cropped and resized |
| `security-datacenter-racks.jpg`, `datacenter-racks-wide.jpg` | Security story, article hero | [Wikimedia Commons: Datacenter Server Racks](https://commons.wikimedia.org/wiki/File:Datacenter_Server_Racks_(22370909788).jpg) | Carl Lender | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/), cropped and resized |
| `hardware-smartphone-screen.jpg` | Hardware story | [Wikimedia Commons: Smartphone display screen](https://commons.wikimedia.org/wiki/File:Smartphone_display_screen.jpg) | Skitterphoto | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) (no credit required) |
| `software-keyboard-abstract.jpg` | Software story | [Wikimedia Commons: Laptop keyboard abstraction](https://commons.wikimedia.org/wiki/File:Laptop_keyboard_abstraction.jpg) | Martin Vorel | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), cropped and resized; the adapted image is shared under the same licence |
| `smartphone-screen-wide.jpg`, `keyboard-abstract-wide.jpg` | Article heroes and inline images | Wide crops of the two photos above | as above | as above |
| `avatar-daniel-okafor.jpg`, `avatar-priya-raman.jpg`, `avatar-marcus-webb.jpg`, `avatar-lena-hoffmann.jpg` | Author photos | Generated for this project (initials on a gradient) | Byteline | Free to use |

### Article photos

| Article | Hero | Inline image |
| --- | --- | --- |
| The chip race… (`/articles/chip-race-power-budgets`) | Power pylons at sunset, Uni Taz, public domain | Server racks, Carl Lender, CC BY 2.0 |
| Ransomware crews… (`/articles/ransomware-backups-hospitals`) | Server racks, Carl Lender, CC BY 2.0 | Laptop keyboard, Martin Vorel, CC BY-SA 4.0 |
| Phone makers… (`/articles/seven-years-of-updates`) | Smartphone screen, Skitterphoto, CC0 | Silicon wafer, Rob Bulmahn, CC BY 2.0 |

Every caption ends with "Credit: author, licence, via Wikimedia Commons". The "Keep reading" cards reuse the same photos. The favicon ("Bt" on the rust accent) was redrawn from a design supplied for the project.

Authors, columnists and people quoted in the sample copy are fictional, so their pictures are illustrated avatars, not photos of real people. The CC BY and CC BY-SA licences require credit: this table gives it, and every article image caption carries the credit too.

## Articles

| Page | Section · Category | Author | Tags |
| --- | --- | --- | --- |
| `/articles/chip-race-power-budgets` | AI · Analysis | Priya Raman | Semiconductors, Data centers, Energy |
| `/articles/ransomware-backups-hospitals` | Security · Investigation | Marcus Webb | Cybersecurity, Healthcare, Data centers |
| `/articles/seven-years-of-updates` | Hardware · Explainer | Lena Hoffmann | Mobile, Policy, Semiconductors |

Each one has over 400 words, a hero image with alt text and a credited caption, a pull quote, an inline image, a takeaways box and complete metadata. "Data centers" and "Semiconductors" are each shared by two articles, so search has something to find. The text was drafted with an AI assistant and edited (see the AI usage log); the people quoted are fictional.

## Content

All content (pages, nav, footer, sidebar fragment, library documents and sheets) lives in da.live at `clamunguia/byteline` and is edited there; this repository holds only code. The sample text was drafted with an AI assistant and then reviewed and edited.

## Setup

| Step | How it was done |
| --- | --- |
| Repository | Created from the **adobe/aem-boilerplate** template with GitHub's "Use this template" button (not a fork), as the public repo `clamunguia/Byteline`. Starting point: boilerplate commit [`22e581f009dc264dd8eb76a2873a46834de8a1d1`](https://github.com/adobe/aem-boilerplate/commit/22e581f009dc264dd8eb76a2873a46834de8a1d1) (December 15, 2026). The template doesn't keep history, so this was found by matching the file tree of this repo's first commit to the boilerplate's commits. |
| AEM Code Sync | The GitHub app is installed on the repo: a push to `main` reaches the preview and live hosts within about a minute, with no manual step. |
| Content source | da.live site `clamunguia/byteline`, set in the site configuration (`contentSourceUrl: https://content.da.live/clamunguia/byteline/`). No `fstab.yaml`: Edge Delivery reads the site configuration. |
| Sidekick | Install the [AEM Sidekick](https://chromewebstore.google.com/detail/aem-sidekick/igkmdomcgoebiipaifhmpfjhbjccggml) browser extension. Because the content source in the site configuration is da.live, its "Edit" button opens the current page in da.live. |
| Index page | Authored in da.live, previewed and published: https://main--byteline--clamunguia.aem.page/ and https://main--byteline--clamunguia.aem.live/ |

### Run locally

```sh
npm install
npm run lint          # ESLint for JS, Stylelint for blocks/, styles/ and templates/
npx -y @adobe/aem-cli up   # local code, content from the preview (main--byteline--clamunguia.aem.page)
```

`aem up` opens http://localhost:3000. Code (blocks, scripts, styles, templates) is served from the working copy, and content is fetched from the preview, so code changes can be checked against the real authored pages before pushing.

## Quality and team workflow

| What | Where | How |
| --- | --- | --- |
| Lint | `npm run lint` | ESLint (airbnb) for JS, Stylelint for `blocks/`, `styles/` and `templates/` |
| Unit tests | `npm test`, `test/utils.test.js` | Node's built-in `node:test`, no dependencies. Covers normalizing, highlight ranges, search ranking, filters, reading time, dates and srcsets (`scripts/utils.js`) |
| CI on every push | `.github/workflows/main.yaml` | `npm ci` and lint. Running `npm test` there too is ready but not pushed yet (see below) |
| Performance budget on every PR | `.github/workflows/lighthouse.yaml` (ready, not pushed yet) | Waits for Code Sync, then runs Lighthouse (mobile, median of 3 runs) on the branch preview (`<branch>--byteline--clamunguia.aem.page`): landing page and an article. Fails below Performance 90, Accessibility 95 or Best Practices 95, and writes a table to the PR summary (`.github/scripts/lighthouse-check.js`) |
| Block documentation | `blocks/*/README.md`, `templates/*/README.md` | Content model, variants, behaviour when content is missing |
| Decisions | [`docs/adr/`](docs/adr/README.md) | Why: no build step, the template loader, opinion as a variant, responsive images, client-side search, the lead photo, the shared index and cards |

Working rule: one branch per change, open a PR, check its preview link and the Lighthouse summary, then merge to `main`.

**Pending:** GitHub only accepts changes to `.github/workflows/` from a credential with the `workflow` permission. The two workflow files (unit tests in `main.yaml`, and the new `lighthouse.yaml`) are ready but not in the repository yet; the script they run (`.github/scripts/lighthouse-check.js`) is.

## AI usage log

**Tools.** An AI coding assistant (Claude, in the AEM Coder workspace) wrote most of the code, drafted the sample copy, sourced the images and ran the checks: Playwright for browser testing, Lighthouse and PageSpeed Insights for performance, the GitHub and Wikimedia Commons APIs, and the aem.live and da.live documentation. I reviewed each step, decided what to keep and asked for changes. Linting is ESLint and Stylelint from the boilerplate.

**Accepted**
- The block structure and content models (`lead-story`, `story-list`, `cards`, `topics`, `newsletter`, `quote`, `takeaways`, `search`), after checking that every text, link and image stays editable in da.live.
- The template loader in `scripts/scripts.js` and the metadata-driven article template.
- The client-side search: one cached index fetch, accent- and case-insensitive substring matching with per-field weights. Author and category were added later at my request.
- Sample articles and headlines, after editing them and making sure people quoted are clearly fictional.

**Rejected or rewritten, and why**
- *Mockup accent for small text:* `#C2410C` failed WCAG AA on the beige panel (4.23:1), so the accent became `#B53A0A`.
- *Fallback font metrics:* the first `size-adjust` values were guesses, and a first measurement used DejaVu Sans (the test browser has no Arial), which gave wrong numbers. They were re-measured against Arimo, which has Arial's metrics.
- *Container query for the sidebar Most read list:* it would also have shrunk the landing page's large numbers on phones, so the smaller sizes moved into `article.css`, scoped to the sidebar.
- *Opinion panel as its own block:* replaced by the `lead-story (opinion)` variant (same content, different look).
- *Icon keys in the da.live library:* the docs were ambiguous. Reading the da.live source showed the key is wrapped in `:…:` automatically, so the keys are plain names.
- *Bugs the checks caught and that were fixed:* a `height: 100%` that stretched the opinion panel to the screen height, a margin collapse that moved `<main>` 48 px on article load (CLS), tags read from `tags` while Edge Delivery publishes them as `article:tag`, and the LCP image being downloaded twice.
- *Content import script:* an AI-generated importer built the first content from a hand-written copy of the mockup. It was removed from the repo because it couldn't run without those working files; the content now lives only in da.live.
- *Favicon:* drawing on a canvas fell back to a serif font, and Space Grotesk's "B" has serifs the supplied design didn't have. The final icon uses Inter.
- *Dead code:* the boilerplate's unused `hero`, `columns` and `widget` blocks, placeholder consent scripts and empty `lazy-styles.css` were removed.

**Checked by hand, not taken on trust:** contrast ratios, the keyboard paths (newsletter, article buttons, search), CLS and LCP at three widths, the live index contents, and that no third-party request is made.

## Known issues

- **SEO is 69 on the test hosts.** Edge Delivery sends `noindex` on `*.aem.page` and `*.aem.live`. It needs a production domain, not a code change.
- **Some links still go nowhere.** The navigation, breadcrumb and footer section links and the topic pills now work (section pages and searches). The footer's Company and Follow pages, and the Latest / Most read items other than the three articles, have no pages yet, so they return 404.
- **Search is simple.** It matches substrings, so a short word such as "ai" also matches inside longer words. There is no typo tolerance, and the article body isn't indexed.
- **The newsletter form sends nothing:** it validates and confirms only, by design.
- **Bookmarks are per browser** (`localStorage`); there is no page that lists them.
- **JavaScript isn't minified** (about 3 KiB), because there is no build step.
- **The utility-bar date** uses the reader's own clock and US English formatting.
- **Browser checks (keyboard paths, layout shift per width) were run by hand;** unit tests and Lighthouse budgets are automated.

## With another day

1. **Search:** match from the start of words, filters by section and tag in the UI, a body snippet, pagination on section pages.
2. **Editorial lists from the index:** "Latest" and "Most read" generated from the index or a da.live sheet instead of written by hand on each page.
3. **Browser tests:** Playwright checks for the keyboard paths (newsletter, article buttons, search) and layout shift per width, in CI.
4. **Newsletter:** send sign-ups to a real list (for example a da.live sheet through a small form service), with consent handling.
5. **Author pages** and a "Saved articles" page for bookmarks.
6. **Images:** art-directed crops per breakpoint and a lighter lead photo.
7. **Monitoring:** use Edge Delivery's RUM data to track Core Web Vitals from real readers.
8. **Placeholders sheet** for interface strings ("Link copied", "Loading articles…"), so they can be edited or translated without a developer.

