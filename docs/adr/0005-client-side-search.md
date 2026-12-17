# 0005. Client-side search over the query index

**Context.** A small news site; no search service in scope.

**Decision.** One cached fetch of `/query-index.json`, normalized substring matching with per-field weights (`searchArticles` in `scripts/utils.js`), all in the browser. The index is fetched lazily (interaction or near the viewport).

**Consequences.** Instant results, no backend, no cost. Limits: substring matching (short words match inside longer ones), no typo tolerance, no body text. For thousands of articles, move to an inverted index or a search service.
