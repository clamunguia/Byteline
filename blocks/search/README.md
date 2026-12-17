# search

A search field and results over the article index (`/query-index.json`).

## Content model

All rows optional (key \| value): `Label`, `Placeholder`, `Index`, `Empty message` (`{query}` is replaced), `Empty hint`, `Error message`.

## How it works

1. The index is fetched once (`scripts/article-index.js`): on first focus, pointer or touch, when the block is within 200 px of the viewport, or straight away with `?q=`.
2. Typing is debounced (200 ms); the URL follows with `history.replaceState`, so `/search?q=chips` can be shared.
3. Matching and ranking: `searchArticles` in `scripts/utils.js` (every word must match; title 4, tags 3, author 3, section 2, category 2, description 1 points). Case and accents are ignored.
4. Results are story cards (`scripts/story-card.js`) with the matched words in `<mark>`.

## States

Loading (spinner), results, empty ("No articles match…"), error ("Try again").

## Accessibility

Visible `<label>`, `role="search"`, result count in `aria-live="polite"` tied to the field, keyboard only.

## Tests

The matching, ranking and highlighting ranges are unit-tested in `test/utils.test.js`.
