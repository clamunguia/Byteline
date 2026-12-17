# 0003. The opinion panel is a lead-story variant

**Context.** The opinion panel has the same content as a lead story (image, kicker, headline, byline); only the look differs.

**Decision.** `lead-story (opinion)` instead of a new block.

**Consequences.** One content model for authors, one decoration path. A separate block would only be worth it if the panel needed its own content (bio, several columns).
