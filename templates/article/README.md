# article template

Pages with `Template: article` (set for every `/articles/**` page by the bulk metadata sheet `/metadata`).

## What the author writes

The h1 headline, the hero image with an italic caption line ("… Credit: …"), and the body (paragraphs, h2/h3, `Quote`, inline images with italic captions, `Takeaways`). A last section with the style `related` holds "Keep reading" (`Cards (stories)`).

## What the template builds (from metadata)

| Output | Metadata |
| --- | --- |
| Breadcrumb, kicker | `section`, `category` |
| Standfirst | `description` |
| Byline: photo, name, date, reading time (words ÷ 200, rounded up) | `author`, `author-image`, `publication-date` |
| Share / copy link / bookmark buttons | — |
| Tag pills | `tags` (published as `article:tag`) |
| Author box | `author`, `author-image`, `author-bio` |
| Highlighted nav link | `section` |
| Sidebar (fragment) | `sidebar`, default `/fragments/article-sidebar` |
| NewsArticle structured data (JSON-LD) | all of the above + `og:image` |

## Missing content

No h1: the page title is used. No author bio: no author box. No tags: no pills. The first image of the body is always the hero; an article without images has a header without one.
