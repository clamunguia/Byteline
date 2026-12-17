# 0007. Shared article index, helpers and story cards

**Context.** Search and the section pages both list articles from the index; duplicated fetching, filtering and card markup would drift apart.

**Decision.** `scripts/article-index.js` (one cached fetch), `scripts/utils.js` (pure helpers: normalize, match ranges, ranking, filters, reading time, dates, srcset) and `scripts/story-card.js` + `styles/story-card.css` (one card renderer, loaded only by the blocks that use it).

**Consequences.** One place to change ranking or card markup; the pure helpers are unit-tested without a browser.
