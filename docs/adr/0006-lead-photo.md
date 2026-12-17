# 0006. A lead photo that compresses

**Context.** The first lead photo (a silicon wafer) weighed 114 KB in WebP at 750 px; softening or cropping it either blurred it or saved little.

**Decision.** Replace it with a public-domain photo with large smooth areas (power pylons at sunset), 26 KB at the same size. The wafer stays as an inline image.

**Consequences.** LCP 1.4 s → 1.1 s and no "Improve image delivery" warning. Editorial guideline: the LCP photo of a page should avoid fine, noisy detail.
