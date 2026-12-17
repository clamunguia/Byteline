# article-list

The articles of a section (or with a tag) from the article index, newest first, as story cards. Used by the section pages (`/ai`, `/security`, `/latest`…).

## Content model

All rows optional (key \| value):

| Key | Default |
| --- | --- |
| `Section` | the page's `section` metadata; none = every article |
| `Tag` | none |
| `Limit` | none (all) |
| `Empty message` | "No stories here yet…" |
| `Index` | `/query-index.json` |

## How it works

Shares the index with search (`loadArticles`), filters with `filterArticles` (`scripts/utils.js`, unit-tested) and renders `renderStoryCard`. The block reserves 60vh while the index loads, so the footer doesn't jump.

## States

Cards, empty message, error message.
