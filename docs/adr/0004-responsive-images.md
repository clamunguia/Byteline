# 0004. Our own responsive srcset

**Context.** The boilerplate's `createOptimizedPicture` uses one fixed width per breakpoint (750 px on phones), so small thumbnails downloaded large files.

**Decision.** `scripts/images.js` gives each picture a WebP + fallback `srcset` (320–2000 w) and a `sizes` for its slot, with `optimize=high`. The LCP image gets its `srcset` in `loadEager()` before it starts loading, and the block reuses that picture.

**Consequences.** The browser picks the smallest sharp file per screen; the LCP image is downloaded once. Every new image slot must pass a `sizes` that matches its CSS.
