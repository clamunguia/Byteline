# 0002. Templates loaded from metadata

**Context.** The landing and article pages need different layouts and behaviour, without loading that code on other pages.

**Decision.** `loadTemplate()` in `scripts/scripts.js` reads the `Template` metadata and loads `/templates/<name>/<name>.css` and `.js`, then calls the JS with `main` **before** the first section is shown. All template CSS is scoped under `body.<name>`.

**Consequences.** No layout shift from templates, no leaks between them. The first section's blocks are downloaded in parallel with the template (`prefetchBlocks`), but still run after it, because the article template rearranges the page.
